import type {
  ChatMessage,
  ChatSession,
  Prisma,
  Recommendation,
  RefreshToken,
  SavedLook,
  StyleProfile,
  User,
} from '@prisma/client';

export type UserWithAccounts = Prisma.UserGetPayload<{ include: { accounts: true } }>;

export interface IUserRepository {
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  findByIdWithRelations(id: string): Promise<UserWithAccounts | null>;
  create(data: Prisma.UserCreateInput): Promise<User>;
  update(id: string, data: Prisma.UserUpdateInput): Promise<User>;
  delete(id: string): Promise<User>;
  linkAccount(userId: string, provider: string, providerAccountId: string): Promise<void>;
}

export interface IRefreshTokenRepository {
  create(data: Prisma.RefreshTokenUncheckedCreateInput): Promise<RefreshToken>;
  findByHash(tokenHash: string): Promise<RefreshToken | null>;
  markRevoked(id: string, replacedById?: string): Promise<RefreshToken>;
  revokeAllForUser(userId: string): Promise<{ count: number }>;
}

export interface IStyleProfileRepository {
  findByUserId(userId: string): Promise<StyleProfile | null>;
  upsert(userId: string, data: Prisma.StyleProfileUncheckedCreateInput): Promise<StyleProfile>;
  delete(userId: string): Promise<StyleProfile>;
}

export interface IChatSessionRepository {
  create(data: Prisma.ChatSessionUncheckedCreateInput): Promise<ChatSession>;
  findById(id: string): Promise<ChatSession | null>;
  findByUserIdAndId(userId: string, id: string): Promise<ChatSession | null>;
  listByUser(userId: string, options: { skip: number; take: number }): Promise<ChatSession[]>;
  countByUser(userId: string): Promise<number>;
  listRecentByUser(userId: string, take: number): Promise<ChatSession[]>;
  update(id: string, data: Prisma.ChatSessionUncheckedUpdateInput): Promise<ChatSession>;
  touchLastMessageAt(id: string, at: Date): Promise<ChatSession>;
  delete(id: string): Promise<ChatSession>;
}

export interface IChatMessageRepository {
  create(data: Prisma.ChatMessageUncheckedCreateInput): Promise<ChatMessage>;
  findByClientMessageId(sessionId: string, clientMessageId: string): Promise<ChatMessage | null>;
  findFirstAssistantAfter(sessionId: string, after: Date): Promise<ChatMessage | null>;
  listBySession(sessionId: string, options: { skip: number; take: number }): Promise<ChatMessage[]>;
  listRecentForContext(sessionId: string, limit: number): Promise<ChatMessage[]>;
  countBySession(sessionId: string): Promise<number>;
}

export interface IRecommendationRepository {
  create(data: Prisma.RecommendationUncheckedCreateInput): Promise<Recommendation>;
  findById(id: string): Promise<Recommendation | null>;
  findByUserIdAndId(userId: string, id: string): Promise<Recommendation | null>;
  findByMessageId(messageId: string): Promise<Recommendation | null>;
  listByUser(userId: string, options: { skip: number; take: number }): Promise<Recommendation[]>;
  countByUser(userId: string): Promise<number>;
  listRecentByUser(userId: string, take: number): Promise<Recommendation[]>;
  listBySession(
    sessionId: string,
    options: { skip: number; take: number },
  ): Promise<Recommendation[]>;
  countBySession(sessionId: string): Promise<number>;
}

export interface ISavedLookRepository {
  create(data: Prisma.SavedLookUncheckedCreateInput): Promise<SavedLook>;
  findById(id: string): Promise<SavedLook | null>;
  findByUserIdAndId(userId: string, id: string): Promise<SavedLook | null>;
  findByUserAndRecommendation(userId: string, recommendationId: string): Promise<SavedLook | null>;
  listByUser(userId: string, options: { skip: number; take: number }): Promise<SavedLook[]>;
  countByUser(userId: string): Promise<number>;
  listRecentByUser(userId: string, take: number): Promise<SavedLook[]>;
  delete(id: string): Promise<SavedLook>;
}
