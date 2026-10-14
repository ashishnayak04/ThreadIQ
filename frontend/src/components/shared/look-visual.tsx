"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { colorToHex } from "@/lib/constants/colors";
import type { OutfitItem } from "@/lib/api/types";

interface LookVisualProps {
  colors?: (string | null | undefined)[];
  className?: string;
  ratio?: "portrait" | "wide" | "square" | "banner";
  interactive?: boolean;
}

export function LookVisual({
  colors = [],
  className,
  ratio = "portrait",
  interactive = false,
}: LookVisualProps) {
  const c0 = colorToHex(colors[0], 0);
  const c1 = colorToHex(colors[1], 1);
  const c2 = colorToHex(colors[2], 2);

  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative w-full overflow-hidden border border-[#E5E0D8] bg-[#FAF8F5] select-none",
        ratio === "portrait" && "aspect-[3/4]",
        ratio === "wide" && "aspect-[16/10]",
        ratio === "square" && "aspect-square",
        ratio === "banner" && "aspect-[21/9]",
        interactive && "group-hover:opacity-95 transition-opacity",
        className,
      )}
    >
      {/* Editorial Swatch Composition Canvas */}
      <div className="absolute inset-0 p-6 flex flex-col justify-between">
        {/* Top Swatch Metadata */}
        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-[#6B665F]">
          <span>PALETTE HARMONY</span>
          <span>ATELIER SPECIMEN</span>
        </div>

        {/* Dynamic Color Blocks */}
        <div className="grid grid-cols-3 gap-2 my-auto h-2/3">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
            className="border border-[#141312]/15 flex flex-col justify-between p-2.5"
            style={{ backgroundColor: c0 }}
          >
            <span className="text-[9px] font-mono font-bold uppercase mix-blend-difference text-white">
              [01]
            </span>
            <span className="text-[10px] font-mono uppercase mix-blend-difference text-white truncate">
              BASE
            </span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, delay: 0.05 }}
            className="border border-[#141312]/15 flex flex-col justify-between p-2.5"
            style={{ backgroundColor: c1 }}
          >
            <span className="text-[9px] font-mono font-bold uppercase mix-blend-difference text-white">
              [02]
            </span>
            <span className="text-[10px] font-mono uppercase mix-blend-difference text-white truncate">
              LAYER
            </span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            className="border border-[#141312]/15 flex flex-col justify-between p-2.5"
            style={{ backgroundColor: c2 }}
          >
            <span className="text-[9px] font-mono font-bold uppercase mix-blend-difference text-white">
              [03]
            </span>
            <span className="text-[10px] font-mono uppercase mix-blend-difference text-white truncate">
              ACCENT
            </span>
          </motion.div>
        </div>

        {/* Bottom Swatch Ruler */}
        <div className="flex items-center gap-1">
          {[c0, c1, c2].map((hex, i) => (
            <span
              key={i}
              className="h-1 flex-1 border border-black/10"
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function OutfitItemChip({ item, index }: { item: OutfitItem; index: number }) {
  const hex = colorToHex(item.suggestedColor, index);

  return (
    <div className="group/item flex items-center justify-between gap-3 border border-[#E5E0D8] bg-[#FAF8F5] px-3.5 py-2 transition-colors hover:bg-[#F2ECE1]">
      <div className="flex items-center gap-3 min-w-0">
        <span
          className="size-3.5 shrink-0 border border-black/20"
          style={{ background: hex }}
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-[#141312]">{item.name}</p>
          <p className="truncate text-[10px] font-mono text-[#6B665F] uppercase">
            {item.category}
          </p>
        </div>
      </div>

      {item.suggestedColor ? (
        <span className="shrink-0 text-[10px] font-mono uppercase text-[#6B665F] border border-[#E5E0D8] bg-white px-2 py-0.5">
          {item.suggestedColor}
        </span>
      ) : null}
    </div>
  );
}
