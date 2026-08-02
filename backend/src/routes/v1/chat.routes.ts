import { Router } from 'express';

import type { Container } from '../../config/container.js';
import { createChatController, createRecommendationController } from '../../controllers/index.js';
import { authenticate, chatLimiter, validate } from '../../middleware/index.js';
import {
  createSessionSchema,
  listMessagesSchema,
  paginationQuerySchema,
  sendMessageSchema,
  sessionParamsSchema,
  updateSessionSchema,
} from '../../validators/index.js';

export function createChatRoutes(c: Container): Router {
  const router = Router();
  const controller = createChatController(c);
  const recommendationController = createRecommendationController(c);
  const auth = authenticate(c.tokenService);

  router.post('/sessions', auth, validate(createSessionSchema), controller.createSession);
  router.get(
    '/sessions',
    auth,
    validate({ query: paginationQuerySchema }),
    controller.listSessions,
  );

  router.get('/sessions/:sessionId', auth, validate(sessionParamsSchema), controller.getSession);
  router.patch(
    '/sessions/:sessionId',
    auth,
    validate(updateSessionSchema),
    controller.updateSession,
  );
  router.post(
    '/sessions/:sessionId/archive',
    auth,
    validate(sessionParamsSchema),
    controller.archiveSession,
  );
  router.delete(
    '/sessions/:sessionId',
    auth,
    validate(sessionParamsSchema),
    controller.deleteSession,
  );

  router.post(
    '/sessions/:sessionId/messages',
    auth,
    chatLimiter,
    validate(sendMessageSchema),
    controller.sendMessage,
  );
  router.get(
    '/sessions/:sessionId/messages',
    auth,
    validate(listMessagesSchema),
    controller.listMessages,
  );
  router.get(
    '/sessions/:sessionId/recommendations',
    auth,
    validate(listMessagesSchema),
    recommendationController.listSessionRecommendations,
  );

  return router;
}
