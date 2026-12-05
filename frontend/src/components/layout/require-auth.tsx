"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { Spinner } from "@/components/shared/spinner";
import { useAuthStore } from "@/lib/store/auth";
import { useMounted } from "@/lib/hooks/use-mounted";

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const mounted = useMounted();
  const status = useAuthStore((s) => s.status);

  useEffect(() => {
    if (!mounted) return;
    if (status !== "authenticated") {
      router.replace("/login?next=" + encodeURIComponent(window.location.pathname + window.location.search));
    }
  }, [mounted, status, router]);

  useEffect(() => {
    const onSessionExpired = (event: Event) => {
      const next = (event as CustomEvent<string>).detail ?? window.location.pathname;
      router.replace(`/login?next=${encodeURIComponent(next)}`);
    };
    window.addEventListener("threadiq:session-expired", onSessionExpired);
    return () => window.removeEventListener("threadiq:session-expired", onSessionExpired);
  }, [router]);

  if (!mounted || status !== "authenticated") {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner className="size-6 text-sage-600" />
      </div>
    );
  }

  return <>{children}</>;
}
