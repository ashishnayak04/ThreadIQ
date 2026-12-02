const JPEG_MAGIC = Buffer.from([0xff, 0xd8, 0xff]);
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export type ImageMimeType = 'image/jpeg' | 'image/png' | 'image/webp';

export interface ImageProbeResult {
  mimeType: ImageMimeType;
  widthPx: number | null;
  heightPx: number | null;
}

export interface ImageValidationLimits {
  minBytes?: number;
  maxBytes?: number;
  minDimension?: number;
  maxDimension?: number;
}

const DEFAULT_LIMITS: Required<ImageValidationLimits> = {
  minBytes: 1024,
  maxBytes: 10 * 1024 * 1024,
  minDimension: 256,
  maxDimension: 4096,
};

/**
 * Validates that a buffer is a real JPEG/PNG/WebP (magic bytes, not just the
 * client-supplied MIME type) and extracts dimensions without decoding pixels.
 * Throws ImageValidationError with a user-safe message on any failure.
 */
export class ImageValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ImageValidationError';
  }
}

export function probeImage(buffer: Buffer): ImageProbeResult {
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(PNG_MAGIC)) {
    return { mimeType: 'image/png', ...probePng(buffer) };
  }
  if (buffer.length >= 3 && buffer.subarray(0, 3).equals(JPEG_MAGIC)) {
    return { mimeType: 'image/jpeg', ...probeJpeg(buffer) };
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mimeType: 'image/webp', ...probeWebp(buffer) };
  }
  throw new ImageValidationError('File is not a supported image (JPEG, PNG, or WebP)');
}

export function validateImageBuffer(
  buffer: Buffer,
  limits: ImageValidationLimits = {},
): ImageProbeResult {
  const merged = { ...DEFAULT_LIMITS, ...limits };

  if (buffer.length < merged.minBytes) {
    throw new ImageValidationError('Image file is too small to be valid');
  }
  if (buffer.length > merged.maxBytes) {
    throw new ImageValidationError(
      `Image exceeds the ${Math.round(merged.maxBytes / (1024 * 1024))} MB limit`,
    );
  }

  const probe = probeImage(buffer);

  // Dimension checks are best-effort: if the parser cannot read them we still
  // accept a valid magic-byte image rather than rejecting a good upload.
  const minDim = Math.min(
    probe.widthPx ?? merged.minDimension,
    probe.heightPx ?? merged.minDimension,
  );
  const maxDim = Math.max(probe.widthPx ?? 0, probe.heightPx ?? 0);

  if (probe.widthPx !== null && probe.heightPx !== null) {
    if (minDim < merged.minDimension) {
      throw new ImageValidationError(
        `Image must be at least ${merged.minDimension}×${merged.minDimension} pixels`,
      );
    }
    if (maxDim > merged.maxDimension) {
      throw new ImageValidationError(
        `Image dimensions must not exceed ${merged.maxDimension}×${merged.maxDimension} pixels`,
      );
    }
  }

  return probe;
}

function probePng(buffer: Buffer): { widthPx: number | null; heightPx: number | null } {
  // IHDR is always the first chunk: length(4) type(4) width(4) height(4)
  if (buffer.length < 24 || buffer.subarray(12, 16).toString('ascii') !== 'IHDR') {
    return { widthPx: null, heightPx: null };
  }
  return { widthPx: buffer.readUInt32BE(16), heightPx: buffer.readUInt32BE(20) };
}

function probeJpeg(buffer: Buffer): { widthPx: number | null; heightPx: number | null } {
  let offset = 2;
  while (offset + 9 < buffer.length) {
    const current = buffer[offset];
    if (current !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buffer[offset + 1];
    if (marker === undefined) break;
    // SOF0-SOF15 (except DHT/JPG/DAC) carry frame dimensions.
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      const height = buffer.readUInt16BE(offset + 5);
      const width = buffer.readUInt16BE(offset + 7);
      return { widthPx: width, heightPx: height };
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    if (offset + 4 > buffer.length) break;
    const segmentLength = buffer.readUInt16BE(offset + 2);
    if (segmentLength < 2) return { widthPx: null, heightPx: null };
    offset += 2 + segmentLength;
  }
  return { widthPx: null, heightPx: null };
}

function probeWebp(buffer: Buffer): { widthPx: number | null; heightPx: number | null } {
  const format = buffer.subarray(12, 16).toString('ascii');
  if (format === 'VP8X' && buffer.length >= 30) {
    const width =
      1 + (readByte(buffer, 24) | (readByte(buffer, 25) << 8) | (readByte(buffer, 26) << 16));
    const height =
      1 + (readByte(buffer, 27) | (readByte(buffer, 28) << 8) | (readByte(buffer, 29) << 16));
    return { widthPx: width, heightPx: height };
  }
  if (format === 'VP8 ' && buffer.length >= 30) {
    const width = buffer.readUInt16LE(26) & 0x3fff;
    const height = buffer.readUInt16LE(28) & 0x3fff;
    return { widthPx: width, heightPx: height };
  }
  if (format === 'VP8L' && buffer.length >= 25) {
    const bits = buffer.readUInt32LE(21);
    const width = (bits & 0x3fff) + 1;
    const height = ((bits >> 14) & 0x3fff) + 1;
    return { widthPx: width, heightPx: height };
  }
  return { widthPx: null, heightPx: null };
}

function readByte(buffer: Buffer, index: number): number {
  return buffer[index] ?? 0;
}

export function extensionForMime(mime: ImageMimeType): string {
  switch (mime) {
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    default:
      return 'jpg';
  }
}
