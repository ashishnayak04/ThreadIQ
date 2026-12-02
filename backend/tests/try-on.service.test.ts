import { Readable } from 'node:stream';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Asset, TryOnJob } from '@prisma/client';

import type { Env } from '../src/config/env.js';
import type { Logger } from '../src/config/logger.js';
import type {
  IAssetRepository,
  ITryOnJobRepository,
} from '../src/repositories/try-on.repository.js';
import type { ITryOnDispatcher } from '../src/services/try-on.service.js';
import { TryOnService } from '../src/services/try-on.service.js';
import type { IObjectStore } from '../src/storage/object-store.js';
import { QuotaExceededError, ValidationError } from '../src/utils/api-error.js';

function pngBuffer(width = 800, height = 1000): Buffer {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(13);
  const type = Buffer.from('IHDR', 'ascii');
  const data = Buffer.alloc(13);
  data.writeUInt32BE(width, 0);
  data.writeUInt32BE(height, 4);
  data[8] = 8;
  data[9] = 2;
  return Buffer.concat([signature, length, type, data, Buffer.alloc(1024)]);
}

type JobRow = TryOnJob & { clientRequestId: string };
type AssetRow = Asset;

function createHarness(overrides: { env?: Partial<Env> } = {}) {
  const jobs = new Map<string, JobRow>();
  const assets = new Map<string, AssetRow>();
  let assetSeq = 0;
  let jobSeq = 0;

  const assetRepository = {
    create: vi.fn(async (data: Parameters<IAssetRepository['create']>[0]) => {
      const id = `asset_${++assetSeq}`;
      const row = {
        id,
        deletedAt: null,
        status: 'PENDING_UPLOAD',
        createdAt: new Date(),
        widthPx: null,
        heightPx: null,
        checksumSha256: null,
        ...data,
      } as unknown as AssetRow;
      assets.set(id, row);
      return row;
    }),
    findById: vi.fn(async (id: string) => assets.get(id) ?? null),
    findByUserIdAndId: vi.fn(async (userId: string, id: string) => {
      const row = assets.get(id);
      return row && row.userId === userId ? row : null;
    }),
    findByStorageKey: vi.fn(async () => null),
    listByUserAndKind: vi.fn(async () => []),
    updateStorageKey: vi.fn(async (id: string, storageKey: string) => {
      const row = assets.get(id)!;
      Object.assign(row, { storageKey, status: 'READY' });
      return row;
    }),
    markDeleted: vi.fn(async (id: string) => {
      const row = assets.get(id)!;
      Object.assign(row, { status: 'DELETED', deletedAt: new Date() });
      return row;
    }),
    listStalePending: vi.fn(async () => []),
    listDeleted: vi.fn(async () => []),
  };

  const jobRepository = {
    create: vi.fn(async (data: Parameters<ITryOnJobRepository['create']>[0]) => {
      const id = `job_${++jobSeq}`;
      const row = {
        id,
        createdAt: new Date(),
        startedAt: null,
        completedAt: null,
        updatedAt: new Date(),
        resultAssetId: null,
        failureReason: null,
        failureMessage: null,
        provider: null,
        providerRef: null,
        durationMs: null,
        attemptCount: 0,
        retriedFromJobId: null,
        sessionId: null,
        recommendationId: null,
        requestId: null,
        idempotencyKey: null,
        garmentLabel: null,
        ...data,
      } as unknown as JobRow;
      jobs.set(id, row);
      return row;
    }),
    findById: vi.fn(async (id: string) => jobs.get(id) ?? null),
    findByUserIdAndId: vi.fn(async (userId: string, id: string) => {
      const row = jobs.get(id);
      return row && row.userId === userId ? row : null;
    }),
    findByUserAndClientRequestId: vi.fn(async (userId: string, clientRequestId: string) => {
      for (const row of jobs.values()) {
        if (row.userId === userId && row.clientRequestId === clientRequestId) return row;
      }
      return null;
    }),
    listByUser: vi.fn(async () => [...jobs.values()]),
    countByUser: vi.fn(async () => jobs.size),
    countByUserSince: vi.fn(
      async (_userId: string, since: Date) =>
        [...jobs.values()].filter((job) => job.createdAt >= since).length,
    ),
    update: vi.fn(),
    updateStatus: vi.fn(
      async (id: string, expected: TryOnJob['status'][], data: Record<string, unknown>) => {
        const row = jobs.get(id);
        if (!row || !expected.includes(row.status)) return null;
        Object.assign(row, data);
        return row;
      },
    ),
    delete: vi.fn(async (id: string) => {
      const row = jobs.get(id)!;
      jobs.delete(id);
      return row;
    }),
    listStaleActive: vi.fn(async () => []),
  };

  const objectStore = {
    put: vi.fn(async () => undefined),
    get: vi.fn(async () => Buffer.alloc(0)),
    getStream: vi.fn(async () => Readable.from([Buffer.alloc(0)])),
    delete: vi.fn(async () => undefined),
    exists: vi.fn(async () => true),
    signReadUrl: vi.fn(async (key: string) => ({
      url: `http://localhost:4000/content?key=${key}&exp=1&token=t`,
      expiresAt: new Date(Date.now() + 60_000),
    })),
    verifyReadToken: vi.fn(() => true),
  } satisfies IObjectStore;

  const env = {
    TRY_ON_ENABLED: true,
    TRY_ON_QUOTA_PER_DAY: 2,
    TRY_ON_TIMEOUT_MS: 1000,
    SIGNED_URL_TTL_SECONDS: 600,
    ...overrides.env,
  } as Env;

  const logger = {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    fatal: vi.fn(),
    trace: vi.fn(),
    child: vi.fn(),
  } as unknown as Logger;

  const dispatcher: ITryOnDispatcher = { dispatch: vi.fn() };

  const service = new TryOnService({
    chatSessionRepository: { findByUserIdAndId: vi.fn(async () => null) },
    recommendationRepository: { findByUserIdAndId: vi.fn(async () => null) },
    jobRepository: jobRepository as unknown as ITryOnJobRepository,
    assetRepository: assetRepository as unknown as IAssetRepository,
    objectStore,
    env,
    logger,
    dispatcher,
  });

  return { service, jobs, assets, dispatcher };
}

function validUpload() {
  return { buffer: pngBuffer(), mimetype: 'image/png' };
}

describe('TryOnService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates a job, stores assets, and dispatches', async () => {
    const { service, dispatcher } = createHarness();
    const result = await service.createJob('user_1', {
      personImage: validUpload(),
      garmentImage: validUpload(),
      category: 'TOP',
      garmentLabel: 'Linen shirt',
      clientRequestId: '11111111-1111-4111-8111-111111111111',
    });

    expect(result.replayed).toBe(false);
    expect(result.job.status).toBe('PENDING');
    expect(result.job.garmentCategory).toBe('TOP');
    expect(dispatcher.dispatch).toHaveBeenCalledWith(result.job.id);
  });

  it('replays idempotently for the same clientRequestId', async () => {
    const { service, dispatcher } = createHarness();
    const clientRequestId = '22222222-2222-4222-8222-222222222222';
    const first = await service.createJob('user_1', {
      personImage: validUpload(),
      garmentImage: validUpload(),
      clientRequestId,
    });
    const second = await service.createJob('user_1', {
      personImage: validUpload(),
      garmentImage: validUpload(),
      clientRequestId,
    });

    expect(second.replayed).toBe(true);
    expect(second.job.id).toBe(first.job.id);
    expect(dispatcher.dispatch).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid image buffers', async () => {
    const { service } = createHarness();
    await expect(
      service.createJob('user_1', {
        personImage: { buffer: Buffer.from('nope-nope-nope-nope') },
        garmentImage: validUpload(),
        clientRequestId: '33333333-3333-4333-8333-333333333333',
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('enforces the daily quota', async () => {
    const { service } = createHarness({ env: { TRY_ON_QUOTA_PER_DAY: 1 } });
    await service.createJob('user_1', {
      personImage: validUpload(),
      garmentImage: validUpload(),
      clientRequestId: '44444444-4444-4444-8444-444444444444',
    });
    await expect(
      service.createJob('user_1', {
        personImage: validUpload(),
        garmentImage: validUpload(),
        clientRequestId: '55555555-5555-4555-8555-555555555555',
      }),
    ).rejects.toBeInstanceOf(QuotaExceededError);
  });

  it.each(['sessionId', 'recommendationId'] as const)(
    'rejects unowned %s before storing photos',
    async (field) => {
      const { service, assets, dispatcher } = createHarness();
      await expect(
        service.createJob('user_1', {
          personImage: validUpload(),
          garmentImage: validUpload(),
          clientRequestId: 'unowned-reference',
          [field]: 'other-user-resource',
        }),
      ).rejects.toMatchObject({ statusCode: 404 });
      expect(assets.size).toBe(0);
      expect(dispatcher.dispatch).not.toHaveBeenCalled();
    },
  );

  it('does not store the person photo when the garment is invalid', async () => {
    const { service, assets, dispatcher } = createHarness();
    await expect(
      service.createJob('user_1', {
        personImage: validUpload(),
        garmentImage: { buffer: Buffer.from('invalid garment') },
        clientRequestId: 'invalid-garment',
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(assets.size).toBe(0);
    expect(dispatcher.dispatch).not.toHaveBeenCalled();
  });

  it('transitions PENDING/RUNNING to SUCCEEDED on provider success', async () => {
    const { service, jobs } = createHarness();
    const created = await service.createJob('user_1', {
      personImage: validUpload(),
      garmentImage: validUpload(),
      clientRequestId: '66666666-6666-4666-8666-666666666666',
    });

    await service.markRunning(created.job.id, 'fake');
    const updated = await service.applyProviderSuccess(created.job.id, {
      image: pngBuffer(),
      mimeType: 'image/png',
      provider: 'fake',
      durationMs: 42,
    });

    expect(updated?.status).toBe('SUCCEEDED');
    expect(jobs.get(created.job.id)?.resultAssetId).toBeTruthy();
  });

  it('only allows retry from terminal states', async () => {
    const { service } = createHarness();
    const created = await service.createJob('user_1', {
      personImage: validUpload(),
      garmentImage: validUpload(),
      clientRequestId: '77777777-7777-4777-8777-777777777777',
    });

    await expect(service.retryJob('user_1', created.job.id)).rejects.toMatchObject({
      statusCode: 409,
    });

    await service.applyProviderFailure(created.job.id, {
      reason: 'PROVIDER_ERROR',
      message: 'boom',
    });
    const retried = await service.retryJob('user_1', created.job.id);
    expect(retried.job.id).not.toBe(created.job.id);
    expect(retried.job.retriedFromJobId).toBe(created.job.id);
  });

  it('does not expose other users jobs', async () => {
    const { service } = createHarness();
    const created = await service.createJob('user_1', {
      personImage: validUpload(),
      garmentImage: validUpload(),
      clientRequestId: '88888888-8888-4888-8888-888888888888',
    });
    await expect(service.getJob('user_2', created.job.id)).rejects.toMatchObject({
      statusCode: 404,
    });
  });
});
