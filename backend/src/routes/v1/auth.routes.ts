import { Router } from 'express';

import type { Container } from '../../config/container.js';
import { createAuthController } from '../../controllers/index.js';
import { authenticate, authLimiter, validate } from '../../middleware/index.js';
import {
  googleLoginSchema,
  loginSchema,
  refreshTokenSchema,
  registerSchema,
} from '../../validators/index.js';

export function createAuthRoutes(c: Container): Router {
  const router = Router();
  const controller = createAuthController(c);

  router.post('/register', authLimiter, validate(registerSchema), controller.register);
  router.post('/login', authLimiter, validate(loginSchema), controller.login);
  router.post('/google', authLimiter, validate(googleLoginSchema), controller.google);
  router.post('/refresh', authLimiter, validate(refreshTokenSchema), controller.refresh);
  router.post('/logout', authLimiter, controller.logout);
  router.get('/me', authenticate(c.tokenService), controller.me);

  return router;
}
