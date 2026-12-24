"use client";

import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  Columns2,
  Heart,
  ImagePlus,
  Loader2,
  Plus,
  RotateCcw,
  Share2,
  Shirt,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { BeforeAfterSlider } from "@/components/studio/before-after-slider";
import { LiveCameraOverlay } from "@/components/studio/live-camera-overlay";
import { LiveFittingRoom } from "@/components/studio/live-fitting-room";
import {
  studioApi,
  type BodySpecs,
  type OutfitSuggestion,
  type WeeklyPlanDay,
} from "@/lib/api/studio";
import { tryOnApi } from "@/lib/api/try-on";
import type { TryOnGarmentCategory } from "@/lib/api/types";
import {
  useCreateTryOnJob,
  useSaveTryOnResult,
  useTryOnJob,
  useTryOnJobs,
  useTryOnQuota,
} from "@/lib/hooks/use-try-on";
import { preparePhoto } from "@/lib/prepare-photo";

type Garment = {
  title: string;
  imageUrl: string;
  category: TryOnGarmentCategory;
  file?: File;
  liveSource?: File;
};
type Photo = { file: File; dataUrl: string };
type View =
  | "photo"
  | "camera"
  | "garment-camera"
  | "live"
  | "result"
  | "original"
  | "compare";
const defaultSpecs: BodySpecs = {
  body_build: "regular",
  estimated_size: "M",
  shoulder_ratio: 1.12,
  shoulder_width_label: "balanced",
  height_profile: "average",
  skin_tone: "medium",
  hair_color: "dark-brown",
  hair_style: "short",
  confidence: 0,
  framing: "upper-body",
  notes: [],
};
const toCategory = (
  category: OutfitSuggestion["category"],
): TryOnGarmentCategory =>
  category === "lower_body"
    ? "BOTTOM"
    : category === "dresses"
      ? "ONE_PIECE"
      : "TOP";
const fromCategory = (
  category: TryOnGarmentCategory,
): OutfitSuggestion["category"] =>
  category === "BOTTOM"
    ? "lower_body"
    : category === "ONE_PIECE"
      ? "dresses"
      : "upper_body";
const control =
  "h-11 w-full border border-[#e5e0d8] bg-white px-3 text-sm text-[#141312] outline-none focus-visible:ring-2 focus-visible:ring-[#141312] disabled:opacity-50";
const quietButton =
  "inline-flex min-h-11 items-center justify-center gap-2 border border-[#e5e0d8] bg-white px-4 text-sm font-medium text-[#141312] transition-colors hover:bg-[#f2ece1] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#141312] disabled:cursor-not-allowed disabled:opacity-45";

async function imageFile(url: string, name: string): Promise<File> {
  const response = await fetch(url);
  if (!response.ok)
    throw new Error("This photo could not be loaded. Upload an image instead.");
  const blob = await response.blob();
  if (!blob.type.startsWith("image/"))
    throw new Error("Please choose a supported image.");
  return new File([blob], name, { type: blob.type });
}

function PhotoImage({
  src,
  alt,
  className = "",
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  return failed === src ? (
    <div
      className={`flex h-full min-h-24 flex-col items-center justify-center gap-2 bg-[#f2ece1] p-4 text-center text-xs text-[#6b665f] ${className}`}
    >
      <Shirt className="size-6" strokeWidth={1.3} />
      <span>Image unavailable. Try uploading this piece.</span>
    </div>
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => setFailed(src)}
    />
  );
}

export function FittingRoom({
  initialClosetItem,
  openLive = false,
}: {
  initialClosetItem?: string;
  openLive?: boolean;
}) {
  const personInput = useRef<HTMLInputElement>(null);
  const garmentInput = useRef<HTMLInputElement>(null);
  const requestId = useRef<string | null>(null);
  const [person, setPerson] = useState<Photo | null>(null);
  const [retainedOriginal, setRetainedOriginal] = useState<string | null>(null);
  const [chosen, setChosen] = useState<Garment | null>(null);
  const [view, setView] = useState<View>(
    initialClosetItem && openLive ? "live" : "photo",
  );
  const garmentCameraReturn = useRef<View>("photo");
  const [jobId, setJobId] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [uploading, setUploading] = useState<"person" | "garment" | null>(null);
  const [sharing, setSharing] = useState(false);
  const [closetSaving, setClosetSaving] = useState(false);
  const [ideasOpen, setIdeasOpen] = useState(false);
  const [findingIdeas, setFindingIdeas] = useState(false);
  const [occasion, setOccasion] = useState("Casual");
  const [specsDraft, setSpecsDraft] = useState<BodySpecs | null>(null);
  const [suggestions, setSuggestions] = useState<OutfitSuggestion[]>([]);
  const [plan, setPlan] = useState<WeeklyPlanDay[]>([]);
  const [planning, setPlanning] = useState(false);
  const [importUrl, setImportUrl] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [shareLink, setShareLink] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const profile = useQuery({
    queryKey: ["studio", "specs"],
    queryFn: studioApi.getSpecs,
  });
  const closet = useQuery({
    queryKey: ["studio", "closet"],
    queryFn: studioApi.listCloset,
  });
  const features = useQuery({
    queryKey: ["studio", "features"],
    queryFn: studioApi.getFeatures,
    staleTime: 30_000,
    retry: false,
  });
  const photoTryOn = features.data?.photoTryOn === true;
  const urlImport = features.data?.garmentUrlImport === true;
  const recent = useTryOnJobs(1, undefined, photoTryOn);
  const quota = useTryOnQuota(photoTryOn);
  const createJob = useCreateTryOnJob();
  const active = useTryOnJob(jobId);
  const save = useSaveTryOnResult();
  const job = active.data?.job;
  const resultUrl = active.data?.resultAssetUrl?.url ?? null;
  const originalUrl =
    person?.dataUrl ??
    retainedOriginal ??
    active.data?.personAssetUrl?.url ??
    null;
  const linked = initialClosetItem
    ? closet.data?.items.find((item) => item.id === initialClosetItem)
    : undefined;
  const garment: Garment | null =
    chosen ??
    (job && active.data?.garmentAssetUrl
      ? {
          title: job.garmentLabel ?? "Your garment",
          imageUrl: active.data.garmentAssetUrl.url,
          category: job.garmentCategory,
        }
      : !jobId && linked
        ? {
            title: linked.title,
            imageUrl: linked.imageUrl,
            category: toCategory(linked.category),
          }
        : null);
  const specs = specsDraft ?? profile.data?.specs ?? defaultSpecs;
  const busy =
    preparing ||
    createJob.isPending ||
    job?.status === "PENDING" ||
    job?.status === "RUNNING";
  const failed = job?.status === "FAILED" || job?.status === "TIMED_OUT";
  const showResult = Boolean(
    resultUrl && (view === "result" || view === "compare"),
  );
  const quotaReached = Boolean(
    quota.data && quota.data.usedToday >= quota.data.limitPerDay,
  );

  const chooseGarment = (
    next: Garment,
    returnTo: View = view === "live" ? "live" : "photo",
  ) => {
    if (busy) return;
    if (!person && originalUrl) setRetainedOriginal(originalUrl);
    setChosen(next);
    setJobId(null);
    setView(returnTo);
    setShareLink(null);
    requestId.current = null;
    save.reset();
  };
  const choosePhoto = (photo: Photo) => {
    if (!chosen && garment) setChosen(garment);
    setRetainedOriginal(null);
    setPerson(photo);
    setJobId(null);
    setView("photo");
    setShareLink(null);
    requestId.current = null;
    save.reset();
  };
  const upload = async (
    file: File | undefined,
    target: "person" | "garment",
  ) => {
    if (!file || busy) return;
    setUploading(target);
    try {
      const photo = await preparePhoto(file);
      if (target === "person") choosePhoto(photo);
      else
        chooseGarment({
          title: file.name.replace(/\.[^.]+$/, "") || "Your garment",
          imageUrl: photo.dataUrl,
          file: photo.file,
          liveSource: file,
          category: "TOP",
        });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not open this photo",
      );
    } finally {
      setUploading(null);
    }
  };
  const generate = async () => {
    if (!photoTryOn || !garment || !originalUrl || busy) return;
    setPreparing(true);
    setShareLink(null);
    save.reset();
    try {
      const [personFile, garmentFile] = await Promise.all([
        person?.file ?? imageFile(originalUrl, "person.jpg"),
        garment.file ?? imageFile(garment.imageUrl, "garment.jpg"),
      ]);
      requestId.current ??= crypto.randomUUID();
      const created = await createJob.mutateAsync({
        fields: {
          clientRequestId: requestId.current,
          category: garment.category,
          garmentLabel: garment.title,
        },
        personImage: personFile,
        garmentImage: garmentFile,
      });
      setJobId(created.job.id);
      setView("result");
      requestId.current = null;
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not start your try-on",
      );
    } finally {
      setPreparing(false);
    }
  };
  const cancel = async () => {
    if (!job) return;
    try {
      await tryOnApi.cancelJob(job.id);
      await active.refetch();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not cancel this try-on",
      );
    }
  };
  const saveLook = async () => {
    if (!job) return;
    try {
      await save.mutateAsync({ jobId: job.id });
      toast.success("Look saved to your collection");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not save this look",
      );
    }
  };
  const download = async () => {
    if (!resultUrl) return;
    try {
      const file = await imageFile(resultUrl, "threadiq-look.png");
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Download failed");
    }
  };
  const share = async () => {
    if (!resultUrl || !garment) return;
    setSharing(true);
    try {
      const photo = await preparePhoto(
        await imageFile(resultUrl, "shared-look.png"),
      );
      const shared = await studioApi.createShare({
        title: garment.title,
        afterUrl: photo.dataUrl,
        occasion,
      });
      const link = `${window.location.origin}/share/${shared.shareId}`;
      setShareLink(link);
      try {
        await navigator.clipboard?.writeText(link);
      } catch {
        /* Link also appears inline. */
      }
      toast.success("Your public look link is ready");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not share this look",
      );
    } finally {
      setSharing(false);
    }
  };
  const saveGarment = async () => {
    if (!garment) return;
    setClosetSaving(true);
    try {
      const snapshot = await preparePhoto(
        await imageFile(garment.imageUrl, "garment.jpg"),
      );
      await studioApi.addToCloset({
        title: garment.title,
        imageUrl: snapshot.dataUrl,
        category: fromCategory(garment.category),
      });
      await closet.refetch();
      toast.success("Piece added to your wardrobe");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not save this piece",
      );
    } finally {
      setClosetSaving(false);
    }
  };
  const importGarment = async () => {
    if (!urlImport || !importUrl.trim() || busy) return;
    let url: URL;
    try {
      url = new URL(importUrl.trim());
      if (
        !["http:", "https:"].includes(url.protocol) ||
        url.username ||
        url.password
      ) {
        throw new Error("Unsupported garment URL");
      }
    } catch {
      setImportError(
        "Enter a valid HTTP or HTTPS product link, or upload the garment image.",
      );
      return;
    }
    setImportError(null);
    setImporting(true);
    try {
      const imported = await studioApi.extractGarment(url.href);
      chooseGarment({
        title: imported.title,
        imageUrl: imported.imageUrl,
        category: "TOP",
      });
      setImportUrl("");
    } catch (error) {
      setImportError(
        `${error instanceof Error ? error.message : "This garment link could not be opened."} You can upload the image instead.`,
      );
    } finally {
      setImporting(false);
    }
  };
  const findIdeas = async () => {
    setFindingIdeas(true);
    try {
      await studioApi.saveSpecs(specs, occasion);
      const data = await studioApi.suggestOutfits({ specs, occasion });
      setSuggestions(data.outfits);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not find outfit ideas",
      );
    } finally {
      setFindingIdeas(false);
    }
  };
  const estimateProfile = async () => {
    if (!originalUrl) return;
    setScanning(true);
    try {
      const photo =
        person ??
        (await preparePhoto(await imageFile(originalUrl, "profile.jpg")));
      const scanned = await studioApi.bodyScan({ imageBase64: photo.dataUrl });
      setSpecsDraft(scanned.specs);
      toast.info("Estimates ready. Check your preferences before saving.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not analyze this photo",
      );
    } finally {
      setScanning(false);
    }
  };
  const weeklyPlan = async () => {
    setPlanning(true);
    try {
      const data = await studioApi.weeklyPlan({ specs });
      setPlan(data.days);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not load the weekly plan",
      );
    } finally {
      setPlanning(false);
    }
  };

  return (
    <div className="fitting-room pb-20 lg:pb-0">
      {photoTryOn && view !== "live" && view !== "garment-camera" ? (
        <div className="fixed inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom))] z-30 border-t border-[#e5e0d8] bg-[#faf8f5] px-4 py-3 lg:hidden">
          <button
            type="button"
            disabled={
              !garment ||
              !originalUrl ||
              busy ||
              Boolean(uploading) ||
              quotaReached
            }
            onClick={() => void generate()}
            className="flex min-h-12 w-full items-center justify-center gap-2 bg-[#141312] px-4 text-sm font-medium text-white disabled:bg-[#e5e0d8] disabled:text-[#8c867d]"
          >
            {busy ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <ArrowRight className="size-4" />
            )}{" "}
            {busy
              ? "Creating your look…"
              : resultUrl
                ? "Generate another result"
                : "Generate photo try-on"}
          </button>
        </div>
      ) : null}
      <input
        ref={personInput}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        aria-label="Upload your photo"
        onChange={(e) => {
          if (!person && originalUrl) setRetainedOriginal(originalUrl);
          void upload(e.target.files?.[0], "person");
          e.target.value = "";
        }}
      />
      <input
        ref={garmentInput}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        aria-label="Upload a garment"
        onChange={(e) => {
          void upload(e.target.files?.[0], "garment");
          e.target.value = "";
        }}
      />
      <header className="flex flex-col gap-6 border-b border-[#e5e0d8] pb-8 md:flex-row md:items-end md:justify-between md:pb-10">
        <div>
          <h1 className="font-display text-[30px] font-semibold leading-[1.12] tracking-tight text-[#141312] sm:text-[36px]">
            Your fitting room
          </h1>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#6b665f]">
            Try your own clothes. Keep the looks you love.
          </p>
        </div>
        <div
          className="flex w-fit max-w-full flex-wrap items-center bg-[#f2ece1] p-1"
          aria-label="Fitting room view"
        >
          <button
            type="button"
            aria-pressed={view === "live"}
            onClick={() => setView(view === "live" ? "photo" : "live")}
            className={`inline-flex min-h-10 items-center gap-2 px-4 text-xs font-medium transition-colors ${view === "live" ? "bg-white text-[#141312]" : "text-[#6b665f]"}`}
          >
            <Camera className="size-3.5" />{" "}
            {view === "live" ? "Exit live try-on" : "Live try-on"}
          </button>
          <button
            type="button"
            aria-pressed={showResult}
            disabled={!resultUrl}
            onClick={() => setView("result")}
            className={`min-h-10 px-4 text-xs font-medium transition-colors disabled:opacity-40 ${showResult ? "bg-white text-[#141312]" : "text-[#6b665f]"}`}
          >
            Try-on result
          </button>
          <button
            type="button"
            aria-pressed={view === "original" || view === "photo"}
            disabled={!originalUrl}
            onClick={() => setView("original")}
            className={`min-h-10 px-4 text-xs font-medium transition-colors disabled:opacity-40 ${(view === "original" || view === "photo") && originalUrl ? "bg-white text-[#141312]" : "text-[#6b665f]"}`}
          >
            Original photo
          </button>
        </div>
      </header>

      <div className="grid min-w-0 grid-cols-1 items-start gap-8 pt-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(290px,1fr)] lg:gap-10 lg:pt-10 xl:gap-12">
        <section className="min-w-0 space-y-4" aria-label="Fitting room stage">
          {view === "live" ? (
            <>
              {initialClosetItem && !garment ? (
                <p className="text-sm text-[#6b665f]">
                  {closet.isPending
                    ? "Loading your wardrobe…"
                    : "This wardrobe piece is unavailable. Choose another top to continue."}
                </p>
              ) : (
                <LiveFittingRoom
                  source={
                    garment?.category === "TOP"
                      ? (garment.liveSource ?? garment.file ?? garment.imageUrl)
                      : null
                  }
                  title={garment?.title}
                />
              )}
              {garment && garment.category !== "TOP" ? (
                <p className="text-sm text-[#6b665f]">
                  Choose a top for live try-on. This garment can be used in
                  photo try-on.
                </p>
              ) : null}
            </>
          ) : view === "garment-camera" ? (
            <div className="space-y-4">
              <button
                type="button"
                className={quietButton}
                onClick={() => setView(garmentCameraReturn.current)}
              >
                <ArrowLeft className="size-4" /> Back to fitting room
              </button>
              <LiveCameraOverlay
                mode="capture"
                initialFacingMode="environment"
                actionLabel="Use this garment photo"
                onCapture={(photo) =>
                  chooseGarment(
                    {
                      title: "Captured garment",
                      imageUrl: photo.dataUrl,
                      file: photo.file,
                      category: "TOP",
                    },
                    garmentCameraReturn.current,
                  )
                }
                busy={busy}
              />
            </div>
          ) : view === "camera" ? (
            <div className="space-y-4">
              <button
                type="button"
                className="flex min-h-11 items-center gap-2 text-sm text-[#6b665f] hover:text-[#141312]"
                onClick={() => setView(resultUrl ? "result" : "photo")}
              >
                <ArrowLeft className="size-4" /> Back to photo
              </button>
              <LiveCameraOverlay
                mode="capture"
                actionLabel="Use this photo"
                onCapture={choosePhoto}
                busy={busy}
              />
            </div>
          ) : view === "compare" && resultUrl && originalUrl ? (
            <BeforeAfterSlider
              beforeUrl={originalUrl}
              afterUrl={resultUrl}
              afterLabel="Try-on result"
            />
          ) : (
            <div className="relative aspect-[3/4] overflow-hidden border border-[#e5e0d8] bg-[#f2ece1]">
              {originalUrl || resultUrl ? (
                <PhotoImage
                  key={showResult ? resultUrl! : originalUrl!}
                  src={showResult ? resultUrl! : originalUrl!}
                  alt={
                    showResult
                      ? "AI-generated try-on with your selected garment replacing the original clothing"
                      : "Your original photo"
                  }
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center px-8 text-center">
                  <ImagePlus
                    className="mb-6 size-10 text-[#8c867d]"
                    strokeWidth={1}
                  />
                  <h2 className="font-display text-3xl tracking-tight">
                    Start with you.
                  </h2>
                  <p className="mt-3 max-w-64 text-sm leading-relaxed text-[#6b665f]">
                    A clear, front-facing photo is the best place to begin.
                  </p>
                  <button
                    type="button"
                    className={`${quietButton} mt-7 border-[#141312] px-6`}
                    disabled={Boolean(uploading)}
                    onClick={() => personInput.current?.click()}
                  >
                    {uploading === "person" ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Upload className="size-4" />
                    )}{" "}
                    Upload your photo
                  </button>
                  <button
                    type="button"
                    className="mt-2 flex min-h-11 items-center gap-2 text-sm text-[#6b665f] hover:text-[#141312]"
                    onClick={() => setView("camera")}
                  >
                    <Camera className="size-4" /> Or use your camera
                  </button>
                  <p className="mt-10 max-w-60 text-xs leading-relaxed text-[#8c867d]">
                    Good lighting. Arms slightly apart.
                    <br />
                    Keep the area you want to dress in frame.
                  </p>
                </div>
              )}
              {originalUrl && !busy ? (
                <span className="absolute left-4 top-4 bg-[#141312] px-3 py-2 text-[10px] font-semibold tracking-[0.1em] text-white">
                  {showResult
                    ? job?.provider === "fake"
                      ? "TEST RESULT"
                      : "PHOTO TRY-ON"
                    : "YOUR PHOTO"}
                </span>
              ) : null}
              {busy ? (
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#faf8f5]/90 px-8 text-center"
                  role="status"
                  aria-live="polite"
                >
                  <Loader2
                    className="size-7 animate-spin text-[#6b665f]"
                    strokeWidth={1.4}
                  />
                  <p className="font-display text-2xl">
                    Creating your new look.
                  </p>
                  <p className="max-w-60 text-sm leading-relaxed text-[#6b665f]">
                    {preparing || createJob.isPending
                      ? "Preparing your photos…"
                      : "Your garment is being applied to your photo. Queue times vary."}
                  </p>
                  {job ? (
                    <button
                      type="button"
                      onClick={() => void cancel()}
                      className="flex min-h-11 items-center gap-2 text-sm underline underline-offset-4"
                    >
                      <X className="size-4" /> Cancel generation
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          )}
          {originalUrl && view !== "camera" ? (
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
              <button
                type="button"
                className="flex min-h-11 items-center gap-2 text-xs text-[#6b665f] hover:text-[#141312] disabled:opacity-40"
                disabled={busy}
                onClick={() => personInput.current?.click()}
              >
                <Upload className="size-3.5" /> Change photo
              </button>
              <button
                type="button"
                className="flex min-h-11 items-center gap-2 text-xs text-[#6b665f] hover:text-[#141312] disabled:opacity-40"
                disabled={busy}
                onClick={() => setView("camera")}
              >
                <Camera className="size-3.5" /> Use camera
              </button>
              {showResult ? (
                <button
                  type="button"
                  className="flex min-h-11 items-center gap-2 text-xs text-[#6b665f] hover:text-[#141312]"
                  onClick={() => void download()}
                >
                  <ArrowDownToLine className="size-3.5" /> Download
                </button>
              ) : null}
            </div>
          ) : null}
          <p className="mx-auto max-w-md text-center text-xs leading-relaxed text-[#8c867d]">
            {showResult
              ? job?.provider === "fake"
                ? "Test provider output. This image verifies the flow, not garment realism."
                : "Your selected garment replaces the original clothing in the generated photo."
              : "Your original photo stays unchanged. The new outfit appears in a separate result."}
          </p>
          {failed ? (
            <div role="alert" className="border border-[#d4cec5] bg-white p-5">
              <p className="text-sm font-medium">
                This look could not be generated.
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#6b665f]">
                {job?.failureMessage ??
                  "The provider is unavailable. Please try again later."}
              </p>
              <p className="mt-2 text-xs text-[#8c867d]">
                Your photo and selected garment are still here.
              </p>
            </div>
          ) : null}
          {active.isError ? (
            <div role="alert" className="border border-[#e5e0d8] p-4 text-sm">
              Could not check this try-on.{" "}
              <button
                type="button"
                className="underline underline-offset-4"
                onClick={() => void active.refetch()}
              >
                Reconnect
              </button>
            </div>
          ) : null}
        </section>

        <aside
          className="min-w-0 space-y-9 lg:sticky lg:top-10"
          aria-label="Garment and try-on controls"
        >
          <section className="space-y-6">
            <div className="flex items-center justify-between border-b border-[#e5e0d8] pb-3">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6b665f]">
                Selected piece
              </h2>
              {garment ? (
                <button
                  type="button"
                  disabled={busy || Boolean(uploading)}
                  onClick={() => garmentInput.current?.click()}
                  className="min-h-8 text-xs font-medium underline underline-offset-4 disabled:opacity-40"
                >
                  Change
                </button>
              ) : null}
            </div>
            {garment ? (
              <div className="flex min-w-0 gap-4">
                <div className="size-24 shrink-0 overflow-hidden border border-[#e5e0d8] bg-white p-2">
                  <PhotoImage
                    src={garment.imageUrl}
                    alt={garment.title}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-3">
                  <div>
                    <p className="break-words text-sm font-medium leading-relaxed">
                      {garment.title}
                    </p>
                    <p className="mt-1 text-xs text-[#8c867d]">
                      Your selected garment
                    </p>
                  </div>
                  <label className="block">
                    <span className="sr-only">Garment type</span>
                    <select
                      className={control}
                      aria-label="Garment type"
                      disabled={busy || Boolean(uploading)}
                      value={garment.category}
                      onChange={(e) => {
                        if (!person && originalUrl)
                          setRetainedOriginal(originalUrl);
                        setChosen({
                          ...garment,
                          category: e.target.value as TryOnGarmentCategory,
                        });
                        setJobId(null);
                        requestId.current = null;
                        save.reset();
                      }}
                    >
                      <option value="TOP">Top / shirt / jacket</option>
                      <option value="BOTTOM">Bottom / trousers / skirt</option>
                      <option value="ONE_PIECE">Dress / one-piece</option>
                    </select>
                  </label>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={Boolean(uploading)}
                onClick={() => garmentInput.current?.click()}
                className="flex min-h-36 w-full flex-col items-center justify-center gap-3 border border-dashed border-[#d4cec5] bg-white px-5 text-sm transition-colors hover:border-[#141312] focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                <Shirt className="size-7 text-[#8c867d]" strokeWidth={1.1} />
                <span>
                  {uploading === "garment"
                    ? "Preparing garment…"
                    : "Choose a garment"}
                </span>
                <span className="text-xs text-[#8c867d]">
                  Upload a clear photo of the piece.
                </span>
              </button>
            )}
            <button
              type="button"
              className={quietButton}
              disabled={busy || Boolean(uploading)}
              onClick={() => {
                garmentCameraReturn.current =
                  view === "garment-camera" ? "photo" : view;
                setView("garment-camera");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              <Camera className="size-4" /> Photograph a garment
            </button>
            {photoTryOn ? (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => void generate()}
                  disabled={
                    !garment ||
                    !originalUrl ||
                    busy ||
                    Boolean(uploading) ||
                    quotaReached
                  }
                  className="hidden min-h-12 w-full items-center justify-center gap-3 bg-[#141312] px-4 py-3 text-sm font-medium text-[#faf8f5] transition-colors hover:bg-[#3d3a36] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#141312] disabled:cursor-not-allowed disabled:bg-[#e5e0d8] disabled:text-[#8c867d] lg:flex"
                >
                  {busy ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : failed || resultUrl ? (
                    <RotateCcw className="size-4" />
                  ) : (
                    <ArrowRight className="size-4" />
                  )}{" "}
                  {busy
                    ? "Creating your look…"
                    : resultUrl
                      ? "Generate another result"
                      : "Generate photo try-on"}
                </button>
                {!resultUrl || quotaReached ? (
                  <p className="text-center text-xs leading-relaxed text-[#8c867d]">
                    {quotaReached
                      ? "Your daily generation limit has been reached."
                      : !originalUrl || !garment
                        ? "Add your photo and a garment to begin."
                        : "A new photo, with the selected garment worn on you."}
                  </p>
                ) : null}
              </div>
            ) : !features.isPending && view !== "live" ? (
              <p className="text-sm text-[#6b665f]">
                Photo generation isn’t available. Choose a top and switch to Live Try-On for an on-device preview.
              </p>
            ) : null}
          </section>
          <div className="border-t border-[#e5e0d8] pt-6">
            <p className="text-sm font-medium">
              {resultUrl
                ? "Your look, reimagined."
                : "A little preparation goes a long way."}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#6b665f]">
              {resultUrl
                ? "Switch to your original photo to compare the change, or choose another garment to create a new look."
                : "Use a well-lit photo and a clear garment image. Keep your pose simple and your hands away from the clothing."}
            </p>
            <p className="mt-4 text-xs leading-relaxed text-[#8c867d]">
              AI-generated photo. Physical sizing is not measured.
            </p>
          </div>
          {resultUrl ? (
            <section className="space-y-3 border-t border-[#e5e0d8] pt-7">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  className={quietButton}
                  disabled={save.isPending || save.isSuccess}
                  onClick={() => void saveLook()}
                >
                  {save.isSuccess ? (
                    <Check className="size-4" />
                  ) : (
                    <Heart className="size-4" />
                  )}
                  {save.isSuccess ? "Saved" : "Save look"}
                </button>
                <button
                  type="button"
                  className={quietButton}
                  onClick={() =>
                    setView(view === "compare" ? "result" : "compare")
                  }
                >
                  <Columns2 className="size-4" />
                  {view === "compare" ? "Show result" : "Compare"}
                </button>
              </div>
              <button
                type="button"
                disabled={sharing}
                onClick={() => void share()}
                className="flex min-h-11 w-full items-center justify-center gap-2 text-xs text-[#6b665f] hover:text-[#141312] disabled:opacity-40"
              >
                {sharing ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Share2 className="size-3.5" />
                )}{" "}
                Share with friends
              </button>
              <p className="text-center text-[11px] leading-relaxed text-[#8c867d]">
                Sharing creates a public link to the result, without your
                original photo.
              </p>
              {shareLink ? (
                <a
                  className="block break-all text-center text-xs underline underline-offset-4"
                  href={shareLink}
                >
                  {shareLink}
                </a>
              ) : null}
            </section>
          ) : null}
          {urlImport ? (
            <details className="border-t border-[#e5e0d8] pt-2">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-sm text-[#6b665f]">
                Import from a link <ChevronDown className="size-4" />
              </summary>
              <div className="space-y-3 pb-3">
                <label className="block text-xs text-[#6b665f]">
                  Product or garment image URL
                  <input
                    className={`${control} mt-2`}
                    type="url"
                    value={importUrl}
                    aria-invalid={Boolean(importError)}
                    aria-describedby={
                      importError ? "garment-import-error" : undefined
                    }
                    onChange={(e) => {
                      setImportUrl(e.target.value);
                      setImportError(null);
                    }}
                    placeholder="https://…"
                  />
                </label>
                {importError ? (
                  <div className="space-y-1 text-xs text-[#9e2a1b]">
                    <p id="garment-import-error" role="alert">
                      {importError}
                    </p>
                    <button
                      type="button"
                      onClick={() => garmentInput.current?.click()}
                      className="min-h-9 underline underline-offset-4"
                    >
                      Upload garment image
                    </button>
                  </div>
                ) : null}
                <button
                  type="button"
                  className={quietButton}
                  onClick={() => void importGarment()}
                  disabled={importing || busy || !importUrl.trim()}
                >
                  {importing ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Plus className="size-4" />
                  )}{" "}
                  Import garment
                </button>
              </div>
            </details>
          ) : null}
          {garment || closet.data?.items.length ? (
            <details className="border-t border-[#e5e0d8] pt-2">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-sm text-[#6b665f]">
                Your wardrobe <ChevronDown className="size-4" />
              </summary>
              {garment ? (
                <button
                  type="button"
                  onClick={() => void saveGarment()}
                  disabled={closetSaving || busy}
                  className="mb-3 flex min-h-11 items-center gap-2 text-xs text-[#6b665f] disabled:opacity-40"
                >
                  {closetSaving ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Plus className="size-3.5" />
                  )}{" "}
                  Add selected piece to wardrobe
                </button>
              ) : null}
              <div className="grid grid-cols-3 gap-3 pb-4">
                {closet.data?.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      chooseGarment({
                        title: item.title,
                        imageUrl: item.imageUrl,
                        category: toCategory(item.category),
                      })
                    }
                    className="min-w-0 text-left disabled:opacity-40"
                  >
                    <div className="aspect-square overflow-hidden border border-[#e5e0d8] bg-white">
                      <PhotoImage
                        src={item.imageUrl}
                        alt={item.title}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <span className="mt-2 block truncate text-xs text-[#6b665f]">
                      {item.title}
                    </span>
                  </button>
                ))}
              </div>
            </details>
          ) : null}
          {photoTryOn ? (
            <details
              className="border-t border-[#e5e0d8] pt-2"
              onToggle={(e) => {
                if (e.currentTarget.open) void recent.refetch();
              }}
            >
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-sm text-[#6b665f]">
                Recent try-ons <ChevronDown className="size-4" />
              </summary>
              <div className="space-y-1 pb-4">
                {recent.data?.items.length ? (
                  recent.data.items.slice(0, 6).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setChosen(null);
                        setPerson(null);
                        setRetainedOriginal(null);
                        setJobId(item.id);
                        setView("result");
                        save.reset();
                      }}
                      className="flex min-h-12 w-full items-center justify-between gap-3 border-b border-[#e5e0d8] text-left text-xs disabled:opacity-40"
                    >
                      <span className="truncate">
                        {item.garmentLabel ?? "Virtual try-on"}
                      </span>
                      <span className="shrink-0 text-[#8c867d]">
                        {item.id === job?.id
                          ? job.status.toLowerCase()
                          : item.status.toLowerCase()}
                      </span>
                    </button>
                  ))
                ) : (
                  <p className="py-3 text-xs text-[#8c867d]">
                    Your previous try-ons will appear here.
                  </p>
                )}
              </div>
            </details>
          ) : null}
          {quota.data ? (
            <p className="text-xs text-[#8c867d]">
              {Math.max(0, quota.data.limitPerDay - quota.data.usedToday)} of{" "}
              {quota.data.limitPerDay} daily try-ons remaining
            </p>
          ) : null}
        </aside>
      </div>

      <section className="mt-12 border-t border-[#e5e0d8] pt-7 sm:mt-16">
        <button
          type="button"
          onClick={() => setIdeasOpen(!ideasOpen)}
          aria-expanded={ideasOpen}
          className="flex min-h-12 w-full flex-wrap items-center justify-between gap-3 text-left"
        >
          <span>
            <span className="font-display text-2xl tracking-tight">
              A little inspiration?
            </span>
            <span className="mt-1 block text-sm text-[#6b665f]">
              Explore outfit ideas. Completely optional.
            </span>
          </span>
          <ChevronDown
            className={`size-5 text-[#8c867d] transition-transform ${ideasOpen ? "rotate-180" : ""}`}
          />
        </button>
        {ideasOpen ? (
          <div className="mt-7 space-y-8">
            <div className="grid gap-5 sm:grid-cols-3">
              <label className="space-y-2 text-xs text-[#6b665f]">
                <span>Occasion</span>
                <input
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  className={control}
                  maxLength={120}
                />
              </label>
              <label className="space-y-2 text-xs text-[#6b665f]">
                <span>Your usual size</span>
                <select
                  value={specs.estimated_size}
                  onChange={(e) =>
                    setSpecsDraft({
                      ...specs,
                      estimated_size: e.target
                        .value as BodySpecs["estimated_size"],
                    })
                  }
                  className={control}
                >
                  {["XS", "S", "M", "L", "XL"].map((size) => (
                    <option key={size}>{size}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-2 text-xs text-[#6b665f]">
                <span>Build preference</span>
                <select
                  className={control}
                  value={specs.body_build}
                  onChange={(e) =>
                    setSpecsDraft({
                      ...specs,
                      body_build: e.target.value as BodySpecs["body_build"],
                    })
                  }
                >
                  {["slim", "athletic", "regular", "broad"].map((build) => (
                    <option key={build}>{build}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className={quietButton}
                onClick={() => void findIdeas()}
                disabled={findingIdeas || occasion.trim().length < 2}
              >
                {findingIdeas ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Shirt className="size-4" />
                )}{" "}
                Find outfit ideas
              </button>
              <button
                type="button"
                className={quietButton}
                disabled={planning}
                onClick={() => void weeklyPlan()}
              >
                {planning ? <Loader2 className="size-4 animate-spin" /> : null}{" "}
                Plan my week
              </button>
              {originalUrl ? (
                <button
                  type="button"
                  className="flex min-h-11 items-center gap-2 px-2 text-xs text-[#6b665f]"
                  onClick={() => void estimateProfile()}
                  disabled={scanning}
                >
                  {scanning ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : null}{" "}
                  Estimate preferences from photo
                </button>
              ) : null}
            </div>
            {suggestions.length ? (
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {suggestions.map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    disabled={busy}
                    onClick={() => {
                      chooseGarment({
                        title: item.title,
                        imageUrl: item.garment_image_url,
                        category: toCategory(item.category),
                      });
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="group min-w-0 text-left disabled:opacity-40"
                  >
                    <div className="aspect-[4/5] overflow-hidden border border-[#e5e0d8] bg-[#f2ece1]">
                      <PhotoImage
                        src={item.garment_image_url}
                        alt={item.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                      />
                    </div>
                    <p className="mt-3 text-sm font-medium leading-relaxed">
                      {item.title}
                    </p>
                    <span className="mt-1 flex min-h-10 items-center gap-2 text-xs text-[#6b665f]">
                      Try this piece <ArrowRight className="size-3" />
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
            {plan.length ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
                {plan.map((day) => (
                  <button
                    type="button"
                    key={day.day}
                    disabled={busy}
                    className="min-w-0 space-y-2 text-left text-xs"
                    onClick={() =>
                      chooseGarment({
                        title: day.outfit.title,
                        imageUrl: day.outfit.garment_image_url,
                        category: toCategory(day.outfit.category),
                      })
                    }
                  >
                    <p className="font-medium">{day.day}</p>
                    <div className="aspect-[3/4] overflow-hidden bg-[#f2ece1]">
                      <PhotoImage
                        src={day.outfit.garment_image_url}
                        alt={day.outfit.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <p className="text-[#6b665f]">{day.occasion}</p>
                    <p className="text-[#8c867d]">{day.weather}</p>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </section>
    </div>
  );
}
