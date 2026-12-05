import type { PrismaClient } from '@prisma/client';
import type { Logger } from 'pino';

import { AiClient } from '../ai/client.js';
import type { IAiClient } from '../interfaces/service.interface.js';
import { DecartTrials } from '../live-experiment/decart.js';
import {
  AssetRepository,
  ChatMessageRepository,
  ChatSessionRepository,
  RecommendationRepository,
  RefreshTokenRepository,
  SavedLookRepository,
  StyleProfileRepository,
  TryOnJobRepository,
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
  TryOnService,
  UserService,
} from '../services/index.js';
import { LocalObjectStore, type IObjectStore } from '../storage/index.js';
import { TryOnClient } from '../try-on/client.js';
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
  objectStore: IObjectStore;
  assetRepository: AssetRepository;
  tryOnJobRepository: TryOnJobRepository;
  tryOnService: TryOnService;
  tryOnClient: TryOnClient;
  decartTrials: DecartTrials;
}

export interface ContainerOverrides {
  prisma?: PrismaClient;
  aiClient?: IAiClient;
  objectStore?: IObjectStore;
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
  const assetRepository = new AssetRepository(db);
  const tryOnJobRepository = new TryOnJobRepository(db);

  // Services
  const tokenService = new TokenService(refreshTokenRepository);
  const authService = new AuthService({ userRepository, tokenService });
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

  const objectStore =
    overrides.objectStore ??
    new LocalObjectStore({
      rootDir: env.OBJECT_STORE_DIR,
      publicBaseUrl: `http://localhost:${env.PORT}`,
      contentPath: '/api/v1/try-on/assets/content',
      signingSecret: env.JWT_ACCESS_SECRET,
    });

  const tryOnClient = new TryOnClient(
    {
      baseUrl: env.TRY_ON_SERVICE_URL,
      apiKey: env.AI_API_KEY,
      timeoutMs: env.TRY_ON_TIMEOUT_MS,
      pollInitialMs: env.TRY_ON_POLL_INITIAL_MS,
      pollMaxMs: env.TRY_ON_POLL_MAX_MS,
    },
    logger,
  );

  const tryOnService = new TryOnService({
    chatSessionRepository,
    recommendationRepository,
    jobRepository: tryOnJobRepository,
    assetRepository,
    objectStore,
    env,
    logger,
    dispatcher: tryOnClient,
  });

  const userService = new UserService({
    userRepository,
    styleProfileRepository,
    refreshTokenRepository,
    tryOnService,
  });

  tryOnClient.attachHandlers({
    async getDispatchPayload(jobId) {
      const job = await tryOnJobRepository.findById(jobId);
      if (!job || job.status !== 'PENDING') return null;
      const personAsset = await assetRepository.findById(job.personAssetId);
      const garmentAsset = await assetRepository.findById(job.garmentAssetId);
      if (!personAsset || !garmentAsset || personAsset.storageKey.startsWith('pending/')) {
        return null;
      }
      const personUrl = await objectStore.signReadUrl(
        personAsset.storageKey,
        env.SIGNED_URL_TTL_SECONDS,
      );
      const garmentUrl = await objectStore.signReadUrl(
        garmentAsset.storageKey,
        env.SIGNED_URL_TTL_SECONDS,
      );
      return {
        personUrl: personUrl.url,
        garmentUrl: garmentUrl.url,
        category: job.garmentCategory,
      };
    },
    async markRunning(jobId, provider) {
      await tryOnService.markRunning(jobId, provider);
    },
    async applySuccess(jobId, result) {
      await tryOnService.applyProviderSuccess(jobId, result);
    },
    async applyFailure(jobId, failure) {
      await tryOnService.applyProviderFailure(jobId, failure);
    },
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
    objectStore,
    assetRepository,
    tryOnJobRepository,
    tryOnService,
    tryOnClient,
    decartTrials: new DecartTrials(env, db),
  };
}
