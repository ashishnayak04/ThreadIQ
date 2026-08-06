"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, CalendarDays, Sparkles, Wallet } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LookVisual } from "@/components/shared/look-visual";

const fadeUp = {
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const },
};

const MOCK_ITEMS = [
  { name: "Linen blazer", category: "Outerwear", suggestedColor: "Sage" },
  { name: "Crisp white shirt", category: "Top", suggestedColor: "White" },
  { name: "Slim chinos", category: "Trousers", suggestedColor: "Beige" },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(60% 50% at 50% 0%, rgba(138,155,126,0.18) 0%, transparent 70%)",
        }}
      />
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-32 sm:px-6 sm:pb-28 sm:pt-40 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <motion.div {...fadeUp}>
            <span className="inline-flex items-center gap-2 rounded-full border border-sage-200 bg-sage-50 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-sage-700">
              <Sparkles className="size-3.5" />
              AI-powered personal styling
            </span>
          </motion.div>

          <motion.h1
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.08 }}
            className="mt-6 font-display text-[2.75rem] font-semibold leading-[1.05] tracking-tight text-balance sm:text-6xl lg:text-7xl"
          >
            Dress with
            <span className="italic text-sage-600"> confidence</span>,
            <br />
            every single day.
          </motion.h1>

          <motion.p
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.16 }}
            className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-muted-foreground text-pretty sm:text-lg"
          >
            ThreadIQ is your personal AI fashion stylist. It learns your taste, your
            budget, and your calendar — then recommends outfits you actually want to wear.
          </motion.p>

          <motion.div
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.24 }}
            className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
          >
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href="/register">
                Start styling free
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
              <Link href="#how-it-works">See how it works</Link>
            </Button>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 32, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto mt-20 max-w-3xl"
        >
          <div className="relative rounded-3xl border border-border bg-card p-3 shadow-lift sm:p-4">
            <div className="rounded-2xl border border-border/70 bg-background/60">
              <div className="flex items-center gap-3 border-b border-border/70 px-4 py-3">
                <Avatar className="size-8">
                  <AvatarFallback>TQ</AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-semibold leading-none">Your stylist</p>
                  <p className="mt-1 text-xs text-muted-foreground">ThreadIQ · always on</p>
                </div>
                <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-sage-100 px-2.5 py-1 text-xs font-medium text-sage-700">
                  <span className="size-1.5 rounded-full bg-sage-600" />
                  Styling
                </span>
              </div>

              <div className="space-y-4 p-4 sm:p-5">
                <div className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-3 text-sm leading-relaxed text-primary-foreground shadow-sm">
                    Wedding on Saturday, budget-friendly. What should I wear?
                  </div>
                </div>

                <div className="flex items-end gap-2.5">
                  <div className="flex max-w-[90%] flex-col gap-1.5 rounded-2xl rounded-bl-md border border-border bg-card px-4 py-3 shadow-card">
                    <div className="flex items-center gap-2">
                      <Badge variant="soft">Outfit</Badge>
                      <Badge variant="outline" className="gap-1">
                        <CalendarDays className="size-3" />
                        Wedding
                      </Badge>
                      <Badge variant="gold" className="gap-1">
                        <Wallet className="size-3" />
                        Under $150
                      </Badge>
                    </div>
                    <p className="pt-1 text-sm leading-relaxed text-foreground">
                      A tailored look that respects the occasion and your budget. Here's the
                      foundation:
                    </p>
                    <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-[110px_1fr]">
                      <LookVisual
                        colors={MOCK_ITEMS.map((i) => i.suggestedColor)}
                        ratio="square"
                        className="hidden rounded-xl sm:block"
                      />
                      <div className="space-y-2.5 self-center">
                        {MOCK_ITEMS.map((item) => (
                          <div key={item.name} className="flex items-center gap-3">
                            <span
                              className="size-3.5 shrink-0 rounded-full border border-black/10"
                              style={{
                                background: (() => {
                                  const map: Record<string, string> = {
                                    Sage: "#8A9B7E",
                                    White: "#F4F0E8",
                                    Beige: "#D8C9AE",
                                  };
                                  return map[item.suggestedColor];
                                })(),
                              }}
                            />
                            <div>
                              <p className="text-sm font-medium leading-tight">{item.name}</p>
                              <p className="text-xs text-muted-foreground">{item.category}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
