import { Router } from 'express';

import type { Container } from '../../config/container.js';
import { createDashboardController } from '../../controllers/index.js';
import { authenticate } from '../../middleware/index.js';

export function createDashboardRoutes(c: Container): Router {
  const router = Router();
  const controller = createDashboardController(c);

  router.get('/summary', authenticate(c.tokenService), controller.getSummary);

  return router;
}
