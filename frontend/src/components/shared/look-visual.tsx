import { cn } from "@/lib/utils";
import { colorToHex } from "@/lib/constants/colors";
import type { OutfitItem } from "@/lib/api/types";

interface LookVisualProps {
  colors?: (string | null | undefined)[];
  className?: string;
  ratio?: "portrait" | "wide" | "square";
}

/**
 * Editorial flat-lay artwork: layered garment swatches rendered from the
 * outfit's colors. Doubles as the placeholder for future wardrobe imagery.
 */
export function LookVisual({ colors = [], className, ratio = "portrait" }: LookVisualProps) {
  const palette = [0, 1, 2].map((i) => colorToHex(colors[i], i));

  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative w-full overflow-hidden",
        ratio === "portrait" && "aspect-[4/5]",
        ratio === "wide" && "aspect-[16/10]",
        ratio === "square" && "aspect-square",
        className,
      )}
      style={{ background: `linear-gradient(150deg, ${palette[0]} 0%, #F3EEE3 90%)` }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(120%_120%_at_80%_0%,rgba(255,255,255,0.28),transparent_55%)]" />

      <div
        className="absolute left-[8%] top-[14%] h-[62%] w-[58%] -rotate-[14deg] rounded-[1.4rem] border border-white/30 shadow-lift"
        style={{ background: `linear-gradient(140deg, ${palette[1]} 0%, ${palette[1]} 100%)` }}
      />
      <div
        className="absolute right-[6%] top-[26%] h-[48%] w-[46%] rotate-[10deg] rounded-[1.2rem] border border-white/25"
        style={{ background: `linear-gradient(150deg, ${palette[2]} 0%, ${palette[2]} 100%)` }}
      />
      <div
        className="absolute bottom-[9%] left-[34%] h-[30%] w-[40%] -rotate-[4deg] rounded-[1.2rem] border border-white/20"
        style={{ background: "rgba(252,250,246,0.55)", backdropFilter: "blur(2px)" }}
      />

      <div className="absolute inset-0 bg-[radial-gradient(60%_40%_at_50%_50%,transparent_60%,rgba(42,38,32,0.14)_100%)]" />
    </div>
  );
}

export function OutfitItemChip({ item, index }: { item: OutfitItem; index: number }) {
  const hex = colorToHex(item.suggestedColor, index);
  return (
    <div className="flex items-start gap-3">
      <span
        className="mt-1 size-4 shrink-0 rounded-md border border-black/10"
        style={{ background: hex }}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-foreground">{item.name}</p>
        <p className="text-xs text-muted-foreground">
          {item.category}
          {item.suggestedColor ? ` · ${item.suggestedColor}` : ""}
        </p>
      </div>
    </div>
  );
}
