import { Router } from 'express';

import type { Container } from '../config/container.js';
import { successResponse } from '../utils/api-response.js';
import { createApiRouter } from './v1/index.js';

export function createRoutes(_c: Container): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json(
      successResponse({
        status: 'ok',
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
      }),
    );
  });

  router.use('/api/v1', createApiRouter(_c));

  return router;
}
