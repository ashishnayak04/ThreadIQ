"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { ApiError } from "@/lib/api/client";
import { authDestination } from "@/lib/auth-destination";
import { authApi, usersApi, type RegisterInput } from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/store/auth";

export const profileKeys = {
  me: ["profile", "me"] as const,
};

export function useProfile() {
  return useQuery({
    queryKey: profileKeys.me,
    queryFn: () => usersApi.me(),
    enabled: useAuthStore.getState().status === "authenticated",
    staleTime: 60_000,
  });
}

export function useLogin() {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation({
    mutationFn: (input: { email: string; password: string }) => authApi.login(input),
    onSuccess: (data) => {
      setSession(data.user, data.accessToken);
      toast.success(`Welcome back, ${data.user.firstName}`);
      router.push(authDestination());
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : "Unable to sign in");
    },
  });
}

export function useRegister() {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation({
    mutationFn: (input: RegisterInput) => authApi.register(input),
    onSuccess: (data) => {
      setSession(data.user, data.accessToken);
      toast.success(`Welcome to ThreadIQ, ${data.user.firstName}`);
      router.push(authDestination());
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : "Unable to create your account");
    },
  });
}

export function useLogout() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const clearSession = useAuthStore((s) => s.clearSession);

  return useMutation({
    mutationFn: () => authApi.logout(),
    onSettled: () => {
      clearSession();
      queryClient.clear();
      router.push("/login");
    },
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);

  return useMutation({
    mutationFn: usersApi.update,
    onSuccess: (user) => {
      setUser(user);
      queryClient.setQueryData(profileKeys.me, (old) => (old ? { ...old, user } : old));
      toast.success("Profile updated");
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : "Could not update profile");
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: usersApi.changePassword,
    onSuccess: () => toast.success("Password changed — you may need to sign in again"),
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : "Could not change password");
    },
  });
}

export function useDeleteAccount() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const clearSession = useAuthStore((s) => s.clearSession);

  return useMutation({
    mutationFn: usersApi.deleteAccount,
    onSettled: () => {
      clearSession();
      queryClient.clear();
      router.push("/");
    },
  });
}
