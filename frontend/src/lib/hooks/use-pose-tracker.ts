"use client";

import { useEffect, useRef, useState } from "react";

export interface PoseLandmarksSummary {
  shoulder_width_norm: number;
  hip_width_norm: number;
  torso_height_norm: number;
  leg_height_norm: number;
  has_full_body: boolean;
}

export interface TorsoOverlayBox {
  visible: boolean;
  centerX: number; // 0..1 normalized
  centerY: number; // 0..1 normalized
  widthPct: number; // 0..1 normalized
  angleDeg: number;
}

interface SmoothedTorso {
  cx: number;
  cy: number;
  w: number;
  angle: number;
}

const WASM_ROOT = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

export function usePoseTracker(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  enabled: boolean,
  mirrored: boolean,
) {
  const [trackerStatus, setTrackerStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const [landmarksSummary, setLandmarksSummary] = useState<PoseLandmarksSummary | null>(null);
  const [torsoBox, setTorsoBox] = useState<TorsoOverlayBox>({
    visible: false,
    centerX: 0.5,
    centerY: 0.45,
    widthPct: 0.52,
    angleDeg: 0,
  });

  const smoothRef = useRef<SmoothedTorso | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let rafId = 0;
    let landmarker: {
      detectForVideo: (video: HTMLVideoElement, timestampMs: number) => {
        landmarks?: Array<Array<{ x: number; y: number; visibility?: number }>>;
      };
      close: () => void;
    } | null = null;

    async function init() {
      try {
        const vision = await import("@mediapipe/tasks-vision");
        const fileset = await vision.FilesetResolver.forVisionTasks(WASM_ROOT);
        const instance = await vision.PoseLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" },
          runningMode: "VIDEO",
          numPoses: 1,
        });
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
          if (video && video.readyState >= 2 && video.currentTime !== lastVideoTime) {
            lastVideoTime = video.currentTime;
            const res = landmarker.detectForVideo(video, performance.now());
            const lm = res.landmarks?.[0];
            if (lm && lm.length >= 25) {
              const lSh = lm[11];
              const rSh = lm[12];
              const lHip = lm[23];
              const rHip = lm[24];
              const lAnk = lm[27];
              const nose = lm[0];

              const shVis = (lSh.visibility ?? 0.9) > 0.45 && (rSh.visibility ?? 0.9) > 0.45;
              if (shVis) {
                const rawCx = (lSh.x + rSh.x + lHip.x + rHip.x) / 4;
                const cx = mirrored ? 1 - rawCx : rawCx;
                const cy = (lSh.y + rSh.y + lHip.y + rHip.y) / 4;
                const shW = Math.hypot(lSh.x - rSh.x, lSh.y - rSh.y);
                const hipW = Math.max(0.05, Math.hypot(lHip.x - rHip.x, lHip.y - rHip.y));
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
                const rawAngle = (Math.atan2(dy, dx) * 180) / Math.PI;
                const clampedW = Math.min(0.88, Math.max(0.28, shW * 1.48));

                // Exponential moving average smoothing for jitter-free 30fps tracking
                const alpha = 0.28;
                const prev = smoothRef.current ?? { cx, cy, w: clampedW, angle: rawAngle };
                const next: SmoothedTorso = {
                  cx: prev.cx + alpha * (cx - prev.cx),
                  cy: prev.cy + alpha * (cy - prev.cy),
                  w: prev.w + alpha * (clampedW - prev.w),
                  angle: prev.angle + alpha * (rawAngle - prev.angle),
                };
                smoothRef.current = next;

                setTorsoBox({
                  visible: true,
                  centerX: next.cx,
                  centerY: next.cy,
                  widthPct: next.w,
                  angleDeg: next.angle,
                });

                setLandmarksSummary({
                  shoulder_width_norm: Number(Math.min(1, Math.max(0.05, shW)).toFixed(3)),
                  hip_width_norm: Number(Math.min(1, Math.max(0.05, hipW)).toFixed(3)),
                  torso_height_norm: Number(Math.min(1, Math.max(0.05, torsoH)).toFixed(3)),
                  leg_height_norm: Number(Math.min(1, Math.max(0, legH)).toFixed(3)),
                  has_full_body: Boolean(
                    lAnk && (lAnk.visibility ?? 0) > 0.4 && nose && (nose.visibility ?? 0) > 0.4,
                  ),
                });
              } else {
                setTorsoBox((prev) => (prev.visible ? { ...prev, visible: false } : prev));
              }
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

  return { trackerStatus, landmarksSummary, torsoBox };
}
