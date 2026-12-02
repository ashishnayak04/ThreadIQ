import { setTimeout as delay } from 'node:timers/promises';

import type { Logger } from '../config/logger.js';
import type { ITryOnDispatcher } from '../services/try-on.service.js';
import { AiServiceError, AiServiceTimeoutError } from '../utils/api-error.js';

export interface TryOnClientConfig {
  baseUrl: string;
  apiKey: string;
  timeoutMs: number;
  pollInitialMs: number;
  pollMaxMs: number;
}

interface ProviderStatusResponse {
  success: boolean;
  data?: {
    jobId: string;
    status: 'QUEUED' | 'RUNNING' | 'SUCCEEDED' | 'FAILED';
    provider?: string;
    durationMs?: number | null;
    failureReason?: string | null;
    failureMessage?: string | null;
    resultBase64?: string | null;
    resultMimeType?: string | null;
  };
  error?: { code?: string; message?: string };
}

export interface TryOnDispatcherHandlers {
  getDispatchPayload(jobId: string): Promise<{
    personUrl: string;
    garmentUrl: string;
    category: string;
  } | null>;
  markRunning(jobId: string, provider: string): Promise<void>;
  applySuccess(
    jobId: string,
    result: { image: Buffer; mimeType: string; provider: string; durationMs: number | null },
  ): Promise<void>;
  applyFailure(
    jobId: string,
    failure: {
      reason: 'PROVIDER_ERROR' | 'PROVIDER_TIMEOUT' | 'INTERNAL_ERROR';
      message: string;
      provider?: string;
    },
  ): Promise<void>;
}

/**
 * Internal client for the FastAPI try-on router plus an in-process poller.
 * No Redis/BullMQ: dispatch is fire-and-forget, progress is polled with
 * exponential backoff until a terminal state or TRY_ON_TIMEOUT_MS.
 */
export class TryOnClient implements ITryOnDispatcher {
  private readonly generateEndpoint: string;
  private readonly statusEndpoint: string;
  private readonly inFlight = new Set<string>();
  private handlers: TryOnDispatcherHandlers | null = null;

  constructor(
    private readonly config: TryOnClientConfig,
    private readonly logger: Logger,
  ) {
    const base = config.baseUrl.replace(/\/+$/, '');
    // FastAPI mounts try-on under AI_API_PREFIX + /ai/try-on.
    this.generateEndpoint = `${base}/api/v1/ai/try-on/generate`;
    this.statusEndpoint = `${base}/api/v1/ai/try-on/status`;
  }

  attachHandlers(handlers: TryOnDispatcherHandlers): void {
    this.handlers = handlers;
  }

  /** ITryOnDispatcher — called synchronously after job row creation. */
  dispatch(jobId: string): void {
    if (this.inFlight.has(jobId)) return;
    this.inFlight.add(jobId);
    void this.run(jobId).finally(() => this.inFlight.delete(jobId));
  }

  private async run(jobId: string): Promise<void> {
    if (!this.handlers) {
      this.logger.error({ jobId }, 'tryon.dispatch.no_handlers');
      return;
    }
    try {
      const payload = await this.handlers.getDispatchPayload(jobId);
      if (!payload) return; // deleted or already terminal

      const accepted = await this.postGenerate(jobId, payload);
      await this.handlers.markRunning(jobId, accepted.provider ?? 'unknown');

      await this.pollUntilTerminal(jobId, accepted.provider ?? 'unknown');
    } catch (error) {
      if (error instanceof AiServiceTimeoutError) {
        await this.handlers.applyFailure(jobId, {
          reason: 'PROVIDER_TIMEOUT',
          message: 'The try-on service timed out',
        });
        return;
      }
      this.logger.warn({ err: error, jobId }, 'tryon.dispatch.failed');
      await this.handlers.applyFailure(jobId, {
        reason: 'PROVIDER_ERROR',
        message: 'The try-on service is temporarily unavailable',
      });
    }
  }

  private async postGenerate(
    jobId: string,
    payload: { personUrl: string; garmentUrl: string; category: string },
  ): Promise<{ provider?: string }> {
    let lastError: unknown = null;
    for (let attempt = 0; attempt <= 2; attempt += 1) {
      try {
        const response = await fetch(this.generateEndpoint, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'user-agent': 'threadiq-backend/1.0',
            ...(this.config.apiKey ? { authorization: `Bearer ${this.config.apiKey}` } : {}),
          },
          body: JSON.stringify({
            jobId,
            personUrl: payload.personUrl,
            garmentUrl: payload.garmentUrl,
            category: payload.category,
          }),
          signal: AbortSignal.timeout(Math.min(this.config.timeoutMs, 15_000)),
        });

        if (response.status === 429 || response.status >= 500) {
          lastError = new AiServiceError(`Try-on service HTTP ${response.status}`);
          continue;
        }
        if (!response.ok) {
          const body = (await response.json().catch(() => null)) as {
            error?: { message?: string };
          } | null;
          throw new AiServiceError(
            body?.error?.message ?? `Try-on service HTTP ${response.status}`,
          );
        }
        const json = (await response.json().catch(() => null)) as ProviderStatusResponse | null;
        return { provider: json?.data?.provider };
      } catch (error) {
        lastError = error;
        if (error instanceof AiServiceError && !(error instanceof AiServiceTimeoutError)) {
          // Non-retryable 4xx from FastAPI (validation, auth).
          if (!(error as AiServiceError & { statusCode?: number }).statusCode) {
            // fall through to retry for network-ish AiServiceError
          }
        }
        await delay(300 * 2 ** attempt + Math.random() * 200);
      }
    }
    throw lastError instanceof Error ? lastError : new AiServiceError('Try-on dispatch failed');
  }

  private async pollUntilTerminal(jobId: string, provider: string): Promise<void> {
    const deadline = Date.now() + this.config.timeoutMs;
    let waitMs = this.config.pollInitialMs;

    while (Date.now() < deadline) {
      await delay(waitMs);
      waitMs = Math.min(Math.round(waitMs * 1.5), this.config.pollMaxMs);

      const status = await this.fetchStatus(jobId);
      if (!status) continue;

      if (status.status === 'SUCCEEDED' && status.resultBase64) {
        const image = Buffer.from(status.resultBase64, 'base64');
        await this.handlers!.applySuccess(jobId, {
          image,
          mimeType: status.resultMimeType ?? 'image/png',
          provider: status.provider ?? provider,
          durationMs: status.durationMs ?? null,
        });
        return;
      }

      if (status.status === 'FAILED') {
        await this.handlers!.applyFailure(jobId, {
          reason: mapFailureReason(status.failureReason),
          message: status.failureMessage ?? 'Generation failed',
          provider: status.provider ?? provider,
        });
        return;
      }
    }

    await this.handlers!.applyFailure(jobId, {
      reason: 'PROVIDER_TIMEOUT',
      message: 'Generation timed out',
      provider,
    });
  }

  private async fetchStatus(jobId: string): Promise<ProviderStatusResponse['data'] | null> {
    try {
      const response = await fetch(`${this.statusEndpoint}/${encodeURIComponent(jobId)}`, {
        method: 'GET',
        headers: {
          'user-agent': 'threadiq-backend/1.0',
          ...(this.config.apiKey ? { authorization: `Bearer ${this.config.apiKey}` } : {}),
        },
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) return null;
      const json = (await response.json().catch(() => null)) as ProviderStatusResponse | null;
      return json?.data ?? null;
    } catch {
      return null;
    }
  }
}

function mapFailureReason(
  reason: string | null | undefined,
): 'PROVIDER_ERROR' | 'PROVIDER_TIMEOUT' | 'INTERNAL_ERROR' {
  if (reason === 'PROVIDER_TIMEOUT') return 'PROVIDER_TIMEOUT';
  if (reason === 'INTERNAL_ERROR') return 'INTERNAL_ERROR';
  return 'PROVIDER_ERROR';
}
