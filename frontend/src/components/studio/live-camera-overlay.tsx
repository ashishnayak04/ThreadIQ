"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, CameraOff, RefreshCw, Sparkles, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";

interface LiveCameraOverlayProps {
  mode: "scan" | "ar-tryon";
  garmentImageUrl?: string | null;
  garmentTitle?: string | null;
  busy?: boolean;
  actionLabel: string;
  onCapture: (payload: { file: File; dataUrl: string }) => void;
}

export function LiveCameraOverlay({
  mode,
  garmentImageUrl,
  garmentTitle,
  busy = false,
  actionLabel,
  onCapture,
}: LiveCameraOverlayProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraState, setCameraState] = useState<"starting" | "live" | "denied">("starting");
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [overlayScale, setOverlayScale] = useState(0.56);
  const [overlayYOffset, setOverlayYOffset] = useState(0.42);
  const [overlayOpacity, setOverlayOpacity] = useState(0.78);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop();
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    stopStream();

    navigator.mediaDevices
      .getUserMedia({
        video: { facingMode, width: { ideal: 720 }, height: { ideal: 960 } },
        audio: false,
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
        if (active) setCameraState("denied");
      });

    return () => {
      active = false;
      stopStream();
    };
  }, [facingMode, stopStream]);

  const handleSnap = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) return;

    const w = video.videoWidth || 720;
    const h = video.videoHeight || 960;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (facingMode === "user") {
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
        onCapture({ file, dataUrl });
      },
      "image/jpeg",
      0.9,
    );
  };

  const handleUploadFallback = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onCapture({ file, dataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      <div className="relative mx-auto aspect-[3/4] w-full max-w-md overflow-hidden border border-[#E5E0D8] bg-[#141312]">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`h-full w-full object-cover ${facingMode === "user" ? "-scale-x-100" : ""} ${
            cameraState === "live" ? "opacity-100" : "opacity-0"
          }`}
        />

        {cameraState === "starting" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[#FAF8F5]">
            <Camera className="size-6 animate-pulse" />
            <p className="text-xs font-mono uppercase tracking-widest">Opening camera…</p>
          </div>
        ) : null}

        {cameraState === "denied" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-[#FAF8F5]">
            <CameraOff className="size-7 text-[#D8CBB8]" />
            <p className="text-sm font-medium">Camera permission unavailable</p>
            <p className="text-xs text-[#C2B8A3]">
              Allow camera access or upload a photo to continue.
            </p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="mr-2 size-3.5" />
              Upload photo instead
            </Button>
          </div>
        ) : null}

        {cameraState === "live" && mode === "scan" ? (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between p-4">
            <span className="border border-[#FAF8F5]/40 bg-[#141312]/70 px-3 py-1 text-[10px] font-mono uppercase tracking-widest text-[#FAF8F5]">
              Align shoulders & torso inside frame
            </span>
            <div className="h-[72%] w-[68%] rounded-t-full border-2 border-dashed border-[#FAF8F5]/60" />
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#FAF8F5]/80">
              Good lighting improves scan accuracy
            </span>
          </div>
        ) : null}

        {cameraState === "live" && mode === "ar-tryon" && garmentImageUrl ? (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {/* Live 30fps AR garment overlay positioned over torso */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={garmentImageUrl}
              alt={garmentTitle ?? "Virtual garment overlay"}
              style={{
                width: `${Math.round(overlayScale * 100)}%`,
                top: `${Math.round(overlayYOffset * 100)}%`,
                opacity: overlayOpacity,
              }}
              className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 object-contain drop-shadow-2xl mix-blend-normal rounded-md"
            />
            <div className="absolute left-3 top-3 border border-[#FAF8F5]/30 bg-[#141312]/75 px-2.5 py-1 text-[10px] font-mono uppercase tracking-widest text-[#FAF8F5]">
              LIVE AR PREVIEW
            </div>
          </div>
        ) : null}

        <canvas ref={canvasRef} className="hidden" />
      </div>

      {mode === "ar-tryon" && cameraState === "live" ? (
        <div className="mx-auto grid max-w-md grid-cols-3 gap-3 border border-[#E5E0D8] bg-[#FAF8F5] p-3 text-[10px] font-mono uppercase tracking-wider text-[#6B665F]">
          <label className="space-y-1">
            <span>Size</span>
            <input
              type="range"
              min={0.35}
              max={0.85}
              step={0.02}
              value={overlayScale}
              onChange={(e) => setOverlayScale(Number(e.target.value))}
              className="w-full accent-[#141312]"
            />
          </label>
          <label className="space-y-1">
            <span>Height</span>
            <input
              type="range"
              min={0.25}
              max={0.68}
              step={0.02}
              value={overlayYOffset}
              onChange={(e) => setOverlayYOffset(Number(e.target.value))}
              className="w-full accent-[#141312]"
            />
          </label>
          <label className="space-y-1">
            <span>Blend</span>
            <input
              type="range"
              min={0.35}
              max={1}
              step={0.05}
              value={overlayOpacity}
              onChange={(e) => setOverlayOpacity(Number(e.target.value))}
              className="w-full accent-[#141312]"
            />
          </label>
        </div>
      ) : null}

      <div className="mx-auto flex max-w-md flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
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
        </div>

        <Button
          type="button"
          size="lg"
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
          onChange={(e) => handleUploadFallback(e.target.files?.[0])}
        />
      </div>
    </div>
  );
}
