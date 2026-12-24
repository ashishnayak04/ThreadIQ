import { canFitTopPose, fitTop, smoothPose } from "./body-mesh";
import { createCompositor } from "./compositor";
import type { PreparedGarment } from "./prepare-garment";
import type { Landmark, PoseRequest, PoseResponse } from "./protocol";

export type TrackingStatus =
  "loading" | "align" | "tracking" | "partial" | "error";
export type LiveMetrics = {
  renderFps: number;
  cameraFps: number | null;
  poseFps: number;
  inferenceMs: number | null;
  inferenceP95Ms: number | null;
  resolution: number;
  trackedPercent: number | null;
};

type SessionOptions = {
  video: HTMLVideoElement;
  canvas: HTMLCanvasElement;
  garment: () => PreparedGarment | null;
  onStatus: (status: TrackingStatus) => void;
  onMetrics: (metrics: LiveMetrics) => void;
};

const RENDER_FRAME_MS = 1000 / 30;

export function startFittingSession({
  video,
  canvas,
  garment,
  onStatus,
  onMetrics,
}: SessionOptions) {
  const draw = createCompositor(canvas);
  const worker = new Worker(new URL("./pose.worker.ts", import.meta.url));
  const lightweight =
    navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency < 6;
  const input = document.createElement("canvas");
  const inputContext = input.getContext("2d", { alpha: false });
  if (!inputContext) {
    worker.terminate();
    throw new Error("Could not allocate a pose input canvas.");
  }
  let ready = false;
  let failed = false;
  let disposed = false;
  let frameId = 0;
  let videoFrameId = 0;
  let busy = false;
  let resolution = lightweight ? 288 : 360;
  let average = 0;
  let lastSubmit = 0;
  let videoTime = -1;
  let lastDraw = 0;
  let nextDraw = 0;
  let latest: Extract<PoseResponse, { type: "pose" }> | null = null;
  let smoothed: Landmark[] | null = null;
  let trackedAt = 0;
  let lastGarment: PreparedGarment | null = null;
  let reportSince = 0;
  let frames = 0;
  let cameraFrames = 0;
  let trackedFrames = 0;
  let totalPoses = 0;
  let inference: number[] = [];
  let status: TrackingStatus = "loading";
  let opacity = 0;

  function emit(next: TrackingStatus) {
    if (next !== status) onStatus((status = next));
  }

  const bootTimeout = window.setTimeout(fail, 30_000);
  let frameTimeout = 0;
  function fail() {
    if (failed || disposed) return;
    worker.terminate();
    clearTimeout(bootTimeout);
    clearTimeout(frameTimeout);
    failed = true;
    emit("error");
  }

  worker.addEventListener("error", fail);
  worker.addEventListener("message", ({ data }: MessageEvent<PoseResponse>) => {
    if (data.type === "error") {
      console.error("ThreadIQ pose worker:", data.detail);
      fail();
      return;
    }
    if (data.type === "ready") {
      clearTimeout(bootTimeout);
      ready = true;
      emit("align");
      return;
    }
    busy = false;
    clearTimeout(frameTimeout);
    latest = data;
    if (data.landmarks && canFitTopPose(data.landmarks, video.videoWidth, video.videoHeight))
      trackedAt = data.timestamp;
    inference.push(data.duration);
    totalPoses++;
    average += (data.duration - average) * (average ? 0.16 : 1);
    if (totalPoses % 10 === 0) {
      if (average > 60) resolution = Math.max(224, resolution - 32);
      if (average < 24)
        resolution = Math.min(lightweight ? 288 : 416, resolution + 32);
    }
  });

  function post(message: PoseRequest, transfer: Transferable[] = []) {
    worker.postMessage(message, transfer);
  }

  function submit(now: number) {
    if (document.hidden || video.readyState < 2 || !ready || failed || busy)
      return;
    const interval = Math.max(lightweight ? 78 : 59, average * 1.35);
    if (now - lastSubmit < interval || video.currentTime === videoTime) return;
    lastSubmit = now;
    videoTime = video.currentTime;
    busy = true;
    const ratio = Math.min(
      1,
      resolution / Math.max(video.videoWidth, video.videoHeight),
    );
    const width = Math.max(1, Math.round(video.videoWidth * ratio));
    const height = Math.max(1, Math.round(video.videoHeight * ratio));
    if (input.width !== width || input.height !== height) {
      input.width = width;
      input.height = height;
    }
    inputContext!.drawImage(video, 0, 0, width, height);
    void createImageBitmap(input)
      .then((bitmap) => {
        if (disposed || failed || document.hidden) {
          bitmap.close();
          busy = false;
          return;
        }
        try {
          post({ type: "frame", bitmap, timestamp: now }, [bitmap]);
          frameTimeout = window.setTimeout(fail, 5_000);
        } catch {
          bitmap.close();
          fail();
        }
      })
      .catch(fail);
  }

  const hasVideoCallback =
    typeof video.requestVideoFrameCallback === "function";
  if (hasVideoCallback) {
    const onVideoFrame: VideoFrameRequestCallback = (now) => {
      if (disposed) return;
      cameraFrames++;
      submit(now);
      videoFrameId = video.requestVideoFrameCallback(onVideoFrame);
    };
    videoFrameId = video.requestVideoFrameCallback(onVideoFrame);
  }

  function report(now: number) {
    const elapsed = (now - reportSince) / 1000;
    const sorted = [...inference].sort((a, b) => a - b);
    onMetrics({
      renderFps: frames / elapsed,
      cameraFps: hasVideoCallback ? cameraFrames / elapsed : null,
      poseFps: inference.length / elapsed,
      inferenceMs: inference.length
        ? inference.reduce((sum, time) => sum + time, 0) / inference.length
        : null,
      inferenceP95Ms: sorted.length
        ? sorted[Math.ceil(sorted.length * 0.95) - 1]
        : null,
      resolution,
      trackedPercent: frames ? (trackedFrames / frames) * 100 : null,
    });
    reportSince = now;
    frames = 0;
    cameraFrames = 0;
    trackedFrames = 0;
    inference = [];
  }

  function render(now: number) {
    if (disposed) return;
    frameId = requestAnimationFrame(render);
    if (document.hidden || !video.videoWidth) return;
    if (!hasVideoCallback) submit(now);
    if (now + 1 < nextDraw) return;
    nextDraw = Math.max(nextDraw + RENDER_FRAME_MS, now);
    const elapsed = lastDraw ? now - lastDraw : RENDER_FRAME_MS;
    lastDraw = now;
    if (!reportSince) reportSince = now;
    const limit = lightweight ? 480 : 720;
    const scale = Math.min(
      1,
      limit / Math.max(video.videoWidth, video.videoHeight),
    );
    const width = Math.round(video.videoWidth * scale);
    const height = Math.round(video.videoHeight * scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    const selected = garment();
    if (selected !== lastGarment) {
      opacity = 0;
      lastGarment = selected;
    }
    const target = latest?.landmarks;
    const tracking =
      !failed &&
      target &&
      canFitTopPose(target, video.videoWidth, video.videoHeight) &&
      now - trackedAt < Math.min(460, Math.max(240, average * 3.3));
    if (tracking) smoothed = smoothPose(smoothed, target, elapsed);
    opacity =
      tracking && selected
        ? Math.min(1, opacity + elapsed / 150)
        : Math.max(0, opacity - elapsed / 150);
    if (!opacity && !tracking) smoothed = null;
    const body =
      smoothed && selected
        ? fitTop(smoothed, selected.mesh, width, height)
        : null;
    draw(selected, body, latest?.occlusion ?? null, opacity);
    if (!failed && ready)
      emit(tracking ? (body?.partial ? "partial" : "tracking") : "align");
    frames++;
    if (tracking) trackedFrames++;
    if (now - reportSince >= 2_000) report(now);
  }

  post({ type: "start" });
  frameId = requestAnimationFrame(render);

  return () => {
    disposed = true;
    clearTimeout(bootTimeout);
    clearTimeout(frameTimeout);
    cancelAnimationFrame(frameId);
    if (hasVideoCallback) video.cancelVideoFrameCallback(videoFrameId);
    worker.terminate();
    canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
  };
}
