"use client";

import { CalendarDays, Bookmark, BookmarkCheck, Sparkles, DollarSign } from "lucide-react";

import { LookVisual, OutfitItemChip } from "@/components/shared/look-visual";
import type { Recommendation, RecommendationType } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const TYPE_LABEL: Record<RecommendationType, string> = {
  OUTFIT: "Editorial Look",
  LOOK: "Curated Ensemble",
  SHOPPING: "Wardrobe Investment",
  TIP: "Styling Note",
  OTHER: "Fashion Intelligence",
};

interface RecommendationCardProps {
  recommendation: Recommendation;
  onSave?: (recommendation: Recommendation) => void;
  onOpen?: (recommendation: Recommendation) => void;
  saved?: boolean;
  saving?: boolean;
  className?: string;
  compact?: boolean;
}

export function RecommendationCard({
  recommendation,
  onSave,
  onOpen,
  saved,
  saving,
  className,
  compact,
}: RecommendationCardProps) {
  const items = recommendation.outfitItems ?? [];

  return (
    <div
      className={cn(
        "group relative flex flex-col border border-[#E5E0D8] bg-[#FAF8F5] transition-colors hover:border-[#141312]",
        className,
      )}
    >
      {/* Visual Canvas Area */}
      <div className="relative p-4 pb-0">
        <LookVisual
          colors={items.map((i) => i.suggestedColor)}
          ratio={compact ? "wide" : "portrait"}
          interactive
        />

        {/* Floating Category & Occasion Badges */}
        <div className="absolute left-6 top-6 flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 border border-[#141312] bg-[#FAF8F5] px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider text-[#141312]">
            <Sparkles className="size-2.5" />
            {TYPE_LABEL[recommendation.type]}
          </span>
          {recommendation.occasion ? (
            <span className="inline-flex items-center gap-1 border border-[#E5E0D8] bg-white px-2 py-0.5 text-[10px] font-mono uppercase tracking-wide text-[#524F4A]">
              <CalendarDays className="size-2.5 text-[#8C867D]" />
              {recommendation.occasion}
            </span>
          ) : null}
        </div>

        {/* 1-Click Bookmark Button */}
        {onSave ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSave(recommendation);
            }}
            disabled={saved || saving}
            aria-label={saved ? "Saved in wardrobe" : "Save to wardrobe"}
            className={cn(
              "absolute right-6 top-6 flex size-8 items-center justify-center border transition-colors",
              saved
                ? "border-[#141312] bg-[#141312] text-[#FAF8F5]"
                : "border-[#141312] bg-[#FAF8F5] text-[#141312] hover:bg-[#141312] hover:text-[#FAF8F5]",
            )}
          >
            {saved ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
          </button>
        ) : null}
      </div>

      {/* Card Content & Outfit Details */}
      <div className="flex flex-1 flex-col justify-between p-6">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#141312]">
              {recommendation.title}
            </h3>
            {recommendation.budgetEstimate ? (
              <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 border border-[#E5E0D8] bg-white px-2 py-0.5 text-[10px] font-mono font-semibold text-[#141312]">
                <DollarSign className="size-3" />
                {recommendation.budgetEstimate}
              </span>
            ) : null}
          </div>

          {recommendation.description ? (
            <p
              className={cn(
                "text-xs leading-relaxed text-[#524F4A] font-sans",
                compact ? "line-clamp-2" : "line-clamp-3",
              )}
            >
              {recommendation.description}
            </p>
          ) : null}

          {/* Outfit Items Breakdown */}
          {items.length > 0 ? (
            <div className="space-y-1.5 pt-2">
              <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#8C867D]">
                Garment Composition:
              </p>
              <div className="space-y-1.5">
                {items.slice(0, compact ? 2 : 3).map((item, index) => (
                  <OutfitItemChip key={`${item.name}-${index}`} item={item} index={index} />
                ))}
                {items.length > (compact ? 2 : 3) ? (
                  <p className="text-[11px] font-mono text-[#6B665F] pt-0.5">
                    +{items.length - (compact ? 2 : 3)} more curated items
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        {/* Action Controls */}
        {(onSave || onOpen) && !compact ? (
          <div className="flex items-center gap-3 pt-5 border-t border-[#E5E0D8] mt-4">
            {onOpen ? (
              <button
                type="button"
                className="flex-1 border border-[#141312] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#141312] transition-colors hover:bg-[#141312] hover:text-[#FAF8F5]"
                onClick={() => onOpen(recommendation)}
              >
                Inspect Look
              </button>
            ) : null}
            {onSave ? (
              <button
                type="button"
                className={cn(
                  "flex-1 border px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5",
                  saved
                    ? "border-[#141312] bg-[#141312] text-[#FAF8F5]"
                    : "border-[#141312] bg-[#FAF8F5] text-[#141312] hover:bg-[#141312] hover:text-[#FAF8F5]",
                )}
                disabled={saved || saving}
                onClick={() => onSave(recommendation)}
              >
                {saved ? (
                  <>
                    <BookmarkCheck className="size-3.5" />
                    <span>In Wardrobe</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="size-3.5" />
                    <span>Save Look</span>
                  </>
                )}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function RecommendationHeader({
  recommendation,
  className,
}: {
  recommendation: Recommendation;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <span className="border border-[#141312] bg-[#141312] px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase text-[#FAF8F5]">
        {TYPE_LABEL[recommendation.type]}
      </span>
      {recommendation.occasion ? (
        <span className="border border-[#E5E0D8] bg-white px-2 py-0.5 text-[10px] font-mono uppercase text-[#524F4A] flex items-center gap-1">
          <CalendarDays className="size-3" />
          {recommendation.occasion}
        </span>
      ) : null}
      {recommendation.budgetEstimate ? (
        <span className="border border-[#E5E0D8] bg-white px-2 py-0.5 text-[10px] font-mono font-semibold text-[#141312] flex items-center gap-1">
          <DollarSign className="size-3" />
          {recommendation.budgetEstimate}
        </span>
      ) : null}
    </div>
  );
}
