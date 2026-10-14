"use client";

import { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { colorToHex } from "@/lib/constants/colors";
import { cn } from "@/lib/utils";

export function ChipField({
  label,
  description,
  options,
  selected,
  onChange,
  allowCustom,
  swatches,
  max = 20,
}: {
  label: string;
  description?: string;
  options: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
  allowCustom?: boolean;
  swatches?: boolean;
  max?: number;
}) {
  const [custom, setCustom] = useState("");

  const toggle = (value: string) => {
    if (selected.includes(value)) {
      onChange(selected.filter((v) => v !== value));
    } else if (selected.length < max) {
      onChange([...selected, value]);
    }
  };

  const addCustom = () => {
    const value = custom.trim();
    if (!value || value.length > 30) return;
    if (!options.some((o) => o.toLowerCase() === value.toLowerCase()) && !selected.includes(value)) {
      onChange([...selected, value]);
    }
    setCustom("");
  };

  const allChips = [...options, ...selected.filter((s) => !options.includes(s))];

  return (
    <div className="space-y-3">
      <div>
        <label className="text-xs font-mono font-bold uppercase tracking-wider text-[#141312]">
          {label}
        </label>
        {description ? (
          <p className="mt-1 text-xs text-[#524F4A]">{description}</p>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-2">
        {allChips.map((chip) => {
          const isSelected = selected.includes(chip);
          const isCustom = !options.includes(chip);
          return (
            <button
              key={chip}
              type="button"
              onClick={() => toggle(chip)}
              className={cn(
                "inline-flex items-center gap-2 border px-3 py-1.5 text-xs font-medium transition-colors",
                isSelected
                  ? "border-[#141312] bg-[#141312] text-[#FAF8F5]"
                  : "border-[#E5E0D8] bg-[#FAF8F5] text-[#141312] hover:border-[#141312]",
              )}
            >
              {swatches ? (
                <span
                  className="size-3.5 border border-black/20"
                  style={{ backgroundColor: colorToHex(chip) }}
                  aria-hidden
                />
              ) : null}
              <span>{chip}</span>
              {isSelected ? <Check className="size-3.5" /> : null}
              {isCustom && !isSelected ? <X className="size-3.5 text-[#8C867D]" /> : null}
            </button>
          );
        })}
      </div>

      {allowCustom ? (
        <div className="flex items-center gap-2 pt-1">
          <input
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustom();
              }
            }}
            placeholder={`Add custom ${label.toLowerCase()}…`}
            maxLength={30}
            className="h-9 w-64 max-w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 text-xs text-[#141312] placeholder:text-[#8C867D] focus:border-[#141312] focus:outline-none"
          />
          <button
            type="button"
            onClick={addCustom}
            disabled={!custom.trim() || selected.length >= max}
            className="inline-flex size-9 shrink-0 items-center justify-center border border-[#141312] bg-[#141312] text-[#FAF8F5] disabled:opacity-40"
            aria-label="Add"
          >
            <Plus className="size-3.5" />
          </button>
        </div>
      ) : null}

      <p className="text-[10px] font-mono text-[#8C867D] uppercase">
        {selected.length}/{max} SELECTED
      </p>
    </div>
  );
}
