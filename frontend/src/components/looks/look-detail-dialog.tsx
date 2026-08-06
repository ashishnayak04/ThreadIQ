"use client";

import { LookVisual, OutfitItemChip } from "@/components/shared/look-visual";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { formatRelativeTime } from "@/lib/utils";
import type { SavedLook } from "@/lib/api/types";

export function LookDetailDialog({
  look,
  open,
  onOpenChange,
}: {
  look: SavedLook;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto gap-5 sm:max-w-lg">
        <div className="mx-auto w-full max-w-[280px]">
          <LookVisual
            ratio="portrait"
            colors={(look.items ?? []).map((i) => i.suggestedColor)}
            className="rounded-2xl border border-border shadow-lift"
          />
        </div>

        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            {look.occasion ? <Badge variant="soft">{look.occasion}</Badge> : null}
            <span className="text-[11px] text-muted-foreground">
              Saved {formatRelativeTime(look.createdAt)}
            </span>
          </div>
          <DialogTitle className="text-2xl">{look.title}</DialogTitle>
          {look.description ? (
            <DialogDescription className="text-sm leading-relaxed">
              {look.description}
            </DialogDescription>
          ) : null}
        </DialogHeader>

        {look.note ? (
          <div className="rounded-xl bg-sand-50 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Your note
            </p>
            <p className="mt-1 text-sm leading-relaxed">{look.note}</p>
          </div>
        ) : null}

        {look.items && look.items.length > 0 ? (
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              The pieces
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {look.items.map((item, i) => (
                <OutfitItemChip key={`${item.name}-${i}`} item={item} index={i} />
              ))}
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
