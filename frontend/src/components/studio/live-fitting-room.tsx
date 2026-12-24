"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, Download, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  prepareGarment,
  type PreparedGarment,
} from "@/lib/live-fit/prepare-garment";
import {
  startFittingSession,
  type LiveMetrics,
  type TrackingStatus,
} from "@/lib/live-fit/session";

type Props = { source: string | File | null; title?: string };
type GarmentState = {
  source: Props["source"];
  duration?: number;
  error?: string;
};
const trackingMessage: Record<TrackingStatus, string> = {
  loading: "Loading body tracking…",
  align: "Stand upright facing the camera, with shoulders and torso in frame.",
  tracking: "Body tracking active",
  partial: "Upper body tracked. Step back to include your hips.",
  error: "Body tracking could not start. Retry or use photo try-on.",
};

export function LiveFittingRoom({ source, title }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const texture = useRef<{ source: Props["source"]; value: PreparedGarment }>(
    null,
  );
  const [garment, setGarment] = useState<GarmentState | null>(null);
  const [camera, setCamera] = useState<
    "starting" | "active" | "paused" | "denied" | "missing"
  >("starting");
  const [tracking, setTracking] = useState<TrackingStatus>("loading");
  const [aspect, setAspect] = useState(4 / 3);
  const [attempt, setAttempt] = useState(0);
  const [snapshotError, setSnapshotError] = useState(false);
  const [metrics, setMetrics] = useState<LiveMetrics | null>(null);
  const [showMetrics, setShowMetrics] = useState(false);

  useEffect(() => {
    if (!source) return;
    const controller = new AbortController();
    const started = performance.now();
    void prepareGarment(source, controller.signal)
      .then((value) => {
        if (controller.signal.aborted) return;
        texture.current = { source, value };
        setGarment({ source, duration: performance.now() - started });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setGarment({
          source,
          error:
            error instanceof Error
              ? error.message
              : "Could not prepare the garment image.",
        });
      });
    return () => {
      controller.abort();
      if (texture.current?.source === source) texture.current = null;
    };
  }, [source]);

  useEffect(() => {
    const element = video.current;
    const overlay = canvas.current;
    if (!element || !overlay) return;
    let stream: MediaStream | null = null;
    let stopFitting: (() => void) | undefined;
    let generation = 0;
    let disposed = false;

    function stop() {
      generation++;
      stopFitting?.();
      stopFitting = undefined;
      stream?.getTracks().forEach((track) => track.stop());
      stream = null;
      element!.srcObject = null;
    }

    async function open() {
      if (document.hidden || disposed) return;
      const requested = ++generation;
      setCamera("starting");
      setTracking("loading");
      setMetrics(null);
      try {
        if (!navigator.mediaDevices?.getUserMedia)
          throw new Error("Camera requires HTTPS or localhost.");
        const opened = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 640 },
            height: { ideal: 640 },
            frameRate: { ideal: 30, max: 30 },
          },
          audio: false,
        });
        if (disposed || requested !== generation) {
          opened.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = opened;
        opened.getVideoTracks()[0]?.addEventListener(
          "ended",
          () => {
            if (requested !== generation || disposed) return;
            stop();
            setCamera("missing");
          },
          { once: true },
        );
        element!.srcObject = opened;
        await element!.play();
        if (disposed || requested !== generation) return;
        setAspect(element!.videoWidth / element!.videoHeight || 4 / 3);
        setCamera("active");
        try {
          stopFitting = startFittingSession({
            video: element!,
            canvas: overlay!,
            garment: () => texture.current?.value ?? null,
            onStatus: setTracking,
            onMetrics: setMetrics,
          });
        } catch {
          setTracking("error");
        }
      } catch (error) {
        if (disposed || requested !== generation) return;
        stop();
        setCamera(
          error instanceof DOMException && error.name === "NotAllowedError"
            ? "denied"
            : "missing",
        );
      }
    }

    function visibility() {
      if (document.hidden) {
        stop();
        setCamera("paused");
      } else void open();
    }

    document.addEventListener("visibilitychange", visibility);
    // Defer the camera request until the effect survives React's development remount.
    const opening = window.setTimeout(visibility, 0);
    return () => {
      disposed = true;
      clearTimeout(opening);
      document.removeEventListener("visibilitychange", visibility);
      stop();
    };
  }, [attempt]);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    const resize = () => {
      if (element.videoWidth)
        setAspect(element.videoWidth / element.videoHeight);
    };
    element.addEventListener("resize", resize);
    return () => element.removeEventListener("resize", resize);
  }, []);

  function snapshot() {
    const cameraFrame = video.current;
    const garmentFrame = canvas.current;
    if (!cameraFrame || !garmentFrame || cameraFrame.readyState < 2) return;
    setSnapshotError(false);
    const image = document.createElement("canvas");
    image.width = cameraFrame.videoWidth;
    image.height = cameraFrame.videoHeight;
    const context = image.getContext("2d");
    if (!context) return setSnapshotError(true);
    context.translate(image.width, 0);
    context.scale(-1, 1);
    context.drawImage(cameraFrame, 0, 0);
    context.drawImage(garmentFrame, 0, 0, image.width, image.height);
    image.toBlob(
      (blob) => {
        if (!blob) return setSnapshotError(true);
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "threadiq-live-try-on.jpg";
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
      },
      "image/jpeg",
      0.92,
    );
  }

  const currentGarment = garment?.source === source ? garment : null;
  const garmentReady = currentGarment?.duration !== undefined;
  const cameraError = camera === "denied" || camera === "missing";
  const canCapture =
    camera === "active" &&
    garmentReady &&
    (tracking === "tracking" || tracking === "partial");

  return (
    <div className="space-y-3">
      <div
        className="relative mx-auto w-full max-w-[min(100%,calc(62dvh*var(--camera-aspect)))] overflow-hidden rounded-sm border border-[#e5e0d8] bg-[#141312]"
        style={
          {
            aspectRatio: aspect,
            "--camera-aspect": aspect,
          } as React.CSSProperties
        }
      >
        <video
          ref={video}
          autoPlay
          playsInline
          muted
          aria-label="Live camera"
          className="absolute inset-0 size-full -scale-x-100"
        />
        <canvas
          ref={canvas}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full -scale-x-100"
        />
        {camera !== "active" ? (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-white"
            role="status"
          >
            {cameraError ? (
              <CameraOff className="size-7" />
            ) : camera === "starting" ? (
              <Loader2 className="size-6 animate-spin" />
            ) : (
              <Camera className="size-7" />
            )}
            <p className="text-sm">
              {camera === "denied"
                ? "Allow camera access in your browser and try again."
                : camera === "missing"
                  ? "Camera unavailable. Check that it is connected and open ThreadIQ on HTTPS or localhost."
                  : camera === "paused"
                    ? "Camera paused while this tab is hidden."
                    : "Opening camera…"}
            </p>
          </div>
        ) : null}
      </div>
      <div
        className="space-y-1 text-sm text-[#6b665f]"
        aria-live="polite"
        data-tracking={tracking}
      >
        {camera === "active" ? <p>{trackingMessage[tracking]}</p> : null}
        {source ? (
          <p>
            {currentGarment?.error ??
              (garmentReady
                ? `${title ?? "Garment"} is ready`
                : "Separating the garment from its background…")}
          </p>
        ) : (
          <p>Select a front-facing top to try on.</p>
        )}
        {snapshotError ? <p>Snapshot could not be saved. Try again.</p> : null}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" disabled={!canCapture} onClick={snapshot}>
          <Download className="size-4" /> Save snapshot
        </Button>
        {cameraError || tracking === "error" ? (
          <Button
            variant="outline"
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
          >
            <RotateCcw className="size-4" /> Retry camera
          </Button>
        ) : null}
        <button
          type="button"
          className="min-h-10 text-xs text-[#6b665f] underline underline-offset-4"
          aria-expanded={showMetrics}
          onClick={() => setShowMetrics((value) => !value)}
        >
          {showMetrics ? "Hide performance" : "Show performance"}
        </button>
      </div>
      {showMetrics ? (
        <dl className="grid grid-cols-2 gap-2 text-xs text-[#6b665f] sm:grid-cols-3">
          <div>
            <dt>Compositor</dt>
            <dd data-metric="render">
              {metrics ? `${metrics.renderFps.toFixed(1)} FPS` : "Measuring…"}
            </dd>
          </div>
          <div>
            <dt>Camera</dt>
            <dd data-metric="camera">
              {metrics?.cameraFps != null
                ? `${metrics.cameraFps.toFixed(1)} FPS`
                : "—"}
            </dd>
          </div>
          <div>
            <dt>Pose inference</dt>
            <dd data-metric="pose">
              {metrics ? `${metrics.poseFps.toFixed(1)} FPS` : "—"}
            </dd>
          </div>
          <div>
            <dt>Mean pose latency</dt>
            <dd data-metric="latency">
              {metrics?.inferenceMs != null
                ? `${metrics.inferenceMs.toFixed(1)} ms`
                : "—"}
            </dd>
          </div>
          <div>
            <dt>p95 pose latency</dt>
            <dd data-metric="p95">
              {metrics?.inferenceP95Ms != null
                ? `${metrics.inferenceP95Ms.toFixed(1)} ms`
                : "—"}
            </dd>
          </div>
          <div>
            <dt>Inference size</dt>
            <dd data-metric="resolution">
              {metrics ? `${metrics.resolution} px long edge` : "—"}
            </dd>
          </div>
          <div>
            <dt>Usable pose frames</dt>
            <dd data-metric="tracked">
              {metrics?.trackedPercent != null
                ? `${metrics.trackedPercent.toFixed(0)}%`
                : "—"}
            </dd>
          </div>
          <div>
            <dt>Garment preparation</dt>
            <dd data-metric="prep">
              {currentGarment?.duration != null
                ? `${currentGarment.duration.toFixed(1)} ms`
                : "—"}
            </dd>
          </div>
        </dl>
      ) : null}
      <p className="text-xs leading-relaxed text-[#6b665f]">
        Camera video stays on this device. Use a flat, upright garment photo on
        a contrasting background.
      </p>
    </div>
  );
}
