"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ApiError } from "@/lib/api/client";
import { styleProfileApi, type StyleProfileInput } from "@/lib/api/endpoints";
import { profileKeys } from "@/lib/hooks/use-auth";

export const styleProfileKeys = {
  get: ["style-profile"] as const,
};

export function useStyleProfile() {
  return useQuery({
    queryKey: styleProfileKeys.get,
    queryFn: () => styleProfileApi.get(),
    staleTime: 60_000,
  });
}

export function useUpsertStyleProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: StyleProfileInput) => styleProfileApi.upsert(input),
    onSuccess: (data) => {
      queryClient.setQueryData(styleProfileKeys.get, { styleProfile: data.styleProfile });
      queryClient.invalidateQueries({ queryKey: profileKeys.me });
      toast.success("Style profile saved");
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : "Could not save your style profile");
    },
  });
}

export function useDeleteStyleProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => styleProfileApi.remove(),
    onSuccess: () => {
      queryClient.setQueryData(styleProfileKeys.get, { styleProfile: null });
      queryClient.invalidateQueries({ queryKey: profileKeys.me });
      toast.success("Style profile deleted");
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : "Could not delete your profile");
    },
  });
}
