import type { Prisma, PrismaClient, SavedLook } from '@prisma/client';

import type { ISavedLookRepository } from '../interfaces/repository.interface.js';

export class SavedLookRepository implements ISavedLookRepository {
  constructor(private readonly prisma: PrismaClient) {}

  create(data: Prisma.SavedLookUncheckedCreateInput): Promise<SavedLook> {
    return this.prisma.savedLook.create({ data });
  }

  findById(id: string): Promise<SavedLook | null> {
    return this.prisma.savedLook.findUnique({ where: { id } });
  }

  findByUserIdAndId(userId: string, id: string): Promise<SavedLook | null> {
    return this.prisma.savedLook.findFirst({ where: { id, userId } });
  }

  findByUserAndRecommendation(userId: string, recommendationId: string): Promise<SavedLook | null> {
    return this.prisma.savedLook.findFirst({ where: { userId, recommendationId } });
  }

  listByUser(userId: string, options: { skip: number; take: number }): Promise<SavedLook[]> {
    return this.prisma.savedLook.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      skip: options.skip,
      take: options.take,
    });
  }

  countByUser(userId: string): Promise<number> {
    return this.prisma.savedLook.count({ where: { userId } });
  }

  listRecentByUser(userId: string, take: number): Promise<SavedLook[]> {
    return this.prisma.savedLook.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take,
    });
  }

  delete(id: string): Promise<SavedLook> {
    return this.prisma.savedLook.delete({ where: { id } });
  }
}
