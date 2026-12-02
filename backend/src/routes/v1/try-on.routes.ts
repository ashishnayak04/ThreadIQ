import { Router } from 'express';
import multer from 'multer';

import type { Container } from '../../config/container.js';
import { createTryOnController } from '../../controllers/index.js';
import { authenticate, tryOnLimiter, validate } from '../../middleware/index.js';
import {
  createTryOnJobFieldsSchema,
  listTryOnJobsSchema,
  retryTryOnBodySchema,
  tryOnAssetIdParamsSchema,
  tryOnContentQuerySchema,
  tryOnJobIdParamsSchema,
} from '../../validators/index.js';
import { createSavedLookFromTryOnSchema } from '../../validators/try-on.validator.js';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 2, fields: 10 },
});

export function createTryOnRoutes(c: Container): Router {
  const router = Router();
  const controller = createTryOnController(c);
  const auth = authenticate(c.tokenService);

  // Feature-flagged: 404 when TRY_ON_ENABLED=false.
  router.use((req, res, next) => {
    if (!c.env.TRY_ON_ENABLED) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Route not found' },
      });
      return;
    }
    next();
  });

  router.post(
    '/jobs',
    auth,
    tryOnLimiter,
    upload.fields([
      { name: 'personImage', maxCount: 1 },
      { name: 'garmentImage', maxCount: 1 },
    ]),
    validate({ body: createTryOnJobFieldsSchema }),
    controller.createJob,
  );

  router.get('/jobs', auth, validate({ query: listTryOnJobsSchema }), controller.listJobs);
  router.get('/quota', auth, controller.getQuota);

  // Public (signed-token) content route for the local object store.
  router.get(
    '/assets/content',
    validate({ query: tryOnContentQuerySchema }),
    controller.streamAssetContent,
  );

  router.get(
    '/assets/:assetId/url',
    auth,
    validate({ params: tryOnAssetIdParamsSchema }),
    controller.getAssetUrl,
  );

  router.get('/jobs/:jobId', auth, validate({ params: tryOnJobIdParamsSchema }), controller.getJob);
  router.post(
    '/jobs/:jobId/retry',
    auth,
    validate({ params: tryOnJobIdParamsSchema, body: retryTryOnBodySchema }),
    controller.retryJob,
  );
  router.post(
    '/jobs/:jobId/cancel',
    auth,
    validate({ params: tryOnJobIdParamsSchema }),
    controller.cancelJob,
  );
  router.post(
    '/jobs/:jobId/save',
    auth,
    validate({ params: tryOnJobIdParamsSchema, body: createSavedLookFromTryOnSchema }),
    controller.saveResultToLooks,
  );
  router.delete(
    '/jobs/:jobId',
    auth,
    validate({ params: tryOnJobIdParamsSchema }),
    controller.deleteJob,
  );

  return router;
}
