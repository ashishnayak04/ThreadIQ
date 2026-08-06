"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ApiError } from "@/lib/api/client";
import { recommendationsApi, savedLooksApi, sessionsApi } from "@/lib/api/endpoints";
import type { ChatSession, Paginated } from "@/lib/api/types";

export const sessionKeys = {
  all: ["sessions"] as const,
  list: () => [...sessionKeys.all, "list"] as const,
  detail: (sessionId: string) => [...sessionKeys.all, "detail", sessionId] as const,
  messages: (sessionId: string) => [...sessionKeys.all, "messages", sessionId] as const,
};

export function useSessions(page = 1, limit = 50) {
  return useQuery({
    queryKey: [...sessionKeys.list(), { page, limit }],
    queryFn: () => sessionsApi.list(page, limit),
    staleTime: 60_000,
  });
}

export function useSession(sessionId: string | null) {
  return useQuery({
    queryKey: sessionKeys.detail(sessionId ?? "none"),
    queryFn: () => sessionsApi.get(sessionId!),
    enabled: Boolean(sessionId),
  });
}

export function useCreateSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (title?: string) => sessionsApi.create(title),
    onSuccess: (data) => {
      queryClient.setQueryData<Paginated<ChatSession>>(sessionKeys.list(), (old) => {
        if (!old) return old;
        return {
          ...old,
          items: [data.session, ...old.items],
          pagination: { ...old.pagination, total: old.pagination.total + 1 },
        };
      });
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : "Could not start a conversation");
    },
  });
}

export function useRenameSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ sessionId, title }: { sessionId: string; title: string }) =>
      sessionsApi.rename(sessionId, title),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: sessionKeys.all }),
  });
}

export function useArchiveSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (sessionId: string) => sessionsApi.archive(sessionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: sessionKeys.all });
      toast.success("Conversation archived");
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : "Could not archive");
    },
  });
}

export function useDeleteSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (sessionId: string) => sessionsApi.remove(sessionId),
    onSuccess: (_data, sessionId) => {
      queryClient.removeQueries({ queryKey: sessionKeys.detail(sessionId) });
      queryClient.removeQueries({ queryKey: sessionKeys.messages(sessionId) });
      queryClient.invalidateQueries({ queryKey: sessionKeys.list() });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Conversation deleted");
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : "Could not delete");
    },
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ sessionId, content, clientMessageId }: { sessionId: string; content: string; clientMessageId: string }) =>
      sessionsApi.sendMessage(sessionId, { content, clientMessageId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sessions", "detail"] });
      queryClient.invalidateQueries({ queryKey: ["sessions", "messages"] });
      queryClient.invalidateQueries({ queryKey: sessionKeys.list() });
      queryClient.invalidateQueries({ queryKey: recommendationKeys.all });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

// ---- Saved looks & recommendations ----

export const looksKeys = {
  all: ["saved-looks"] as const,
  list: () => [...looksKeys.all, "list"] as const,
};

export const recommendationKeys = {
  all: ["recommendations"] as const,
  list: () => [...recommendationKeys.all, "list"] as const,
};

export function useSavedLooks(page = 1, limit = 24) {
  return useQuery({
    queryKey: [...looksKeys.list(), { page, limit }],
    queryFn: () => savedLooksApi.list(page, limit),
  });
}

export function useSaveLook() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (recommendationId: string) =>
      savedLooksApi.createFromRecommendation(recommendationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: looksKeys.list() });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Saved to your looks");
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Could not save this look",
      );
    },
  });
}

export function useDeleteSavedLook() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (savedLookId: string) => savedLooksApi.remove(savedLookId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: looksKeys.list() });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Look removed");
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : "Could not remove look");
    },
  });
}

export function useRecommendations(page = 1, limit = 24) {
  return useQuery({
    queryKey: [...recommendationKeys.list(), { page, limit }],
    queryFn: () => recommendationsApi.list(page, limit),
  });
}
