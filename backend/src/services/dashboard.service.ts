import type {
  IRecommendationRepository,
  ISavedLookRepository,
} from '../interfaces/repository.interface.js';
import type { DashboardSummary, IDashboardService } from '../interfaces/service.interface.js';
import type { IChatSessionRepository } from '../interfaces/repository.interface.js';

interface DashboardServiceDeps {
  chatSessionRepository: IChatSessionRepository;
  recommendationRepository: IRecommendationRepository;
  savedLookRepository: ISavedLookRepository;
}

const RECENT_LIMIT = 5;

export class DashboardService implements IDashboardService {
  constructor(private readonly deps: DashboardServiceDeps) {}

  async getSummary(userId: string): Promise<DashboardSummary> {
    const [
      recentSessions,
      recentRecommendations,
      recentSavedLooks,
      sessions,
      recommendations,
      savedLooks,
    ] = await Promise.all([
      this.deps.chatSessionRepository.listRecentByUser(userId, RECENT_LIMIT),
      this.deps.recommendationRepository.listRecentByUser(userId, RECENT_LIMIT),
      this.deps.savedLookRepository.listRecentByUser(userId, RECENT_LIMIT),
      this.deps.chatSessionRepository.countByUser(userId),
      this.deps.recommendationRepository.countByUser(userId),
      this.deps.savedLookRepository.countByUser(userId),
    ]);

    return {
      stats: { sessions, recommendations, savedLooks },
      recentSessions,
      recentRecommendations,
      recentSavedLooks,
    };
  }
}
