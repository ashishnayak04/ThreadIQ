import type { Prisma, PrismaClient, StyleProfile } from '@prisma/client';

import type { IStyleProfileRepository } from '../interfaces/repository.interface.js';

export class StyleProfileRepository implements IStyleProfileRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findByUserId(userId: string): Promise<StyleProfile | null> {
    return this.prisma.styleProfile.findUnique({ where: { userId } });
  }

  upsert(userId: string, data: Prisma.StyleProfileUncheckedCreateInput): Promise<StyleProfile> {
    const { userId: _userId, ...rest } = data;
    return this.prisma.styleProfile.upsert({
      where: { userId },
      update: rest,
      create: { ...rest, userId },
    });
  }

  delete(userId: string): Promise<StyleProfile> {
    return this.prisma.styleProfile.delete({ where: { userId } });
  }
}
