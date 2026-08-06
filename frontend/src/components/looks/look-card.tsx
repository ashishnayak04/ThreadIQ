"use client";

import { useState } from "react";
import { Heart, Loader2, Trash2 } from "lucide-react";

import { LookVisual } from "@/components/shared/look-visual";
import { LookDetailDialog } from "@/components/looks/look-detail-dialog";
import { Badge } from "@/components/ui/badge";
import { formatRelativeTime } from "@/lib/utils";
import type { SavedLook } from "@/lib/api/types";

export function LookCard({
  look,
  onDelete,
  deleting,
}: {
  look: SavedLook;
  onDelete: (id: string) => void;
  deleting?: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="group overflow-hidden rounded-2xl border border-border bg-card shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="relative block w-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={`Open ${look.title}`}
        >
          <LookVisual colors={(look.items ?? []).map((i) => i.suggestedColor)} />
          {look.occasion ? (
            <Badge variant="soft" className="absolute left-3 top-3">
              {look.occasion}
            </Badge>
          ) : null}
          <span className="absolute inset-0 bg-gradient-to-t from-sand-950/35 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        </button>

        <div className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold">{look.title}</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Saved {formatRelativeTime(look.createdAt)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onDelete(look.id)}
              disabled={deleting}
              className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
              aria-label="Remove look"
            >
              {deleting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Trash2 className="size-4" />
              )}
            </button>
          </div>

          {look.note ? (
            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              {look.note}
            </p>
          ) : null}
        </div>
      </div>

      <LookDetailDialog look={look} open={open} onOpenChange={setOpen} />
    </>
  );
}

export function LookGridEmpty() {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-sand-100 text-sand-700">
        <Heart className="size-6" strokeWidth={1.75} />
      </span>
      <h2 className="font-display text-xl font-semibold">Nothing saved yet</h2>
      <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
        Tap the heart on any look your stylist creates and it'll live here, ready when you are.
      </p>
    </div>
  );
}
