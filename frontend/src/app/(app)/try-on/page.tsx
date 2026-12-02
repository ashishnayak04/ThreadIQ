"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Columns2,
  Download,
  Layers,
  Link2,
  Save,
  Share2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/shared/page-header";
import { Spinner } from "@/components/shared/spinner";
import { BeforeAfterSlider } from "@/components/studio/before-after-slider";
import { LiveCameraOverlay } from "@/components/studio/live-camera-overlay";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  studioApi,
  type BodyBuild,
  type BodySpecs,
  type BrandSizePrediction,
  type ClosetItem,
  type ClothingSize,
  type HairColor,
  type HairStyle,
  type HeightProfile,
  type OutfitSuggestion,
  type ShoulderLabel,
  type SkinTone,
  type StylingAdvice,
  type WeeklyPlanDay,
} from "@/lib/api/studio";
import type { PoseLandmarksSummary } from "@/lib/hooks/use-pose-tracker";
import { preparePhoto } from "@/lib/prepare-photo";
import { tryOnApi } from "@/lib/api/try-on";
import {
  useCreateTryOnJob,
  useSaveTryOnResult,
  useTryOnJob,
} from "@/lib/hooks/use-try-on";

type StudioStep = 1 | 2 | 3 | 4;

const OCCASION_PRESETS = [
  "Casual",
  "Office",
  "Date Night",
  "Wedding",
  "Weekend",
  "Gym",
];

const BUILD_OPTIONS: BodyBuild[] = ["slim", "athletic", "regular", "broad"];
const SIZE_OPTIONS: ClothingSize[] = ["XS", "S", "M", "L", "XL"];
const SHOULDER_OPTIONS: ShoulderLabel[] = ["narrow", "balanced", "broad"];
const HEIGHT_OPTIONS: HeightProfile[] = ["petite", "average", "tall"];
const SKIN_OPTIONS: SkinTone[] = [
  "fair",
  "light-medium",
  "medium",
  "tan",
  "deep",
];
const HAIR_COLOR_OPTIONS: HairColor[] = [
  "black",
  "dark-brown",
  "brown",
  "blonde",
  "auburn",
  "gray",
];
const HAIR_STYLE_OPTIONS: HairStyle[] = ["short", "medium", "long"];

async function urlToImageFile(url: string, filename: string): Promise<File> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Could not fetch garment image");
  const blob = await res.blob();
  const type =
    blob.type && blob.type.startsWith("image/") ? blob.type : "image/jpeg";
  return new File([blob], filename, { type });
}

function ChipSelector<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (next: T) => void;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#6B665F]">
        {label}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const active = opt === value;
          return (
            <button
              key={opt}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(opt)}
              className={`border px-2.5 py-1 text-xs capitalize transition-colors ${
                active
                  ? "border-[#141312] bg-[#141312] text-[#FAF8F5]"
                  : "border-[#E5E0D8] bg-[#FAF8F5] text-[#141312] hover:border-[#141312]"
              }`}
            >
              {opt.replace("-", " ")}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function TryOnStudioPage() {
  const [step, setStep] = useState<StudioStep>(1);
  const [scanning, setScanning] = useState(false);
  const [preparingRender, setPreparingRender] = useState(false);
  const [suggesting, setSuggesting] = useState(false);

  const [heightCmInput, setHeightCmInput] = useState<string>("");
  const [personFile, setPersonFile] = useState<File | null>(null);
  const [personPreviewUrl, setPersonPreviewUrl] = useState<string | null>(null);
  const [specs, setSpecs] = useState<BodySpecs | null>(null);
  const [savedSpecsAvailable, setSavedSpecsAvailable] = useState(false);

  const [occasion, setOccasion] = useState("Date Night");
  const [weather, setWeather] = useState("");
  const [outfits, setOutfits] = useState<OutfitSuggestion[]>([]);
  const [stylingAdvice, setStylingAdvice] = useState<StylingAdvice | null>(
    null,
  );
  const [brandSizes, setBrandSizes] = useState<BrandSizePrediction[]>([]);
  const [closetItems, setClosetItems] = useState<ClosetItem[]>([]);
  const [selectedOutfit, setSelectedOutfit] = useState<OutfitSuggestion | null>(
    null,
  );
  const [pairedBottom, setPairedBottom] = useState<OutfitSuggestion | null>(
    null,
  );
  const [pendingBottomChain, setPendingBottomChain] =
    useState<OutfitSuggestion | null>(null);
  const [customGarmentFile, setCustomGarmentFile] = useState<File | null>(null);
  const customGarmentInputRef = useRef<HTMLInputElement>(null);

  const [shoppingUrl, setShoppingUrl] = useState("");
  const [extractingUrl, setExtractingUrl] = useState(false);
  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyPlanDay[]>([]);
  const [loadingPlan, setLoadingPlan] = useState(false);
  const [compareLooks, setCompareLooks] = useState<
    Array<{ title: string; url: string }>
  >([]);
  const [sharing, setSharing] = useState(false);

  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const createJob = useCreateTryOnJob();
  const createTryOn = createJob.mutateAsync;
  const activeJob = useTryOnJob(activeJobId);
  const saveResult = useSaveTryOnResult();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  useEffect(() => {
    let active = true;
    studioApi
      .getSpecs()
      .then((res) => {
        if (!active || !res.specs) return;
        setSpecs(res.specs);
        if (res.heightCm) setHeightCmInput(String(res.heightCm));
        if (res.lastOccasion) setOccasion(res.lastOccasion);
        setSavedSpecsAvailable(true);
      })
      .catch(() => {
        /* ignore if not yet saved */
      });
    studioApi
      .listCloset()
      .then((res) => {
        if (active) setClosetItems(res.items);
      })
      .catch(() => {
        /* ignore */
      });
    return () => {
      active = false;
    };
  }, []);

  const parsedHeight = (() => {
    const n = Number(heightCmInput);
    return Number.isFinite(n) && n >= 120 && n <= 230
      ? Math.round(n)
      : undefined;
  })();

  const handleBodyScanCapture = async ({
    file,
    dataUrl,
    poseLandmarks,
  }: {
    file: File;
    dataUrl: string;
    poseLandmarks?: PoseLandmarksSummary;
  }) => {
    setPersonFile(file);
    setPersonPreviewUrl(dataUrl);
    setScanning(true);
    try {
      const res = await studioApi.bodyScan({
        imageBase64: dataUrl,
        heightCm: parsedHeight,
        poseLandmarks,
      });
      setSpecs(res.specs);
      setStep(2);
      toast.success("Body specs predicted — please confirm or adjust");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Body scan failed");
    } finally {
      setScanning(false);
    }
  };

  const handleFetchOutfits = async () => {
    if (!specs || !occasion.trim()) return;
    setSuggesting(true);
    try {
      const updatedSpecs: BodySpecs = {
        ...specs,
        height_cm: parsedHeight ?? specs.height_cm ?? null,
      };
      setSpecs(updatedSpecs);
      await studioApi.saveSpecs(updatedSpecs, occasion.trim()).catch(() => {});
      const res = await studioApi.suggestOutfits({
        specs: updatedSpecs,
        occasion: occasion.trim(),
        weather: weather.trim() || undefined,
      });
      setOutfits(res.outfits);
      setStylingAdvice(res.styling_advice ?? null);
      setBrandSizes(res.brand_sizes ?? []);
      setStep(3);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Could not load outfit suggestions",
      );
    } finally {
      setSuggesting(false);
    }
  };

  const handleSelectOutfit = (outfit: OutfitSuggestion) => {
    setCustomGarmentFile(null);
    setPairedBottom(null);
    setPendingBottomChain(null);
    setSelectedOutfit(outfit);
    setActiveJobId(null);
    setStep(4);
  };

  const handleExtractFromUrl = async () => {
    const trimmed = shoppingUrl.trim();
    if (!trimmed) return;
    setExtractingUrl(true);
    try {
      const extracted = await studioApi.extractGarment(trimmed);
      setCustomGarmentFile(null);
      setSelectedOutfit({
        id: `url-${Date.now()}`,
        title: extracted.title,
        category: "upper_body",
        garment_image_url: extracted.imageUrl,
        color_palette: ["#141312", "#FAF8F5"],
        fit_reason: "Imported from shopping URL.",
        occasion_match: occasion,
        estimated_price_tier: "Web Import",
      });
      setShoppingUrl("");
      setActiveJobId(null);
      setStep(4);
      toast.success(`Imported "${extracted.title}"`);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Could not extract garment from URL",
      );
    } finally {
      setExtractingUrl(false);
    }
  };

  const handleLoadWeeklyPlan = async () => {
    if (!specs) return;
    setLoadingPlan(true);
    try {
      let coords: { latitude?: number; longitude?: number } = {};
      if ("geolocation" in navigator) {
        coords = await new Promise((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) =>
              resolve({
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
              }),
            () => resolve({}),
            { timeout: 3000 },
          );
        });
      }
      const res = await studioApi.weeklyPlan({ specs, ...coords });
      setWeeklyPlan(res.days);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not load 7-day planner",
      );
    } finally {
      setLoadingPlan(false);
    }
  };

  const handleShareLook = async (title: string, afterUrl: string) => {
    setSharing(true);
    try {
      const image = await urlToImageFile(afterUrl, "shared-look.png");
      const snapshot = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () =>
          reject(new Error("Could not prepare the shared image"));
        reader.readAsDataURL(image);
      });
      const res = await studioApi.createShare({
        title,
        afterUrl: snapshot,
        occasion,
      });
      const shareUrl = `${window.location.origin}/share/${res.shareId}`;
      let copied = false;
      try {
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(shareUrl);
          copied = true;
        }
      } catch {
        /* The link remains available in the notification. */
      }
      toast.success(
        copied ? "Share link copied!" : "Your share link is ready",
        {
          description: shareUrl,
        },
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not create share link",
      );
    } finally {
      setSharing(false);
    }
  };

  const handleUploadCustomGarment = async (source: File | undefined) => {
    if (!source) return;
    try {
      const { file, dataUrl } = await preparePhoto(source);
      setPairedBottom(null);
      setPendingBottomChain(null);
      const title = file.name.replace(/\.[^.]+$/, "") || "Custom Garment";
      setCustomGarmentFile(file);
      setSelectedOutfit({
        id: `custom-${Date.now()}`,
        title,
        category: "upper_body",
        garment_image_url: dataUrl,
        color_palette: ["#141312", "#FAF8F5"],
        fit_reason: "Your uploaded garment.",
        occasion_match: occasion,
        estimated_price_tier: "Own Wardrobe",
      });
      setActiveJobId(null);
      setStep(4);

      if (dataUrl.startsWith("data:image/")) {
        studioApi
          .addToCloset({ title, category: "upper_body", imageUrl: dataUrl })
          .then((res) => setClosetItems((prev) => [res.item, ...prev]))
          .catch(() => {});
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not prepare the garment photo",
      );
    }
  };

  const handleRenderHdTryOn = async ({
    file,
    dataUrl,
  }: {
    file: File;
    dataUrl: string;
  }) => {
    if (!selectedOutfit || preparingRender || createJob.isPending) return;
    setPreparingRender(true);
    setPersonFile(file);
    setPersonPreviewUrl(dataUrl);
    const shouldChainBottom =
      selectedOutfit.category === "upper_body" && pairedBottom !== null;
    setPendingBottomChain(shouldChainBottom ? pairedBottom : null);

    try {
      const garmentFile =
        customGarmentFile ??
        (await urlToImageFile(
          selectedOutfit.garment_image_url,
          `${selectedOutfit.id}.jpg`,
        ));
      const category =
        selectedOutfit.category === "lower_body"
          ? "BOTTOM"
          : selectedOutfit.category === "dresses"
            ? "ONE_PIECE"
            : "TOP";

      const created = await createJob.mutateAsync({
        fields: {
          clientRequestId: crypto.randomUUID(),
          category,
          garmentLabel: selectedOutfit.title,
        },
        personImage: file,
        garmentImage: garmentFile,
      });
      setActiveJobId(created.job.id);
    } catch (err) {
      setPendingBottomChain(null);
      toast.error(
        err instanceof Error
          ? err.message
          : "Could not prepare garment for try-on",
      );
    } finally {
      setPreparingRender(false);
    }
  };

  const currentJob = activeJob.data?.job;
  const resultUrl = activeJob.data?.resultAssetUrl?.url ?? null;
  const generationBusy = preparingRender || createJob.isPending || currentJob?.status === "PENDING" || currentJob?.status === "RUNNING";

  // Sequential Pass 2/2: when Top succeeds and a Bottom is paired, chain the Bottom onto Pass 1's result
  useEffect(() => {
    if (
      !pendingBottomChain ||
      currentJob?.status !== "SUCCEEDED" ||
      !resultUrl
    ) {
      return;
    }
    const bottom = pendingBottomChain;
    let active = true;
    Promise.all([
      urlToImageFile(resultUrl, `pass1-${Date.now()}.png`),
      urlToImageFile(bottom.garment_image_url, `${bottom.id}.jpg`),
    ])
      .then(([pass1PersonFile, bottomGarmentFile]) => {
        if (!active) return;
        setPendingBottomChain(null);
        toast.info(`Pass 2/2: Draping ${bottom.title}…`);
        void createTryOn({
          fields: {
            clientRequestId: crypto.randomUUID(),
            category: "BOTTOM",
            garmentLabel: bottom.title,
          },
          personImage: pass1PersonFile,
          garmentImage: bottomGarmentFile,
        })
          .then((created) => setActiveJobId(created.job.id))
          .catch((err) =>
            toast.error(
              err instanceof Error
                ? err.message
                : "Could not render the second garment",
            ),
          );
      })
      .catch(() => {
        if (active) setPendingBottomChain(null);
      });

    return () => {
      active = false;
    };
  }, [pendingBottomChain, currentJob?.status, resultUrl, createTryOn]);

  return (
    <div className="space-y-8">
      <input
        ref={customGarmentInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          handleUploadCustomGarment(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <PageHeader
        eyebrow="LIVE CAMERA STUDIO"
        title="Virtual Try-On Studio"
        description="Scan your proportions on camera, confirm your specs and occasion, then preview curated outfits live."
        actions={
          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-widest">
            {[
              { num: 1 as StudioStep, label: "Scan", ready: true },
              { num: 2 as StudioStep, label: "Specs", ready: Boolean(specs) },
              {
                num: 3 as StudioStep,
                label: "Outfits",
                ready: outfits.length > 0,
              },
              {
                num: 4 as StudioStep,
                label: "Try-On",
                ready: Boolean(selectedOutfit),
              },
            ].map((s) => (
              <button
                key={s.num}
                type="button"
                disabled={!s.ready}
                onClick={() => s.ready && setStep(s.num)}
                className="disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Badge
                  variant={step === s.num ? "default" : "outline"}
                  className="rounded-none cursor-pointer"
                >
                  {s.num}. {s.label}
                </Badge>
              </button>
            ))}
          </div>
        }
      />

      {step === 1 ? (
        <section className="space-y-4 border border-[#E5E0D8] bg-[#FAF8F5] p-4 sm:p-6">
          <div className="mx-auto max-w-md space-y-2 border border-[#E5E0D8] bg-white p-4">
            <h2 className="font-serif text-xl">
              Already have an outfit in mind?
            </h2>
            <p className="text-xs text-[#6B665F]">
              Upload a garment, then use your camera or a photo. Body scanning
              is optional.
            </p>
            <Button
              type="button"
              onClick={() => customGarmentInputRef.current?.click()}
            >
              <Upload className="mr-2 size-4" />
              Try my own clothing
            </Button>
          </div>
          <div className="text-center">
            <h2 className="font-serif text-xl text-[#141312]">
              Step 1 — Camera Body Scan
            </h2>
            <p className="mt-1 text-xs text-[#6B665F]">
              Stand in front of your camera so ThreadIQ can track your pose and
              estimate build, shoulders, skin tone, and hair.
            </p>
          </div>

          {savedSpecsAvailable && specs ? (
            <div className="mx-auto flex max-w-md items-center justify-between border border-[#E5E0D8] bg-white px-4 py-2.5 text-xs">
              <span className="text-[#6B665F]">
                Saved profile found ({specs.estimated_size}, {specs.body_build})
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStep(2)}
              >
                Use Saved Specs
              </Button>
            </div>
          ) : null}

          <div className="mx-auto max-w-md">
            <label className="block space-y-1 text-[10px] font-mono font-bold uppercase tracking-widest text-[#6B665F]">
              <span>
                Optional Height (cm) for metric shoulder & chest calibration
              </span>
              <input
                type="number"
                min={120}
                max={230}
                value={heightCmInput}
                onChange={(e) => setHeightCmInput(e.target.value)}
                placeholder="e.g. 175"
                className="h-9 w-full border border-[#E5E0D8] bg-white px-3 text-xs font-sans normal-case text-[#141312] focus:border-[#141312] focus:outline-none"
              />
            </label>
          </div>

          <LiveCameraOverlay
            mode="scan"
            busy={scanning}
            actionLabel="Scan My Body"
            onCapture={handleBodyScanCapture}
          />
        </section>
      ) : null}

      {step === 2 && specs ? (
        <section className="grid gap-6 border border-[#E5E0D8] bg-[#FAF8F5] p-4 sm:p-6 lg:grid-cols-12 lg:gap-8">
          <div className="space-y-4 lg:col-span-4">
            <div className="aspect-[3/4] overflow-hidden border border-[#E5E0D8] bg-[#F2ECE1]">
              {personPreviewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={personPreviewUrl}
                  alt="Captured scan"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center p-6 text-center text-xs text-[#6B665F]">
                  Loaded from your saved body profile.
                </div>
              )}
            </div>
            {specs.estimated_shoulder_cm || specs.estimated_chest_cm ? (
              <div className="border border-[#E5E0D8] bg-white p-3 text-xs font-mono text-[#141312]">
                {specs.estimated_shoulder_cm ? (
                  <p>Est. Shoulders: {specs.estimated_shoulder_cm} cm</p>
                ) : null}
                {specs.estimated_chest_cm ? (
                  <p>Est. Chest: {specs.estimated_chest_cm} cm</p>
                ) : null}
              </div>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setStep(1)}
            >
              <ArrowLeft className="mr-1.5 size-3.5" />
              Retake Scan
            </Button>
          </div>

          <div className="space-y-5 lg:col-span-8">
            <div>
              <h2 className="font-serif text-xl text-[#141312]">
                Step 2 — Confirm Predicted Specs & Occasion
              </h2>
              <p className="mt-1 text-xs text-[#6B665F]">
                Are these predictions accurate? Tap any chip to adjust before we
                suggest outfits.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <ChipSelector
                label="Body Build"
                value={specs.body_build}
                options={BUILD_OPTIONS}
                onChange={(v) => setSpecs({ ...specs, body_build: v })}
              />
              <ChipSelector
                label="Estimated Size"
                value={specs.estimated_size}
                options={SIZE_OPTIONS}
                onChange={(v) => setSpecs({ ...specs, estimated_size: v })}
              />
              <ChipSelector
                label="Shoulders"
                value={specs.shoulder_width_label}
                options={SHOULDER_OPTIONS}
                onChange={(v) =>
                  setSpecs({ ...specs, shoulder_width_label: v })
                }
              />
              <ChipSelector
                label="Height Profile"
                value={specs.height_profile}
                options={HEIGHT_OPTIONS}
                onChange={(v) => setSpecs({ ...specs, height_profile: v })}
              />
              <ChipSelector
                label="Skin Tone"
                value={specs.skin_tone}
                options={SKIN_OPTIONS}
                onChange={(v) => setSpecs({ ...specs, skin_tone: v })}
              />
              <ChipSelector
                label="Hair Color"
                value={specs.hair_color}
                options={HAIR_COLOR_OPTIONS}
                onChange={(v) => setSpecs({ ...specs, hair_color: v })}
              />
              <ChipSelector
                label="Hair Style"
                value={specs.hair_style}
                options={HAIR_STYLE_OPTIONS}
                onChange={(v) => setSpecs({ ...specs, hair_style: v })}
              />
            </div>

            <div className="space-y-3 border-t border-[#E5E0D8] pt-4">
              <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#6B665F]">
                Where are you going? (Occasion)
              </p>
              <div className="flex flex-wrap gap-2">
                {OCCASION_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setOccasion(preset)}
                    className={`border px-3 py-1.5 text-xs transition-colors ${
                      occasion.toLowerCase() === preset.toLowerCase()
                        ? "border-[#141312] bg-[#141312] text-[#FAF8F5]"
                        : "border-[#E5E0D8] bg-white text-[#141312] hover:border-[#141312]"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  placeholder="Or type custom occasion (e.g. Rooftop cocktail party)"
                  className="h-10 border border-[#E5E0D8] bg-white px-3 text-xs text-[#141312] focus:border-[#141312] focus:outline-none"
                />
                <input
                  value={weather}
                  onChange={(e) => setWeather(e.target.value)}
                  placeholder="Optional weather (e.g. Cool evening, Sunny)"
                  className="h-10 border border-[#E5E0D8] bg-white px-3 text-xs text-[#141312] focus:border-[#141312] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="button"
                size="lg"
                disabled={suggesting}
                onClick={handleFetchOutfits}
              >
                <Check className="mr-2 size-4" />
                {suggesting ? "Finding Outfits…" : "Confirm & Suggest Outfits"}
              </Button>
            </div>
          </div>
        </section>
      ) : null}

      {step === 3 ? (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl text-[#141312]">
                Step 3 — Tailored Outfits for {occasion}
              </h2>
              <p className="text-xs text-[#6B665F]">
                Pick any piece, pair a Top + Bottom for full-body AR, or upload
                from your wardrobe.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loadingPlan}
                onClick={() => void handleLoadWeeklyPlan()}
              >
                <CalendarDays className="mr-1.5 size-3.5" />
                {loadingPlan ? "Planning…" : "7-Day Weather Plan"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => customGarmentInputRef.current?.click()}
              >
                <Upload className="mr-1.5 size-3.5" />
                Upload Your Own Garment
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStep(2)}
              >
                <ArrowLeft className="mr-1.5 size-3.5" />
                Edit Specs
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-2 border border-[#E5E0D8] bg-[#FAF8F5] p-3 sm:flex-row">
            <input
              type="url"
              value={shoppingUrl}
              onChange={(e) => setShoppingUrl(e.target.value)}
              placeholder="Paste any Zara / H&M / Myntra / Amazon product or garment image URL…"
              className="h-9 flex-1 border border-[#E5E0D8] bg-white px-3 text-xs text-[#141312] focus:border-[#141312] focus:outline-none"
            />
            <Button
              type="button"
              size="sm"
              disabled={extractingUrl || !shoppingUrl.trim()}
              onClick={() => void handleExtractFromUrl()}
            >
              <Link2 className="mr-1.5 size-3.5" />
              {extractingUrl ? "Extracting…" : "Try URL On"}
            </Button>
          </div>

          {weeklyPlan.length > 0 ? (
            <div className="space-y-3 border border-[#E5E0D8] bg-[#FAF8F5] p-4">
              <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#6B665F]">
                Weather-Synced 7-Day Outfit Planner
              </p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                {weeklyPlan.map((d) => (
                  <button
                    key={d.day}
                    type="button"
                    onClick={() => handleSelectOutfit(d.outfit)}
                    className="flex flex-col border border-[#E5E0D8] bg-white p-2 text-left transition-colors hover:border-[#141312]"
                  >
                    <span className="text-[10px] font-mono font-bold text-[#141312]">
                      {d.day}
                    </span>
                    <span className="text-[10px] text-[#6B665F]">
                      {d.weather}
                    </span>
                    <div className="my-2 aspect-square w-full overflow-hidden bg-[#F2ECE1]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={d.outfit.garment_image_url}
                        alt={d.outfit.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <span className="truncate text-[10px] font-semibold text-[#141312]">
                      {d.outfit.title}
                    </span>
                    <span className="text-[10px] text-[#6B665F]">
                      {d.occasion}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {stylingAdvice ? (
            <div className="grid gap-3 border border-[#E5E0D8] bg-[#FAF8F5] p-4 sm:grid-cols-3">
              <div>
                <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#6B665F]">
                  Stylist Note (
                  {stylingAdvice.source === "llm" ? "AI" : "Curated"})
                </p>
                <p className="mt-1 text-xs font-semibold text-[#141312]">
                  {stylingAdvice.headline}
                </p>
                <p className="mt-1 text-xs text-[#6B665F]">
                  {stylingAdvice.color_harmony}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#6B665F]">
                  Footwear Pairing
                </p>
                <p className="mt-1 text-xs text-[#141312]">
                  {stylingAdvice.footwear_pairing}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#6B665F]">
                  Accessory Pairing
                </p>
                <p className="mt-1 text-xs text-[#141312]">
                  {stylingAdvice.accessory_pairing}
                </p>
              </div>
            </div>
          ) : null}

          {brandSizes.length > 0 ? (
            <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-4">
              <p className="mb-2.5 text-[10px] font-mono font-bold uppercase tracking-widest text-[#6B665F]">
                Predicted Brand Sizing
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                {brandSizes.map((b) => (
                  <div
                    key={b.brand}
                    className="border border-[#E5E0D8] bg-white px-3 py-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#141312]">
                        {b.brand}
                      </span>
                      <Badge className="rounded-none text-[10px]">
                        {b.size}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[10px] text-[#6B665F]">{b.note}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {pairedBottom ? (
            <div className="flex items-center justify-between border border-[#141312] bg-[#FAF8F5] px-4 py-2 text-xs">
              <span>
                Bottom Layer Paired: <strong>{pairedBottom.title}</strong> — now
                click <em>Try On Virtually</em> on any Top!
              </span>
              <button
                type="button"
                onClick={() => setPairedBottom(null)}
                className="font-mono text-[10px] uppercase tracking-widest text-[#9E2A1B] underline"
              >
                Clear
              </button>
            </div>
          ) : null}

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {outfits.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between border border-[#E5E0D8] bg-[#FAF8F5]"
              >
                <div>
                  <div className="aspect-[3/4] overflow-hidden bg-[#F2ECE1]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.garment_image_url}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="space-y-2 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#141312]">
                        {item.title}
                      </h3>
                      <Badge
                        variant="outline"
                        className="rounded-none text-[10px]"
                      >
                        {item.estimated_price_tier}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#6B665F]">{item.fit_reason}</p>
                    <div className="flex items-center gap-1.5 pt-1">
                      {item.color_palette.map((hex) => (
                        <span
                          key={hex}
                          className="size-3.5 border border-[#E5E0D8]"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                <div className="space-y-2 border-t border-[#E5E0D8] p-3">
                  <Button
                    type="button"
                    className="w-full"
                    onClick={() => handleSelectOutfit(item)}
                  >
                    <Sparkles className="mr-2 size-3.5" />
                    Try On Virtually
                  </Button>
                  {item.category === "lower_body" ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => {
                        setPairedBottom(item);
                        toast.success(`Paired ${item.title} as bottom layer`);
                      }}
                    >
                      <Layers className="mr-1.5 size-3.5" />
                      Pair as Bottom Layer
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          {closetItems.length > 0 ? (
            <div className="space-y-3 border-t border-[#E5E0D8] pt-6">
              <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#6B665F]">
                My Personal Closet
              </p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {closetItems.map((cItem) => (
                  <div
                    key={cItem.id}
                    className="border border-[#E5E0D8] bg-[#FAF8F5]"
                  >
                    <div className="aspect-square overflow-hidden bg-[#F2ECE1]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={cItem.imageUrl}
                        alt={cItem.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-1 p-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleSelectOutfit({
                            id: cItem.id,
                            title: cItem.title,
                            category: cItem.category,
                            garment_image_url: cItem.imageUrl,
                            color_palette: ["#141312"],
                            fit_reason: "From your personal wardrobe.",
                            occasion_match: occasion,
                            estimated_price_tier: "Closet",
                          })
                        }
                        className="truncate text-left text-xs font-medium text-[#141312] hover:underline"
                      >
                        {cItem.title}
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${cItem.title}`}
                        onClick={() => {
                          studioApi
                            .removeFromCloset(cItem.id)
                            .then(() =>
                              setClosetItems((prev) =>
                                prev.filter((x) => x.id !== cItem.id),
                              ),
                            )
                            .catch(() => {});
                        }}
                        className="text-[#6B665F] hover:text-[#9E2A1B]"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {step === 4 && selectedOutfit ? (
        <section className="grid gap-6 border border-[#E5E0D8] bg-[#FAF8F5] p-4 sm:p-6 lg:grid-cols-12 lg:gap-8">
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-xl text-[#141312]">
                  Step 4 — Live Pose-Locked AR & HD Try-On
                </h2>
                <p className="text-xs text-[#6B665F]">
                  The garment tracks your shoulders in real time. Tap Render HD
                  for photorealistic AI drape.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  outfits.length
                    ? setStep(3)
                    : customGarmentInputRef.current?.click()
                }
              >
                <ArrowLeft className="mr-1.5 size-3.5" />
                Change Outfit
              </Button>
            </div>

            <label className="block space-y-1 text-xs text-[#6B665F]">
              <span>Garment type</span>
              <select
                aria-label="Garment type"
                disabled={generationBusy}
                value={selectedOutfit.category}
                onChange={(event) => {
                  setSelectedOutfit({
                    ...selectedOutfit,
                    category: event.target
                      .value as OutfitSuggestion["category"],
                  });
                  setActiveJobId(null);
                  setPairedBottom(null);
                  setPendingBottomChain(null);
                }}
                className="h-10 w-full border border-[#E5E0D8] bg-white px-3 text-[#141312]"
              >
                <option value="upper_body">Top / shirt / jacket</option>
                <option value="lower_body">Bottom / trousers / skirt</option>
                <option value="dresses">Dress / one-piece</option>
              </select>
            </label>

            <LiveCameraOverlay
              mode="ar-tryon"
              garmentImageUrl={selectedOutfit.garment_image_url}
              garmentCategory={selectedOutfit.category}
              garmentTitle={selectedOutfit.title}
              secondaryGarmentUrl={
                selectedOutfit.category === "upper_body"
                  ? pairedBottom?.garment_image_url
                  : null
              }
              secondaryGarmentTitle={pairedBottom?.title ?? null}
              busy={
                preparingRender ||
                createJob.isPending ||
                currentJob?.status === "PENDING" ||
                currentJob?.status === "RUNNING"
              }
              actionLabel="Render HD Try-On"
              onCapture={handleRenderHdTryOn}
            />

            {outfits.length > 1 ? (
              <div className="space-y-2 border-t border-[#E5E0D8] pt-3">
                <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#6B665F]">
                  Quick-Swap Garment Live
                </p>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {outfits.map((item) => {
                    const isSelected = item.id === selectedOutfit.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectOutfit(item)}
                        className={`flex w-20 shrink-0 flex-col border text-left transition-colors ${
                          isSelected
                            ? "border-[#141312] bg-[#141312] text-[#FAF8F5]"
                            : "border-[#E5E0D8] bg-white text-[#141312] hover:border-[#141312]"
                        }`}
                      >
                        <div className="aspect-square w-full overflow-hidden bg-[#F2ECE1]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.garment_image_url}
                            alt={item.title}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <span className="truncate px-1.5 py-1 text-[10px] font-medium">
                          {item.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>

          <div className="space-y-4 lg:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#6B665F]">
                {currentJob?.provider === "fake" ? "Test provider output" : "Photo try-on result"}
              </p>
              {personFile &&
              personPreviewUrl &&
              !createJob.isPending &&
              !preparingRender &&
              currentJob?.status !== "PENDING" &&
              currentJob?.status !== "RUNNING" ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    void handleRenderHdTryOn({
                      file: personFile,
                      dataUrl: personPreviewUrl,
                    })
                  }
                >
                  <Sparkles className="mr-1.5 size-3" />
                  Render with Scan Photo
                </Button>
              ) : null}
            </div>
            {resultUrl ? (
              personPreviewUrl ? (
                <BeforeAfterSlider
                  beforeUrl={personPreviewUrl}
                  afterUrl={resultUrl}
                />
              ) : (
                <div className="flex aspect-[3/4] items-center justify-center overflow-hidden border border-[#E5E0D8] bg-[#F2ECE1]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resultUrl}
                    alt="HD Try-On Result"
                    className="h-full w-full object-cover"
                  />
                </div>
              )
            ) : (
              <div className="flex aspect-[3/4] items-center justify-center overflow-hidden border border-[#E5E0D8] bg-[#F2ECE1]">
                {createJob.isPending ||
                currentJob?.status === "PENDING" ||
                currentJob?.status === "RUNNING" ? (
                  <div className="flex flex-col items-center gap-3 p-6 text-center">
                    <Spinner className="size-7" />
                    <p className="text-xs font-mono uppercase tracking-widest text-[#141312]">
                      {createJob.isPending
                        ? "Uploading frame…"
                        : currentJob?.status === "PENDING"
                          ? "Preparing your try-on…"
                          : "Generating your try-on. Queue times vary…"}
                    </p>
                    {currentJob ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          void tryOnApi
                            .cancelJob(currentJob.id)
                            .catch(() => {});
                          setActiveJobId(null);
                        }}
                      >
                        <X className="mr-1 size-3.5" />
                        Cancel
                      </Button>
                    ) : null}
                  </div>
                ) : currentJob?.status === "FAILED" ||
                  currentJob?.status === "TIMED_OUT" ? (
                  <div className="p-6 text-center">
                    <p className="text-sm font-semibold text-[#9E2A1B]">
                      HD render failed
                    </p>
                    <p className="mt-1 text-xs text-[#6B665F]">
                      {currentJob.failureMessage ??
                        "Free AI space was busy — tap Render HD to retry."}
                    </p>
                  </div>
                ) : (
                  <div className="p-6 text-center text-xs text-[#6B665F]">
                    Tap <strong>Render HD Try-On</strong> under the live camera,
                    or <strong>Render with Scan Photo</strong> above to generate
                    your photorealistic look.
                  </div>
                )}
              </div>
            )}

            {resultUrl && currentJob ? (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  <a
                    href={resultUrl}
                    download={`threadiq-${selectedOutfit.id}.png`}
                    className="inline-flex flex-1 items-center justify-center border border-[#141312] bg-[#FAF8F5] px-3 py-2 text-xs font-bold uppercase tracking-widest text-[#141312] hover:bg-[#E5E0D8]/40"
                  >
                    <Download className="mr-1.5 size-3.5" />
                    Download
                  </a>
                  <Button
                    type="button"
                    className="flex-1"
                    disabled={saveResult.isPending}
                    onClick={() => saveResult.mutate({ jobId: currentJob.id })}
                  >
                    <Save className="mr-1.5 size-3.5" />
                    Save
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      setCompareLooks((prev) =>
                        [
                          { title: selectedOutfit.title, url: resultUrl },
                          ...prev,
                        ].slice(0, 2),
                      );
                      toast.success("Pinned to Side-by-Side Compare");
                    }}
                  >
                    <Columns2 className="mr-1.5 size-3.5" />
                    Pin to Compare
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    disabled={sharing}
                    onClick={() =>
                      void handleShareLook(selectedOutfit.title, resultUrl)
                    }
                  >
                    <Share2 className="mr-1.5 size-3.5" />
                    {sharing ? "Creating…" : "Ask Friends"}
                  </Button>
                </div>
                <p className="text-xs text-[#6B665F]">
                  Ask Friends creates a public link to your generated look.
                </p>
              </div>
            ) : null}

            {compareLooks.length > 0 ? (
              <div className="space-y-2 border-t border-[#E5E0D8] pt-3">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#6B665F]">
                    Side-by-Side HD Compare ({compareLooks.length}/2)
                  </p>
                  <button
                    type="button"
                    onClick={() => setCompareLooks([])}
                    className="text-[10px] font-mono uppercase tracking-widest text-[#9E2A1B] underline"
                  >
                    Clear
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {compareLooks.map((look, idx) => (
                    <div
                      key={`${look.title}-${idx}`}
                      className="border border-[#E5E0D8] bg-white"
                    >
                      <div className="aspect-[3/4] overflow-hidden bg-[#F2ECE1]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={look.url}
                          alt={look.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <p className="truncate px-2 py-1 text-[10px] font-medium text-[#141312]">
                        {look.title}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
