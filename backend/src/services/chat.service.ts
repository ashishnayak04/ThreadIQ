import { type RecommendationType } from '@prisma/client';

import { CHAT_CONTEXT_MESSAGE_LIMIT } from '../constants/index.js';
import type { Logger } from '../config/logger.js';
import { toAiStyleProfile } from '../helpers/style-profile.mapper.js';
import type { IAiClient } from '../interfaces/service.interface.js';
import type {
  IChatMessageRepository,
  IChatSessionRepository,
  IRecommendationRepository,
  IStyleProfileRepository,
} from '../interfaces/repository.interface.js';
import { BadRequestError, NotFoundError } from '../utils/api-error.js';
import type { Pagination } from '../utils/pagination.js';

interface ChatServiceDeps {
  chatSessionRepository: IChatSessionRepository;
  chatMessageRepository: IChatMessageRepository;
  styleProfileRepository: IStyleProfileRepository;
  recommendationRepository: IRecommendationRepository;
  aiClient: IAiClient;
  logger: Logger;
}

export class ChatService {
  constructor(private readonly deps: ChatServiceDeps) {}

  async createSession(userId: string, title?: string) {
    return this.deps.chatSessionRepository.create({
      userId,
      ...(title?.trim() ? { title: title.trim() } : {}),
    });
  }

  async listSessions(userId: string, pagination: Pagination) {
    const [items, total] = await Promise.all([
      this.deps.chatSessionRepository.listByUser(userId, {
        skip: pagination.skip,
        take: pagination.take,
      }),
      this.deps.chatSessionRepository.countByUser(userId),
    ]);
    return { items, total };
  }

  async getSession(userId: string, sessionId: string) {
    const session = await this.deps.chatSessionRepository.findByUserIdAndId(userId, sessionId);
    if (!session) {
      throw new NotFoundError('Chat session not found');
    }

    const [messages, totalMessages] = await Promise.all([
      this.deps.chatMessageRepository.listBySession(sessionId, { skip: 0, take: 100 }),
      this.deps.chatMessageRepository.countBySession(sessionId),
    ]);

    return { session, messages, totalMessages };
  }

  async updateSession(userId: string, sessionId: string, title: string) {
    const session = await this.deps.chatSessionRepository.findByUserIdAndId(userId, sessionId);
    if (!session) {
      throw new NotFoundError('Chat session not found');
    }
    return this.deps.chatSessionRepository.update(sessionId, { title });
  }

  async archiveSession(userId: string, sessionId: string) {
    const session = await this.deps.chatSessionRepository.findByUserIdAndId(userId, sessionId);
    if (!session) {
      throw new NotFoundError('Chat session not found');
    }
    return this.deps.chatSessionRepository.update(sessionId, { status: 'ARCHIVED' });
  }

  async deleteSession(userId: string, sessionId: string): Promise<void> {
    const session = await this.deps.chatSessionRepository.findByUserIdAndId(userId, sessionId);
    if (!session) {
      throw new NotFoundError('Chat session not found');
    }
    await this.deps.chatSessionRepository.delete(sessionId);
  }

  /**
   * Core AI conversation flow:
   *  1. persist the user message (idempotent via clientMessageId)
   *  2. assemble context: style profile + recent conversation history
   *  3. call the AI service
   *  4. persist the assistant message and a structured Recommendation
   *
   * The AI call intentionally happens outside a DB transaction: if the AI
   * service fails, the user message stays for retry (via clientMessageId).
   * This is the seam where BullMQ will later move the AI call to a queue.
   */
  async sendMessage(
    userId: string,
    sessionId: string,
    input: { content: string; clientMessageId?: string },
  ) {
    const session = await this.deps.chatSessionRepository.findByUserIdAndId(userId, sessionId);
    if (!session) {
      throw new NotFoundError('Chat session not found');
    }
    if (session.status !== 'ACTIVE') {
      throw new BadRequestError('This conversation has been archived');
    }

    let userMessage =
      input.clientMessageId !== undefined
        ? await this.deps.chatMessageRepository.findByClientMessageId(
            sessionId,
            input.clientMessageId,
          )
        : null;

    if (userMessage) {
      // Idempotent replay: if an assistant reply already exists, return it.
      const followUp = await this.deps.chatMessageRepository.findFirstAssistantAfter(
        sessionId,
        userMessage.createdAt,
      );
      if (followUp) {
        const recommendation = await this.deps.recommendationRepository.findByMessageId(
          followUp.id,
        );
        return { replayed: true, userMessage, assistantMessage: followUp, recommendation };
      }
      // Previous attempt failed after persisting the user message; retry generation.
      this.deps.logger.warn(
        { sessionId, clientMessageId: input.clientMessageId },
        'chat.replay_without_reply',
      );
    } else {
      userMessage = await this.deps.chatMessageRepository.create({
        sessionId,
        role: 'USER',
        content: input.content,
        ...(input.clientMessageId !== undefined ? { clientMessageId: input.clientMessageId } : {}),
      });
    }

    const aiResponse = await this.generateReply(userId, session, input.content, sessionId);

    const assistantMessage = await this.deps.chatMessageRepository.create({
      sessionId,
      role: 'ASSISTANT',
      content: aiResponse.content,
      ...(aiResponse.meta ? { meta: aiResponse.meta } : {}),
    });

    const recommendation = await this.deps.recommendationRepository.create({
      userId,
      sessionId,
      messageId: assistantMessage.id,
      type: aiResponse.structured ? this.mapType(aiResponse.structured.type) : 'OUTFIT',
      title: aiResponse.structured?.title ?? 'Style recommendation',
      description: aiResponse.structured?.summary ?? undefined,
      occasion: aiResponse.structured?.occasion ?? undefined,
      budgetEstimate: aiResponse.structured?.budgetEstimate ?? undefined,
      outfitItems: aiResponse.structured ? aiResponse.structured.outfitItems : undefined,
      content: aiResponse.content,
      meta: aiResponse.meta ?? undefined,
    });

    await this.deps.chatSessionRepository.touchLastMessageAt(sessionId, new Date());

    return { replayed: false, userMessage, assistantMessage, recommendation };
  }

  private async generateReply(
    userId: string,
    session: { id: string; title: string },
    message: string,
    sessionId: string,
  ) {
    const [styleProfile, recentMessages] = await Promise.all([
      this.deps.styleProfileRepository.findByUserId(userId),
      this.deps.chatMessageRepository.listRecentForContext(sessionId, CHAT_CONTEXT_MESSAGE_LIMIT),
    ]);

    return this.deps.aiClient.generateRecommendation({
      message,
      context: {
        sessionId: session.id,
        sessionTitle: session.title,
        styleProfile: styleProfile ? toAiStyleProfile(styleProfile) : null,
        recentMessages: recentMessages
          .filter((msg) => msg.role !== 'SYSTEM')
          .map((msg) => ({
            role: msg.role === 'USER' ? 'user' : 'assistant',
            content: msg.content,
          })),
      },
    });
  }

  private mapType(type: string): RecommendationType {
    const allowed: RecommendationType[] = ['OUTFIT', 'LOOK', 'SHOPPING', 'TIP'];
    const normalized = type.toUpperCase() as RecommendationType;
    return allowed.includes(normalized) ? normalized : 'OUTFIT';
  }
}
