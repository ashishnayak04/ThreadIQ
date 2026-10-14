"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowRight,
  MessagesSquare,
  Plus,
  Search,
} from "lucide-react";

import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { useCreateSession, useSessions } from "@/lib/hooks/use-chat";
import { formatRelativeTime } from "@/lib/utils";

function HistorySkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-full max-w-md" />
      <div className="space-y-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-16" />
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
    <div className="space-y-10">
      <PageHeader
        eyebrow="SESSION ARCHIVE"
        title="Styling Consultations"
        description="All past styling briefs, lookbook recommendations, and personal outfit dialogues."
        actions={
          <button
            onClick={handleNew}
            disabled={createSession.isPending}
            className="flex items-center gap-2 border border-[#141312] bg-[#141312] px-6 py-3 text-xs font-bold uppercase tracking-widest text-[#FAF8F5] transition-colors hover:bg-[#262422] disabled:opacity-50"
          >
            <Plus className="size-4" />
            <span>{createSession.isPending ? "Starting…" : "New Consultation"}</span>
          </button>
        }
      />

      {sessions.isPending ? (
        <HistorySkeleton />
      ) : sessions.isError ? (
        <ErrorState title="Could not load consultation history" onRetry={() => sessions.refetch()} />
      ) : items.length === 0 ? (
        <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-10 text-center">
          <MessagesSquare className="size-8 text-[#8C867D] mx-auto mb-3" />
          <h3 className="font-display text-xl font-bold text-[#141312]">No Consultations Yet</h3>
          <p className="mt-1 max-w-sm mx-auto text-xs text-[#524F4A]">
            When you ask your AI stylist for outfits, all your sessions will be archived here.
          </p>
          <button
            onClick={handleNew}
            className="mt-6 border border-[#141312] bg-[#141312] px-6 py-2.5 text-xs font-bold uppercase tracking-widest text-[#FAF8F5]"
          >
            Start First Consultation
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8C867D]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search past consultations…"
              className="h-10 w-full border border-[#E5E0D8] bg-[#FAF8F5] pl-10 pr-4 text-xs font-sans text-[#141312] placeholder:text-[#8C867D] focus:border-[#141312] focus:outline-none"
            />
          </div>

          <div className="border-t border-l border-[#E5E0D8]">
            {filtered.map((session, idx) => (
              <Link
                key={session.id}
                href={`/stylist/${session.id}`}
                className="group flex items-center justify-between border-r border-b border-[#E5E0D8] bg-[#FAF8F5] p-5 transition-colors hover:bg-[#F2ECE1]"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="font-mono text-xs font-bold text-[#8C867D]">
                    [{String(idx + 1).padStart(2, "0")}]
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#141312] group-hover:underline">
                      {session.title}
                    </p>
                    <p className="text-[11px] font-mono text-[#6B665F] uppercase">
                      {session.lastMessageAt
                        ? `LAST MESSAGE ${formatRelativeTime(session.lastMessageAt)}`
                        : "NEW CONSULTATION"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <span className="hidden sm:inline font-mono text-[10px] text-[#8C867D] uppercase">
                    {formatRelativeTime(session.createdAt)}
                  </span>
                  <ArrowRight className="size-4 text-[#141312] transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))}

            {filtered.length === 0 ? (
              <p className="border-r border-b border-[#E5E0D8] p-10 text-center text-xs text-[#6B665F]">
                No consultations match "{query}".
              </p>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
