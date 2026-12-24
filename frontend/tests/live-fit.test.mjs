import assert from "node:assert/strict";
import { test } from "node:test";
import {
  faceForward,
  canFitTopPose,
  fitTop,
  smoothPose,
} from "../src/lib/live-fit/body-mesh.ts";
import { segmentGarment } from "../src/lib/live-fit/segment-garment.ts";
import { armMatte } from "../src/lib/live-fit/arm-matte.ts";

function garmentPixels(transparent = false) {
  const width = 96;
  const height = 105;
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const torso = x >= 27 && x <= 68 && y >= 15 && y <= 90;
      const sleeve = x >= 13 && x <= 82 && y >= 24 && y <= 44;
      const collar = x >= 43 && x <= 52 && y < 24;
      const cloth = (torso || sleeve) && !collar;
      const background = 240 - Math.floor(x / 10);
      pixels.set(
        cloth
          ? [35, 97, 135, 255]
          : [background, background, background, transparent ? 0 : 255],
        4 * (y * width + x),
      );
    }
  }
  return { width, height, pixels };
}

function landmarks(scale = 1) {
  const points = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.48,
    z: 0,
    visibility: 0,
  }));
  const set = (index, x, y, z = 0) => {
    points[index] = {
      x: 0.5 + (x - 0.5) * scale,
      y: 0.4 + (y - 0.4) * scale,
      z,
      visibility: 0.96,
    };
  };
  set(12, 0.35, 0.35);
  set(11, 0.65, 0.35);
  set(24, 0.39, 0.75);
  set(23, 0.61, 0.75);
  set(14, 0.31, 0.53);
  set(16, 0.51, 0.48, -0.1);
  set(18, 0.56, 0.45, -0.15);
  return points;
}

test("extracts an opaque top while keeping the background and open neckline transparent", () => {
  const { width, height, pixels } = garmentPixels();
  const mesh = segmentGarment(pixels, width, height);
  assert.equal(mesh.points.length, 25);
  assert.equal(mesh.triangles.length, 32);
  const alpha = (x, y) => pixels[(y * width + x) * 4 + 3];
  assert.equal(alpha(1, 1), 0);
  assert.equal(alpha(47, 17), 0);
  assert.equal(alpha(47, 65), 255);
  assert.ok(mesh.leftWing > 0.25 && mesh.rightWing > 0.25);
});

test("preserves transparency and rejects a featureless image", () => {
  const { width, height, pixels } = garmentPixels(true);
  assert.equal(segmentGarment(pixels, width, height).points.length, 25);
  assert.throws(
    () => segmentGarment(pixels.fill(255), width, height),
    /outline/,
  );
});

test("scales from visible proportions and detects a forearm crossing the chest", () => {
  const { width, height, pixels } = garmentPixels(true);
  const mesh = segmentGarment(pixels, width, height);
  const near = fitTop(landmarks(1.3), mesh, 640, 480);
  const far = fitTop(landmarks(0.7), mesh, 640, 480);
  assert.ok(near && far);
  assert.ok(
    near.points[3].x - near.points[1].x >
      (far.points[3].x - far.points[1].x) * 1.7,
  );
  assert.ok(near.occluders.length >= 2);
  assert.equal(near.partial, false);
});

test("tolerates cropped hips and drops shoulders outside the frame or in profile", () => {
  const { width, height, pixels } = garmentPixels(true);
  const mesh = segmentGarment(pixels, width, height);
  const points = landmarks();
  points[23].visibility = 0.2;
  assert.equal(fitTop(points, mesh, 640, 480)?.partial, true);
  points[12].x = -0.2;
  assert.equal(fitTop(points, mesh, 640, 480), null);
  points[12] = { x: 0.35, y: 0.35, z: 0.4, visibility: 0.96 };
  assert.equal(faceForward(points), false);
});

test("smooths displacement while reacting faster to hand movement", () => {
  const initial = landmarks();
  const next = landmarks();
  next[12].x += 0.03;
  next[16].x += 0.03;
  const result = smoothPose(
    initial.map((point) => ({ ...point })),
    next,
    33,
  );
  assert.ok(result[12].x > initial[12].x && result[12].x < next[12].x);
  assert.ok(result[16].x - initial[16].x > result[12].x - initial[12].x);
});

test("uses arm pixels instead of cutting a full capsule out of the garment", () => {
  const width = 48;
  const height = 32;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      data.set(
        y >= 14 && y <= 17 ? [155, 106, 70, 255] : [15, 45, 135, 255],
        (y * width + x) * 4,
      );
    }
  }
  const mask = armMatte({ width, height, data }, [
    { start: { x: 10, y: 15 }, end: { x: 37, y: 16 }, width: 12 },
  ]);
  assert.ok(mask.alpha[15 * width + 23] > 220);
  assert.equal(mask.alpha[19 * width + 23], 0);
  assert.equal(mask.alpha[15 * width], 0);
});


test("rejects a strongly foreshortened or bent torso instead of drawing a detached top", () => {
  const { width, height, pixels } = garmentPixels();
  const mesh = segmentGarment(pixels, width, height);
  const points = landmarks();
  assert.equal(canFitTopPose(points, 640, 480), true);
  points[23].y = points[24].y = 0.41;
  assert.equal(canFitTopPose(points, 640, 480), false);
  assert.equal(fitTop(points, mesh, 640, 480), null);
  points[23].y = points[24].y = 0.75;
  points[11].z = points[12].z = -0.4;
  assert.equal(canFitTopPose(points, 640, 480), true);
  points[23].visibility = 0.1;
  assert.equal(canFitTopPose(points, 640, 480), true);
});
