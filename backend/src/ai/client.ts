import { z } from 'zod';

import type { Logger } from '../config/logger.js';
import type { IAiClient } from '../interfaces/service.interface.js';
import { AiServiceError } from '../utils/api-error.js';
import { AiTimeoutError, InvalidAiResponseError, RetryableHttpError } from './errors.js';
import type {
  AiGenerateRequest,
  AiGenerateResponse,
  AiJsonValue,
  AiOutfitItem,
  AiRecommendationStructured,
} from './types.js';

export interface AiClientConfig {
  baseUrl: string;
  apiKey: string;
  timeoutMs: number;
  maxRetries: number;
  baseBackoffMs: number;
}

const outfitItemSchema: z.ZodType<AiOutfitItem> = z.object({
  name: z.string(),
  category: z.string(),
  description: z.string(),
  suggestedColor: z.string().nullable(),
  occasion: z.string().nullable(),
});

const structuredSchema: z.ZodType<AiRecommendationStructured | null> = z
  .object({
    type: z.string(),
    title: z.string(),
    summary: z.string().nullable(),
    occasion: z.string().nullable(),
    budgetEstimate: z.string().nullable(),
    outfitItems: z.array(outfitItemSchema),
  })
  .nullable();

const jsonValueSchema: z.ZodType<AiJsonValue> = z.lazy(() =>
  z.union([
    z.string(),
    z.number(),
    z.boolean(),
    z.null(),
    z.array(jsonValueSchema),
    z.record(z.string(), jsonValueSchema),
  ]),
);

const aiResponseEnvelopeSchema = z.object({
  success: z.literal(true),
  data: z.object({
    content: z.string(),
    structured: structuredSchema,
    meta: z.record(z.string(), jsonValueSchema).optional(),
  }),
});

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTimeoutError(error: unknown): boolean {
  return (
    error instanceof DOMException && (error.name === 'TimeoutError' || error.name === 'AbortError')
  );
}

function isRetryable(error: unknown): boolean {
  if (error instanceof RetryableHttpError) return true;
  // fetch throws TypeError for network-level failures (DNS, refused, reset)
  if (error instanceof TypeError) return true;
  return false;
}

/**
 * Internal HTTP client for the Python AI service.
 *
 * Responsibilities:
 *  - send the prompt context (message, style profile, conversation history)
 *  - enforce a hard request timeout
 *  - retry transient failures (429/5xx/network) with exponential backoff + jitter
 *  - validate the response against the typed contract
 *  - translate failures into domain errors (never leak internal details)
 *
 * This is the only place in the Node backend that knows about the AI service
 * transport; controllers and services depend on the `IAiClient` interface.
 */
export class AiClient implements IAiClient {
  private readonly endpoint: string;

  constructor(
    private readonly config: AiClientConfig,
    private readonly logger: Logger,
  ) {
    this.endpoint = `${config.baseUrl.replace(/\/+$/, '')}/api/v1/ai/recommendations/generate`;
  }

  async generateRecommendation(request: AiGenerateRequest): Promise<AiGenerateResponse> {
    let lastError: unknown = null;

    for (let attempt = 0; attempt <= this.config.maxRetries; attempt += 1) {
      try {
        return await this.performRequest(request);
      } catch (error) {
        lastError = error;
        const canRetry = isRetryable(error) && attempt < this.config.maxRetries;
        if (!canRetry) {
          throw new AiServiceError(
            'AI service unavailable after multiple attempts',
            undefined,
            error,
          );
        }

        // Exponential backoff with full jitter to avoid thundering herds.
        const backoffMs =
          this.config.baseBackoffMs * 2 ** attempt + Math.random() * this.config.baseBackoffMs;
        this.logger.warn(
          { err: error, attempt: attempt + 1, backoffMs: Math.round(backoffMs) },
          'ai.request.retry',
        );
        await sleep(backoffMs);
      }
    }

    throw new AiServiceError(
      'AI service unavailable after multiple attempts',
      undefined,
      lastError,
    );
  }

  private async performRequest(request: AiGenerateRequest): Promise<AiGenerateResponse> {
    let response: Response;

    try {
      response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'user-agent': 'threadiq-backend/1.0',
          ...(this.config.apiKey ? { authorization: `Bearer ${this.config.apiKey}` } : {}),
        },
        body: JSON.stringify(request),
        signal: AbortSignal.timeout(this.config.timeoutMs),
      });
    } catch (error) {
      if (isTimeoutError(error)) {
        throw new AiTimeoutError({ url: this.endpoint, timeoutMs: this.config.timeoutMs });
      }
      // Network-level failure (DNS, connection refused, reset) - retryable.
      throw error;
    }

    if (response.status === 429 || response.status >= 500) {
      throw new RetryableHttpError(response.status);
    }

    if (!response.ok) {
      const details = await this.safeReadBody(response);
      throw new AiServiceError(`AI service error (HTTP ${response.status})`, details);
    }

    const json: unknown = await response.json().catch(() => null);
    const parsed = aiResponseEnvelopeSchema.safeParse(json);
    if (!parsed.success) {
      throw new InvalidAiResponseError(parsed.error.flatten());
    }

    return parsed.data.data;
  }

  private async safeReadBody(response: Response): Promise<string | undefined> {
    try {
      return await response.text();
    } catch {
      return undefined;
    }
  }
}
