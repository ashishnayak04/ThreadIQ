import { Router } from 'express';

import type { Container } from '../../config/container.js';
import { successResponse } from '../../utils/api-response.js';
import { createLiveExperimentRoutes } from './live-experiment.routes.js';
import { createAuthRoutes } from './auth.routes.js';
import { createChatRoutes } from './chat.routes.js';
import { createDashboardRoutes } from './dashboard.routes.js';
import { createRecommendationRoutes } from './recommendation.routes.js';
import { createSavedLookRoutes } from './saved-look.routes.js';
import { createStudioRoutes } from './studio.routes.js';
import { createStyleProfileRoutes } from './style-profile.routes.js';
import { createTryOnRoutes } from './try-on.routes.js';
import { createUserRoutes } from './user.routes.js';

/** Versioned API router. All version 1 endpoints live under /api/v1. */
export function createApiRouter(c: Container): Router {
  const router = Router();

  router.get('/features', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(
      successResponse({
        photoTryOn: c.env.TRY_ON_ENABLED,
        garmentUrlImport: c.env.GARMENT_URL_IMPORT_ENABLED,
      }),
    );
  });

  router.use('/auth', createAuthRoutes(c));
  router.use('/users', createUserRoutes(c));
  router.use('/style-profile', createStyleProfileRoutes(c));
  router.use('/chat', createChatRoutes(c));
  router.use('/recommendations', createRecommendationRoutes(c));
  router.use('/saved-looks', createSavedLookRoutes(c));
  router.use('/dashboard', createDashboardRoutes(c));
  router.use('/studio', createStudioRoutes(c));
  router.use('/try-on', createTryOnRoutes(c));
  router.use('/live-experiment', createLiveExperimentRoutes(c));

  return router;
}
