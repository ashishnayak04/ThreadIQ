import type { ColorObservation } from "../style/outfit-color";

export type Point = { x: number; y: number };
export type Landmark = Point & { z: number; visibility: number };

export type OcclusionMask = {
  width: number;
  height: number;
  alpha: Uint8ClampedArray<ArrayBuffer>;
};

export type PoseRequest =
  | { type: "start" }
  | {
      type: "frame";
      bitmap: ImageBitmap;
      timestamp: number;
      purpose?: "color";
    };

export type PoseResponse =
  | { type: "ready" }
  | { type: "error"; detail: string }
  | {
      type: "pose";
      timestamp: number;
      duration: number;
      landmarks: Landmark[] | null;
      occlusion: OcclusionMask | null;
      color?: ColorObservation | null;
    };

export type Mesh = {
  points: Point[];
  triangles: readonly (readonly [number, number, number])[];
};
