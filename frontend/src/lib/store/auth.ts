"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { SafeUser } from "@/lib/api/types";

interface AuthState {
  user: SafeUser | null;
  accessToken: string | null;
  status: "idle" | "authenticated" | "unauthenticated";
  setSession: (user: SafeUser, accessToken: string) => void;
  setAccessToken: (accessToken: string) => void;
  setUser: (user: SafeUser | null) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      status: "idle",
      setSession: (user, accessToken) => set({ user, accessToken, status: "authenticated" }),
      setAccessToken: (accessToken) => set({ accessToken, status: "authenticated" }),
      setUser: (user) =>
        set(() => ({
          user,
          status: user ? "authenticated" : "unauthenticated",
          ...(user ? {} : { accessToken: null }),
        })),
      clearSession: () => set({ user: null, accessToken: null, status: "unauthenticated" }),
    }),
    {
      name: "threadiq.auth.v1",
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        status: state.status,
      }),
    },
  ),
);
