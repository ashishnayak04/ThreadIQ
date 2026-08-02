import { Router } from 'express';

import type { Container } from '../../config/container.js';
import { createStyleProfileController } from '../../controllers/index.js';
import { authenticate, validate } from '../../middleware/index.js';
import { styleProfileSchema } from '../../validators/index.js';

export function createStyleProfileRoutes(c: Container): Router {
  const router = Router();
  const controller = createStyleProfileController(c);
  const auth = authenticate(c.tokenService);

  router.get('/', auth, controller.getStyleProfile);
  router.put('/', auth, validate(styleProfileSchema), controller.upsertStyleProfile);
  router.delete('/', auth, controller.deleteStyleProfile);

  return router;
}
