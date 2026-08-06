import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col bg-background">
      <header className="flex items-center justify-between px-6 py-5 sm:px-10">
        <Link href="/" aria-label="ThreadIQ home">
          <Logo />
        </Link>
      </header>

      <div className="flex flex-1 flex-col items-center justify-center px-6 pb-20 text-center">
        <p className="font-display text-[7rem] font-semibold leading-none tracking-tight text-sand-200 sm:text-[10rem]">
          404
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          This look doesn't exist.
        </h1>
        <p className="mt-3 max-w-md text-balance text-sm leading-relaxed text-muted-foreground sm:text-base">
          The page you're after has been moved, renamed, or was never in the wardrobe.
        </p>
        <Button asChild className="mt-8">
          <Link href="/">
            <ArrowLeft className="size-4" />
            Back to ThreadIQ
          </Link>
        </Button>
      </div>
    </main>
  );
}
