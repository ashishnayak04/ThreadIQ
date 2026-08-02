import { Router } from 'express';

import type { Container } from '../../config/container.js';
import { createSavedLookController } from '../../controllers/index.js';
import { authenticate, validate } from '../../middleware/index.js';
import {
  createSavedLookSchema,
  paginationQuerySchema,
  savedLookIdParamsSchema,
} from '../../validators/index.js';

export function createSavedLookRoutes(c: Container): Router {
  const router = Router();
  const controller = createSavedLookController(c);
  const auth = authenticate(c.tokenService);

  router.post(
    '/from-recommendation/:recommendationId',
    auth,
    validate(createSavedLookSchema),
    controller.createSavedLook,
  );
  router.get('/', auth, validate({ query: paginationQuerySchema }), controller.listSavedLooks);
  router.get('/:savedLookId', auth, validate(savedLookIdParamsSchema), controller.getSavedLook);
  router.delete(
    '/:savedLookId',
    auth,
    validate(savedLookIdParamsSchema),
    controller.deleteSavedLook,
  );

  return router;
}
