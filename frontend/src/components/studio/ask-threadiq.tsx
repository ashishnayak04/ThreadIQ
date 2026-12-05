"use client";

import { useCallback, useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ArrowRight, Camera, ChevronDown, Loader2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { LiveCameraOverlay } from "@/components/studio/live-camera-overlay";
import {
  getStylePlans,
  type StylePlan,
  type StylePlanInput,
} from "@/lib/api/style-plans";
import { startColorPreview } from "@/lib/style/color-preview";
import { readPreferences, savePreferences } from "@/lib/style/preferences";
import { useAuthStore } from "@/lib/store/auth";
import {
  outfitColors,
  type ColorObservation,
  type OutfitColor,
} from "@/lib/style/outfit-color";

const defaults: StylePlanInput = {
  occasion: "everyday",
  weather: "mild",
  outside: false,
  budget: "value",
  silhouette: "either",
};
const field =
  "h-11 w-full rounded-sm border border-[#e5e0d8] bg-white px-3 text-sm text-[#141312] focus-visible:outline-2 focus-visible:outline-offset-2";

function OutfitCard({ plan }: { plan: StylePlan }) {
  return (
    <article className="min-w-0 space-y-5 border border-[#e5e0d8] bg-white p-5 sm:p-6">
      <header className="space-y-3">
        <h3 className="font-display text-xl font-semibold">{plan.title}</h3>
        <ul className="flex flex-wrap gap-2" aria-label="Outfit palette">
          {plan.palette.map((color) => (
            <li
              key={color}
              className="flex items-center gap-1.5 text-[11px] text-[#6b665f]"
            >
              <span
                aria-hidden="true"
                className="size-4 rounded-full border border-black/10"
                style={{ backgroundColor: color }}
              />
              {color}
            </li>
          ))}
        </ul>
      </header>
      <dl className="divide-y divide-[#e5e0d8] text-sm">
        {plan.pieces.map((piece) => (
          <div key={piece.role} className="space-y-1 py-2.5">
            <dt className="text-xs text-[#6b665f]">{piece.role}</dt>
            <dd className="break-words">{piece.name}</dd>
            {piece.closet_id ? (
              <Link
                className="inline-flex min-h-8 items-center gap-1.5 text-xs font-medium underline underline-offset-4"
                href={`/try-on?piece=${encodeURIComponent(piece.closet_id)}${piece.role === "Top" ? "&live=1" : ""}`}
              >
                {piece.role === "Top"
                  ? "Try on your top live"
                  : "Open in photo fitting room"}
                <ArrowRight className="size-3" />
              </Link>
            ) : null}
          </div>
        ))}
      </dl>
      <ul className="space-y-2 text-xs leading-relaxed text-[#6b665f]">
        {plan.reasons.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
    </article>
  );
}

export function AskThreadIQ() {
  const userId = useAuthStore((state) => state.user?.id);
  const [input, setInput] = useState(() => ({
    ...defaults,
    ...readPreferences(userId),
  }));
  const [saveMessage, setSaveMessage] = useState("");
  const [camera, setCamera] = useState(false);
  const [observation, setObservation] = useState<ColorObservation | null>(null);
  const [analysisError, setAnalysisError] = useState(false);
  const generate = useMutation({ mutationFn: getStylePlans });

  function change<Key extends keyof StylePlanInput>(
    key: Key,
    value: StylePlanInput[Key],
  ) {
    setInput((previous) => ({ ...previous, [key]: value }));
    setSaveMessage("");
  }

  function toggleCamera() {
    setAnalysisError(false);
    setObservation(null);
    setCamera(!camera);
  }

  const preview = useCallback((video: HTMLVideoElement) => {
    try {
      return startColorPreview(video, setObservation, () =>
        setAnalysisError(true),
      );
    } catch {
      setAnalysisError(true);
    }
  }, []);

  useEffect(() => {
    if (!camera) return;
    const closeWhenHidden = () => {
      if (document.hidden) setCamera(false);
    };
    document.addEventListener("visibilitychange", closeWhenHidden);
    return () =>
      document.removeEventListener("visibilitychange", closeWhenHidden);
  }, [camera]);

  return (
    <div className="space-y-8 pb-24 lg:pb-8">
      <header className="space-y-2 border-b border-[#e5e0d8] pb-6">
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">
          Ask ThreadIQ
        </h1>
        <p className="max-w-xl text-sm text-[#6b665f]">
          Plan a complete outfit for the occasion and find pieces you can reuse
          from your wardrobe.
        </p>
      </header>
      <form
        className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,380px)]"
        onSubmit={(event) => {
          event.preventDefault();
          generate.mutate(input);
        }}
      >
        <div className="space-y-5 border border-[#e5e0d8] bg-white p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm">
              Occasion
              <select
                className={field}
                value={input.occasion}
                onChange={(event) =>
                  change(
                    "occasion",
                    event.target.value as StylePlanInput["occasion"],
                  )
                }
              >
                <option value="everyday">Everyday</option>
                <option value="office">Work or interview</option>
                <option value="evening">Dinner or evening out</option>
                <option value="formal">Formal event</option>
                <option value="outdoor">Outdoor activity</option>
              </select>
            </label>
            <label className="space-y-1.5 text-sm">
              Weather
              <select
                className={field}
                value={input.weather}
                onChange={(event) =>
                  change(
                    "weather",
                    event.target.value as StylePlanInput["weather"],
                  )
                }
              >
                <option value="mild">Mild</option>
                <option value="hot">Hot</option>
                <option value="cold">Cold</option>
                <option value="rain">Rainy</option>
              </select>
            </label>
            <label className="space-y-1.5 text-sm">
              Budget approach
              <select
                className={field}
                value={input.budget}
                onChange={(event) =>
                  change(
                    "budget",
                    event.target.value as StylePlanInput["budget"],
                  )
                }
              >
                <option value="reuse">Prioritize what I own</option>
                <option value="value">Keep costs low</option>
                <option value="flexible">Flexible</option>
              </select>
            </label>
            <label className="space-y-1.5 text-sm">
              Build around a color
              <select
                className={field}
                value={input.color ?? ""}
                onChange={(event) =>
                  change(
                    "color",
                    event.target.value
                      ? (event.target.value as OutfitColor)
                      : undefined,
                  )
                }
              >
                <option value="">Any color</option>
                {Object.entries(outfitColors).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="flex min-h-8 items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={input.outside}
              onChange={(event) => change("outside", event.target.checked)}
            />{" "}
            I’ll spend time outdoors
          </label>
          <details className="border-t border-[#e5e0d8] pt-3">
            <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between text-sm">
              Style and fit preferences <ChevronDown className="size-4" />
            </summary>
            <div className="mt-3 grid gap-4 sm:grid-cols-3">
              <label className="space-y-1.5 text-sm">
                Style
                <select
                  className={field}
                  value={input.style ?? ""}
                  onChange={(event) =>
                    change(
                      "style",
                      (event.target.value ||
                        undefined) as StylePlanInput["style"],
                    )
                  }
                >
                  <option value="">Open to ideas</option>
                  <option value="minimal">Minimal</option>
                  <option value="classic">Classic</option>
                  <option value="relaxed">Relaxed</option>
                  <option value="expressive">Expressive</option>
                </select>
              </label>
              <label className="space-y-1.5 text-sm">
                Fit
                <select
                  className={field}
                  value={input.fit ?? ""}
                  onChange={(event) =>
                    change(
                      "fit",
                      (event.target.value ||
                        undefined) as StylePlanInput["fit"],
                    )
                  }
                >
                  <option value="">Any fit</option>
                  <option value="regular">Regular</option>
                  <option value="relaxed">Relaxed</option>
                  <option value="tailored">Tailored</option>
                </select>
              </label>
              <label className="space-y-1.5 text-sm">
                Silhouette
                <select
                  className={field}
                  value={input.silhouette}
                  onChange={(event) =>
                    change(
                      "silhouette",
                      event.target.value as StylePlanInput["silhouette"],
                    )
                  }
                >
                  <option value="either">Either</option>
                  <option value="separates">Separates</option>
                  <option value="dress">Dress</option>
                </select>
              </label>
            </div>
          </details>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={generate.isPending}>
              {generate.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ArrowRight className="size-4" />
              )}{" "}
              Find outfits
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!userId}
              onClick={() => {
                if (!userId) return;
                try {
                  savePreferences(userId, input);
                  setSaveMessage("Style preferences saved on this browser.");
                } catch {
                  setSaveMessage(
                    "This browser could not save your preferences.",
                  );
                }
              }}
            >
              Save preferences
            </Button>
          </div>
          {saveMessage ? (
            <p className="text-xs text-[#6b665f]" role="status">
              {saveMessage}
            </p>
          ) : null}
        </div>
        <aside className="space-y-3 border border-[#e5e0d8] bg-[#f2ece1] p-5 sm:p-6">
          <h2 className="font-semibold">Match what you’re wearing</h2>
          <p className="text-sm leading-relaxed text-[#6b665f]">
            Use your camera to suggest your top’s color, then confirm it or pick
            a different shade. The preview stays on this device.
          </p>
          <Button type="button" variant="outline" onClick={toggleCamera}>
            <Camera className="size-4" />
            {camera ? "Close camera" : "Use camera for color"}
          </Button>
          {camera ? (
            <>
              <LiveCameraOverlay
                mode="capture"
                onPreview={preview}
                actionLabel=""
                onCapture={() => {}}
              />
              <p className="text-sm" aria-live="polite">
                {analysisError
                  ? "Color analysis is unavailable. Choose a color manually."
                  : observation
                    ? `${outfitColors[observation.color]} · ${observation.confidence === "clear" ? "consistent sample" : "tentative estimate"}`
                    : "Face the camera in even light and keep your hands clear of your top."}
              </p>
              {observation ? (
                <Button
                  type="button"
                  onClick={() => {
                    change("color", observation.color);
                    setCamera(false);
                  }}
                >
                  Use {outfitColors[observation.color]}
                </Button>
              ) : null}
            </>
          ) : null}
        </aside>
      </form>
      {generate.error ? (
        <p role="alert" className="text-sm text-[#9e2a1b]">
          {generate.error.message}
        </p>
      ) : null}
      {generate.data ? (
        <section
          className="space-y-4"
          aria-label="Outfit recommendations"
          aria-live="polite"
        >
          <h2 className="font-display text-2xl font-semibold">
            Your outfit options
          </h2>
          {generate.data.plans.length ? (
            <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {generate.data.plans.map((plan) => (
                <OutfitCard key={plan.id} plan={plan} />
              ))}
            </div>
          ) : (
            <p>Try another silhouette or occasion to see more combinations.</p>
          )}
        </section>
      ) : null}
    </div>
  );
}
