import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { describe, expect, it, beforeAll, afterAll } from 'vitest';

import { LocalObjectStore } from '../src/storage/object-store.js';

describe('LocalObjectStore', () => {
  let root: string;
  let store: LocalObjectStore;

  beforeAll(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'threadiq-store-'));
    store = new LocalObjectStore({
      rootDir: root,
      publicBaseUrl: 'http://localhost:4000',
      contentPath: '/api/v1/try-on/assets/content',
      signingSecret: 'test-secret-test-secret-test-secret',
    });
  });

  afterAll(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('round-trips put/get/delete', async () => {
    const key = 'try-on/u1/a1.jpg';
    await store.put({ key, body: Buffer.from('hello'), contentType: 'image/jpeg' });
    expect(await store.exists(key)).toBe(true);
    expect((await store.get(key)).toString()).toBe('hello');
    await store.delete(key);
    expect(await store.exists(key)).toBe(false);
  });

  it('signs and verifies read tokens, rejecting tampered ones', async () => {
    const key = 'try-on/u1/a2.jpg';
    await store.put({ key, body: Buffer.from('x'), contentType: 'image/jpeg' });
    const signed = await store.signReadUrl(key, 60);
    const url = new URL(signed.url);
    const exp = Number(url.searchParams.get('exp'));
    const token = url.searchParams.get('token')!;
    expect(store.verifyReadToken(key, token, exp)).toBe(true);
    expect(store.verifyReadToken(key, 'tampered', exp)).toBe(false);
    expect(store.verifyReadToken(key, token, exp - 120_000)).toBe(false);
  });

  it('rejects path traversal keys', async () => {
    await expect(
      store.put({ key: '../escape.txt', body: Buffer.from('x'), contentType: 'text/plain' }),
    ).rejects.toThrow();
  });
});
