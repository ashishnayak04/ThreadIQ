"use client";

import { useState } from "react";
import { Heart, Loader2, Trash2, ArrowUpRight } from "lucide-react";

import { LookVisual } from "@/components/shared/look-visual";
import { LookDetailDialog } from "@/components/looks/look-detail-dialog";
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
  const items = Array.isArray(look.items) ? look.items : [];
  const isPublicShare =
    !Array.isArray(look.items) && look.items?.sharePublic === true;

  return (
    <>
      <div className="group border border-[#E5E0D8] bg-[#FAF8F5] transition-colors hover:border-[#141312]">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="relative block w-full text-left p-4 pb-0 cursor-pointer focus:outline-none"
          aria-label={`Open ${look.title}`}
        >
          {look.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={look.imageUrl}
              alt={look.title}
              className="aspect-[3/4] w-full object-contain bg-[#F2ECE1]"
            />
          ) : (
            <LookVisual
              colors={items.map((i) => i.suggestedColor)}
              ratio="portrait"
            />
          )}
          {look.occasion ? (
            <span className="absolute left-6 top-6 border border-[#141312] bg-[#FAF8F5] px-2 py-0.5 text-[10px] font-mono font-bold uppercase text-[#141312]">
              {look.occasion}
            </span>
          ) : null}
        </button>

        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate font-display text-base font-bold text-[#141312]">
                {look.title}
              </h3>
              <p className="mt-0.5 text-[10px] font-mono text-[#6B665F] uppercase">
                SAVED {formatRelativeTime(look.createdAt)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onDelete(look.id)}
              disabled={deleting}
              className="flex size-7 shrink-0 items-center justify-center border border-transparent text-[#8C867D] transition-colors hover:border-[#9E2A1B] hover:text-[#9E2A1B] disabled:opacity-50"
              aria-label="Remove look"
            >
              {deleting ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Trash2 className="size-3.5" />
              )}
            </button>
          </div>

          {look.note && !isPublicShare ? (
            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#524F4A] font-sans">
              {look.note}
            </p>
          ) : null}

          <div className="mt-4 pt-3 border-t border-[#E5E0D8] flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex items-center gap-1 font-bold text-[11px] uppercase tracking-wider text-[#141312] hover:underline"
            >
              <span>View look</span>
              <ArrowUpRight className="size-3" />
            </button>
            <span className="font-mono text-[10px] text-[#6B665F]">
              {items.length} PIECES
            </span>
          </div>
        </div>
      </div>

      <LookDetailDialog look={look} open={open} onOpenChange={setOpen} />
    </>
  );
}

export function LookGridEmpty() {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center p-8">
      <div className="border border-[#141312] p-3 bg-white">
        <Heart className="size-6 text-[#141312]" />
      </div>
      <h2 className="font-display text-xl font-bold text-[#141312]">
        No Looks Saved Yet
      </h2>
      <p className="max-w-sm text-xs sm:text-sm leading-relaxed text-[#524F4A]">
        When your AI stylist generates an outfit you love, click the save button
        to keep it in your wardrobe lookbook.
      </p>
    </div>
  );
}
