import { Router } from 'express';
import { z } from 'zod';

import type { Container } from '../../config/container.js';
import { authenticate } from '../../middleware/authenticate.js';
import { ForbiddenError, ValidationError } from '../../utils/api-error.js';

const input = z
  .object({ consent: z.literal(true), seconds: z.number().int().min(10).max(120) })
  .strict();

export function createLiveExperimentRoutes(c: Container) {
  const router = Router();
  router.use(authenticate(c.tokenService));
  router.get('/', (req, res) => {
    res
      .set('Cache-Control', 'no-store')
      .json({ success: true, data: c.decartTrials.config(req.user!.id, req.get('Origin')) });
  });
  router.post('/tickets', (req, res, next) => {
    const parsed = input.safeParse(req.body);
    if (!parsed.success) {
      next(new ValidationError('Explicit consent and a valid session duration are required'));
      return;
    }
    const ticket = c.decartTrials.issue(req.user!.id, req.get('Origin') ?? '', parsed.data.seconds);
    if (!ticket) {
      next(
        new ForbiddenError(
          'This experiment is disabled or the requested duration exceeds its limit',
        ),
      );
      return;
    }
    res.set('Cache-Control', 'no-store').status(201).json({ success: true, data: ticket });
  });
  return router;
}
