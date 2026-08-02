import type { ChatMessage, Prisma, PrismaClient } from '@prisma/client';

import type { IChatMessageRepository } from '../interfaces/repository.interface.js';

export class ChatMessageRepository implements IChatMessageRepository {
  constructor(private readonly prisma: PrismaClient) {}

  create(data: Prisma.ChatMessageUncheckedCreateInput): Promise<ChatMessage> {
    return this.prisma.chatMessage.create({ data });
  }

  findByClientMessageId(sessionId: string, clientMessageId: string): Promise<ChatMessage | null> {
    return this.prisma.chatMessage.findUnique({
      where: { sessionId_clientMessageId: { sessionId, clientMessageId } },
    });
  }

  findFirstAssistantAfter(sessionId: string, after: Date): Promise<ChatMessage | null> {
    return this.prisma.chatMessage.findFirst({
      where: { sessionId, role: 'ASSISTANT', createdAt: { gt: after } },
      orderBy: { createdAt: 'asc' },
    });
  }

  listBySession(
    sessionId: string,
    options: { skip: number; take: number },
  ): Promise<ChatMessage[]> {
    return this.prisma.chatMessage.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'asc' },
      skip: options.skip,
      take: options.take,
    });
  }

  async listRecentForContext(sessionId: string, limit: number): Promise<ChatMessage[]> {
    const messages = await this.prisma.chatMessage.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    // Reversed to preserve chronological order for the AI prompt.
    return messages.reverse();
  }

  countBySession(sessionId: string): Promise<number> {
    return this.prisma.chatMessage.count({ where: { sessionId } });
  }
}
