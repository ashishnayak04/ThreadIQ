import { CalendarDays, Wallet } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LookVisual, OutfitItemChip } from "@/components/shared/look-visual";
import type { Recommendation, RecommendationType } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const TYPE_LABEL: Record<RecommendationType, string> = {
  OUTFIT: "Outfit",
  LOOK: "Look",
  SHOPPING: "Shopping",
  TIP: "Styling tip",
  OTHER: "Style note",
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
    <Card
      className={cn(
        "group overflow-hidden transition-all duration-300 hover:shadow-lift hover:-translate-y-0.5",
        className,
      )}
    >
      <div className="relative">
        <LookVisual colors={items.map((i) => i.suggestedColor)} />
        <div className="absolute left-3 top-3 flex gap-2">
          <Badge variant="soft">{TYPE_LABEL[recommendation.type]}</Badge>
          {recommendation.occasion ? (
            <Badge variant="outline" className="bg-card/70 backdrop-blur-sm">
              {recommendation.occasion}
            </Badge>
          ) : null}
        </div>
      </div>

      <div className="space-y-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-[1.05rem] font-semibold leading-snug">
            {recommendation.title}
          </h3>
          {recommendation.budgetEstimate ? (
            <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full bg-sand-100 px-2.5 py-1 text-xs font-medium text-sand-700">
              <Wallet className="size-3" />
              {recommendation.budgetEstimate}
            </span>
          ) : null}
        </div>

        {recommendation.description ? (
          <p className={cn("text-sm leading-relaxed text-muted-foreground", compact ? "line-clamp-2" : "line-clamp-3")}>
            {recommendation.description}
          </p>
        ) : null}

        {items.length > 0 ? (
          <div className="space-y-2.5 border-t border-border/70 pt-3">
            {items.slice(0, compact ? 2 : 3).map((item, index) => (
              <OutfitItemChip key={`${item.name}-${index}`} item={item} index={index} />
            ))}
          </div>
        ) : null}

        {(onSave || onOpen) && !compact ? (
          <div className="flex items-center gap-2 border-t border-border/70 pt-4">
            {onOpen ? (
              <Button variant="outline" size="sm" className="flex-1" onClick={() => onOpen(recommendation)}>
                View
              </Button>
            ) : null}
            {onSave ? (
              <Button
                variant={saved ? "soft" : "default"}
                size="sm"
                className="flex-1"
                disabled={saved || saving}
                onClick={() => onSave(recommendation)}
              >
                {saved ? "Saved" : "Save look"}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </Card>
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
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2", className)}>
      <Badge variant="soft">{TYPE_LABEL[recommendation.type]}</Badge>
      {recommendation.occasion ? (
        <Badge variant="outline" className="gap-1">
          <CalendarDays className="size-3" />
          {recommendation.occasion}
        </Badge>
      ) : null}
      {recommendation.budgetEstimate ? (
        <Badge variant="gold" className="gap-1">
          <Wallet className="size-3" />
          {recommendation.budgetEstimate}
        </Badge>
      ) : null}
    </div>
  );
}
