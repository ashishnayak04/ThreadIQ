import { apiRequest } from "@/lib/api/client";
import type {
  AuthSessionPayload,
  ChatSession,
  DashboardSummary,
  Gender,
  AgeGroup,
  BudgetRange,
  Paginated,
  ProfilePayload,
  Recommendation,
  SavedLook,
  SafeUser,
  SendMessagePayload,
  SessionWithMessages,
  StyleProfile,
} from "@/lib/api/types";

// ---- Auth ----

export interface RegisterInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export const authApi = {
  register: (input: RegisterInput) =>
    apiRequest<AuthSessionPayload>("/auth/register", { method: "POST", body: input, auth: false }),
  login: (input: { email: string; password: string }) =>
    apiRequest<AuthSessionPayload>("/auth/login", { method: "POST", body: input, auth: false }),
  logout: () => apiRequest<null>("/auth/logout", { method: "POST", auth: false }),
  me: () => apiRequest<ProfilePayload>("/auth/me"),
};

// ---- Users ----

export const usersApi = {
  me: () => apiRequest<ProfilePayload>("/users/me"),
  update: (input: { firstName?: string; lastName?: string; avatarUrl?: string | null }) =>
    apiRequest<SafeUser>("/users/me", { method: "PATCH", body: input }),
  changePassword: (input: { currentPassword: string; newPassword: string }) =>
    apiRequest<null>("/users/me/change-password", { method: "POST", body: input }),
  deleteAccount: () => apiRequest<null>("/users/me", { method: "DELETE" }),
};

// ---- Style profile ----

export interface StyleProfileInput {
  gender: Gender;
  ageGroup: AgeGroup;
  budget: BudgetRange;
  preferredStyles: string[];
  favoriteColors: string[];
  occasionPreferences: string[];
  bodyType?: string | null;
  heightCm?: number | null;
}

export const styleProfileApi = {
  get: () => apiRequest<{ styleProfile: StyleProfile | null }>("/style-profile/"),
  upsert: (input: StyleProfileInput) =>
    apiRequest<{ styleProfile: StyleProfile }>("/style-profile/", { method: "PUT", body: input }),
  remove: () => apiRequest<null>("/style-profile/", { method: "DELETE" }),
};

// ---- Chat sessions ----

export const sessionsApi = {
  list: (page = 1, limit = 50) =>
    apiRequest<Paginated<ChatSession>>(`/chat/sessions?page=${page}&limit=${limit}`),
  create: (title?: string) =>
    apiRequest<{ session: ChatSession }>("/chat/sessions", {
      method: "POST",
      body: title ? { title } : {},
    }),
  get: (sessionId: string) => apiRequest<SessionWithMessages>(`/chat/sessions/${sessionId}`),
  messages: (sessionId: string, page = 1, limit = 100) =>
    apiRequest<SessionWithMessages>(`/chat/sessions/${sessionId}/messages?page=${page}&limit=${limit}`),
  rename: (sessionId: string, title: string) =>
    apiRequest<{ session: ChatSession }>(`/chat/sessions/${sessionId}`, {
      method: "PATCH",
      body: { title },
    }),
  archive: (sessionId: string) =>
    apiRequest<{ session: ChatSession }>(`/chat/sessions/${sessionId}/archive`, { method: "POST" }),
  remove: (sessionId: string) =>
    apiRequest<null>(`/chat/sessions/${sessionId}`, { method: "DELETE" }),
  sendMessage: (sessionId: string, input: { content: string; clientMessageId?: string }) =>
    apiRequest<SendMessagePayload>(`/chat/sessions/${sessionId}/messages`, {
      method: "POST",
      body: input,
    }),
};

// ---- Recommendations ----

export const recommendationsApi = {
  list: (page = 1, limit = 24) =>
    apiRequest<Paginated<Recommendation>>(`/recommendations?page=${page}&limit=${limit}`),
  get: (recommendationId: string) =>
    apiRequest<{ recommendation: Recommendation }>(`/recommendations/${recommendationId}`),
  listForSession: (sessionId: string, page = 1, limit = 24) =>
    apiRequest<Paginated<Recommendation>>(
      `/chat/sessions/${sessionId}/recommendations?page=${page}&limit=${limit}`,
    ),
};

// ---- Saved looks ----

export const savedLooksApi = {
  list: (page = 1, limit = 24) =>
    apiRequest<Paginated<SavedLook>>(`/saved-looks?page=${page}&limit=${limit}`),
  createFromRecommendation: (recommendationId: string, note?: string) =>
    apiRequest<{ savedLook: SavedLook }>(`/saved-looks/from-recommendation/${recommendationId}`, {
      method: "POST",
      body: note ? { note } : {},
    }),
  remove: (savedLookId: string) =>
    apiRequest<null>(`/saved-looks/${savedLookId}`, { method: "DELETE" }),
};

// ---- Dashboard ----

export const dashboardApi = {
  summary: () => apiRequest<DashboardSummary>("/dashboard/summary"),
};
