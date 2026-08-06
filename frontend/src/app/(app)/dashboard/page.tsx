"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Heart,
  MessagesSquare,
  Shirt,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import { motion } from "framer-motion";

import { RecommendationCard } from "@/components/shared/recommendation-card";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useCreateSession, useSaveLook } from "@/lib/hooks/use-chat";
import { useDashboardSummary } from "@/lib/hooks/use-dashboard";
import { useStyleProfile } from "@/lib/hooks/use-style-profile";
import { useAuthStore } from "@/lib/store/auth";
import { formatRelativeTime } from "@/lib/utils";

const SUGGESTED_PROMPTS = [
  "What should I wear to a job interview?",
  "Build me a summer weekend wardrobe",
  "A casual outfit for a first date",
  "What colors suit navy blue?",
];

function greeting() {
  const hour = new Date().getHours();
  if (hour < 5) return "Working late";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function StatCard({
  icon: Icon,
  label,
  value,
  href,
}: {
  icon: typeof MessagesSquare;
  label: string;
  value: number;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="group rounded-2xl border border-border bg-card p-5 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift"
    >
      <div className="flex items-center justify-between">
        <span className="flex size-9 items-center justify-center rounded-xl bg-sage-100 text-sage-700">
          <Icon className="size-4.5" strokeWidth={1.75} />
        </span>
        <ArrowUpRight className="size-4 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </div>
      <p className="mt-4 font-display text-2xl font-semibold">{value}</p>
      <p className="text-sm text-muted-foreground">{label}</p>
    </Link>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Skeleton className="h-72 lg:col-span-2" />
        <Skeleton className="h-72" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const summary = useDashboardSummary();
  const profile = useStyleProfile();
  const saveLook = useSaveLook();
  const createSession = useCreateSession();

  const handleNewConversation = () => {
    createSession.mutate(undefined, {
      onSuccess: (data) => router.push(`/stylist/${data.session.id}`),
    });
  };

  if (summary.isError) {
    return (
      <ErrorState
        title="Couldn't load your dashboard"
        onRetry={() => summary.refetch()}
      />
    );
  }

  if (summary.isPending || !summary.data) return <DashboardSkeleton />;

  const { stats, recentSessions, recentSavedLooks } = summary.data;
  const hasProfile = Boolean(profile.data?.styleProfile);
  const firstName = user?.firstName ?? "there";

  return (
    <div className="space-y-10">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      >
        <PageHeader
          eyebrow={greeting()}
          title={
            <>
              {firstName}, let's look{" "}
              <span className="italic text-sage-600">sharp</span> today.
            </>
          }
          description="Your stylist has been thinking about you. Here's what's happening."
          actions={
            <Button onClick={handleNewConversation} disabled={createSession.isPending}>
              <Sparkles className="size-4" />
              {createSession.isPending ? "Starting…" : "Ask your stylist"}
            </Button>
          }
        />
      </motion.div>

      {!hasProfile ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
        >
          <Card className="overflow-hidden border-sage-200 bg-sage-50">
            <CardContent className="flex flex-col items-start gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sage-600 text-sage-50">
                  <WandSparkles className="size-5" strokeWidth={1.75} />
                </span>
                <div>
                  <h3 className="font-display text-lg font-semibold">
                    Fine-tune your style profile
                  </h3>
                  <p className="mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">
                    Tell us your favorite colors, budget, and go-to occasions — every
                    recommendation gets noticeably better.
                  </p>
                </div>
              </div>
              <Button asChild variant="default" className="shrink-0">
                <Link href="/profile">Build my profile</Link>
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={MessagesSquare} label="Conversations" value={stats.sessions} href="/history" />
        <StatCard icon={Shirt} label="Styled looks" value={stats.recommendations} href="/stylist" />
        <StatCard icon={Heart} label="Saved looks" value={stats.savedLooks} href="/looks" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Recent conversations</h2>
            <Button asChild variant="ghost" size="sm">
              <Link href="/history">View all</Link>
            </Button>
          </div>

          {recentSessions.length === 0 ? (
            <EmptyState
              icon={MessagesSquare}
              title="No conversations yet"
              description="Start chatting with your stylist — the first look is on us."
              action={
                <Button onClick={handleNewConversation} disabled={createSession.isPending}>
                  <Sparkles className="size-4" />
                  Start a conversation
                </Button>
              }
            />
          ) : (
            <div className="space-y-2.5">
              {recentSessions.map((session) => (
                <Link
                  key={session.id}
                  href={`/stylist/${session.id}`}
                  className="group flex items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sand-100 text-sand-700">
                    <MessagesSquare className="size-4.5" strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{session.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {session.lastMessageAt
                        ? `Last message ${formatRelativeTime(session.lastMessageAt)}`
                        : "New conversation"}
                    </p>
                  </div>
                  <ArrowUpRight className="size-4 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Quick starts</h2>
          </div>
          <Card className="p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Ask your stylist
            </p>
            <div className="mt-3 space-y-2">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() =>
                    router.push(`/stylist?prompt=${encodeURIComponent(prompt)}`)
                  }
                  className="w-full rounded-xl border border-border/70 bg-background/60 px-3.5 py-3 text-left text-sm leading-snug text-foreground transition-all duration-200 hover:border-sage-300 hover:bg-sage-50 hover:text-sage-900"
                >
                  {prompt}
                </button>
              ))}
            </div>
            {recentSavedLooks.length > 0 ? (
              <div className="mt-6 border-t border-border/70 pt-5">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  From your looks
                </p>
                <div className="mt-3 space-y-2">
                  {recentSavedLooks.slice(0, 3).map((look) => (
                    <Link
                      key={look.id}
                      href="/looks"
                      className="flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-sand-50"
                    >
                      <span className="text-sm font-medium">{look.title}</span>
                      <span className="ml-auto text-xs text-muted-foreground">
                        {formatRelativeTime(look.createdAt)}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </Card>
        </div>
      </div>

      {summary.data.recentRecommendations.length > 0 ? (
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Recently styled for you</h2>
            <Button asChild variant="ghost" size="sm">
              <Link href="/stylist">Ask for more</Link>
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {summary.data.recentRecommendations.map((recommendation) => (
              <RecommendationCard
                key={recommendation.id}
                recommendation={recommendation}
                compact
                onSave={(rec) => saveLook.mutate(rec.id)}
                saving={saveLook.isPending}
                onOpen={(rec) =>
                  rec.sessionId
                    ? router.push(`/stylist/${rec.sessionId}`)
                    : router.push("/stylist")
                }
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
