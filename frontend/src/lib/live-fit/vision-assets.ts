// Optional same-origin static assets allow offline/private deployments and
// reproducible camera tests without contacting a third-party asset server.
// These values are fixed when the frontend is built; no video is uploaded.
export const POSE_WASM_ROOT =
  process.env.NEXT_PUBLIC_THREADIQ_POSE_WASM_ROOT ||
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm";
export const POSE_MODEL_URL =
  process.env.NEXT_PUBLIC_THREADIQ_POSE_MODEL_URL ||
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
