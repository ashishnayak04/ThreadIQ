import { RecommendationType } from '@prisma/client';

import type { AiGenerateResponse } from '../ai/types.js';
import type {
  IChatSessionRepository,
  IRecommendationRepository,
} from '../interfaces/repository.interface.js';
import type { IRecommendationService } from '../interfaces/service.interface.js';
import { NotFoundError } from '../utils/api-error.js';
import type { Pagination } from '../utils/pagination.js';

const AI_TYPE_TO_RECOMMENDATION_TYPE: Record<string, RecommendationType> = {
  OUTFIT: RecommendationType.OUTFIT,
  LOOK: RecommendationType.LOOK,
  SHOPPING: RecommendationType.SHOPPING,
  TIP: RecommendationType.TIP,
};

interface RecommendationServiceDeps {
  recommendationRepository: IRecommendationRepository;
  chatSessionRepository: IChatSessionRepository;
}

export class RecommendationService implements IRecommendationService {
  constructor(private readonly deps: RecommendationServiceDeps) {}

  createFromAi(input: {
    userId: string;
    sessionId: string;
    messageId: string;
    aiResponse: AiGenerateResponse;
  }) {
    const { userId, sessionId, messageId, aiResponse } = input;
    const structured = aiResponse.structured;

    return this.deps.recommendationRepository.create({
      userId,
      sessionId,
      messageId,
      type: structured
        ? (AI_TYPE_TO_RECOMMENDATION_TYPE[structured.type] ?? RecommendationType.OUTFIT)
        : RecommendationType.OUTFIT,
      title: structured?.title ?? 'Style recommendation',
      description: structured?.summary ?? undefined,
      occasion: structured?.occasion ?? undefined,
      budgetEstimate: structured?.budgetEstimate ?? undefined,
      outfitItems: structured ? structured.outfitItems : undefined,
      content: aiResponse.content,
      meta: aiResponse.meta ?? undefined,
    });
  }

  async list(userId: string, pagination: Pagination) {
    const [items, total] = await Promise.all([
      this.deps.recommendationRepository.listByUser(userId, {
        skip: pagination.skip,
        take: pagination.take,
      }),
      this.deps.recommendationRepository.countByUser(userId),
    ]);
    return { items, total };
  }

  async get(userId: string, recommendationId: string) {
    const recommendation = await this.deps.recommendationRepository.findByUserIdAndId(
      userId,
      recommendationId,
    );
    if (!recommendation) {
      throw new NotFoundError('Recommendation not found');
    }
    return recommendation;
  }

  getByMessageId(messageId: string) {
    return this.deps.recommendationRepository.findByMessageId(messageId);
  }

  async listForSession(userId: string, sessionId: string, pagination: Pagination) {
    const session = await this.deps.chatSessionRepository.findByUserIdAndId(userId, sessionId);
    if (!session) {
      throw new NotFoundError('Chat session not found');
    }

    const [items, total] = await Promise.all([
      this.deps.recommendationRepository.listBySession(sessionId, {
        skip: pagination.skip,
        take: pagination.take,
      }),
      this.deps.recommendationRepository.countBySession(sessionId),
    ]);
    return { items, total };
  }
}
