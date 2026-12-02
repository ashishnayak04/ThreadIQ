import type { Container } from '../config/container.js';
import { paginatedResponse, successResponse } from '../utils/api-response.js';
import { asyncHandler } from '../utils/async-handler.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { getRouteParam } from '../utils/request.js';
import type { TryOnJobStatus } from '@prisma/client';

export function createTryOnController(c: Container) {
  const { tryOnService, savedLookService, objectStore, assetRepository, logger } = c;

  const createJob = asyncHandler(async (req, res) => {
    const fields = req.body as {
      clientRequestId: string;
      category?: 'TOP' | 'BOTTOM' | 'ONE_PIECE' | 'UNKNOWN';
      garmentLabel?: string;
      sessionId?: string;
      recommendationId?: string;
    };

    const files = req.files as Record<string, Express.Multer.File[]> | undefined;
    const personImage = files?.personImage?.[0];
    const garmentImage = files?.garmentImage?.[0];

    const { job, quota, replayed } = await tryOnService.createJob(req.user!.id, {
      personImage: { buffer: personImage?.buffer ?? Buffer.alloc(0) },
      garmentImage: { buffer: garmentImage?.buffer ?? Buffer.alloc(0) },
      category: fields.category,
      garmentLabel: fields.garmentLabel,
      clientRequestId: fields.clientRequestId,
      sessionId: fields.sessionId,
      recommendationId: fields.recommendationId,
      requestId: typeof req.id === 'string' ? req.id : undefined,
    });

    res.status(replayed ? 200 : 201).json(successResponse({ job, quota }));
  });

  const listJobs = asyncHandler(async (req, res) => {
    const pagination = parsePagination(req.query as Record<string, unknown>);
    const status = (req.query as { status?: TryOnJobStatus }).status;
    const { items, total } = await tryOnService.listJobs(req.user!.id, pagination, status);
    res.json(
      paginatedResponse(items, buildPaginationMeta(total, pagination.page, pagination.limit)),
    );
  });

  const getJob = asyncHandler(async (req, res) => {
    const jobId = getRouteParam(req, 'jobId');
    const job = await tryOnService.getJob(req.user!.id, jobId);

    const includeUrls = true;
    const [personAssetUrl, garmentAssetUrl, resultAssetUrl] = includeUrls
      ? await Promise.all([
          tryOnService.getAssetUrl(req.user!.id, job.personAssetId).catch(() => null),
          tryOnService.getAssetUrl(req.user!.id, job.garmentAssetId).catch(() => null),
          job.resultAssetId
            ? tryOnService.getAssetUrl(req.user!.id, job.resultAssetId).catch(() => null)
            : Promise.resolve(null),
        ])
      : [null, null, null];

    res.json(
      successResponse({
        job: await tryOnService.getJobPublic(req.user!.id, jobId),
        personAssetUrl,
        garmentAssetUrl,
        resultAssetUrl,
      }),
    );
  });

  const retryJob = asyncHandler(async (req, res) => {
    const { job, quota } = await tryOnService.retryJob(req.user!.id, getRouteParam(req, 'jobId'));
    res.status(201).json(successResponse({ job, quota }));
  });

  const cancelJob = asyncHandler(async (req, res) => {
    const job = await tryOnService.cancelJob(req.user!.id, getRouteParam(req, 'jobId'));
    res.json(successResponse({ job }));
  });

  const deleteJob = asyncHandler(async (req, res) => {
    await tryOnService.deleteJob(req.user!.id, getRouteParam(req, 'jobId'));
    res.status(204).send();
  });

  const getQuota = asyncHandler(async (req, res) => {
    res.json(successResponse(await tryOnService.getQuota(req.user!.id)));
  });

  const getAssetUrl = asyncHandler(async (req, res) => {
    const url = await tryOnService.getAssetUrl(req.user!.id, getRouteParam(req, 'assetId'));
    res.json(successResponse(url));
  });

  /** Public (token-authenticated) content stream for local object store. */
  const streamAssetContent = asyncHandler(async (req, res) => {
    const { key, exp, token } = req.query as unknown as { key: string; exp: number; token: string };
    if (!objectStore.verifyReadToken(key, token, exp)) {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Invalid or expired link' },
      });
      return;
    }
    const asset = await assetRepository.findByStorageKey(key);
    if (!asset || asset.status === 'DELETED' || asset.deletedAt) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Asset not found' },
      });
      return;
    }
    const stream = await objectStore.getStream(key);
    // Helmet sets X-Content-Type-Options: nosniff — browsers refuse to render
    // <img> unless Content-Type is an actual image MIME type.
    res.setHeader('Content-Type', asset.mimeType);
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Cache-Control', 'private, max-age=300');
    stream.pipe(res);
  });

  const saveResultToLooks = asyncHandler(async (req, res) => {
    const job = await tryOnService.getJob(req.user!.id, getRouteParam(req, 'jobId'));
    if (job.status !== 'SUCCEEDED' || !job.resultAssetId) {
      res.status(409).json({
        success: false,
        error: { code: 'CONFLICT', message: 'Only successful jobs can be saved' },
      });
      return;
    }

    const asset = await assetRepository.findByUserIdAndId(req.user!.id, job.resultAssetId);
    if (!asset || asset.status !== 'READY') {
      res
        .status(404)
        .json({ success: false, error: { code: 'NOT_FOUND', message: 'Result image not found' } });
      return;
    }
    // Save a self-contained snapshot: a ten-minute signed URL is not a durable saved look.
    const image = await objectStore.get(asset.storageKey);
    const savedLook = await savedLookService.createManual(req.user!.id, {
      title: job.garmentLabel ?? 'Virtual try-on',
      description: 'AI-generated virtual try-on result',
      imageUrl: `data:${asset.mimeType};base64,${image.toString('base64')}`,
      note: (req.body as { note?: string } | undefined)?.note,
      meta: { tryOnJobId: job.id },
    });
    logger.info({ jobId: job.id, savedLookId: savedLook.id }, 'tryon.job.saved');
    res.status(201).json(successResponse({ savedLook }));
  });

  return {
    createJob,
    listJobs,
    getJob,
    retryJob,
    cancelJob,
    deleteJob,
    getQuota,
    getAssetUrl,
    streamAssetContent,
    saveResultToLooks,
  };
}

export type TryOnController = ReturnType<typeof createTryOnController>;
