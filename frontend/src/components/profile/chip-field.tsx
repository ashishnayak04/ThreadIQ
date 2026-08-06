"use client";

import { useState } from "react";
import { Check, Plus, X } from "lucide-react";

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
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
        <Label>{label}</Label>
        {description ? (
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p>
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
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-all duration-200",
                isSelected
                  ? "border-sage-600 bg-sage-600 text-sage-50 shadow-card"
                  : "border-border bg-card text-foreground hover:border-sage-300 hover:bg-sage-50",
              )}
            >
              {swatches ? (
                <span
                  className="size-3 rounded-full ring-1 ring-black/10"
                  style={{ backgroundColor: colorToHex(chip) }}
                  aria-hidden
                />
              ) : null}
              {chip}
              {isSelected ? <Check className="size-3.5" /> : null}
              {isCustom && !isSelected ? <X className="size-3.5 text-muted-foreground" /> : null}
            </button>
          );
        })}
      </div>

      {allowCustom ? (
        <div className="flex items-center gap-2">
          <Input
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustom();
              }
            }}
            placeholder={`Add your own ${label.toLowerCase()}…`}
            maxLength={30}
            className="h-9 w-64 max-w-full text-sm"
          />
          <button
            type="button"
            onClick={addCustom}
            disabled={!custom.trim() || selected.length >= max}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:border-sage-300 hover:text-sage-700 disabled:opacity-40"
            aria-label="Add"
          >
            <Plus className="size-4" />
          </button>
        </div>
      ) : null}

      <p className="text-[11px] text-muted-foreground">
        {selected.length}/{max} selected
      </p>
    </div>
  );
}
