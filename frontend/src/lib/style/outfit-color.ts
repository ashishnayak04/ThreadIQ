import { faceForward } from "../live-fit/body-mesh";
import type { Landmark } from "../live-fit/protocol";

export const outfitColors = {
  black: "Black",
  white: "White / cream",
  gray: "Gray",
  navy: "Navy",
  blue: "Blue",
  earth: "Brown / tan",
  green: "Green",
  red: "Red / pink",
  warm: "Orange / gold",
  purple: "Purple",
};
export type OutfitColor = keyof typeof outfitColors;
export type ColorObservation = {
  color: OutfitColor;
  confidence: "clear" | "tentative";
};

function classify(r: number, g: number, b: number): OutfitColor {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const span = max - min;
  if (max < 43) return "black";
  if (span < 21) return min > 172 ? "white" : "gray";
  if (min > 175 && span < 48) return "white";
  const turn =
    max === r
      ? (g - b) / span
      : max === g
        ? 2 + (b - r) / span
        : 4 + (r - g) / span;
  const hue = (turn * 60 + 360) % 360;
  if (hue < 17 || hue >= 330) return "red";
  if (hue < 73) return max < 164 || span < 62 ? "earth" : "warm";
  if (hue < 164) return "green";
  if (hue < 253) return max < 117 ? "navy" : "blue";
  return "purple";
}

export function observeOutfitColor(
  frame: ImageData,
  pose: Landmark[],
): ColorObservation | null {
  if (!faceForward(pose)) return null;
  const [left, right] = [pose[12], pose[11]];
  const chest = { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 };
  const span = right.x - left.x;
  const hips = [pose[24], pose[23]];
  const depth = hips.every((hip) => hip.visibility > 0.5)
    ? Math.min(
        0.45,
        Math.max(span * 0.7, (hips[0].y + hips[1].y) / 2 - chest.y),
      )
    : span * 1.22;
  if (chest.y + depth * 0.65 > 0.98) return null;

  const { width, height, data } = frame;
  let brightSamples = 0;
  for (let y = 8; y < height; y += 12) {
    for (let x = 8; x < width; x += 12) {
      const offset = (y * width + x) * 4;
      if (Math.max(data[offset], data[offset + 1], data[offset + 2]) > 53)
        brightSamples++;
    }
  }
  if (brightSamples < (width * height) / 1900) return null;
  const leftX = chest.x - span * 0.19;
  const rightX = chest.x + span * 0.19;
  const topY = chest.y + depth * 0.24;
  const bottomY = chest.y + depth * 0.59;
  // A wrist over the sample area can substitute hand color for the shirt color.
  if (
    [pose[15], pose[16]].some(
      (point) =>
        point.visibility > 0.48 &&
        point.x > leftX - span * 0.13 &&
        point.x < rightX + span * 0.13 &&
        point.y > topY - 0.04 &&
        point.y < bottomY + 0.04,
    )
  )
    return null;
  const histogram = new Map<OutfitColor, number>();
  let count = 0;
  for (
    let y = Math.ceil(topY * height);
    y < Math.floor(bottomY * height);
    y += 2
  ) {
    for (
      let x = Math.ceil(leftX * width);
      x < Math.floor(rightX * width);
      x += 2
    ) {
      const offset = (y * width + x) * 4;
      const color = classify(data[offset], data[offset + 1], data[offset + 2]);
      histogram.set(color, (histogram.get(color) ?? 0) + 1);
      count++;
    }
  }
  const best = [...histogram].sort((a, b) => b[1] - a[1])[0];
  if (!best || count < 24 || best[1] / count < 0.5) return null;
  return {
    color: best[0],
    confidence: best[1] / count >= 0.76 ? "clear" : "tentative",
  };
}
