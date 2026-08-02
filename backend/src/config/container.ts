import type { PrismaClient } from '@prisma/client';
import type { Logger } from 'pino';

import { AiClient } from '../ai/client.js';
import type { IAiClient } from '../interfaces/service.interface.js';
import {
  ChatMessageRepository,
  ChatSessionRepository,
  RecommendationRepository,
  RefreshTokenRepository,
  SavedLookRepository,
  StyleProfileRepository,
  UserRepository,
} from '../repositories/index.js';
import {
  AuthService,
  ChatService,
  DashboardService,
  RecommendationService,
  SavedLookService,
  StyleProfileService,
  TokenService,
  UserService,
} from '../services/index.js';
import { env, type Env } from './env.js';
import { logger } from './logger.js';
import { prisma as defaultPrisma } from './prisma.js';

/**
 * Composition root (dependency injection container).
 *
 * Every repository, service and client is instantiated exactly once and wired
 * here. Tests can pass `prisma` (an in-memory/mock client) and `aiClient`
 * (a stub) overrides to build a fully-mocked container without touching the
 * real infrastructure.
 */
export interface Container {
  env: Env;
  logger: Logger;
  prisma: PrismaClient;

  aiClient: IAiClient;
  tokenService: TokenService;
  authService: AuthService;
  userService: UserService;
  styleProfileService: StyleProfileService;
  chatService: ChatService;
  recommendationService: RecommendationService;
  savedLookService: SavedLookService;
  dashboardService: DashboardService;
}

export interface ContainerOverrides {
  prisma?: PrismaClient;
  aiClient?: IAiClient;
}

export function createContainer(overrides: ContainerOverrides = {}): Container {
  const db = overrides.prisma ?? defaultPrisma;
  const aiClient =
    overrides.aiClient ??
    new AiClient(
      {
        baseUrl: env.AI_SERVICE_URL,
        apiKey: env.AI_API_KEY,
        timeoutMs: env.AI_TIMEOUT_MS,
        maxRetries: env.AI_MAX_RETRIES,
        baseBackoffMs: env.AI_RETRY_BASE_BACKOFF_MS,
      },
      logger,
    );

  // Repositories
  const userRepository = new UserRepository(db);
  const refreshTokenRepository = new RefreshTokenRepository(db);
  const styleProfileRepository = new StyleProfileRepository(db);
  const chatSessionRepository = new ChatSessionRepository(db);
  const chatMessageRepository = new ChatMessageRepository(db);
  const recommendationRepository = new RecommendationRepository(db);
  const savedLookRepository = new SavedLookRepository(db);

  // Services
  const tokenService = new TokenService(refreshTokenRepository);
  const authService = new AuthService({ userRepository, tokenService });
  const userService = new UserService({
    userRepository,
    styleProfileRepository,
    refreshTokenRepository,
  });
  const styleProfileService = new StyleProfileService({ styleProfileRepository });
  const recommendationService = new RecommendationService({
    recommendationRepository,
    chatSessionRepository,
  });
  const savedLookService = new SavedLookService({
    savedLookRepository,
    recommendationRepository,
  });
  const chatService = new ChatService({
    chatSessionRepository,
    chatMessageRepository,
    styleProfileRepository,
    recommendationRepository,
    aiClient,
    logger,
  });
  const dashboardService = new DashboardService({
    chatSessionRepository,
    recommendationRepository,
    savedLookRepository,
  });

  return {
    env,
    logger,
    prisma: db,
    aiClient,
    tokenService,
    authService,
    userService,
    styleProfileService,
    chatService,
    recommendationService,
    savedLookService,
    dashboardService,
  };
}
