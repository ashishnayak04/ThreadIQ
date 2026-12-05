import type { BodyMesh } from "./body-mesh";
import type { PreparedGarment } from "./prepare-garment";
import type { OcclusionMask, Point } from "./protocol";

function drawTriangle(
  ctx: CanvasRenderingContext2D,
  image: HTMLCanvasElement,
  a: Point,
  b: Point,
  c: Point,
  u: Point,
  v: Point,
  w: Point,
) {
  const bx = b.x - a.x,
    by = b.y - a.y,
    cx = c.x - a.x,
    cy = c.y - a.y;
  const vx = v.x - u.x,
    vy = v.y - u.y,
    wx = w.x - u.x,
    wy = w.y - u.y;
  const det = bx * cy - cx * by;
  if (det < 0.01 || vx * wy - wx * vy < 0.05) return;
  const m11 = (vx * cy - wx * by) / det;
  const m21 = (wx * bx - vx * cx) / det;
  const m12 = (vy * cy - wy * by) / det;
  const m22 = (wy * bx - vy * cx) / det;
  const center = { x: (u.x + v.x + w.x) / 3, y: (u.y + v.y + w.y) / 3 };
  ctx.save();
  ctx.beginPath();
  for (const [index, target] of [u, v, w].entries()) {
    // Slightly overlap clip edges to cover antialiasing seams between triangles.
    const scale =
      0.75 / Math.max(1, Math.hypot(target.x - center.x, target.y - center.y));
    const x = target.x + (target.x - center.x) * scale;
    const y = target.y + (target.y - center.y) * scale;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.clip();
  ctx.setTransform(
    m11,
    m12,
    m21,
    m22,
    u.x - m11 * a.x - m21 * a.y,
    u.y - m12 * a.x - m22 * a.y,
  );
  ctx.drawImage(image, 0, 0);
  ctx.restore();
}

export function createCompositor(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  const maskCanvas = document.createElement("canvas");
  const maskContext = maskCanvas.getContext("2d");
  const occlusion = document.createElement("canvas");
  const occlusionContext = occlusion.getContext("2d");
  if (!ctx || !maskContext || !occlusionContext)
    throw new Error("Canvas rendering is unavailable.");
  let lastMask: OcclusionMask | null = null;

  return (
    garment: PreparedGarment | null,
    body: BodyMesh | null,
    mask: OcclusionMask | null,
    opacity: number,
  ) => {
    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    if (!garment || !body || opacity <= 0) return;
    ctx.globalAlpha = opacity;
    for (const [a, b, c] of garment.mesh.triangles) {
      drawTriangle(
        ctx,
        garment.texture,
        garment.mesh.points[a],
        garment.mesh.points[b],
        garment.mesh.points[c],
        body.points[a],
        body.points[b],
        body.points[c],
      );
    }
    ctx.globalAlpha = 1;

    if (!mask || !body.occluders.length) return;
    if (mask !== lastMask) {
      maskCanvas.width = mask.width;
      maskCanvas.height = mask.height;
      const image = maskContext.createImageData(mask.width, mask.height);
      for (let i = 0; i < mask.alpha.length; i++)
        image.data[i * 4 + 3] = mask.alpha[i];
      maskContext.putImageData(image, 0, 0);
      lastMask = mask;
    }
    if (occlusion.width !== width || occlusion.height !== height) {
      occlusion.width = width;
      occlusion.height = height;
    }
    occlusionContext.clearRect(0, 0, width, height);
    occlusionContext.lineCap = "round";
    for (const { start, end, width: lineWidth } of body.occluders) {
      occlusionContext.beginPath();
      occlusionContext.lineWidth = lineWidth;
      occlusionContext.moveTo(start.x, start.y);
      occlusionContext.lineTo(end.x + 0.01, end.y);
      occlusionContext.stroke();
    }
    occlusionContext.globalCompositeOperation = "destination-in";
    occlusionContext.drawImage(maskCanvas, 0, 0, width, height);
    occlusionContext.globalCompositeOperation = "source-over";
    ctx.globalCompositeOperation = "destination-out";
    ctx.drawImage(occlusion, 0, 0);
    ctx.globalCompositeOperation = "source-over";
  };
}
