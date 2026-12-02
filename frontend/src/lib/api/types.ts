// Domain types mirroring the ThreadIQ backend API contract (src/controllers, src/services).

export type UserRole = "USER" | "ADMIN";
export type Gender = "MALE" | "FEMALE" | "NON_BINARY" | "PREFER_NOT_TO_SAY";
export type AgeGroup =
  | "UNDER_18"
  | "AGE_18_24"
  | "AGE_25_34"
  | "AGE_35_44"
  | "AGE_45_54"
  | "AGE_55_PLUS";
export type BudgetRange = "LOW" | "MEDIUM" | "HIGH" | "PREMIUM";
export type ChatSessionStatus = "ACTIVE" | "ARCHIVED";
export type MessageRole = "USER" | "ASSISTANT" | "SYSTEM";
export type RecommendationType = "OUTFIT" | "LOOK" | "SHOPPING" | "TIP" | "OTHER";
export type SavedLookSource = "RECOMMENDATION" | "MANUAL" | "TRY_ON";

export interface SafeUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  role: UserRole;
  isEmailVerified: boolean;
  createdAt: string;
}

export interface StyleProfile {
  id: string;
  userId: string;
  gender: Gender;
  ageGroup: AgeGroup;
  preferredStyles: string[];
  favoriteColors: string[];
  budget: BudgetRange;
  occasionPreferences: string[];
  bodyType: string | null;
  heightCm: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface ChatSession {
  id: string;
  userId: string;
  title: string;
  status: ChatSessionStatus;
  lastMessageAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  role: MessageRole;
  content: string;
  clientMessageId: string | null;
  tokenCount: number | null;
  meta: Record<string, unknown> | null;
  createdAt: string;
}

export interface OutfitItem {
  name: string;
  category: string;
  description: string;
  suggestedColor: string | null;
  occasion: string | null;
}

export interface Recommendation {
  id: string;
  userId: string;
  sessionId: string | null;
  messageId: string | null;
  type: RecommendationType;
  title: string;
  description: string | null;
  occasion: string | null;
  budgetEstimate: string | null;
  outfitItems: OutfitItem[] | null;
  content: string;
  meta: Record<string, unknown> | null;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SavedLook {
  id: string;
  userId: string;
  recommendationId: string | null;
  source: SavedLookSource;
  title: string;
  description: string | null;
  imageUrl: string | null;
  occasion: string | null;
  items: OutfitItem[] | Record<string, unknown> | null;
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  sessions: number;
  recommendations: number;
  savedLooks: number;
}

export interface DashboardSummary {
  stats: DashboardStats;
  recentSessions: ChatSession[];
  recentRecommendations: Recommendation[];
  recentSavedLooks: SavedLook[];
}

// ---- Envelopes ----

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface Paginated<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiErrorBody {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
    requestId?: string;
  };
}

// ---- Auth / session payloads ----

export interface AuthSessionPayload {
  user: SafeUser;
  accessToken: string;
}

export interface ProfilePayload {
  user: SafeUser;
  styleProfile: StyleProfile | null;
}

export interface SendMessagePayload {
  replayed: boolean;
  userMessage: ChatMessage;
  assistantMessage: ChatMessage;
  recommendation: Recommendation | null;
}

export interface SessionWithMessages {
  session: ChatSession;
  messages: ChatMessage[];
  pagination: PaginationMeta;
}

// ---- Virtual try-on ----

export type TryOnJobStatus =
  | "PENDING"
  | "RUNNING"
  | "SUCCEEDED"
  | "FAILED"
  | "TIMED_OUT"
  | "CANCELED";

export type TryOnGarmentCategory = "TOP" | "BOTTOM" | "ONE_PIECE" | "UNKNOWN";

export type TryOnFailureReason =
  | "PROVIDER_ERROR"
  | "PROVIDER_TIMEOUT"
  | "SAFETY_REJECTED"
  | "INVALID_INPUT"
  | "INTERNAL_ERROR";

export interface TryOnJob {
  id: string;
  userId: string;
  status: TryOnJobStatus;
  garmentCategory: TryOnGarmentCategory;
  garmentLabel: string | null;
  hasResult: boolean;
  resultAssetId: string | null;
  personAssetId: string;
  garmentAssetId: string;
  failureReason: TryOnFailureReason | null;
  failureMessage: string | null;
  provider: string | null;
  durationMs: number | null;
  sessionId: string | null;
  recommendationId: string | null;
  retriedFromJobId: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
}

export interface TryOnAssetUrl {
  assetId: string;
  url: string;
  expiresAt: string;
  mimeType: string;
}

export interface TryOnQuota {
  usedToday: number;
  limitPerDay: number;
  resetsAt: string;
}

export interface TryOnJobDetail {
  job: TryOnJob;
  personAssetUrl: TryOnAssetUrl | null;
  garmentAssetUrl: TryOnAssetUrl | null;
  resultAssetUrl: TryOnAssetUrl | null;
}

export interface TryOnJobCreatedPayload {
  job: TryOnJob;
  quota: TryOnQuota;
}
