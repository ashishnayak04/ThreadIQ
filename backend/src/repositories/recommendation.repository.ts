import type { Prisma, PrismaClient, Recommendation } from '@prisma/client';

import type { IRecommendationRepository } from '../interfaces/repository.interface.js';

export class RecommendationRepository implements IRecommendationRepository {
  constructor(private readonly prisma: PrismaClient) {}

  create(data: Prisma.RecommendationUncheckedCreateInput): Promise<Recommendation> {
    return this.prisma.recommendation.create({ data });
  }

  findById(id: string): Promise<Recommendation | null> {
    return this.prisma.recommendation.findUnique({ where: { id } });
  }

  findByUserIdAndId(userId: string, id: string): Promise<Recommendation | null> {
    return this.prisma.recommendation.findFirst({ where: { id, userId } });
  }

  findByMessageId(messageId: string): Promise<Recommendation | null> {
    return this.prisma.recommendation.findUnique({ where: { messageId } });
  }

  listByUser(userId: string, options: { skip: number; take: number }): Promise<Recommendation[]> {
    return this.prisma.recommendation.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      skip: options.skip,
      take: options.take,
    });
  }

  countByUser(userId: string): Promise<number> {
    return this.prisma.recommendation.count({ where: { userId } });
  }

  countBySession(sessionId: string): Promise<number> {
    return this.prisma.recommendation.count({ where: { sessionId } });
  }

  listRecentByUser(userId: string, take: number): Promise<Recommendation[]> {
    return this.prisma.recommendation.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take,
    });
  }

  listBySession(
    sessionId: string,
    options: { skip: number; take: number },
  ): Promise<Recommendation[]> {
    return this.prisma.recommendation.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'desc' },
      skip: options.skip,
      take: options.take,
    });
  }
}
