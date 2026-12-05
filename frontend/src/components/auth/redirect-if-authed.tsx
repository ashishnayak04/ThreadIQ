"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useAuthStore } from "@/lib/store/auth";
import { authDestination } from "@/lib/auth-destination";

export function RedirectIfAuthed() {
  const router = useRouter();
  const status = useAuthStore((s) => s.status);

  useEffect(() => {
    if (status === "authenticated") router.replace(authDestination());
  }, [status, router]);

  return null;
}
