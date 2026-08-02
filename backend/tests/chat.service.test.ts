import type { ChatMessage, ChatSession, Recommendation } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';

import type { Logger } from '../src/config/logger.js';
import { ChatService } from '../src/services/chat.service.js';
import { BadRequestError, NotFoundError } from '../src/utils/api-error.js';

function makeLogger(): Logger {
  return {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    trace: vi.fn(),
    fatal: vi.fn(),
    child: vi.fn(),
  } as unknown as Logger;
}

function makeSession(overrides: Partial<ChatSession> = {}): ChatSession {
  return {
    id: 'sess_1',
    userId: 'user_1',
    title: 'New Conversation',
    status: 'ACTIVE',
    lastMessageAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

function makeMessage(overrides: Partial<ChatMessage> = {}): ChatMessage {
  return {
    id: 'msg_1',
    sessionId: 'sess_1',
    role: 'USER',
    content: 'hello',
    clientMessageId: null,
    tokenCount: null,
    meta: null,
    createdAt: new Date(),
    ...overrides,
  };
}

function makeRecommendation(overrides: Partial<Recommendation> = {}): Recommendation {
  return {
    id: 'rec_1',
    userId: 'user_1',
    sessionId: 'sess_1',
    messageId: 'msg_2',
    type: 'OUTFIT',
    title: 'Style recommendation',
    description: null,
    occasion: null,
    budgetEstimate: null,
    outfitItems: null,
    content: 'assistant reply',
    meta: null,
    isArchived: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

type Deps = ConstructorParameters<typeof ChatService>[0];

function makeDeps(overrides: Partial<Deps> = {}): Deps {
  const deps: Deps = {
    chatSessionRepository: {
      create: vi.fn(),
      findById: vi.fn(),
      findByUserIdAndId: vi.fn(),
      listByUser: vi.fn(),
      countByUser: vi.fn(),
      listRecentByUser: vi.fn(),
      update: vi.fn(),
      touchLastMessageAt: vi.fn(),
      delete: vi.fn(),
    },
    chatMessageRepository: {
      create: vi.fn(),
      findByClientMessageId: vi.fn(),
      findFirstAssistantAfter: vi.fn(),
      listBySession: vi.fn(),
      listRecentForContext: vi.fn(),
      countBySession: vi.fn(),
    },
    styleProfileRepository: {
      findByUserId: vi.fn(),
      upsert: vi.fn(),
      delete: vi.fn(),
    },
    recommendationRepository: {
      create: vi.fn(),
      findById: vi.fn(),
      findByUserIdAndId: vi.fn(),
      findByMessageId: vi.fn(),
      listByUser: vi.fn(),
      countByUser: vi.fn(),
      listRecentByUser: vi.fn(),
      listBySession: vi.fn(),
      countBySession: vi.fn(),
    },
    aiClient: { generateRecommendation: vi.fn() },
    logger: makeLogger(),
  };
  return { ...deps, ...overrides };
}

describe('ChatService', () => {
  describe('sendMessage', () => {
    it('persists the message, calls the AI and stores the reply + recommendation', async () => {
      const deps = makeDeps();
      vi.mocked(deps.chatSessionRepository.findByUserIdAndId).mockResolvedValue(makeSession());
      vi.mocked(deps.chatMessageRepository.create)
        .mockResolvedValueOnce(makeMessage())
        .mockResolvedValueOnce(
          makeMessage({ id: 'msg_2', role: 'ASSISTANT', content: 'assistant reply' }),
        );
      vi.mocked(deps.styleProfileRepository.findByUserId).mockResolvedValue(null);
      vi.mocked(deps.chatMessageRepository.listRecentForContext).mockResolvedValue([]);
      vi.mocked(deps.aiClient.generateRecommendation).mockResolvedValue({
        content: 'assistant reply',
        structured: null,
      });
      vi.mocked(deps.recommendationRepository.create).mockResolvedValue(makeRecommendation());
      vi.mocked(deps.chatSessionRepository.touchLastMessageAt).mockResolvedValue(makeSession());

      const service = new ChatService(deps);
      const result = await service.sendMessage('user_1', 'sess_1', {
        content: 'hello',
        clientMessageId: 'client-msg-0001',
      });

      expect(result.replayed).toBe(false);
      expect(result.userMessage.id).toBe('msg_1');
      expect(result.assistantMessage.id).toBe('msg_2');
      expect(deps.chatMessageRepository.create).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ sessionId: 'sess_1', role: 'USER', content: 'hello' }),
      );
      expect(deps.aiClient.generateRecommendation).toHaveBeenCalledTimes(1);
      expect(deps.recommendationRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'user_1', sessionId: 'sess_1', type: 'OUTFIT' }),
      );
      expect(deps.chatSessionRepository.touchLastMessageAt).toHaveBeenCalledWith(
        'sess_1',
        expect.any(Date),
      );
    });

    it('replays the stored answer for a duplicate clientMessageId', async () => {
      const userMessage = makeMessage({ clientMessageId: 'client-msg-0001' });
      const followUp = makeMessage({ id: 'msg_2', role: 'ASSISTANT', content: 'assistant reply' });
      const recommendation = makeRecommendation();
      const deps = makeDeps({
        chatMessageRepository: {
          ...makeDeps().chatMessageRepository,
          findByClientMessageId: vi.fn().mockResolvedValue(userMessage),
          findFirstAssistantAfter: vi.fn().mockResolvedValue(followUp),
        },
        recommendationRepository: {
          ...makeDeps().recommendationRepository,
          findByMessageId: vi.fn().mockResolvedValue(recommendation),
        },
      });
      vi.mocked(deps.chatSessionRepository.findByUserIdAndId).mockResolvedValue(makeSession());

      const service = new ChatService(deps);
      const result = await service.sendMessage('user_1', 'sess_1', {
        content: 'hello',
        clientMessageId: 'client-msg-0001',
      });

      expect(result.replayed).toBe(true);
      expect(result.assistantMessage).toBe(followUp);
      expect(result.recommendation).toBe(recommendation);
      expect(deps.aiClient.generateRecommendation).not.toHaveBeenCalled();
      expect(deps.chatMessageRepository.create).not.toHaveBeenCalled();
    });

    it('retries generation when a user message exists without an assistant reply', async () => {
      const userMessage = makeMessage({ clientMessageId: 'client-msg-0001' });
      const deps = makeDeps({
        chatMessageRepository: {
          ...makeDeps().chatMessageRepository,
          findByClientMessageId: vi.fn().mockResolvedValue(userMessage),
          findFirstAssistantAfter: vi.fn().mockResolvedValue(null),
          create: vi
            .fn()
            .mockResolvedValueOnce(
              makeMessage({ id: 'msg_2', role: 'ASSISTANT', content: 'assistant reply' }),
            ),
        },
      });
      vi.mocked(deps.chatSessionRepository.findByUserIdAndId).mockResolvedValue(makeSession());
      vi.mocked(deps.styleProfileRepository.findByUserId).mockResolvedValue(null);
      vi.mocked(deps.chatMessageRepository.listRecentForContext).mockResolvedValue([]);
      vi.mocked(deps.aiClient.generateRecommendation).mockResolvedValue({
        content: 'assistant reply',
        structured: null,
      });
      vi.mocked(deps.recommendationRepository.create).mockResolvedValue(makeRecommendation());
      vi.mocked(deps.chatSessionRepository.touchLastMessageAt).mockResolvedValue(makeSession());

      const service = new ChatService(deps);
      const result = await service.sendMessage('user_1', 'sess_1', {
        content: 'hello',
        clientMessageId: 'client-msg-0001',
      });

      expect(result.replayed).toBe(false);
      expect(deps.aiClient.generateRecommendation).toHaveBeenCalledTimes(1);
      expect(deps.logger.warn).toHaveBeenCalled();
    });

    it('rejects messages to an archived session', async () => {
      const deps = makeDeps();
      vi.mocked(deps.chatSessionRepository.findByUserIdAndId).mockResolvedValue(
        makeSession({ status: 'ARCHIVED' }),
      );

      const service = new ChatService(deps);

      await expect(service.sendMessage('user_1', 'sess_1', { content: 'hello' })).rejects.toThrow(
        BadRequestError,
      );
    });

    it('throws NotFound when the session does not belong to the user', async () => {
      const deps = makeDeps();
      vi.mocked(deps.chatSessionRepository.findByUserIdAndId).mockResolvedValue(null);

      const service = new ChatService(deps);

      await expect(service.sendMessage('user_1', 'sess_1', { content: 'hello' })).rejects.toThrow(
        NotFoundError,
      );
    });
  });
});
