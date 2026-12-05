"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  RefreshCw,
  Sparkles,
  Timer,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { preparePhoto } from "@/lib/prepare-photo";

import { Button } from "@/components/ui/button";
import { studioApi } from "@/lib/api/studio";
import {
  usePoseTracker,
  type PoseLandmarksSummary,
} from "@/lib/hooks/use-pose-tracker";

interface LiveCameraOverlayProps {
  mode: "capture" | "scan" | "ar-tryon";
  initialFacingMode?: "user" | "environment";
  onPreview?: (video: HTMLVideoElement) => (() => void) | undefined;
  garmentImageUrl?: string | null;
  garmentCategory?: "upper_body" | "lower_body" | "dresses";
  garmentTitle?: string | null;
  secondaryGarmentUrl?: string | null;
  secondaryGarmentTitle?: string | null;
  busy?: boolean;
  actionLabel: string;
  onCapture: (payload: {
    file: File;
    dataUrl: string;
    poseLandmarks?: PoseLandmarksSummary;
  }) => void;
}

export function LiveCameraOverlay({
  mode,
  initialFacingMode = "user",
  onPreview,
  garmentImageUrl,
  garmentCategory = "upper_body",
  garmentTitle,
  secondaryGarmentUrl,
  secondaryGarmentTitle,
  busy = false,
  actionLabel,
  onCapture,
}: LiveCameraOverlayProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraState, setCameraState] = useState<
    "starting" | "live" | "denied"
  >("starting");
  const [facingMode, setFacingMode] = useState(initialFacingMode);
  const [cutout, setCutout] = useState<{ source: string; url: string } | null>(
    null,
  );
  const [secondaryCutout, setSecondaryCutout] = useState<{
    source: string;
    url: string;
  } | null>(null);
  const [videoAspect, setVideoAspect] = useState(3 / 4);
  const captureRef = useRef<() => void>(() => {});
  const [handsFree, setHandsFree] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [overlayScale, setOverlayScale] = useState(1.0);
  const [overlayYOffset, setOverlayYOffset] = useState(0.0);
  const [overlayOpacity, setOverlayOpacity] = useState(0.88);

  const mirrored = facingMode === "user";
  const { trackerStatus, landmarksSummary, torsoBox, lowerBox } =
    usePoseTracker(
      videoRef,
      cameraState === "live" && mode !== "capture",
      mirrored,
    );

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop();
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    stopStream();

    Promise.resolve()
      .then(() => {
        if (!navigator.mediaDevices?.getUserMedia)
          throw new Error("Camera requires HTTPS or localhost");
        return navigator.mediaDevices.getUserMedia({
          video: { facingMode, width: { ideal: 720 }, height: { ideal: 960 } },
          audio: false,
        });
      })
      .then(async (stream) => {
        if (!active) {
          for (const track of stream.getTracks()) track.stop();
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        if (active) setCameraState("live");
      })
      .catch(() => {
        if (active) {
          stopStream();
          setCameraState("denied");
        }
      });

    return () => {
      active = false;
      stopStream();
    };
  }, [facingMode, stopStream]);

  useEffect(() => {
    if (cameraState === "live" && videoRef.current)
      return onPreview?.(videoRef.current);
  }, [cameraState, onPreview]);

  // Fetch transparent garment cutouts when entering AR mode
  useEffect(() => {
    if (mode !== "ar-tryon" || !garmentImageUrl) return;
    let active = true;
    studioApi
      .garmentCutout(garmentImageUrl)
      .then((res) => {
        if (active)
          setCutout({ source: garmentImageUrl, url: res.cutoutDataUri });
      })
      .catch(() => {
        if (active) setCutout(null);
      });
    return () => {
      active = false;
    };
  }, [mode, garmentImageUrl]);

  useEffect(() => {
    if (mode !== "ar-tryon" || !secondaryGarmentUrl) return;
    let active = true;
    studioApi
      .garmentCutout(secondaryGarmentUrl)
      .then((res) => {
        if (active)
          setSecondaryCutout({
            source: secondaryGarmentUrl,
            url: res.cutoutDataUri,
          });
      })
      .catch(() => {
        if (active) setSecondaryCutout(null);
      });
    return () => {
      active = false;
    };
  }, [mode, secondaryGarmentUrl]);

  const handleSnap = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) return;

    const w = video.videoWidth || 720;
    const h = video.videoHeight || 960;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (mirrored) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, w, h);
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `camera-capture-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        onCapture({
          file,
          dataUrl,
          poseLandmarks: landmarksSummary ?? undefined,
        });
      },
      "image/jpeg",
      0.9,
    );
  }, [landmarksSummary, mirrored, onCapture]);

  useEffect(() => {
    captureRef.current = handleSnap;
  }, [handleSnap]);

  // Hands-free 3-2-1 countdown when pose is locked
  useEffect(() => {
    if (
      !handsFree ||
      cameraState !== "live" ||
      (mode !== "capture" && !torsoBox.visible) ||
      busy
    ) {
      return;
    }
    let remaining = 3;
    const tickTimer = setInterval(() => {
      setCountdown(remaining);
      if (remaining <= 0) {
        clearInterval(tickTimer);
        setCountdown(null);
        setHandsFree(false);
        captureRef.current();
      } else {
        remaining -= 1;
      }
    }, 900);

    return () => {
      clearInterval(tickTimer);
      setCountdown(null);
    };
  }, [handsFree, cameraState, torsoBox.visible, busy, mode]);

  const handleUploadFallback = async (file: File | undefined) => {
    if (!file) return;
    if (busy) return;
    try {
      onCapture(await preparePhoto(file));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not prepare the photo",
      );
    }
  };

  const activeGarmentSrc =
    (cutout && cutout.source === garmentImageUrl ? cutout.url : null) ??
    garmentImageUrl ??
    null;
  const activeSecondarySrc =
    (secondaryCutout && secondaryCutout.source === secondaryGarmentUrl
      ? secondaryCutout.url
      : null) ??
    secondaryGarmentUrl ??
    null;
  const primaryBox = garmentCategory === "lower_body" ? lowerBox : torsoBox;
  const computedWidthPct =
    (primaryBox.visible ? primaryBox.widthPct : 0.54) * overlayScale * 100;
  const computedLeftPct = (primaryBox.visible ? primaryBox.centerX : 0.5) * 100;
  const computedTopPct =
    ((primaryBox.visible ? primaryBox.centerY : 0.44) + overlayYOffset) * 100;
  const computedAngle = primaryBox.visible ? primaryBox.angleDeg : 0;

  const lowerWidthPct =
    (lowerBox.visible ? lowerBox.widthPct : 0.44) * overlayScale * 100;
  const lowerLeftPct = (lowerBox.visible ? lowerBox.centerX : 0.5) * 100;
  const lowerTopPct =
    ((lowerBox.visible ? lowerBox.centerY : 0.72) + overlayYOffset) * 100;
  const lowerAngle = lowerBox.visible ? lowerBox.angleDeg : 0;

  return (
    <div className="space-y-4">
      <div
        style={{ aspectRatio: videoAspect }}
        className="relative mx-auto w-full max-w-md overflow-hidden border border-[#E5E0D8] bg-[#141312]"
      >
        <video
          ref={videoRef}
          playsInline
          muted
          onLoadedMetadata={() => {
            const video = videoRef.current;
            if (video?.videoWidth && video.videoHeight)
              setVideoAspect(video.videoWidth / video.videoHeight);
          }}
          className={`h-full w-full object-contain ${mirrored ? "-scale-x-100" : ""} ${
            cameraState === "live" ? "opacity-100" : "opacity-0"
          }`}
        />

        {cameraState === "starting" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[#FAF8F5]">
            <Camera className="size-6 animate-pulse" />
            <p className="text-xs font-mono uppercase tracking-widest">
              Opening camera…
            </p>
          </div>
        ) : null}

        {cameraState === "denied" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-[#FAF8F5]">
            <CameraOff className="size-7 text-[#D8CBB8]" />
            <p className="text-sm font-medium">Camera permission unavailable</p>
            <p className="text-xs text-[#C2B8A3]">
              {onPreview
                ? "Allow camera access or choose a color manually."
                : "Allow camera access or upload a photo to continue."}
            </p>
            {!onPreview ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="mr-2 size-3.5" />
                Upload photo instead
              </Button>
            ) : null}
          </div>
        ) : null}

        {cameraState === "live" && mode === "scan" ? (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between p-4">
            <span
              className={`border px-3 py-1 text-[10px] font-mono uppercase tracking-widest ${
                torsoBox.visible
                  ? "border-emerald-400/70 bg-emerald-950/75 text-emerald-200"
                  : "border-[#FAF8F5]/40 bg-[#141312]/70 text-[#FAF8F5]"
              }`}
            >
              {torsoBox.visible
                ? "Pose locked — ready to scan"
                : trackerStatus === "loading"
                  ? "Loading pose tracker…"
                  : "Align shoulders & torso inside frame"}
            </span>
            <div
              className={`h-[72%] w-[68%] rounded-t-full border-2 border-dashed transition-colors ${
                torsoBox.visible
                  ? "border-emerald-400/80"
                  : "border-[#FAF8F5]/60"
              }`}
            />
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#FAF8F5]/80">
              Good lighting improves scan accuracy
            </span>
          </div>
        ) : null}

        {cameraState === "live" && mode === "ar-tryon" && activeGarmentSrc ? (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {activeSecondarySrc ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={activeSecondarySrc}
                alt={secondaryGarmentTitle ?? "Lower garment overlay"}
                style={{
                  width: `${lowerWidthPct.toFixed(1)}%`,
                  left: `${lowerLeftPct.toFixed(1)}%`,
                  top: `${lowerTopPct.toFixed(1)}%`,
                  opacity: overlayOpacity,
                  transform: `translate(-50%, -50%) rotate(${lowerAngle.toFixed(1)}deg)`,
                }}
                className="absolute object-contain drop-shadow-2xl transition-transform duration-75"
              />
            ) : null}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeGarmentSrc}
              alt={garmentTitle ?? "Virtual garment overlay"}
              style={{
                width: `${computedWidthPct.toFixed(1)}%`,
                left: `${computedLeftPct.toFixed(1)}%`,
                top: `${computedTopPct.toFixed(1)}%`,
                opacity: overlayOpacity,
                transform: `translate(-50%, -50%) rotate(${computedAngle.toFixed(1)}deg)`,
              }}
              className="absolute object-contain drop-shadow-2xl transition-transform duration-75"
            />
            <div className="absolute left-3 top-3 flex items-center gap-2 border border-[#FAF8F5]/30 bg-[#141312]/75 px-2.5 py-1 text-[10px] font-mono uppercase tracking-widest text-[#FAF8F5]">
              <span
                className={`size-1.5 rounded-full ${
                  primaryBox.visible ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
              {primaryBox.visible ? "POSE-TRACKED PREVIEW" : "MANUAL PREVIEW"}
            </div>
          </div>
        ) : null}

        {countdown !== null && countdown > 0 ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#141312]/30">
            <span className="flex size-24 items-center justify-center border-2 border-[#FAF8F5] bg-[#141312]/80 font-serif text-5xl font-bold text-[#FAF8F5]">
              {countdown}
            </span>
          </div>
        ) : null}

        <canvas ref={canvasRef} className="hidden" />
      </div>

      {mode === "ar-tryon" ? (
        <p className="mx-auto max-w-md text-xs text-[#6B665F]" role="status">
          Live preview shows placement and color. Generate a photo try-on to
          preview the outfit in more detail; exact size and fabric fit are not
          measured.
        </p>
      ) : null}

      {mode === "ar-tryon" && cameraState === "live" ? (
        <div className="mx-auto grid max-w-md grid-cols-1 gap-3 border border-[#E5E0D8] bg-[#FAF8F5] p-3 text-[10px] font-mono uppercase tracking-wider text-[#6B665F] sm:grid-cols-3">
          <label className="space-y-1">
            <span>Fit Scale</span>
            <input
              type="range"
              min={0.7}
              max={1.35}
              step={0.02}
              value={overlayScale}
              onChange={(e) => setOverlayScale(Number(e.target.value))}
              className="w-full accent-[#141312]"
            />
          </label>
          <label className="space-y-1">
            <span>Vertical Offset</span>
            <input
              type="range"
              min={-0.18}
              max={0.18}
              step={0.01}
              value={overlayYOffset}
              onChange={(e) => setOverlayYOffset(Number(e.target.value))}
              className="w-full accent-[#141312]"
            />
          </label>
          <label className="space-y-1">
            <span>Opacity</span>
            <input
              type="range"
              min={0.4}
              max={1}
              step={0.05}
              value={overlayOpacity}
              onChange={(e) => setOverlayOpacity(Number(e.target.value))}
              className="w-full accent-[#141312]"
            />
          </label>
        </div>
      ) : null}

      {!onPreview ? (
        <div className="mx-auto flex max-w-md flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setCameraState("starting");
                setFacingMode((m) => (m === "user" ? "environment" : "user"));
              }}
            >
              <RefreshCw className="mr-1.5 size-3.5" />
              Flip
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="mr-1.5 size-3.5" />
              Upload
            </Button>
            <Button
              type="button"
              variant={handsFree ? "default" : "outline"}
              size="sm"
              disabled={cameraState !== "live" || busy}
              onClick={() => {
                setCountdown(null);
                setHandsFree((v) => !v);
              }}
            >
              <Timer className="mr-1.5 size-3.5" />
              {handsFree ? "Cancel 3-2-1" : "3-2-1 Auto"}
            </Button>
          </div>

          <Button
            type="button"
            size="lg"
            className="w-full sm:w-auto"
            disabled={cameraState !== "live" || busy}
            onClick={handleSnap}
          >
            <Sparkles className="mr-2 size-4" />
            {busy ? "Processing…" : actionLabel}
          </Button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              void handleUploadFallback(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
