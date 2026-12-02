import { createHash, randomUUID } from 'node:crypto';

import type { Asset, TryOnJob, TryOnGarmentCategory, TryOnJobStatus } from '@prisma/client';

import type { Env } from '../config/env.js';
import type { Logger } from '../config/logger.js';
import type {
  IChatSessionRepository,
  IRecommendationRepository,
} from '../interfaces/repository.interface.js';
import type { IAssetRepository, ITryOnJobRepository } from '../repositories/try-on.repository.js';
import type { IObjectStore } from '../storage/object-store.js';
import {
  extensionForMime,
  ImageValidationError,
  validateImageBuffer,
} from '../utils/image-validation.js';
import {
  ConflictError,
  NotFoundError,
  QuotaExceededError,
  ValidationError,
} from '../utils/api-error.js';
import type { Pagination } from '../utils/pagination.js';

export const TRY_ON_ACTIVE_STATUSES: TryOnJobStatus[] = [
  'PENDING',
  'RUNNING',
  'SUCCEEDED',
  'FAILED',
  'TIMED_OUT',
];

const RETRYABLE_STATUSES: TryOnJobStatus[] = ['SUCCEEDED', 'FAILED', 'TIMED_OUT'];
const TERMINAL_RESULT_STATUSES: TryOnJobStatus[] = ['SUCCEEDED', 'FAILED', 'TIMED_OUT', 'CANCELED'];

export interface CreateTryOnJobInput {
  personImage: { buffer: Buffer; mimetype?: string };
  garmentImage: { buffer: Buffer; mimetype?: string };
  category?: TryOnGarmentCategory;
  garmentLabel?: string;
  clientRequestId: string;
  sessionId?: string;
  recommendationId?: string;
  requestId?: string;
}

export interface TryOnJobPublic {
  id: string;
  userId: string;
  status: TryOnJobStatus;
  garmentCategory: TryOnGarmentCategory;
  garmentLabel: string | null;
  hasResult: boolean;
  resultAssetId: string | null;
  personAssetId: string;
  garmentAssetId: string;
  failureReason: TryOnJob['failureReason'];
  failureMessage: string | null;
  provider: string | null;
  durationMs: number | null;
  sessionId: string | null;
  recommendationId: string | null;
  retriedFromJobId: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
}

export interface TryOnQuotaPublic {
  usedToday: number;
  limitPerDay: number;
  resetsAt: string;
}

export interface TryOnServiceDeps {
  chatSessionRepository: Pick<IChatSessionRepository, 'findByUserIdAndId'>;
  recommendationRepository: Pick<IRecommendationRepository, 'findByUserIdAndId'>;
  jobRepository: ITryOnJobRepository;
  assetRepository: IAssetRepository;
  objectStore: IObjectStore;
  env: Env;
  logger: Logger;
  /** Dispatches a pending job to the AI service. Injected to avoid a cycle. */
  dispatcher: ITryOnDispatcher;
}

export interface ITryOnDispatcher {
  dispatch(jobId: string): void;
}

export function toTryOnJobPublic(job: TryOnJob): TryOnJobPublic {
  return {
    id: job.id,
    userId: job.userId,
    status: job.status,
    garmentCategory: job.garmentCategory,
    garmentLabel: job.garmentLabel,
    hasResult: job.resultAssetId !== null,
    resultAssetId: job.resultAssetId,
    personAssetId: job.personAssetId,
    garmentAssetId: job.garmentAssetId,
    failureReason: job.failureReason,
    failureMessage: job.failureMessage,
    provider: job.provider,
    durationMs: job.durationMs,
    sessionId: job.sessionId,
    recommendationId: job.recommendationId,
    retriedFromJobId: job.retriedFromJobId,
    createdAt: job.createdAt.toISOString(),
    startedAt: job.startedAt?.toISOString() ?? null,
    completedAt: job.completedAt?.toISOString() ?? null,
  };
}

function utcStartOfToday(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function utcMidnightTomorrow(): Date {
  const start = utcStartOfToday();
  return new Date(start.getTime() + 24 * 60 * 60 * 1000);
}

export class TryOnService {
  constructor(private readonly deps: TryOnServiceDeps) {}

  get enabled(): boolean {
    return this.deps.env.TRY_ON_ENABLED;
  }

  async createJob(
    userId: string,
    input: CreateTryOnJobInput,
  ): Promise<{
    job: TryOnJobPublic;
    quota: TryOnQuotaPublic;
    replayed: boolean;
  }> {
    const existing = await this.deps.jobRepository.findByUserAndClientRequestId(
      userId,
      input.clientRequestId,
    );
    if (existing) {
      return {
        job: toTryOnJobPublic(existing),
        quota: await this.getQuota(userId),
        replayed: true,
      };
    }

    await this.assertQuota(userId);

    if (
      input.sessionId &&
      !(await this.deps.chatSessionRepository.findByUserIdAndId(userId, input.sessionId))
    ) {
      throw new NotFoundError('Chat session not found');
    }
    if (
      input.recommendationId &&
      !(await this.deps.recommendationRepository.findByUserIdAndId(userId, input.recommendationId))
    ) {
      throw new NotFoundError('Recommendation not found');
    }

    // Validate both files before storing either one, so a bad garment leaves no person photo behind.
    try {
      validateImageBuffer(input.personImage.buffer);
      validateImageBuffer(input.garmentImage.buffer);
    } catch (error) {
      if (error instanceof ImageValidationError) throw new ValidationError(error.message);
      throw error;
    }
    const person = await this.storeUpload(userId, input.personImage.buffer, 'TRY_ON_PERSON_INPUT');
    let garment: Asset;
    try {
      garment = await this.storeUpload(userId, input.garmentImage.buffer, 'TRY_ON_GARMENT_INPUT');
    } catch (error) {
      await this.safeDeleteAsset(person.id);
      throw error;
    }

    let job: TryOnJob;
    try {
      job = await this.deps.jobRepository.create({
        userId,
        clientRequestId: input.clientRequestId,
        status: 'PENDING',
        garmentCategory: input.category ?? 'UNKNOWN',
        garmentLabel: input.garmentLabel,
        personAssetId: person.id,
        garmentAssetId: garment.id,
        sessionId: input.sessionId,
        recommendationId: input.recommendationId,
        requestId: input.requestId,
        idempotencyKey: randomUUID(),
      });
    } catch (error) {
      await this.safeDeleteAsset(person.id);
      await this.safeDeleteAsset(garment.id);
      // Unique (userId, clientRequestId) race: return the winner's row.
      const raced = await this.deps.jobRepository.findByUserAndClientRequestId(
        userId,
        input.clientRequestId,
      );
      if (raced) {
        return {
          job: toTryOnJobPublic(raced),
          quota: await this.getQuota(userId),
          replayed: true,
        };
      }
      throw error;
    }

    this.deps.dispatcher.dispatch(job.id);

    return {
      job: toTryOnJobPublic(job),
      quota: await this.getQuota(userId),
      replayed: false,
    };
  }

  async listJobs(
    userId: string,
    pagination: Pagination,
    status?: TryOnJobStatus,
  ): Promise<{ items: TryOnJobPublic[]; total: number }> {
    const [jobs, total] = await Promise.all([
      this.deps.jobRepository.listByUser(userId, {
        skip: pagination.skip,
        take: pagination.take,
        status,
      }),
      this.deps.jobRepository.countByUser(userId, status),
    ]);
    return { items: jobs.map(toTryOnJobPublic), total };
  }

  async getJob(userId: string, jobId: string): Promise<TryOnJob> {
    const job = await this.deps.jobRepository.findByUserIdAndId(userId, jobId);
    if (!job) {
      throw new NotFoundError('Try-on job not found');
    }
    return job;
  }

  async getJobPublic(userId: string, jobId: string): Promise<TryOnJobPublic> {
    return toTryOnJobPublic(await this.getJob(userId, jobId));
  }

  async getAssetUrl(
    userId: string,
    assetId: string,
  ): Promise<{
    assetId: string;
    url: string;
    expiresAt: string;
    mimeType: string;
  }> {
    const asset = await this.deps.assetRepository.findByUserIdAndId(userId, assetId);
    if (!asset || asset.status !== 'READY' || asset.deletedAt) {
      throw new NotFoundError('Asset not found');
    }
    const signed = await this.deps.objectStore.signReadUrl(
      asset.storageKey,
      this.deps.env.SIGNED_URL_TTL_SECONDS,
    );
    return {
      assetId: asset.id,
      url: signed.url,
      expiresAt: signed.expiresAt.toISOString(),
      mimeType: asset.mimeType,
    };
  }

  async retryJob(
    userId: string,
    jobId: string,
  ): Promise<{ job: TryOnJobPublic; quota: TryOnQuotaPublic }> {
    const original = await this.getJob(userId, jobId);
    if (!RETRYABLE_STATUSES.includes(original.status)) {
      throw new ConflictError('Only completed or failed jobs can be retried');
    }
    await this.assertQuota(userId);

    const retried = await this.deps.jobRepository.create({
      userId,
      clientRequestId: randomUUID(),
      status: 'PENDING',
      garmentCategory: original.garmentCategory,
      garmentLabel: original.garmentLabel,
      personAssetId: original.personAssetId,
      garmentAssetId: original.garmentAssetId,
      sessionId: original.sessionId,
      recommendationId: original.recommendationId,
      retriedFromJobId: original.id,
      idempotencyKey: randomUUID(),
    });

    this.deps.dispatcher.dispatch(retried.id);

    return { job: toTryOnJobPublic(retried), quota: await this.getQuota(userId) };
  }

  async cancelJob(userId: string, jobId: string): Promise<TryOnJobPublic> {
    const job = await this.getJob(userId, jobId);
    if (TERMINAL_RESULT_STATUSES.includes(job.status)) {
      throw new ConflictError('Job has already finished');
    }
    const updated = await this.deps.jobRepository.updateStatus(jobId, ['PENDING', 'RUNNING'], {
      status: 'CANCELED',
      completedAt: new Date(),
    });
    if (!updated) {
      throw new ConflictError('Job has already finished');
    }
    return toTryOnJobPublic(updated);
  }

  async deleteJob(userId: string, jobId: string): Promise<void> {
    const job = await this.getJob(userId, jobId);

    const assetIds = [job.personAssetId, job.garmentAssetId, job.resultAssetId].filter(
      (id): id is string => id !== null,
    );
    // Retries share input assets; only delete blobs when no other job references them.
    const shared = new Set<string>();
    for (const assetId of assetIds) {
      const stillReferenced = await this.stillReferenced(assetId, jobId);
      if (!stillReferenced) shared.add(assetId);
    }

    await this.deps.jobRepository.delete(jobId);

    for (const assetId of shared) {
      await this.purgeAsset(assetId);
    }
  }

  async getQuota(userId: string): Promise<TryOnQuotaPublic> {
    const since = utcStartOfToday();
    const usedToday = await this.deps.jobRepository.countByUserSince(userId, since);
    return {
      usedToday,
      limitPerDay: this.deps.env.TRY_ON_QUOTA_PER_DAY,
      resetsAt: utcMidnightTomorrow().toISOString(),
    };
  }

  /** Marks PENDING/RUNNING jobs past the timeout window as TIMED_OUT. */
  async reapStaleJobs(): Promise<number> {
    const cutoff = new Date(Date.now() - this.deps.env.TRY_ON_TIMEOUT_MS);
    const stale = await this.deps.jobRepository.listStaleActive(cutoff, 50);
    let reaped = 0;
    for (const job of stale) {
      const updated = await this.deps.jobRepository.updateStatus(job.id, ['PENDING', 'RUNNING'], {
        status: 'TIMED_OUT',
        failureReason: 'PROVIDER_TIMEOUT',
        failureMessage: 'Generation timed out',
        completedAt: new Date(),
      });
      if (updated) {
        reaped += 1;
        this.deps.logger.warn({ jobId: job.id }, 'tryon.job.reaped');
      }
    }
    return reaped;
  }

  /**
   * Garbage-collects orphaned storage: stale PENDING_UPLOAD rows (uploads that
   * never produced a job) and blobs of soft-deleted assets past retention.
   */
  async gcAssets(): Promise<number> {
    const now = Date.now();
    const stalePendingCutoff = new Date(now - 60 * 60 * 1000); // 1h
    const deletedCutoff = new Date(
      now - this.deps.env.TRY_ON_INPUT_RETENTION_DAYS * 24 * 60 * 60 * 1000,
    );

    let collected = 0;
    const stalePending = await this.deps.assetRepository.listStalePending(stalePendingCutoff, 50);
    for (const asset of stalePending) {
      await this.safeDeleteAsset(asset.id);
      collected += 1;
    }

    const oldDeleted = await this.deps.assetRepository.listDeleted(deletedCutoff, 50);
    for (const asset of oldDeleted) {
      try {
        await this.deps.objectStore.delete(asset.storageKey);
      } catch (error) {
        this.deps.logger.warn({ err: error, assetId: asset.id }, 'tryon.asset.gc_delete_failed');
      }
      collected += 1;
    }

    if (collected > 0) {
      this.deps.logger.info({ collected }, 'tryon.gc.completed');
    }
    return collected;
  }

  /**
   * Deletes every try-on job and asset row + blob for a user. Called before the
   * User row is deleted so FK RESTRICT on person/garment assets cannot fail.
   */
  async purgeUserAssets(userId: string): Promise<void> {
    const jobs = await this.deps.jobRepository.listByUser(userId, { skip: 0, take: 1000 });
    for (const job of jobs) {
      await this.safeDeleteJobRow(job.id);
    }

    const assets = await this.deps.assetRepository.listAllByUser(userId, 2000);
    for (const asset of assets) {
      try {
        await this.deps.objectStore.delete(asset.storageKey);
      } catch (error) {
        this.deps.logger.warn({ err: error, assetId: asset.id }, 'tryon.user.purge_blob_failed');
      }
      await this.safeMarkAssetDeleted(asset.id);
    }
  }

  private async safeDeleteJobRow(jobId: string): Promise<void> {
    try {
      await this.deps.jobRepository.delete(jobId);
    } catch (error) {
      this.deps.logger.warn({ err: error, jobId }, 'tryon.user.purge_job_failed');
    }
  }

  private async safeMarkAssetDeleted(assetId: string): Promise<void> {
    try {
      await this.deps.assetRepository.markDeleted(assetId);
    } catch (error) {
      this.deps.logger.warn({ err: error, assetId }, 'tryon.user.purge_asset_failed');
    }
  }

  /** Called by the poller when the AI service reports a terminal state. */
  async applyProviderSuccess(
    jobId: string,
    result: { image: Buffer; mimeType: string; provider: string; durationMs: number | null },
  ): Promise<TryOnJob | null> {
    const job = await this.deps.jobRepository.findById(jobId);
    if (!job || !['PENDING', 'RUNNING'].includes(job.status)) {
      return null;
    }

    const probe = validateImageBuffer(result.image, { minDimension: 256, minBytes: 128 });
    const asset = await this.storeBuffer(
      job.userId,
      result.image,
      probe.mimeType,
      probe.widthPx,
      probe.heightPx,
      'TRY_ON_RESULT',
    );

    const updated = await this.deps.jobRepository.updateStatus(jobId, ['PENDING', 'RUNNING'], {
      status: 'SUCCEEDED',
      resultAssetId: asset.id,
      provider: result.provider,
      durationMs: result.durationMs,
      failureReason: null,
      failureMessage: null,
      completedAt: new Date(),
    });
    if (!updated) await this.safeDeleteAsset(asset.id);
    return updated;
  }

  async applyProviderFailure(
    jobId: string,
    failure: { reason: TryOnJob['failureReason']; message: string; provider?: string },
  ): Promise<TryOnJob | null> {
    return this.deps.jobRepository.updateStatus(jobId, ['PENDING', 'RUNNING'], {
      status: 'FAILED',
      failureReason: failure.reason ?? 'PROVIDER_ERROR',
      failureMessage: failure.message,
      ...(failure.provider ? { provider: failure.provider } : {}),
      completedAt: new Date(),
    });
  }

  async markRunning(jobId: string, provider: string): Promise<void> {
    await this.deps.jobRepository.updateStatus(jobId, ['PENDING'], {
      status: 'RUNNING',
      startedAt: new Date(),
      provider,
    });
  }

  private async storeUpload(userId: string, buffer: Buffer, kind: Asset['kind']): Promise<Asset> {
    let probe;
    try {
      probe = validateImageBuffer(buffer);
    } catch (error) {
      if (error instanceof ImageValidationError) {
        throw new ValidationError(error.message);
      }
      throw error;
    }
    return this.storeBuffer(userId, buffer, probe.mimeType, probe.widthPx, probe.heightPx, kind);
  }

  private async storeBuffer(
    userId: string,
    buffer: Buffer,
    mimeType: string,
    widthPx: number | null,
    heightPx: number | null,
    kind: Asset['kind'],
  ): Promise<Asset> {
    const asset = await this.deps.assetRepository.create({
      userId,
      kind,
      status: 'PENDING_UPLOAD',
      storageKey: `pending/${randomUUID()}`,
      mimeType,
      byteSize: buffer.length,
      widthPx,
      heightPx,
      checksumSha256: createHash('sha256').update(buffer).digest('hex'),
    });

    const ext = extensionForMime(mimeType as 'image/jpeg' | 'image/png' | 'image/webp');
    const storageKey = `try-on/${userId}/${asset.id}.${ext}`;
    await this.deps.objectStore.put({ key: storageKey, body: buffer, contentType: mimeType });

    return this.deps.assetRepository.updateStorageKey(asset.id, storageKey);
  }

  private async assertQuota(userId: string): Promise<void> {
    const quota = await this.getQuota(userId);
    if (quota.usedToday >= quota.limitPerDay) {
      throw new QuotaExceededError(
        `Daily try-on limit of ${quota.limitPerDay} reached. Resets at ${quota.resetsAt}`,
      );
    }
  }

  private async stillReferenced(assetId: string, excludeJobId: string): Promise<boolean> {
    const asset = await this.deps.assetRepository.findById(assetId);
    if (!asset) return false;
    if (asset.kind === 'TRY_ON_RESULT') return false;
    // Inputs may be shared with retries; keep the blob if any sibling job exists.
    const jobs = await this.deps.jobRepository.listByUser(asset.userId, {
      skip: 0,
      take: 100,
    });
    return jobs.some(
      (job) =>
        job.id !== excludeJobId &&
        (job.personAssetId === assetId || job.garmentAssetId === assetId),
    );
  }

  private async purgeAsset(assetId: string): Promise<void> {
    const asset = await this.deps.assetRepository.findById(assetId);
    if (!asset) return;
    try {
      await this.deps.objectStore.delete(asset.storageKey);
    } catch (error) {
      this.deps.logger.warn({ err: error, assetId }, 'tryon.asset.delete_failed');
    }
    await this.deps.assetRepository.markDeleted(assetId);
  }

  private async safeDeleteAsset(assetId: string): Promise<void> {
    try {
      await this.purgeAsset(assetId);
    } catch (error) {
      this.deps.logger.warn({ err: error, assetId }, 'tryon.asset.cleanup_failed');
    }
  }
}
