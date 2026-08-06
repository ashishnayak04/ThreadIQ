"use client";

import { useEffect } from "react";
import { RefreshCw } from "lucide-react";

import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body>
        <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 text-center">
          <Logo />
          <h1 className="mt-8 font-display text-2xl font-semibold tracking-tight">
            Something slipped off the rack.
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
            An unexpected error happened while rendering this page. Try again — if it keeps
            happening, reach out at{" "}
            <a
              href="mailto:support@threadiq.app"
              className="font-medium text-sage-700 underline underline-offset-2"
            >
              support@threadiq.app
            </a>
            .
          </p>
          <Button onClick={reset} className="mt-8">
            <RefreshCw className="size-4" />
            Try again
          </Button>
        </main>
      </body>
    </html>
  );
}
