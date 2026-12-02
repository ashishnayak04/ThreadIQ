import { describe, expect, it } from 'vitest';

import {
  ImageValidationError,
  probeImage,
  validateImageBuffer,
} from '../src/utils/image-validation.js';

/** Minimal valid PNG header + IHDR advertising 800×1000. */
function pngFixture(width = 800, height = 1000): Buffer {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(13);
  const type = Buffer.from('IHDR', 'ascii');
  const data = Buffer.alloc(13);
  data.writeUInt32BE(width, 0);
  data.writeUInt32BE(height, 4);
  data[8] = 8;
  data[9] = 2;
  return Buffer.concat([signature, length, type, data, Buffer.alloc(1024)]);
}

function jpegFixture(width = 800, height = 1000): Buffer {
  // SOI + APP0-ish padding + SOF0 with dimensions.
  const soi = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
  const pad = Buffer.alloc(14);
  const sof = Buffer.alloc(11);
  sof[0] = 0xff;
  sof[1] = 0xc0;
  sof.writeUInt16BE(9, 2);
  sof[5] = 8;
  sof.writeUInt16BE(height, 5);
  sof.writeUInt16BE(width, 7);
  sof[9] = 1;
  return Buffer.concat([soi, pad, sof, Buffer.alloc(1024)]);
}

describe('image validation', () => {
  it('accepts a valid PNG within limits', () => {
    const result = validateImageBuffer(pngFixture());
    expect(result.mimeType).toBe('image/png');
    expect(result.widthPx).toBe(800);
    expect(result.heightPx).toBe(1000);
  });

  it('accepts a valid JPEG within limits', () => {
    const result = validateImageBuffer(jpegFixture());
    expect(result.mimeType).toBe('image/jpeg');
    expect(result.widthPx).toBe(800);
  });

  it('rejects files that are not images despite any claimed type', () => {
    expect(() => probeImage(Buffer.from('not-an-image-but-long-enough'.repeat(20)))).toThrow(
      ImageValidationError,
    );
  });

  it('rejects undersized dimensions', () => {
    expect(() => validateImageBuffer(pngFixture(64, 64))).toThrow(/at least/i);
  });

  it('accepts a standard 640 by 480 webcam frame', () => {
    expect(validateImageBuffer(jpegFixture(640, 480)).heightPx).toBe(480);
  });

  it('rejects oversized dimensions', () => {
    expect(() => validateImageBuffer(pngFixture(5000, 5000))).toThrow(/exceed/i);
  });

  it('rejects tiny payloads', () => {
    expect(() => validateImageBuffer(Buffer.alloc(10))).toThrow(/too small/i);
  });
});
