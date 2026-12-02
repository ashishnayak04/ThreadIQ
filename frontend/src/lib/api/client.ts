"use client";

import { useAuthStore } from "@/lib/store/auth";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** Attach the Bearer token and attempt a refresh on 401. Defaults to true. */
  auth?: boolean;
}

let refreshPromise: Promise<string | null> | null = null;

/** Single-flight refresh: reuses one in-flight POST /auth/refresh for all waiters. */
export async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        data?: { accessToken?: string };
      } | null;
      if (!res.ok || !json?.success || !json.data?.accessToken) return null;
      useAuthStore.getState().setAccessToken(json.data.accessToken);
      return json.data.accessToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

function redirectToLogin() {
  if (typeof window === "undefined") return;
  const current = window.location.pathname + window.location.search;
  if (current === "/login") return;
  // Route through the app's router via a listener mounted in RequireAuth,
  // so we never set `window.location.href` to a relative destination.
  window.dispatchEvent(new CustomEvent("threadiq:session-expired", { detail: current }));
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, auth = true } = options;

  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = useAuthStore.getState().accessToken;
  if (auth && token) headers["Authorization"] = `Bearer ${token}`;

  const buildRequest = (extraToken?: string): RequestInit => {
    const finalHeaders = { ...headers };
    if (extraToken) finalHeaders["Authorization"] = `Bearer ${extraToken}`;
    return {
      method,
      headers: finalHeaders,
      credentials: "include",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    };
  };

  const isAuthPath = path.startsWith("/auth/");

  let res = await fetch(`${API_BASE_URL}${path}`, buildRequest());

  if (res.status === 401 && auth && !isAuthPath) {
    const freshToken = await refreshAccessToken();
    if (freshToken) {
      res = await fetch(`${API_BASE_URL}${path}`, buildRequest(freshToken));
    }
  }

  if (res.status === 204) return undefined as T;

  const json: { success?: boolean; data?: T; error?: { code?: string; message?: string; details?: unknown } } | null =
    await res.json().catch(() => null);

  if (!res.ok) {
    const status = res.status;
    const code = json?.error?.code ?? "UNKNOWN_ERROR";
    const message = json?.error?.message ?? "Something went wrong. Please try again.";
    if (status === 401 && auth && !isAuthPath) {
      useAuthStore.getState().clearSession();
      redirectToLogin();
    }
    throw new ApiError(status, code, message, json?.error?.details);
  }

  if (json && json.success === true) return json.data as T;
  return json as T;
}
