import { Router } from 'express';

import type { Container } from '../../config/container.js';
import { createRecommendationController } from '../../controllers/index.js';
import { authenticate, validate } from '../../middleware/index.js';
import { listRecommendationsSchema, recommendationParamsSchema } from '../../validators/index.js';

export function createRecommendationRoutes(c: Container): Router {
  const router = Router();
  const controller = createRecommendationController(c);
  const auth = authenticate(c.tokenService);

  router.get('/', auth, validate(listRecommendationsSchema), controller.listRecommendations);
  router.get(
    '/:recommendationId',
    auth,
    validate(recommendationParamsSchema),
    controller.getRecommendation,
  );

  return router;
}
