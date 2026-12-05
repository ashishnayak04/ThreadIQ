import type { Occluder } from "./body-mesh";

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** Refine pose-based occluders using colors sampled from the current arm or hand. */
export function armMatte(frame: ImageData, arms: Occluder[]) {
  const { width, height, data } = frame;
  const alpha = new Uint8ClampedArray(width * height);
  for (const { start, end, width: armWidth } of arms) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const squared = dx * dx + dy * dy;
    const radius = Math.max(1.5, armWidth / 2);
    const sampleCount = 6;
    const samples = Array.from({ length: sampleCount }, (_, index) => {
      const fraction = (index + 0.35) / (sampleCount - 0.3);
      const x = clamp(Math.round(start.x + dx * fraction), 0, width - 1);
      const y = clamp(Math.round(start.y + dy * fraction), 0, height - 1);
      return (y * width + x) * 4;
    });
    const x0 = Math.max(0, Math.floor(Math.min(start.x, end.x) - radius));
    const y0 = Math.max(0, Math.floor(Math.min(start.y, end.y) - radius));
    const x1 = Math.min(width, Math.ceil(Math.max(start.x, end.x) + radius));
    const y1 = Math.min(height, Math.ceil(Math.max(start.y, end.y) + radius));
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const t =
          squared > 1
            ? clamp(((x - start.x) * dx + (y - start.y) * dy) / squared, 0, 1)
            : 0;
        const distance =
          Math.hypot(x - start.x - t * dx, y - start.y - t * dy) / radius;
        if (distance >= 1) continue;
        const index = y * width + x;
        const offset = index * 4;
        const sample = Math.round(t * (sampleCount - 1));
        let colorDistance = Infinity;
        for (
          let j = Math.max(0, sample - 1);
          j <= Math.min(sampleCount - 1, sample + 1);
          j++
        ) {
          const other = samples[j];
          colorDistance = Math.min(
            colorDistance,
            Math.hypot(
              data[offset] - data[other],
              data[offset + 1] - data[other + 1],
              data[offset + 2] - data[other + 2],
            ),
          );
        }
        const edge = clamp((1 - distance) / 0.27, 0, 1);
        const affinity = clamp((82 - colorDistance) / 58, 0, 1);
        alpha[index] = Math.max(alpha[index], 255 * edge * affinity);
      }
    }
  }
  return { width, height, alpha };
}
