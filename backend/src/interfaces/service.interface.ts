import type {
  ChatMessage,
  ChatSession,
  Recommendation,
  SavedLook,
  StyleProfile,
} from '@prisma/client';

import type { Pagination } from '../utils/pagination.js';
import type {
  AuthenticatedSession,
  ChangePasswordInput,
  GoogleLoginInput,
  LoginInput,
  RegisterInput,
  StyleProfileInput,
  TokenContext,
  TokenPair,
  UpdateProfileInput,
} from './auth.interface.js';
import type { AiGenerateRequest, AiGenerateResponse } from '../ai/types.js';
import type { SafeUser } from './auth.interface.js';
import type { AuthenticatedUser } from '../types/index.js';

export interface ITokenService {
  generateAccessToken(user: { id: string; email: string; role: string }): string;
  createRefreshToken(userId: string, context: TokenContext): Promise<string>;
  verifyAccessToken(token: string): AuthenticatedUser;
  rotateRefreshToken(
    rawToken: string,
    context: TokenContext,
  ): Promise<{ token: string; userId: string }>;
  revokeRefreshToken(rawToken: string): Promise<void>;
  revokeAllUserTokens(userId: string): Promise<void>;
}

export interface IAuthService {
  register(input: RegisterInput, context: TokenContext): Promise<AuthenticatedSession>;
  login(input: LoginInput, context: TokenContext): Promise<AuthenticatedSession>;
  loginWithGoogle(input: GoogleLoginInput, context: TokenContext): Promise<AuthenticatedSession>;
  refresh(rawRefreshToken: string, context: TokenContext): Promise<TokenPair>;
  logout(refreshToken: string | undefined, userId: string): Promise<void>;
}

export interface IUserService {
  getProfile(userId: string): Promise<{ user: SafeUser; styleProfile: StyleProfile | null }>;
  updateProfile(userId: string, input: UpdateProfileInput): Promise<SafeUser>;
  changePassword(userId: string, input: ChangePasswordInput): Promise<void>;
  deleteAccount(userId: string): Promise<void>;
}

export interface IStyleProfileService {
  get(userId: string): Promise<StyleProfile | null>;
  upsert(userId: string, input: StyleProfileInput): Promise<StyleProfile>;
  remove(userId: string): Promise<void>;
}

export interface IChatService {
  createSession(userId: string, title?: string): Promise<ChatSession>;
  listSessions(
    userId: string,
    pagination: Pagination,
  ): Promise<{ items: ChatSession[]; total: number }>;
  getSession(
    userId: string,
    sessionId: string,
  ): Promise<{
    session: ChatSession;
    messages: ChatMessage[];
    totalMessages: number;
  }>;
  updateSession(userId: string, sessionId: string, title: string): Promise<ChatSession>;
  archiveSession(userId: string, sessionId: string): Promise<ChatSession>;
  deleteSession(userId: string, sessionId: string): Promise<void>;
  sendMessage(
    userId: string,
    sessionId: string,
    input: { content: string; clientMessageId?: string },
  ): Promise<SendMessageResult>;
}

export interface SendMessageResult {
  replayed: boolean;
  userMessage: ChatMessage;
  assistantMessage: ChatMessage;
  recommendation: Recommendation | null;
}

export interface IRecommendationService {
  createFromAi(input: {
    userId: string;
    sessionId: string;
    messageId: string;
    aiResponse: AiGenerateResponse;
  }): Promise<Recommendation>;
  list(userId: string, pagination: Pagination): Promise<{ items: Recommendation[]; total: number }>;
  get(userId: string, recommendationId: string): Promise<Recommendation>;
  getByMessageId(messageId: string): Promise<Recommendation | null>;
  listForSession(
    userId: string,
    sessionId: string,
    pagination: Pagination,
  ): Promise<{ items: Recommendation[]; total: number }>;
}

export interface ISavedLookService {
  createFromRecommendation(
    userId: string,
    recommendationId: string,
    input: { note?: string },
  ): Promise<SavedLook>;
  createManual(
    userId: string,
    input: {
      title: string;
      description?: string;
      imageUrl?: string;
      note?: string;
      meta?: Record<string, unknown>;
    },
  ): Promise<SavedLook>;
  list(userId: string, pagination: Pagination): Promise<{ items: SavedLook[]; total: number }>;
  get(userId: string, savedLookId: string): Promise<SavedLook>;
  remove(userId: string, savedLookId: string): Promise<void>;
}

export interface DashboardSummary {
  stats: {
    sessions: number;
    recommendations: number;
    savedLooks: number;
  };
  recentSessions: ChatSession[];
  recentRecommendations: Recommendation[];
  recentSavedLooks: SavedLook[];
}

export interface IDashboardService {
  getSummary(userId: string): Promise<DashboardSummary>;
}

/** The typed AI client boundary between Node and the Python AI service. */
export interface IAiClient {
  generateRecommendation(request: AiGenerateRequest): Promise<AiGenerateResponse>;
}
