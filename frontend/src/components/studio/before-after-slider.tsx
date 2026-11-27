"use client";

import { useState } from "react";

interface BeforeAfterSliderProps {
  beforeUrl: string;
  afterUrl: string;
  beforeLabel?: string;
  afterLabel?: string;
}

export function BeforeAfterSlider({
  beforeUrl,
  afterUrl,
  beforeLabel = "Original",
  afterLabel = "Virtual Try-On",
}: BeforeAfterSliderProps) {
  const [position, setPosition] = useState(50);

  return (
    <div className="space-y-2">
      <div className="relative aspect-[3/4] w-full select-none overflow-hidden border border-[#E5E0D8] bg-[#F2ECE1]">
        {/* After (full background) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={afterUrl}
          alt={afterLabel}
          className="absolute inset-0 h-full w-full object-cover"
          draggable={false}
        />

        {/* Before (clipped by slider position) */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={beforeUrl}
            alt={beforeLabel}
            className="h-full w-full object-cover"
            draggable={false}
          />
        </div>

        {/* Divider line */}
        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#FAF8F5] shadow-[0_0_8px_rgba(0,0,0,0.6)]"
          style={{ left: `${position}%` }}
        >
          <div className="absolute left-1/2 top-1/2 flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center border border-[#141312] bg-[#FAF8F5] text-[10px] font-mono font-bold text-[#141312] shadow">
            ↔
          </div>
        </div>

        {/* Corner labels */}
        <span className="pointer-events-none absolute left-2.5 top-2.5 border border-[#FAF8F5]/40 bg-[#141312]/75 px-2 py-0.5 text-[10px] font-mono uppercase tracking-widest text-[#FAF8F5]">
          {beforeLabel}
        </span>
        <span className="pointer-events-none absolute right-2.5 top-2.5 border border-[#FAF8F5]/40 bg-[#141312]/75 px-2 py-0.5 text-[10px] font-mono uppercase tracking-widest text-[#FAF8F5]">
          {afterLabel}
        </span>

        {/* Invisible accessible range overlay for smooth mouse/touch/keyboard dragging */}
        <input
          type="range"
          min={0}
          max={100}
          value={position}
          aria-label="Compare original and virtual try-on"
          onChange={(e) => setPosition(Number(e.target.value))}
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>

      <p className="text-center text-[10px] font-mono uppercase tracking-widest text-[#6B665F]">
        Drag slider to compare before & after
      </p>
    </div>
  );
}
