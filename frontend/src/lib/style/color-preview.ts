import type { PoseRequest, PoseResponse } from "../live-fit/protocol";
import type { ColorObservation } from "./outfit-color";

export function startColorPreview(
  video: HTMLVideoElement,
  onObservation: (result: ColorObservation | null) => void,
  onUnavailable: () => void,
) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { alpha: false });
  if (
    !context ||
    typeof Worker === "undefined" ||
    typeof createImageBitmap !== "function"
  ) {
    onUnavailable();
    return;
  }
  const worker = new Worker(
    new URL("../live-fit/pose.worker.ts", import.meta.url),
  );
  let working = false;
  let stopped = false;
  let ready = false;
  let lastObservation: ColorObservation | null = null;
  let deadline = window.setTimeout(fail, 30_000);
  const interval = window.setInterval(poll, 850);

  function stop() {
    stopped = true;
    clearInterval(interval);
    clearTimeout(deadline);
    worker.terminate();
  }

  function fail() {
    if (stopped) return;
    stop();
    onUnavailable();
  }

  function poll() {
    if (stopped || working || !ready || document.hidden || video.readyState < 2)
      return;
    working = true;
    const scale = Math.min(
      1,
      288 / Math.max(video.videoWidth, video.videoHeight),
    );
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    context!.drawImage(video, 0, 0, canvas.width, canvas.height);
    void createImageBitmap(canvas)
      .then((bitmap) => {
        if (stopped) {
          bitmap.close();
          return;
        }
        const message: PoseRequest = {
          type: "frame",
          bitmap,
          timestamp: performance.now(),
          purpose: "color",
        };
        try {
          worker.postMessage(message, [bitmap]);
          deadline = window.setTimeout(fail, 6_000);
        } catch {
          bitmap.close();
          fail();
        }
      })
      .catch(fail);
  }

  worker.addEventListener("error", fail);
  worker.addEventListener("message", ({ data }: MessageEvent<PoseResponse>) => {
    clearTimeout(deadline);
    if (data.type === "error") return fail();
    if (data.type === "ready") {
      ready = true;
      poll();
      return;
    }
    working = false;
    const observation = data.color ?? null;
    if (observation && observation.color === lastObservation?.color)
      onObservation(observation);
    else onObservation(null);
    lastObservation = observation;
  });
  worker.postMessage({ type: "start" } satisfies PoseRequest);
  return stop;
}
