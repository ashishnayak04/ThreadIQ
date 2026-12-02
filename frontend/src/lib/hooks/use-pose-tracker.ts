"use client";

import { useEffect, useRef, useState } from "react";

export interface PoseLandmarksSummary {
  shoulder_width_norm: number;
  hip_width_norm: number;
  torso_height_norm: number;
  leg_height_norm: number;
  has_full_body: boolean;
}

export interface OverlayBox {
  visible: boolean;
  centerX: number; // 0..1 normalized
  centerY: number; // 0..1 normalized
  widthPct: number; // 0..1 normalized
  angleDeg: number;
}

interface SmoothedBox {
  cx: number;
  cy: number;
  w: number;
  angle: number;
}

const WASM_ROOT =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

function emaSmooth(
  prev: SmoothedBox | null,
  next: SmoothedBox,
  alpha = 0.28,
): SmoothedBox {
  if (!prev) return next;
  return {
    cx: prev.cx + alpha * (next.cx - prev.cx),
    cy: prev.cy + alpha * (next.cy - prev.cy),
    w: prev.w + alpha * (next.w - prev.w),
    angle: prev.angle + alpha * (next.angle - prev.angle),
  };
}

export function usePoseTracker(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  enabled: boolean,
  mirrored: boolean,
) {
  const [trackerStatus, setTrackerStatus] = useState<
    "loading" | "ready" | "unavailable"
  >("loading");
  const [landmarksSummary, setLandmarksSummary] =
    useState<PoseLandmarksSummary | null>(null);
  const [torsoBox, setTorsoBox] = useState<OverlayBox>({
    visible: false,
    centerX: 0.5,
    centerY: 0.44,
    widthPct: 0.52,
    angleDeg: 0,
  });
  const [lowerBox, setLowerBox] = useState<OverlayBox>({
    visible: false,
    centerX: 0.5,
    centerY: 0.72,
    widthPct: 0.44,
    angleDeg: 0,
  });

  const smoothTorsoRef = useRef<SmoothedBox | null>(null);
  const smoothLowerRef = useRef<SmoothedBox | null>(null);

  useEffect(() => {
    if (!enabled) return;
    smoothTorsoRef.current = null;
    smoothLowerRef.current = null;
    let cancelled = false;
    let rafId = 0;
    let landmarker: {
      detectForVideo: (
        video: HTMLVideoElement,
        timestampMs: number,
      ) => {
        landmarks?: Array<Array<{ x: number; y: number; visibility?: number }>>;
      };
      close: () => void;
    } | null = null;

    async function init() {
      try {
        const vision = await import("@mediapipe/tasks-vision");
        const fileset = await vision.FilesetResolver.forVisionTasks(WASM_ROOT);
        const createTracker = (delegate: "GPU" | "CPU") =>
          vision.PoseLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: MODEL_URL, delegate },
            runningMode: "VIDEO",
            numPoses: 1,
          });
        const instance = await createTracker("GPU").catch(() =>
          createTracker("CPU"),
        );
        if (cancelled) {
          instance.close();
          return;
        }
        landmarker = instance;
        setTrackerStatus("ready");

        let lastVideoTime = -1;
        const tick = () => {
          if (cancelled || !landmarker) return;
          const video = videoRef.current;
          if (
            video &&
            video.readyState >= 2 &&
            video.currentTime !== lastVideoTime
          ) {
            lastVideoTime = video.currentTime;
            let res;
            try {
              res = landmarker.detectForVideo(video, performance.now());
            } catch {
              setTrackerStatus("unavailable");
              setTorsoBox((prev) => ({ ...prev, visible: false }));
              setLowerBox((prev) => ({ ...prev, visible: false }));
              setLandmarksSummary(null);
              return;
            }
            const lm = res.landmarks?.[0];
            if (lm && lm.length >= 27) {
              const lSh = lm[11];
              const rSh = lm[12];
              const lHip = lm[23];
              const rHip = lm[24];
              const lKnee = lm[25];
              const rKnee = lm[26];
              const lAnk = lm[27];
              const nose = lm[0];

              const shVis = [lSh, rSh, lHip, rHip].every(
                (point) => (point.visibility ?? 0) > 0.45,
              );
              if (shVis) {
                const rawCx = (lSh.x + rSh.x + lHip.x + rHip.x) / 4;
                const cx = mirrored ? 1 - rawCx : rawCx;
                const cy = (lSh.y + rSh.y + lHip.y + rHip.y) / 4;
                const shW = Math.hypot(lSh.x - rSh.x, lSh.y - rSh.y);
                const hipW = Math.max(
                  0.05,
                  Math.hypot(lHip.x - rHip.x, lHip.y - rHip.y),
                );
                const torsoH = Math.max(
                  0.05,
                  Math.abs((lHip.y + rHip.y) / 2 - (lSh.y + rSh.y) / 2),
                );
                const legH =
                  lAnk && (lAnk.visibility ?? 0) > 0.4
                    ? Math.abs(lAnk.y - (lHip.y + rHip.y) / 2)
                    : 0;

                const dy = rSh.y - lSh.y;
                const dx = (mirrored ? -1 : 1) * (rSh.x - lSh.x);
                const angle =
                  (Math.atan2(dy * video.videoHeight, dx * video.videoWidth) *
                    180) /
                  Math.PI;
                const rawAngle = ((angle + 270) % 180) - 90;
                const clampedW = Math.min(0.88, Math.max(0.28, shW * 1.48));

                const nextTorso = emaSmooth(smoothTorsoRef.current, {
                  cx,
                  cy,
                  w: clampedW,
                  angle: rawAngle,
                });
                smoothTorsoRef.current = nextTorso;

                setTorsoBox({
                  visible: true,
                  centerX: nextTorso.cx,
                  centerY: nextTorso.cy,
                  widthPct: nextTorso.w,
                  angleDeg: nextTorso.angle,
                });

                // Lower-body tracking (hips + knees)
                const lowerVis =
                  (lHip.visibility ?? 0.8) > 0.4 &&
                  (rHip.visibility ?? 0.8) > 0.4 &&
                  (lKnee.visibility ?? 0) > 0.35 &&
                  (rKnee.visibility ?? 0) > 0.35;
                if (lowerVis) {
                  const lRawCx = (lHip.x + rHip.x + lKnee.x + rKnee.x) / 4;
                  const lCx = mirrored ? 1 - lRawCx : lRawCx;
                  const lCy = (lHip.y + rHip.y + lKnee.y + rKnee.y) / 4;
                  const lDy = rHip.y - lHip.y;
                  const lDx = (mirrored ? -1 : 1) * (rHip.x - lHip.x);
                  const hipAngle =
                    (Math.atan2(
                      lDy * video.videoHeight,
                      lDx * video.videoWidth,
                    ) *
                      180) /
                    Math.PI;
                  const lAngle = ((hipAngle + 270) % 180) - 90;
                  const lW = Math.min(0.82, Math.max(0.26, hipW * 1.75));
                  const nextLower = emaSmooth(smoothLowerRef.current, {
                    cx: lCx,
                    cy: lCy,
                    w: lW,
                    angle: lAngle,
                  });
                  smoothLowerRef.current = nextLower;
                  setLowerBox({
                    visible: true,
                    centerX: nextLower.cx,
                    centerY: nextLower.cy,
                    widthPct: nextLower.w,
                    angleDeg: nextLower.angle,
                  });
                } else {
                  setLowerBox((prev) =>
                    prev.visible ? { ...prev, visible: false } : prev,
                  );
                }

                setLandmarksSummary({
                  shoulder_width_norm: Number(
                    Math.min(1, Math.max(0.05, shW)).toFixed(3),
                  ),
                  hip_width_norm: Number(
                    Math.min(1, Math.max(0.05, hipW)).toFixed(3),
                  ),
                  torso_height_norm: Number(
                    Math.min(1, Math.max(0.05, torsoH)).toFixed(3),
                  ),
                  leg_height_norm: Number(
                    Math.min(1, Math.max(0, legH)).toFixed(3),
                  ),
                  has_full_body: Boolean(
                    lAnk &&
                    (lAnk.visibility ?? 0) > 0.4 &&
                    nose &&
                    (nose.visibility ?? 0) > 0.4,
                  ),
                });
              } else {
                setLandmarksSummary(null);
                smoothTorsoRef.current = null;
                smoothLowerRef.current = null;
                setTorsoBox((prev) =>
                  prev.visible ? { ...prev, visible: false } : prev,
                );
                setLowerBox((prev) =>
                  prev.visible ? { ...prev, visible: false } : prev,
                );
              }
            } else {
              setLandmarksSummary(null);
              smoothTorsoRef.current = null;
              smoothLowerRef.current = null;
              setTorsoBox((prev) =>
                prev.visible ? { ...prev, visible: false } : prev,
              );
              setLowerBox((prev) =>
                prev.visible ? { ...prev, visible: false } : prev,
              );
            }
          }
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      } catch {
        if (!cancelled) setTrackerStatus("unavailable");
      }
    }

    void init();
    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      landmarker?.close();
    };
  }, [enabled, mirrored, videoRef]);

  return { trackerStatus, landmarksSummary, torsoBox, lowerBox };
}
