"use client";

import { LookVisual, OutfitItemChip } from "@/components/shared/look-visual";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
      <DialogContent className="max-h-[90dvh] overflow-y-auto gap-6 sm:max-w-xl bg-[#FAF8F5] border border-[#141312] p-8 rounded-none">
        <div className="mx-auto w-full max-w-[300px]">
          <LookVisual
            ratio="portrait"
            colors={(look.items ?? []).map((i) => i.suggestedColor)}
            className="border border-[#141312]"
          />
        </div>

        <DialogHeader className="space-y-2 text-left">
          <div className="flex flex-wrap items-center gap-2">
            {look.occasion ? (
              <span className="border border-[#141312] bg-[#141312] px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase text-[#FAF8F5]">
                {look.occasion}
              </span>
            ) : null}
            <span className="text-[10px] font-mono text-[#6B665F] uppercase">
              SAVED {formatRelativeTime(look.createdAt)}
            </span>
          </div>
          <DialogTitle className="font-display text-2xl sm:text-3xl font-bold text-[#141312]">
            {look.title}
          </DialogTitle>
          {look.description ? (
            <DialogDescription className="text-xs sm:text-sm leading-relaxed text-[#524F4A] font-sans">
              {look.description}
            </DialogDescription>
          ) : null}
        </DialogHeader>

        {look.note ? (
          <div className="border border-[#E5E0D8] bg-[#F2ECE1] p-4">
            <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#6B665F]">
              Stylist / Personal Note:
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#141312]">{look.note}</p>
          </div>
        ) : null}

        {look.items && look.items.length > 0 ? (
          <div className="border-t border-[#E5E0D8] pt-4">
            <p className="mb-3 text-[10px] font-mono font-bold uppercase tracking-wider text-[#8C867D]">
              Garment Composition ({look.items.length} pieces):
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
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
