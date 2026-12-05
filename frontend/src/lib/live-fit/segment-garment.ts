import type { Mesh } from "./protocol";

const PREP_ROWS = [0, 0.19, 0.43, 0.71, 1];
const TRIANGLES: [number, number, number][] = [];
for (let row = 0; row < 4; row++) {
  for (let col = 0; col < 4; col++) {
    const top = row * 5 + col;
    TRIANGLES.push([top, top + 1, top + 5], [top + 1, top + 6, top + 5]);
  }
}

export type GarmentGeometry = Mesh & { leftWing: number; rightWing: number };

/** Extract a single garment from transparency or a contrasting background. */
export function segmentGarment(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
): GarmentGeometry {
  const count = width * height;
  const background = new Uint8Array(count);
  const queue = new Int32Array(count);
  const edges: number[] = [];
  let transparent = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        edges.push(index);
        if (pixels[index * 4 + 3] < 48) transparent++;
      }
    }
  }

  function neighbors(index: number, visit: (index: number) => void) {
    const x = index % width;
    if (x > 0) visit(index - 1);
    if (x + 1 < width) visit(index + 1);
    if (index >= width) visit(index - width);
    if (index + width < count) visit(index + width);
  }

  if (transparent < edges.length * 0.65) {
    // Border colors allow for gradual lighting gradients across a plain backdrop.
    const colors = new Map<
      number,
      { r: number; g: number; b: number; n: number }
    >();
    for (const index of edges) {
      const offset = index * 4;
      const [r, g, b] = [
        pixels[offset],
        pixels[offset + 1],
        pixels[offset + 2],
      ];
      const key = ((r >> 5) << 6) + ((g >> 5) << 3) + (b >> 5);
      const entry = colors.get(key) ?? { r: 0, g: 0, b: 0, n: 0 };
      entry.r += r;
      entry.g += g;
      entry.b += b;
      entry.n++;
      colors.set(key, entry);
    }
    const palette = [...colors.values()].sort((a, b) => b.n - a.n).slice(0, 8);
    if (
      palette.reduce((sum, color) => sum + color.n, 0) <
      edges.length * 0.73
    ) {
      throw new Error("Use a plain backdrop that contrasts with the garment.");
    }
    const averages = palette.map(({ r, g, b, n }) => [r / n, g / n, b / n]);
    const distance = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const offset = i * 4;
      let nearest = Infinity;
      for (const [r, g, b] of averages) {
        const dr = r - pixels[offset];
        const dg = g - pixels[offset + 1];
        const db = b - pixels[offset + 2];
        nearest = Math.min(nearest, dr * dr + dg * dg + db * db);
      }
      distance[i] = nearest;
    }
    let tail = 0;
    const visit = (index: number) => {
      if (background[index] || distance[index] > 38 ** 2) return;
      background[index] = 1;
      queue[tail++] = index;
    };
    for (const index of edges) visit(index);
    for (let head = 0; head < tail; head++) neighbors(queue[head], visit);
  }

  const components = new Uint32Array(count);
  let component = 0;
  let largest = 0;
  let area = 0;
  const isForeground = (index: number) =>
    !background[index] && pixels[index * 4 + 3] >= 48;
  for (let i = 0; i < count; i++) {
    if (components[i] || !isForeground(i)) continue;
    component++;
    let tail = 0;
    const visit = (index: number) => {
      if (components[index] || !isForeground(index)) return;
      components[index] = component;
      queue[tail++] = index;
    };
    visit(i);
    for (let head = 0; head < tail; head++) neighbors(queue[head], visit);
    if (tail > area) {
      largest = component;
      area = tail;
    }
  }

  let left = width,
    right = 0,
    top = height,
    bottom = 0;
  const rowLeft = new Int32Array(height).fill(width);
  const rowRight = new Int32Array(height).fill(-1);
  for (let i = 0; i < count; i++) {
    if (largest === 0 || components[i] !== largest) {
      pixels[i * 4 + 3] = 0;
      continue;
    }
    const x = i % width;
    const y = Math.floor(i / width);
    rowLeft[y] = Math.min(rowLeft[y], x);
    rowRight[y] = Math.max(rowRight[y], x);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }

  const garmentHeight = bottom - top;
  const garmentWidth = right - left;
  if (
    area < count * 0.06 ||
    area > count * 0.89 ||
    garmentHeight < 24 ||
    garmentWidth < 24
  ) {
    throw new Error(
      "The garment outline could not be isolated. Try a flat, front-facing photo on a contrasting backdrop.",
    );
  }

  // The mid-to-lower body of a flat-lay top provides the torso width.
  const coreRows = Array.from({ length: 11 }, (_, index) =>
    Math.round(top + garmentHeight * (0.57 + index * 0.024)),
  );
  const median = (values: number[]) => values.sort((a, b) => a - b)[5];
  const coreLeft = Math.max(
    left + garmentWidth * 0.03,
    median(coreRows.map((y) => rowLeft[y])),
  );
  const coreRight = Math.min(
    right - garmentWidth * 0.03,
    median(coreRows.map((y) => rowRight[y])),
  );
  const coreWidth = coreRight - coreLeft;
  if (coreWidth < garmentWidth * 0.26 || coreWidth > garmentHeight * 2.3) {
    throw new Error(
      "Use an upright photo with the neckline at the top and the whole garment in frame.",
    );
  }

  const columns = [
    left - 1,
    coreLeft,
    (coreLeft + coreRight) / 2,
    coreRight,
    right + 1,
  ];
  return {
    points: PREP_ROWS.flatMap((fraction) =>
      columns.map((x) => ({ x, y: top - 1 + (garmentHeight + 2) * fraction })),
    ),
    triangles: TRIANGLES,
    leftWing: (coreLeft - left + 1) / coreWidth,
    rightWing: (right - coreRight + 1) / coreWidth,
  };
}
