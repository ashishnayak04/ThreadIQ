import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";
import { observeOutfitColor } from "../style/outfit-color";
import { armMatte } from "./arm-matte";
import { foregroundArms } from "./body-mesh";
import { POSE_MODEL_URL, POSE_WASM_ROOT } from "./vision-assets";
import type { PoseRequest, PoseResponse } from "./protocol";

let tracker: PoseLandmarker | undefined;
let matteCanvas: OffscreenCanvas | undefined;
let matteContext: OffscreenCanvasRenderingContext2D | null = null;

function reply(message: PoseResponse, transfer: Transferable[] = []) {
  self.postMessage(message, { transfer });
}

self.addEventListener(
  "message",
  async ({ data }: MessageEvent<PoseRequest>) => {
    if (data.type === "start") {
      try {
        const fileset = await FilesetResolver.forVisionTasks(POSE_WASM_ROOT);
        tracker = await PoseLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: POSE_MODEL_URL, delegate: "CPU" },
          runningMode: "VIDEO",
          numPoses: 1,
          // The current CPU/WASM graph aborts when it emits a native person mask.
          // Landmarks plus a local color matte keep arm occlusion on the CPU path.
          outputSegmentationMasks: false,
        });
        reply({ type: "ready" });
      } catch (error) {
        reply({ type: "error", detail: String(error) });
      }
      return;
    }

    const { bitmap, timestamp, purpose } = data;
    try {
      if (!tracker) throw new Error("Pose tracker is unavailable");
      const start = performance.now();
      tracker.detectForVideo(bitmap, timestamp, (result) => {
        const landmarks = result.landmarks[0] ?? null;
        let occlusion = null;
        let color = undefined;
        if (landmarks) {
          const ratio = Math.min(
            1,
            176 / Math.max(bitmap.width, bitmap.height),
          );
          const width = Math.max(1, Math.round(bitmap.width * ratio));
          const height = Math.max(1, Math.round(bitmap.height * ratio));
          const arms =
            purpose === "color" ? [] : foregroundArms(landmarks, width, height);
          if (purpose === "color" || arms.length) {
            if (!matteCanvas) {
              matteCanvas = new OffscreenCanvas(width, height);
              matteContext = matteCanvas.getContext("2d", {
                willReadFrequently: true,
              });
            }
            if (matteCanvas.width !== width || matteCanvas.height !== height) {
              matteCanvas.width = width;
              matteCanvas.height = height;
            }
            if (matteContext) {
              matteContext.drawImage(bitmap, 0, 0, width, height);
              const pixels = matteContext.getImageData(0, 0, width, height);
              if (purpose === "color")
                color = observeOutfitColor(pixels, landmarks);
              else occlusion = armMatte(pixels, arms);
            }
          }
        }
        reply(
          {
            type: "pose",
            timestamp,
            duration: performance.now() - start,
            landmarks,
            occlusion,
            color,
          },
          occlusion ? [occlusion.alpha.buffer] : [],
        );
      });
    } catch (error) {
      reply({ type: "error", detail: String(error) });
    } finally {
      bitmap.close();
    }
  },
);
