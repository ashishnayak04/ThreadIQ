import type { ChatSession, Prisma, PrismaClient } from '@prisma/client';

import type { IChatSessionRepository } from '../interfaces/repository.interface.js';

export class ChatSessionRepository implements IChatSessionRepository {
  constructor(private readonly prisma: PrismaClient) {}

  create(data: Prisma.ChatSessionUncheckedCreateInput): Promise<ChatSession> {
    return this.prisma.chatSession.create({ data });
  }

  findById(id: string): Promise<ChatSession | null> {
    return this.prisma.chatSession.findUnique({ where: { id } });
  }

  findByUserIdAndId(userId: string, id: string): Promise<ChatSession | null> {
    return this.prisma.chatSession.findFirst({ where: { id, userId } });
  }

  listByUser(userId: string, options: { skip: number; take: number }): Promise<ChatSession[]> {
    return this.prisma.chatSession.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      skip: options.skip,
      take: options.take,
    });
  }

  countByUser(userId: string): Promise<number> {
    return this.prisma.chatSession.count({ where: { userId } });
  }

  listRecentByUser(userId: string, take: number): Promise<ChatSession[]> {
    return this.prisma.chatSession.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      take,
    });
  }

  update(id: string, data: Prisma.ChatSessionUncheckedUpdateInput): Promise<ChatSession> {
    return this.prisma.chatSession.update({ where: { id }, data });
  }

  touchLastMessageAt(id: string, at: Date): Promise<ChatSession> {
    return this.prisma.chatSession.update({ where: { id }, data: { lastMessageAt: at } });
  }

  delete(id: string): Promise<ChatSession> {
    return this.prisma.chatSession.delete({ where: { id } });
  }
}
