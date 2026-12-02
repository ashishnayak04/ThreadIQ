import type {
  IRecommendationRepository,
  ISavedLookRepository,
} from '../interfaces/repository.interface.js';
import type { ISavedLookService } from '../interfaces/service.interface.js';
import { ConflictError, NotFoundError } from '../utils/api-error.js';
import type { Pagination } from '../utils/pagination.js';

interface SavedLookServiceDeps {
  savedLookRepository: ISavedLookRepository;
  recommendationRepository: IRecommendationRepository;
}

export class SavedLookService implements ISavedLookService {
  constructor(private readonly deps: SavedLookServiceDeps) {}

  async createFromRecommendation(
    userId: string,
    recommendationId: string,
    input: { note?: string },
  ) {
    const recommendation = await this.deps.recommendationRepository.findByUserIdAndId(
      userId,
      recommendationId,
    );
    if (!recommendation) {
      throw new NotFoundError('Recommendation not found');
    }

    const existing = await this.deps.savedLookRepository.findByUserAndRecommendation(
      userId,
      recommendationId,
    );
    if (existing) {
      throw new ConflictError('This look is already saved');
    }

    return this.deps.savedLookRepository.create({
      userId,
      recommendationId,
      source: 'RECOMMENDATION',
      title: recommendation.title,
      description: recommendation.description ?? undefined,
      occasion: recommendation.occasion ?? undefined,
      items: recommendation.outfitItems ?? undefined,
      note: input.note ?? undefined,
    });
  }

  async createManual(
    userId: string,
    input: {
      title: string;
      description?: string;
      imageUrl?: string;
      note?: string;
      meta?: Record<string, unknown>;
    },
  ) {
    return this.deps.savedLookRepository.create({
      userId,
      source: input.meta?.tryOnJobId ? 'TRY_ON' : 'MANUAL',
      title: input.title,
      description: input.description,
      imageUrl: input.imageUrl,
      note: input.note,
      items: input.meta ? JSON.parse(JSON.stringify(input.meta)) : undefined,
      occasion: undefined,
      recommendationId: undefined,
    });
  }

  async list(userId: string, pagination: Pagination) {
    const [items, total] = await Promise.all([
      this.deps.savedLookRepository.listByUser(userId, {
        skip: pagination.skip,
        take: pagination.take,
      }),
      this.deps.savedLookRepository.countByUser(userId),
    ]);
    return { items, total };
  }

  async get(userId: string, savedLookId: string) {
    const look = await this.deps.savedLookRepository.findByUserIdAndId(userId, savedLookId);
    if (!look) {
      throw new NotFoundError('Saved look not found');
    }
    return look;
  }

  async remove(userId: string, savedLookId: string): Promise<void> {
    const look = await this.deps.savedLookRepository.findByUserIdAndId(userId, savedLookId);
    if (!look) {
      throw new NotFoundError('Saved look not found');
    }
    await this.deps.savedLookRepository.delete(savedLookId);
  }
}
