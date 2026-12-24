import { describe, expect, it } from 'vitest';

import { parseEnv } from '../src/config/env.js';

const fixture = {
  DATABASE_URL: 'postgresql://example:example@localhost:5432/example',
  JWT_ACCESS_SECRET: 'access-test-only-' + 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'refresh-test-only-' + 'b'.repeat(32),
};
const production = {
  ...fixture,
  NODE_ENV: 'production',
  CORS_ORIGINS: 'https://threadiq.example',
};

describe('release defaults', () => {
  it('requires explicit opt-in to remote inference and garment URL imports in production', () => {
    expect(parseEnv(production)).toMatchObject({
      success: true,
      data: {
        COOKIE_SECURE: true,
        TRUST_PROXY_HOPS: 0,
        TRY_ON_ENABLED: false,
        GARMENT_URL_IMPORT_ENABLED: false,
        DECART_TRIAL_ENABLED: 'false',
      },
    });
  });

  it('allows HTTP localhost and unset secure cookies for development', () => {
    expect(parseEnv(fixture)).toMatchObject({
      success: true,
      data: { COOKIE_SECURE: false, CORS_ORIGINS: ['http://localhost:3000'] },
    });
  });

  it.each([
    { COOKIE_SECURE: 'false' },
    { CORS_ORIGINS: 'http://localhost:3000' },
    { CORS_ORIGINS: 'https://threadiq.example/path' },
    { CORS_ORIGINS: '' },
    { JWT_ACCESS_SECRET: fixture.JWT_REFRESH_SECRET },
    { JWT_ACCESS_SECRET: 'change_me_access_secret_min_32_chars' },
    { TRUST_PROXY_HOPS: '-1' },
  ])('rejects insecure or invalid production settings', (override) => {
    expect(parseEnv({ ...production, ...override }).success).toBe(false);
  });
});
