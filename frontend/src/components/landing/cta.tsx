import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";

export function Cta() {
  return (
    <section className="px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
      <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[2.5rem] border border-sage-200 bg-sage-50 px-6 py-16 text-center sm:px-16 sm:py-20">
        <div
          aria-hidden="true"
          className="absolute -top-24 left-1/2 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-sage-100 blur-3xl"
        />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-sage-200 bg-card px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-sage-700">
            <Sparkles className="size-3.5" />
            Free to start
          </span>
          <h2 className="mx-auto mt-6 max-w-xl font-display text-3xl font-semibold leading-tight tracking-tight text-balance sm:text-5xl">
            Your stylist is ready
            <span className="italic text-sage-600"> when you are.</span>
          </h2>
          <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-muted-foreground text-pretty">
            Create your style profile in two minutes and get your first personalized look today.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/register">
                Get started free
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="bg-card">
              <Link href="/login">Sign in</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
