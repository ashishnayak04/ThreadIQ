"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Archive,
  ArrowUpRight,
  MessagesSquare,
  Plus,
  Search,
  Sparkles,
} from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useCreateSession, useSessions } from "@/lib/hooks/use-chat";
import { cn, formatRelativeTime } from "@/lib/utils";

function HistorySkeleton() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-11 w-full max-w-md" />
      <div className="space-y-2.5">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-20" />
        ))}
      </div>
    </div>
  );
}

export default function HistoryPage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const sessions = useSessions(1, 100);
  const createSession = useCreateSession();

  const items = sessions.data?.items ?? [];
  const filtered = query.trim()
    ? items.filter((s) => s.title.toLowerCase().includes(query.trim().toLowerCase()))
    : items;

  const handleNew = () => {
    createSession.mutate(undefined, {
      onSuccess: (data) => router.push(`/stylist/${data.session.id}`),
    });
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Your archive"
        title="Conversation history"
        description="Every styling session with your AI stylist, ready to pick back up."
        actions={
          <Button onClick={handleNew} disabled={createSession.isPending}>
            {createSession.isPending ? <Sparkles className="size-4 animate-pulse" /> : <Plus className="size-4" />}
            {createSession.isPending ? "Starting…" : "New conversation"}
          </Button>
        }
      />

      {sessions.isPending ? (
        <HistorySkeleton />
      ) : sessions.isError ? (
        <ErrorState title="Couldn't load your history" onRetry={() => sessions.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={MessagesSquare}
          title="No conversations yet"
          description="Ask your stylist about an outfit and it'll show up here."
          action={
            <Button onClick={handleNew} disabled={createSession.isPending}>
              <Sparkles className="size-4" />
              Start styling
            </Button>
          }
        />
      ) : (
        <>
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search conversations"
              className="h-11 w-full rounded-xl border border-input bg-card pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-sage-400 focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="space-y-2.5">
            {filtered.map((session) => (
              <Link
                key={session.id}
                href={`/stylist/${session.id}`}
                className="group flex items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift"
              >
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-xl",
                    session.status === "ARCHIVED" ? "bg-sand-100 text-sand-600" : "bg-sage-100 text-sage-700",
                  )}
                >
                  {session.status === "ARCHIVED" ? (
                    <Archive className="size-4.5" strokeWidth={1.75} />
                  ) : (
                    <MessagesSquare className="size-4.5" strokeWidth={1.75} />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{session.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {session.lastMessageAt
                      ? `Last message ${formatRelativeTime(session.lastMessageAt)}`
                      : "New conversation"}
                  </p>
                </div>
                <div className="hidden shrink-0 text-right sm:block">
                  <p className="text-xs text-muted-foreground">{formatRelativeTime(session.createdAt)}</p>
                  {session.status === "ARCHIVED" ? (
                    <p className="text-[11px] font-medium uppercase tracking-wide text-sand-600">Archived</p>
                  ) : null}
                </div>
                <ArrowUpRight className="size-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            ))}

            {filtered.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                No conversations match "{query}".
              </p>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}
