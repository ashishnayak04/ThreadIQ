import { z } from 'zod';

import { paginationQuerySchema } from './common.validator.js';

export const garmentCategorySchema = z.enum(['TOP', 'BOTTOM', 'ONE_PIECE', 'UNKNOWN']);

export const tryOnStatusSchema = z.enum([
  'PENDING',
  'RUNNING',
  'SUCCEEDED',
  'FAILED',
  'TIMED_OUT',
  'CANCELED',
]);

export const tryOnJobIdParamsSchema = z.object({
  jobId: z.string().min(1).max(64),
});

export const tryOnAssetIdParamsSchema = z.object({
  assetId: z.string().min(1).max(64),
});

export const tryOnContentQuerySchema = z.object({
  key: z.string().min(1).max(512),
  exp: z.coerce.number().int().positive(),
  token: z.string().min(1).max(512),
});

export const listTryOnJobsSchema = paginationQuerySchema.extend({
  status: tryOnStatusSchema.optional(),
});

export const retryTryOnBodySchema = z.object({}).optional();

/**
 * Multipart fields on POST /try-on/jobs. Files are validated by the image
 * pipeline; this schema validates the non-file fields after multer runs.
 */
export const createTryOnJobFieldsSchema = z.object({
  clientRequestId: z.string().uuid('clientRequestId must be a UUID'),
  category: garmentCategorySchema.default('UNKNOWN'),
  garmentLabel: z.string().trim().max(120).optional(),
  sessionId: z.string().min(1).max(64).optional(),
  recommendationId: z.string().min(1).max(64).optional(),
});

export const createSavedLookFromTryOnSchema = z.object({
  note: z.string().trim().max(1000).optional(),
});
