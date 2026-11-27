import { apiRequest } from "@/lib/api/client";
import type {
  Paginated,
  SavedLook,
  TryOnGarmentCategory,
  TryOnJob,
  TryOnJobCreatedPayload,
  TryOnJobDetail,
  TryOnJobStatus,
  TryOnQuota,
} from "@/lib/api/types";

export interface CreateTryOnJobFields {
  clientRequestId: string;
  category: TryOnGarmentCategory;
  garmentLabel?: string;
  sessionId?: string;
  recommendationId?: string;
}

function buildMultipart(
  fields: CreateTryOnJobFields,
  personImage: File,
  garmentImage: File,
): FormData {
  const form = new FormData();
  form.append("personImage", personImage);
  form.append("garmentImage", garmentImage);
  form.append("clientRequestId", fields.clientRequestId);
  form.append("category", fields.category);
  if (fields.garmentLabel) form.append("garmentLabel", fields.garmentLabel);
  if (fields.sessionId) form.append("sessionId", fields.sessionId);
  if (fields.recommendationId) form.append("recommendationId", fields.recommendationId);
  return form;
}

async function postMultipart<T>(path: string, form: FormData): Promise<T> {
  const token = (await import("@/lib/store/auth")).useAuthStore.getState().accessToken;
  const baseUrl = (await import("@/lib/api/client")).API_BASE_URL;

  const doFetch = (authorization?: string) =>
    fetch(`${baseUrl}${path}`, {
      method: "POST",
      headers: authorization ? { Authorization: `Bearer ${authorization}` } : {},
      credentials: "include",
      body: form,
    });

  let res = await doFetch(token ?? undefined);

  if (res.status === 401 && token) {
    const { apiRequest: refreshHelper } = await import("@/lib/api/client");
    // Trigger the shared single-flight refresh by calling a cheap authed endpoint.
    try {
      await refreshHelper("/auth/me");
    } catch {
      /* session expired handling lives in apiRequest */
    }
    const fresh = (await import("@/lib/store/auth")).useAuthStore.getState().accessToken;
    // FormData can only be consumed once; rebuild on retry.
    res = await doFetch(fresh ?? undefined);
  }

  const json = (await res.json().catch(() => null)) as
    | { success?: boolean; data?: T; error?: { code?: string; message?: string } }
    | null;

  if (!res.ok) {
    const code = json?.error?.code ?? "UNKNOWN_ERROR";
    const message = json?.error?.message ?? "Something went wrong. Please try again.";
    const { ApiError } = await import("@/lib/api/client");
    throw new ApiError(res.status, code, message);
  }

  if (json && json.success === true) return json.data as T;
  throw new Error("Unexpected response");
}

export const tryOnApi = {
  createJob: (
    fields: CreateTryOnJobFields,
    personImage: File,
    garmentImage: File,
  ): Promise<TryOnJobCreatedPayload> =>
    postMultipart<TryOnJobCreatedPayload>(
      "/try-on/jobs",
      buildMultipart(fields, personImage, garmentImage),
    ),

  listJobs: (page = 1, limit = 24, status?: TryOnJobStatus) =>
    apiRequest<Paginated<TryOnJob>>(
      `/try-on/jobs?page=${page}&limit=${limit}${status ? `&status=${status}` : ""}`,
    ),

  getJob: (jobId: string) => apiRequest<TryOnJobDetail>(`/try-on/jobs/${jobId}`),

  retryJob: (jobId: string) =>
    apiRequest<TryOnJobCreatedPayload>(`/try-on/jobs/${jobId}/retry`, { method: "POST" }),

  cancelJob: (jobId: string) =>
    apiRequest<{ job: TryOnJob }>(`/try-on/jobs/${jobId}/cancel`, { method: "POST" }),

  deleteJob: (jobId: string) =>
    apiRequest<null>(`/try-on/jobs/${jobId}`, { method: "DELETE" }),

  getQuota: () => apiRequest<TryOnQuota>("/try-on/quota"),

  saveResult: (jobId: string, note?: string) =>
    apiRequest<{ savedLook: SavedLook }>(`/try-on/jobs/${jobId}/save`, {
      method: "POST",
      body: note ? { note } : {},
    }),
};
