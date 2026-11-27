"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";

import { LookCard, LookGridEmpty } from "@/components/looks/look-card";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { useDeleteSavedLook, useSavedLooks } from "@/lib/hooks/use-chat";

export default function LooksPage() {
  const [page, setPage] = useState(1);
  const looks = useSavedLooks(page, 24);
  const removeLook = useDeleteSavedLook();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const items = looks.data?.items ?? [];
  const pagination = looks.data?.pagination;

  const handleDelete = (id: string) => {
    setDeletingId(id);
    removeLook.mutate(id, { onSettled: () => setDeletingId(null) });
  };

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="WARDROBE REPOSITORY"
        title="Saved Outfits & Lookbook"
        description={
          pagination && pagination.total > 0
            ? `You have ${pagination.total} curated outfit${pagination.total === 1 ? "" : "s"} saved from your stylist sessions.`
            : "Your personal archive of styled outfits, color palettes, and curated looks."
        }
        actions={
          <Link
            href="/try-on"
            className="flex items-center gap-2 border border-[#141312] bg-[#141312] px-6 py-3 text-xs font-bold uppercase tracking-widest text-[#FAF8F5] transition-colors hover:bg-[#262422]"
          >
            <Plus className="size-4" />
            <span>Open Try-On Studio</span>
          </Link>
        }
      />

      {looks.isPending ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[3/4]" />
          ))}
        </div>
      ) : looks.isError ? (
        <ErrorState title="Could not load your looks" onRetry={() => looks.refetch()} />
      ) : items.length === 0 ? (
        <div className="border border-[#E5E0D8] bg-[#FAF8F5]">
          <LookGridEmpty />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {items.map((look) => (
              <LookCard
                key={look.id}
                look={look}
                onDelete={handleDelete}
                deleting={deletingId === look.id}
              />
            ))}
          </div>

          {pagination && pagination.totalPages > 1 ? (
            <div className="flex items-center justify-center gap-4 pt-6 border-t border-[#E5E0D8]">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={!pagination.hasPrevPage}
                className="border border-[#141312] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#141312] disabled:opacity-30"
              >
                Previous
              </button>
              <span className="text-xs font-mono text-[#6B665F]">
                PAGE {pagination.page} OF {pagination.totalPages}
              </span>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={!pagination.hasNextPage}
                className="border border-[#141312] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#141312] disabled:opacity-30"
              >
                Next
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
