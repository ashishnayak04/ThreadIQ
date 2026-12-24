import type { Landmark, Point } from "./protocol";
import type { GarmentGeometry } from "./segment-garment";

const RELIABLE = 0.55;
const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const between = (a: Point, b: Point, t: number): Point => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
});
const within = (point: Landmark, margin = 0) =>
  point.x >= -margin &&
  point.x <= 1 + margin &&
  point.y >= -margin &&
  point.y <= 1 + margin;

export function faceForward(points: Landmark[]) {
  const left = points[12];
  const right = points[11];
  if (!left || !right) return false;
  const span = right.x - left.x;
  return (
    left.visibility >= RELIABLE &&
    right.visibility >= RELIABLE &&
    within(left, 0.015) &&
    within(right, 0.015) &&
    span > 0.075 &&
    Math.abs(left.z - right.z) < span * 0.84
  );
}

// The 2D mesh cannot safely drape onto a deeply foreshortened or bent
// torso. Hide the overlay rather than drawing a floating, detached shirt.
export function canFitTopPose(points: Landmark[], width: number, height: number) {
  if (!faceForward(points) || width <= 0 || height <= 0) return false;
  const [left, right] = [points[12], points[11]];
  const hips = [points[24], points[23]];
  // A cropped waist is allowed; reject extreme posture only with reliable hips.
  if (hips.some((hip) => !hip || hip.visibility < 0.52 || !within(hip, 0.07)))
    return true;
  const dx = (right.x - left.x) * width;
  const dy = (right.y - left.y) * height;
  const span = Math.hypot(dx, dy);
  const shoulderX = (left.x + right.x) / 2;
  const shoulderY = (left.y + right.y) / 2;
  const hipX = (hips[0].x + hips[1].x) / 2;
  const hipY = (hips[0].y + hips[1].y) / 2;
  const vertical = ((hipY - shoulderY) * height * dx -
    (hipX - shoulderX) * width * dy) / span;
  // Relative z is model-dependent (even an upright torso can report a
  // large shoulder-to-hip offset), so use image-plane projection here.
  return vertical >= span * 0.8;
}

export function smoothPose(
  previous: Landmark[] | null,
  target: Landmark[],
  elapsed: number,
) {
  if (!previous) return target.map((point) => ({ ...point }));
  const step = Math.min(elapsed, 55);
  for (let index = 0; index < target.length; index++) {
    const old = previous[index];
    const next = target[index];
    const speed = Math.hypot(old.x - next.x, old.y - next.y);
    const isHand = index >= 13 && index <= 22;
    const tau = isHand ? 34 : lerp(76, 30, clamp(speed * 14, 0, 1));
    const alpha = 1 - Math.exp(-step / tau);
    const reset = next.visibility >= 0.45 && old.visibility < 0.45;
    old.x = lerp(old.x, next.x, reset ? 1 : alpha);
    old.y = lerp(old.y, next.y, reset ? 1 : alpha);
    old.z = lerp(old.z, next.z, reset ? 1 : alpha);
    old.visibility = next.visibility;
  }
  return previous;
}

export type Occluder = { start: Point; end: Point; width: number };
export type BodyMesh = {
  points: Point[];
  occluders: Occluder[];
  partial: boolean;
};

export function fitTop(
  landmarks: Landmark[],
  mesh: GarmentGeometry,
  width: number,
  height: number,
): BodyMesh | null {
  if (!canFitTopPose(landmarks, width, height)) return null;
  const px = (point: Point) => ({ x: point.x * width, y: point.y * height });
  const ls = px(landmarks[12]);
  const rs = px(landmarks[11]);
  const shoulders = between(ls, rs, 0.5);
  const span = Math.hypot(rs.x - ls.x, rs.y - ls.y);
  const axis = { x: (rs.x - ls.x) / span, y: (rs.y - ls.y) / span };
  const hips = [landmarks[24], landmarks[23]];
  const partial = hips.some(
    (hip) => hip.visibility < 0.52 || !within(hip, 0.07),
  );
  const regularHem = {
    x: shoulders.x - axis.y * span * 1.4,
    y: shoulders.y + axis.x * span * 1.4,
  };
  const hipCenter = between(px(hips[0]), px(hips[1]), 0.5);
  const hipHeight =
    (hipCenter.y - shoulders.y) * axis.x - (hipCenter.x - shoulders.x) * axis.y;
  const hipConfidence = partial
    ? 0
    : clamp(
        (Math.min(...hips.map((hip) => hip.visibility)) - 0.52) / 0.2,
        0,
        1,
      );
  const measuredHem =
    hipHeight > span * 0.62 && hipHeight < span * 2.65 ? hipConfidence : 0;
  const hem = between(regularHem, hipCenter, measuredHem);
  const hipSpan = clamp(
    Math.hypot(
      (hips[1].x - hips[0].x) * width,
      (hips[1].y - hips[0].y) * height,
    ),
    span * 0.62,
    span * 1.05,
  );
  const torsoWidth = [
    1.05,
    1.12,
    0.99,
    0.92,
    lerp(0.91, (hipSpan / span) * 1.13, measuredHem),
  ];
  const rowFractions = [-0.07, 0.15, 0.42, 0.73, 1.04];
  const sleeveMotion = [0.1, 0.37, 0.47, 0.25, 0];
  const elbow = [landmarks[14], landmarks[13]];
  const shoulderDepth = [landmarks[12].z, landmarks[11].z];
  const yaw = clamp(
    (shoulderDepth[1] - shoulderDepth[0]) / (landmarks[11].x - landmarks[12].x),
    -0.65,
    0.65,
  );

  const points = rowFractions.flatMap((fraction, row) => {
    const center = between(shoulders, hem, fraction);
    const half = (span * torsoWidth[row]) / 2;
    const nearBias = yaw * half * 0.18;
    const at = (offset: number): Point => ({
      x: center.x + axis.x * offset,
      y: center.y + axis.y * offset,
    });
    const core = [at(-half - nearBias), at(half - nearBias)];
    const wings = [mesh.leftWing, mesh.rightWing].map((wing, side) => {
      const sign = side === 0 ? -1 : 1;
      const outer = Math.min(wing, 0.83) * span;
      const arm = elbow[side];
      const shoulder = side === 0 ? ls : rs;
      const elbowPoint = px(arm);
      const outward =
        ((elbowPoint.x - shoulder.x) * axis.x +
          (elbowPoint.y - shoulder.y) * axis.y) *
        sign;
      const down =
        (elbowPoint.y - shoulder.y) * axis.x -
        (elbowPoint.x - shoulder.x) * axis.y;
      const influence =
        clamp((arm.visibility - 0.4) / 0.4, 0, 1) * sleeveMotion[row];
      const horizontal =
        sign *
        outer *
        lerp(1, clamp((outward / span) * 1.8, 0.43, 1.38), influence);
      const vertical =
        outer * clamp(down / span - 0.48, -0.65, 0.65) * influence;
      return {
        x: core[side].x + axis.x * horizontal - axis.y * vertical,
        y: core[side].y + axis.y * horizontal + axis.x * vertical,
      };
    });
    return [wings[0], core[0], center, core[1], wings[1]];
  });

  return {
    points,
    occluders: foregroundArms(landmarks, width, height),
    partial,
  };
}

export function foregroundArms(
  landmarks: Landmark[],
  width: number,
  height: number,
): Occluder[] {
  if (!faceForward(landmarks)) return [];
  const px = (point: Point) => ({ x: point.x * width, y: point.y * height });
  const ls = px(landmarks[12]);
  const rs = px(landmarks[11]);
  const span = Math.hypot(rs.x - ls.x, rs.y - ls.y);
  const shoulderDepth = [landmarks[12].z, landmarks[11].z];
  const occluders: Occluder[] = [];
  for (const [side, indexes] of [
    [0, [14, 16, 18, 20, 22]],
    [1, [13, 15, 17, 19, 21]],
  ] as const) {
    const [arm, wrist, ...digits] = indexes.map((index) => landmarks[index]);
    const depthMargin = (span / width) * 0.13;
    const visible = (p: Landmark) => p.visibility >= 0.48 && within(p, 0.09);
    const isFront = (p: Landmark) => p.z < shoulderDepth[side] - depthMargin;
    const crossesTorso = (p: Landmark) =>
      p.x * width > ls.x + span * 0.15 && p.x * width < rs.x - span * 0.15;
    if (
      visible(wrist) &&
      visible(arm) &&
      (isFront(wrist) || crossesTorso(wrist))
    ) {
      // Only the section in front of the torso needs to cut the garment mesh.
      const start =
        isFront(arm) || crossesTorso(arm)
          ? px(arm)
          : between(px(arm), px(wrist), 0.24);
      occluders.push({ start, end: px(wrist), width: span * 0.19 });
    }
    const hand = digits.filter(
      (digit) => digit.visibility >= 0.39 && within(digit, 0.09),
    );
    if (visible(wrist) && (isFront(wrist) || crossesTorso(wrist))) {
      const tip = hand.length
        ? hand.map(px).reduce(
            (mean, point) => ({
              x: mean.x + point.x / hand.length,
              y: mean.y + point.y / hand.length,
            }),
            { x: 0, y: 0 },
          )
        : px(wrist);
      occluders.push({ start: px(wrist), end: tip, width: span * 0.22 });
    }
    const shoulder = landmarks[side === 0 ? 12 : 11];
    if (visible(arm) && isFront(arm) && crossesTorso(arm)) {
      occluders.push({
        start: between(px(shoulder), px(arm), 0.45),
        end: px(arm),
        width: span * 0.23,
      });
    }
  }
  return occluders;
}
