import { Router } from 'express';

import type { Container } from '../../config/container.js';
import { createUserController } from '../../controllers/index.js';
import { authenticate, validate } from '../../middleware/index.js';
import { changePasswordSchema, updateProfileSchema } from '../../validators/index.js';

export function createUserRoutes(c: Container): Router {
  const router = Router();
  const controller = createUserController(c);
  const auth = authenticate(c.tokenService);

  router.get('/me', auth, controller.getMe);
  router.patch('/me', auth, validate(updateProfileSchema), controller.updateMe);
  router.post(
    '/me/change-password',
    auth,
    validate(changePasswordSchema),
    controller.changePassword,
  );
  router.delete('/me', auth, controller.deleteAccount);

  return router;
}
