"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Sparkles, Trash2 } from "lucide-react";

import { ChipField } from "@/components/profile/chip-field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AGE_GROUP_OPTIONS,
  BODY_TYPE_SUGGESTIONS,
  BUDGET_OPTIONS,
  COLOR_SUGGESTIONS,
  GENDER_OPTIONS,
  OCCASION_SUGGESTIONS,
  PRICE_CAP,
  STYLE_SUGGESTIONS,
} from "@/lib/constants/style-options";
import { colorToHex } from "@/lib/constants/colors";
import type { AgeGroup, BudgetRange, Gender, StyleProfile } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import {
  useDeleteStyleProfile,
  useUpsertStyleProfile,
} from "@/lib/hooks/use-style-profile";

interface Draft {
  gender: string;
  ageGroup: string;
  budget: BudgetRange | "";
  preferredStyles: string[];
  favoriteColors: string[];
  occasionPreferences: string[];
  bodyType: string;
  heightCm: string;
}

const EMPTY: Draft = {
  gender: "",
  ageGroup: "",
  budget: "",
  preferredStyles: [],
  favoriteColors: [],
  occasionPreferences: [],
  bodyType: "",
  heightCm: "",
};

function completeness(d: Draft): number {
  const present = [
    Boolean(d.gender),
    Boolean(d.ageGroup),
    Boolean(d.budget),
    d.preferredStyles.length > 0,
    d.favoriteColors.length > 0,
    d.occasionPreferences.length > 0,
  ].filter(Boolean).length;
  return Math.round((present / 6) * 100);
}

export function StyleProfileForm({ profile }: { profile: StyleProfile | null }) {
  const router = useRouter();
  const upsert = useUpsertStyleProfile();
  const remove = useDeleteStyleProfile();

  const [draft, setDraft] = useState<Draft>(() =>
    profile
      ? {
          gender: profile.gender,
          ageGroup: profile.ageGroup,
          budget: profile.budget,
          preferredStyles: profile.preferredStyles,
          favoriteColors: profile.favoriteColors,
          occasionPreferences: profile.occasionPreferences,
          bodyType: profile.bodyType ?? "",
          heightCm: profile.heightCm?.toString() ?? "",
        }
      : EMPTY,
  );
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const save = () => {
    setError(null);

    if (!draft.gender) return setError("Please select a gender preference.");
    if (!draft.ageGroup) return setError("Please select your age bracket.");
    if (!draft.budget) return setError("Please select your budget bracket.");

    let heightCm: number | null = null;
    if (draft.heightCm.trim()) {
      heightCm = Number(draft.heightCm);
      if (!Number.isFinite(heightCm) || heightCm < 80 || heightCm > 250) {
        return setError("Height must be a valid number between 80 and 250 cm.");
      }
    }

    upsert.mutate(
      {
        gender: draft.gender as Gender,
        ageGroup: draft.ageGroup as AgeGroup,
        budget: draft.budget as BudgetRange,
        preferredStyles: draft.preferredStyles.slice(0, 20),
        favoriteColors: draft.favoriteColors.slice(0, 20),
        occasionPreferences: draft.occasionPreferences.slice(0, 20),
        bodyType: draft.bodyType || null,
        heightCm,
      },
      {
        onSuccess: () => router.push("/dashboard"),
      },
    );
  };

  const isSaving = upsert.isPending;
  const pct = completeness(draft);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
      {/* Left Column: Calibration Form */}
      <div className="lg:col-span-8 space-y-8">
        {/* Basic Dimensions */}
        <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 sm:p-8">
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-[#141312] border-b border-[#E5E0D8] pb-3 mb-6">
            [01] PHYSICAL &amp; DEMOGRAPHIC ATTRIBUTES
          </h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="gender" className="text-xs font-mono font-bold uppercase tracking-wider text-[#141312]">
                Gender Fit
              </label>
              <Select value={draft.gender || undefined} onValueChange={(v) => set("gender", v)}>
                <SelectTrigger id="gender" className="h-10 border-[#E5E0D8] bg-[#FAF8F5] rounded-none">
                  <SelectValue placeholder="Select…" />
                </SelectTrigger>
                <SelectContent className="bg-[#FAF8F5] border-[#E5E0D8] rounded-none">
                  {GENDER_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value} className="text-xs">
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="age-group" className="text-xs font-mono font-bold uppercase tracking-wider text-[#141312]">
                Age Bracket
              </label>
              <Select value={draft.ageGroup || undefined} onValueChange={(v) => set("ageGroup", v)}>
                <SelectTrigger id="age-group" className="h-10 border-[#E5E0D8] bg-[#FAF8F5] rounded-none">
                  <SelectValue placeholder="Select…" />
                </SelectTrigger>
                <SelectContent className="bg-[#FAF8F5] border-[#E5E0D8] rounded-none">
                  {AGE_GROUP_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value} className="text-xs">
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="body-type" className="text-xs font-mono font-bold uppercase tracking-wider text-[#141312]">
                Body Silhouette
              </label>
              <Select value={draft.bodyType || undefined} onValueChange={(v) => set("bodyType", v)}>
                <SelectTrigger id="body-type" className="h-10 border-[#E5E0D8] bg-[#FAF8F5] rounded-none">
                  <SelectValue placeholder="Optional" />
                </SelectTrigger>
                <SelectContent className="bg-[#FAF8F5] border-[#E5E0D8] rounded-none">
                  {BODY_TYPE_SUGGESTIONS.map((b) => (
                    <SelectItem key={b} value={b} className="text-xs">
                      {b}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="height" className="text-xs font-mono font-bold uppercase tracking-wider text-[#141312]">
                Height (cm)
              </label>
              <input
                id="height"
                type="number"
                min={80}
                max={250}
                placeholder="e.g. 175"
                value={draft.heightCm}
                onChange={(e) => set("heightCm", e.target.value)}
                className="h-10 w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 text-xs text-[#141312] placeholder:text-[#8C867D] focus:border-[#141312] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Budget Brackets */}
        <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 sm:p-8">
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-[#141312] border-b border-[#E5E0D8] pb-3 mb-6">
            [02] SPENDING &amp; BUDGET CALIBRATION
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {BUDGET_OPTIONS.map((o) => {
              const active = draft.budget === o.value;
              return (
                <button
                  key={o.value}
                  type="button"
                  onClick={() => set("budget", o.value)}
                  className={cn(
                    "border p-4 text-left transition-colors flex flex-col justify-between",
                    active
                      ? "border-[#141312] bg-[#141312] text-[#FAF8F5]"
                      : "border-[#E5E0D8] bg-[#FAF8F5] text-[#141312] hover:border-[#141312]",
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-wider">{o.label}</p>
                      {active ? <Check className="size-3.5" /> : null}
                    </div>
                    <p className={cn("mt-1.5 text-xs", active ? "text-[#D6D0C5]" : "text-[#524F4A]")}>
                      {o.hint}
                    </p>
                  </div>
                  <p className={cn("mt-3 text-[10px] font-mono font-bold uppercase", active ? "text-[#FAF8F5]" : "text-[#8C867D]")}>
                    {PRICE_CAP[o.value]}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Aesthetics & Colors */}
        <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 sm:p-8 space-y-7">
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-[#141312] border-b border-[#E5E0D8] pb-3">
            [03] SARTORIAL TASTE &amp; COLOR MATRIX
          </h2>

          <ChipField
            label="Preferred Style Archetypes"
            description="The aesthetics you gravitate toward most."
            options={[...STYLE_SUGGESTIONS]}
            selected={draft.preferredStyles}
            onChange={(v) => set("preferredStyles", v)}
            allowCustom
          />

          <div className="border-t border-[#E5E0D8] pt-6">
            <ChipField
              label="Favorite Color Palette"
              description="Colors you love wearing — harmonized across all recommendations."
              options={[...COLOR_SUGGESTIONS]}
              selected={draft.favoriteColors}
              onChange={(v) => set("favoriteColors", v)}
              swatches
            />
          </div>

          <div className="border-t border-[#E5E0D8] pt-6">
            <ChipField
              label="Occasions & Settings"
              description="Where you need to look great most often."
              options={[...OCCASION_SUGGESTIONS]}
              selected={draft.occasionPreferences}
              onChange={(v) => set("occasionPreferences", v)}
              allowCustom
            />
          </div>
        </div>

        {/* Submit & Error */}
        <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 sm:p-8 space-y-4">
          {error ? (
            <p className="text-xs font-mono font-bold text-[#9E2A1B]">{error}</p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              onClick={save}
              disabled={isSaving}
              className="flex items-center gap-2 border border-[#141312] bg-[#141312] px-8 py-3 text-xs font-bold uppercase tracking-widest text-[#FAF8F5] transition-colors hover:bg-[#262422] disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Saving Profile…</span>
                </>
              ) : (
                <>
                  <Sparkles className="size-3.5" />
                  <span>Save Style Profile</span>
                </>
              )}
            </button>

            {profile ? (
              <DeleteProfileDialog onConfirm={() => remove.mutate()} pending={remove.isPending} />
            ) : null}
          </div>
        </div>
      </div>

      {/* Right Column: Profile Strength Sidebar */}
      <div className="lg:col-span-4 lg:sticky lg:top-10">
        <div className="border border-[#141312] bg-[#FAF8F5] p-6">
          <div className="border-b border-[#E5E0D8] pb-4 mb-5">
            <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#8C867D]">
              PROFILE CALIBRATION
            </p>
            <p className="font-display text-3xl font-bold text-[#141312] mt-1">{pct}%</p>
            <p className="mt-1 text-xs leading-relaxed text-[#524F4A] font-sans">
              {pct === 100
                ? "Full calibration active. Your stylist uses this for every brief."
                : "Complete all categories for precision tailoring."}
            </p>
          </div>

          <div className="space-y-3 text-xs">
            <SummaryRow
              label="Gender"
              value={draft.gender ? GENDER_OPTIONS.find((o) => o.value === draft.gender)?.label ?? "—" : "—"}
            />
            <SummaryRow
              label="Age Bracket"
              value={draft.ageGroup ? AGE_GROUP_OPTIONS.find((o) => o.value === draft.ageGroup)?.label ?? "—" : "—"}
            />
            <SummaryRow
              label="Budget Bracket"
              value={draft.budget ? BUDGET_OPTIONS.find((o) => o.value === draft.budget)?.label ?? "—" : "—"}
            />
            <SummaryRow label="Styles" value={draft.preferredStyles.length ? `${draft.preferredStyles.length} selected` : "—"} />
            <SummaryRow label="Occasions" value={draft.occasionPreferences.length ? `${draft.occasionPreferences.length} selected` : "—"} />

            <div className="pt-2 border-t border-[#E5E0D8]">
              <p className="text-[10px] font-mono uppercase text-[#8C867D] mb-2 font-bold">
                Selected Colors ({draft.favoriteColors.length}):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {draft.favoriteColors.length === 0 ? (
                  <span className="text-xs text-[#8C867D]">—</span>
                ) : (
                  draft.favoriteColors.map((c) => (
                    <span
                      key={c}
                      title={c}
                      className="size-5 border border-black/20"
                      style={{ backgroundColor: colorToHex(c) }}
                    />
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-[#E5E0D8]/60 pb-2">
      <span className="text-[#6B665F]">{label}</span>
      <span className="font-semibold text-[#141312] truncate max-w-[140px]">{value}</span>
    </div>
  );
}

function DeleteProfileDialog({ onConfirm, pending }: { onConfirm: () => void; pending: boolean }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button className="text-xs font-mono uppercase text-[#9E2A1B] hover:underline flex items-center gap-1.5">
          <Trash2 className="size-3.5" />
          <span>Reset Profile</span>
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm bg-[#FAF8F5] border border-[#141312] p-6 rounded-none">
        <DialogHeader>
          <DialogTitle className="font-display text-lg font-bold text-[#141312]">
            Reset Style Profile?
          </DialogTitle>
          <DialogDescription className="text-xs text-[#524F4A] leading-relaxed">
            Your saved style calibration will be cleared. You can re-calibrate anytime.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="mt-4 gap-2">
          <DialogTrigger asChild>
            <button className="border border-[#E5E0D8] px-4 py-2 text-xs font-bold uppercase">
              Cancel
            </button>
          </DialogTrigger>
          <button
            onClick={onConfirm}
            disabled={pending}
            className="border border-[#9E2A1B] bg-[#9E2A1B] text-white px-4 py-2 text-xs font-bold uppercase disabled:opacity-50"
          >
            {pending ? "Resetting…" : "Confirm Reset"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
