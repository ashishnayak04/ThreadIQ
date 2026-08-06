"use client";

import { useState } from "react";
import { Heart } from "lucide-react";

import { LookCard, LookGridEmpty } from "@/components/looks/look-card";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useDeleteSavedLook, useSavedLooks } from "@/lib/hooks/use-chat";
import { cn } from "@/lib/utils";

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
    <div className="space-y-8">
      <PageHeader
        eyebrow="Your collection"
        title="Saved looks"
        description={
          pagination && pagination.total > 0
            ? `${pagination.total} look${pagination.total === 1 ? "" : "s"} saved from your stylist.`
            : "Looks you've loved, kept in one place."
        }
      />

      {looks.isPending ? (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[4/5]" />
          ))}
        </div>
      ) : looks.isError ? (
        <ErrorState title="Couldn't load your looks" onRetry={() => looks.refetch()} />
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/40">
          <LookGridEmpty />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 xl:grid-cols-4">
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
            <div className="flex items-center justify-center gap-3">
              <Button
                variant="ghost"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={!pagination.hasPrevPage}
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <Button
                variant="ghost"
                onClick={() => setPage((p) => p + 1)}
                disabled={!pagination.hasNextPage}
              >
                Next
              </Button>
            </div>
          ) : null}
        </>
      )}

      <p className={cn("flex items-center justify-center gap-1.5 text-xs text-muted-foreground")}>
        <Heart className="size-3.5" /> Saved looks are just for you — they never appear on your
        public profile (because there isn't one).
      </p>
    </div>
  );
}
