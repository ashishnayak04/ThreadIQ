import type { GarmentGeometry } from "./segment-garment";

export type PreparedGarment = {
  texture: HTMLCanvasElement;
  mesh: GarmentGeometry;
};

export async function prepareGarment(
  source: string | File,
  signal: AbortSignal,
): Promise<PreparedGarment> {
  const file =
    typeof source === "string" ? await fetchImage(source, signal) : source;
  if (
    !/^image\/(jpeg|png|webp)$/.test(file.type) ||
    file.size > 10 * 1024 * 1024
  ) {
    throw new Error("Use a JPG, PNG, or WebP image under 10 MB.");
  }
  const bitmap = await createImageBitmap(file);
  const texture = document.createElement("canvas");
  const ratio = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
  texture.width = Math.max(1, Math.round(bitmap.width * ratio));
  texture.height = Math.max(1, Math.round(bitmap.height * ratio));
  const context = texture.getContext("2d", { willReadFrequently: true });
  try {
    if (!context || Math.min(texture.width, texture.height) < 64) {
      throw new Error("Choose a larger garment image.");
    }
    context.drawImage(bitmap, 0, 0, texture.width, texture.height);
  } finally {
    bitmap.close();
  }

  signal.throwIfAborted();
  const image = context.getImageData(0, 0, texture.width, texture.height);
  const worker = new Worker(new URL("./garment.worker.ts", import.meta.url));
  try {
    const mesh = await new Promise<GarmentGeometry>((resolve, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason), {
        once: true,
      });
      worker.addEventListener(
        "message",
        ({
          data,
        }: MessageEvent<
          { image: ImageData; mesh: GarmentGeometry } | { error: string }
        >) => {
          if ("error" in data) reject(new Error(data.error));
          else {
            context.putImageData(data.image, 0, 0);
            resolve(data.mesh);
          }
        },
        { once: true },
      );
      worker.addEventListener(
        "error",
        () => reject(new Error("Garment processing could not start.")),
        { once: true },
      );
      worker.postMessage(image, [image.data.buffer]);
    });
    return { texture, mesh };
  } finally {
    worker.terminate();
  }
}

async function fetchImage(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal, credentials: "omit" }).catch(
    (error) => {
      signal.throwIfAborted();
      throw new Error(
        "This site does not allow its image to be opened here. Save the garment image and upload it.",
        { cause: error },
      );
    },
  );
  if (!response.ok)
    throw new Error(
      "The garment image could not be opened. Upload it to continue.",
    );
  const limit = 10 * 1024 * 1024;
  if (
    !response.body ||
    Number(response.headers.get("content-length")) > limit
  ) {
    throw new Error("Use a garment image under 10 MB.");
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new Error("Use a garment image under 10 MB.");
    }
    chunks.push(new Uint8Array(value));
  }
  return new Blob(chunks, {
    type: response.headers.get("content-type")?.split(";")[0],
  });
}
