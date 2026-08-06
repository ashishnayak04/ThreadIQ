"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Shirt, Sparkles, Trash2 } from "lucide-react";

import { ChipField } from "@/components/profile/chip-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

    if (!draft.gender) return setError("Please pick a gender so we can tailor suggestions.");
    if (!draft.ageGroup) return setError("Please choose your age group.");
    if (!draft.budget) return setError("Please choose a budget range.");

    let heightCm: number | null = null;
    if (draft.heightCm.trim()) {
      heightCm = Number(draft.heightCm);
      if (!Number.isFinite(heightCm) || heightCm < 80 || heightCm > 250) {
        return setError("Height should be a number between 80 and 250 cm.");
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
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>About you</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="gender">Gender</Label>
              <Select value={draft.gender || undefined} onValueChange={(v) => set("gender", v)}>
                <SelectTrigger id="gender">
                  <SelectValue placeholder="Select…" />
                </SelectTrigger>
                <SelectContent>
                  {GENDER_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="age-group">Age group</Label>
              <Select value={draft.ageGroup || undefined} onValueChange={(v) => set("ageGroup", v)}>
                <SelectTrigger id="age-group">
                  <SelectValue placeholder="Select…" />
                </SelectTrigger>
                <SelectContent>
                  {AGE_GROUP_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="body-type">Body type</Label>
              <Select value={draft.bodyType || undefined} onValueChange={(v) => set("bodyType", v)}>
                <SelectTrigger id="body-type">
                  <SelectValue placeholder="Optional" />
                </SelectTrigger>
                <SelectContent>
                  {BODY_TYPE_SUGGESTIONS.map((b) => (
                    <SelectItem key={b} value={b}>
                      {b}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="height">Height (cm)</Label>
              <Input
                id="height"
                type="number"
                min={80}
                max={250}
                placeholder="Optional — e.g. 175"
                value={draft.heightCm}
                onChange={(e) => set("heightCm", e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Budget</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {BUDGET_OPTIONS.map((o) => {
              const active = draft.budget === o.value;
              return (
                <button
                  key={o.value}
                  type="button"
                  onClick={() => set("budget", o.value)}
                  className={cn(
                    "rounded-2xl border p-4 text-left transition-all duration-200",
                    active
                      ? "border-sage-600 bg-sage-50 shadow-card"
                      : "border-border bg-background/50 hover:border-sage-300 hover:bg-sage-50/50",
                  )}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">{o.label}</p>
                    {active ? <Check className="size-4 text-sage-600" /> : null}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{o.hint}</p>
                  <p className="mt-2 text-[11px] font-medium text-sage-700">{PRICE_CAP[o.value]}</p>
                </button>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Your taste</CardTitle>
          </CardHeader>
          <CardContent className="space-y-7">
            <ChipField
              label="Preferred styles"
              description="The aesthetics you gravitate toward most."
              options={[...STYLE_SUGGESTIONS]}
              selected={draft.preferredStyles}
              onChange={(v) => set("preferredStyles", v)}
              allowCustom
            />
            <ChipField
              label="Favorite colors"
              description="Colors you love wearing — used in every outfit we build."
              options={[...COLOR_SUGGESTIONS]}
              selected={draft.favoriteColors}
              onChange={(v) => set("favoriteColors", v)}
              swatches
            />
            <ChipField
              label="Occasions"
              description="Where you need to look great most often."
              options={[...OCCASION_SUGGESTIONS]}
              selected={draft.occasionPreferences}
              onChange={(v) => set("occasionPreferences", v)}
              allowCustom
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 p-6">
            {error ? (
              <p className="text-sm font-medium text-destructive">{error}</p>
            ) : null}
            <Button onClick={save} disabled={isSaving} className="w-full sm:w-auto">
              {isSaving ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  <Sparkles className="size-4" />
                  Save style profile
                </>
              )}
            </Button>
            <p className="text-xs text-muted-foreground">
              Your stylist uses this profile with every request. You can change it anytime.
            </p>
          </CardContent>
        </Card>

        {profile ? (
          <div className="flex justify-end">
            <DeleteProfileDialog onConfirm={() => remove.mutate()} pending={remove.isPending} />
          </div>
        ) : null}
      </div>

      <div className="lg:sticky lg:top-10 lg:self-start">
        <Card className="overflow-hidden">
          <div className="h-1.5 w-full bg-sand-100">
            <div
              className="h-full rounded-r-full bg-sage-500 transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
          <CardContent className="space-y-5 p-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Profile strength
              </p>
              <p className="mt-1 font-display text-3xl font-semibold text-sage-700">{pct}%</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {pct === 100
                  ? "Perfect. Your stylist is fully tuned to you."
                  : "The more you share, the better every recommendation fits."}
              </p>
            </div>

            <div className="space-y-3 border-t border-border pt-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                What ThreadIQ knows
              </p>
              <SummaryRow
                label="Gender"
                value={draft.gender ? GENDER_OPTIONS.find((o) => o.value === draft.gender)?.label ?? "—" : "—"}
              />
              <SummaryRow
                label="Age group"
                value={draft.ageGroup ? AGE_GROUP_OPTIONS.find((o) => o.value === draft.ageGroup)?.label ?? "—" : "—"}
              />
              <SummaryRow
                label="Budget"
                value={draft.budget ? BUDGET_OPTIONS.find((o) => o.value === draft.budget)?.label ?? "—" : "—"}
              />
              <SummaryRow label="Styles" value={draft.preferredStyles.length ? `${draft.preferredStyles.length} selected` : "—"} />
              <SummaryRow label="Occasions" value={draft.occasionPreferences.length ? `${draft.occasionPreferences.length} selected` : "—"} />

              <div>
                <p className="text-sm text-muted-foreground">Colors</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {draft.favoriteColors.length === 0 ? (
                    <span className="text-sm text-muted-foreground/60">—</span>
                  ) : (
                    draft.favoriteColors.slice(0, 8).map((c) => (
                      <span
                        key={c}
                        title={c}
                        className="size-6 rounded-full ring-1 ring-black/10"
                        style={{ backgroundColor: colorToHex(c) }}
                      />
                    ))
                  )}
                  {draft.favoriteColors.length > 8 ? (
                    <span className="self-center text-xs text-muted-foreground">
                      +{draft.favoriteColors.length - 8}
                    </span>
                  ) : null}
                </div>
              </div>

              {draft.heightCm ? (
                <SummaryRow label="Height" value={`${draft.heightCm} cm`} />
              ) : null}
              {draft.bodyType ? <SummaryRow label="Body type" value={draft.bodyType} /> : null}
            </div>

            <div className="flex items-start gap-3 rounded-xl bg-sage-50 p-4">
              <Shirt className="mt-0.5 size-4 shrink-0 text-sage-700" />
              <p className="text-xs leading-relaxed text-sage-900">
                Recommendations respect your budget, colors, and occasions — no generic filler.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground">{value}</span>
    </div>
  );
}

function DeleteProfileDialog({ onConfirm, pending }: { onConfirm: () => void; pending: boolean }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" className="text-destructive hover:bg-destructive/10 hover:text-destructive">
          <Trash2 className="size-4" />
          Delete style profile
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Delete your style profile?</DialogTitle>
          <DialogDescription>
            Your preferences will be cleared. You can rebuild it any time — nothing else is
            affected.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogTrigger asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogTrigger>
          <Button variant="destructive" onClick={onConfirm} disabled={pending}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
