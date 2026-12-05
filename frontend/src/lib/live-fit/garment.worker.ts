import { segmentGarment } from "./segment-garment";

self.addEventListener("message", ({ data }: MessageEvent<ImageData>) => {
  try {
    const mesh = segmentGarment(data.data, data.width, data.height);
    self.postMessage({ image: data, mesh }, { transfer: [data.data.buffer] });
  } catch (error) {
    self.postMessage({
      error:
        error instanceof Error ? error.message : "Garment preparation failed.",
    });
  }
});
