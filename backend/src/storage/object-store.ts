import { createHmac, timingSafeEqual } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { access, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Readable } from 'node:stream';

export interface PutObjectInput {
  key: string;
  body: Buffer;
  contentType: string;
}

export interface SignedUrl {
  url: string;
  expiresAt: Date;
}

/**
 * Minimal private object storage abstraction. Drivers: local disk (dev/MVP)
 * and S3/R2 (production). User-facing reads always go through short-lived
 * signed URLs; no disk path is ever exposed to the browser.
 */
export interface IObjectStore {
  put(input: PutObjectInput): Promise<void>;
  get(key: string): Promise<Buffer>;
  getStream(key: string): Promise<Readable>;
  delete(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
  signReadUrl(key: string, expiresInSeconds: number): Promise<SignedUrl>;
  verifyReadToken(key: string, token: string, expiresAtMs: number): boolean;
}

export interface LocalObjectStoreOptions {
  rootDir: string;
  /** Absolute base URL of the API, e.g. http://localhost:4000 */
  publicBaseUrl: string;
  /** Path prefix for signed content downloads. */
  contentPath: string;
  signingSecret: string;
}

const URL_TOLERANCE_MS = 30_000;
const SAFE_KEY_PATTERN = /^[A-Za-z0-9/_\-.]+$/;

export class LocalObjectStore implements IObjectStore {
  constructor(private readonly options: LocalObjectStoreOptions) {}

  private resolvePath(key: string): string {
    if (!SAFE_KEY_PATTERN.test(key) || key.includes('..')) {
      throw new Error('Invalid storage key');
    }
    const root = path.resolve(this.options.rootDir);
    const resolved = path.resolve(path.join(root, key));
    if (resolved !== root && !resolved.startsWith(root + path.sep)) {
      throw new Error('Storage key escapes root directory');
    }
    return resolved;
  }

  private hmac(payload: string): string {
    return createHmac('sha256', this.options.signingSecret).update(payload).digest('base64url');
  }

  async put(input: PutObjectInput): Promise<void> {
    const full = this.resolvePath(input.key);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, input.body);
  }

  async get(key: string): Promise<Buffer> {
    return readFile(this.resolvePath(key));
  }

  async getStream(key: string): Promise<Readable> {
    return createReadStream(this.resolvePath(key));
  }

  async delete(key: string): Promise<void> {
    await rm(this.resolvePath(key), { force: true });
  }

  async exists(key: string): Promise<boolean> {
    try {
      await access(this.resolvePath(key));
      return true;
    } catch {
      return false;
    }
  }

  async signReadUrl(key: string, expiresInSeconds: number): Promise<SignedUrl> {
    const expiresAtMs = Date.now() + expiresInSeconds * 1000;
    const token = this.hmac(`${key}:${expiresAtMs}`);
    const base = this.options.publicBaseUrl.replace(/\/+$/, '');
    const url =
      `${base}${this.options.contentPath}` +
      `?key=${encodeURIComponent(key)}&exp=${expiresAtMs}&token=${encodeURIComponent(token)}`;
    return { url, expiresAt: new Date(expiresAtMs) };
  }

  verifyReadToken(key: string, token: string, expiresAtMs: number): boolean {
    if (!Number.isFinite(expiresAtMs) || expiresAtMs + URL_TOLERANCE_MS < Date.now()) {
      return false;
    }
    const expected = Buffer.from(this.hmac(`${key}:${expiresAtMs}`));
    const actual = Buffer.from(token);
    if (expected.length !== actual.length) return false;
    return timingSafeEqual(expected, actual);
  }
}
