/**
 * Environment configuration.
 *
 * All configuration is validated against a Zod schema at startup so that a
 * misconfigured deployment fails fast with a clear message instead of failing
 * at request time. The validated object is exported as the single typed source
 * of configuration for the whole application.
 */
import 'dotenv/config';

import { z } from 'zod';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
    CORS_ORIGINS: z
      .string()
      .default('http://localhost:3000')
      .transform((value) =>
        value
          .split(',')
          .map((origin) => origin.trim())
          .filter(Boolean),
      ),

    DATABASE_URL: z
      .string()
      .url({ message: 'DATABASE_URL must be a valid PostgreSQL connection URL' })
      .refine((url) => url.startsWith('postgresql://') || url.startsWith('postgres://'), {
        message: 'DATABASE_URL must be a postgresql:// URL',
      }),

    JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
    JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
    JWT_ISSUER: z.string().default('threadiq'),
    JWT_AUDIENCE: z.string().default('threadiq-api'),
    JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
    JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),

    GOOGLE_CLIENT_ID: z.string().default(''),
    GOOGLE_CLIENT_SECRET: z.string().default(''),

    AI_SERVICE_URL: z.string().url().default('http://localhost:8100'),
    AI_API_KEY: z.string().default(''),
    AI_TIMEOUT_MS: z.coerce.number().int().positive().default(15000),
    AI_MAX_RETRIES: z.coerce.number().int().min(0).max(5).default(3),
    AI_RETRY_BASE_BACKOFF_MS: z.coerce.number().int().min(0).default(500),

    RATE_LIMIT_WINDOW_MS: z.coerce
      .number()
      .int()
      .positive()
      .default(15 * 60 * 1000),
    RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
    AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(20),
    CHAT_RATE_LIMIT_WINDOW_MS: z.coerce
      .number()
      .int()
      .positive()
      .default(60 * 1000),
    CHAT_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(30),

    LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),

    TRY_ON_ENABLED: z.enum(['true', 'false']).optional(),
    GARMENT_URL_IMPORT_ENABLED: z.enum(['true', 'false']).default('false'),
    TRY_ON_SERVICE_URL: z.string().url().default('http://localhost:8100'),
    TRY_ON_TIMEOUT_MS: z.coerce.number().int().positive().default(120000),
    TRY_ON_QUOTA_PER_DAY: z.coerce.number().int().positive().default(10),
    TRY_ON_INPUT_RETENTION_DAYS: z.coerce.number().int().positive().default(30),
    TRY_ON_POLL_INITIAL_MS: z.coerce.number().int().positive().default(2000),
    TRY_ON_POLL_MAX_MS: z.coerce.number().int().positive().default(8000),
    OBJECT_STORE_DIR: z.string().default('storage'),
    SIGNED_URL_TTL_SECONDS: z.coerce.number().int().positive().default(600),

    DECART_TRIAL_ENABLED: z.enum(['false', 'true']).default('false'),
    DECART_API_KEY: z.string().default(''),
    DECART_TRIAL_USER_IDS: z
      .string()
      .default('')
      .transform((value) =>
        value
          .split(',')
          .map((id) => id.trim())
          .filter(Boolean),
      ),
    DECART_TRIAL_RUN_ID: z
      .string()
      .regex(/^[\w-]*$/)
      .max(64)
      .default(''),
    DECART_TRIAL_MAX_SECONDS: z.coerce.number().int().min(10).max(120).default(20),
    DECART_TRIAL_BUDGET_MICRO_USD: z.coerce.number().int().min(0).max(100_000_000).default(0),
    DECART_TRIAL_RATE_MICRO_USD: z.coerce.number().int().min(20_000).max(1_000_000).default(20_000),

    COOKIE_SECURE: z.enum(['true', 'false']).optional(),
    COOKIE_DOMAIN: z.string().optional(),
    REFRESH_TOKEN_COOKIE_NAME: z.string().default('threadiq_refresh'),

    SEED_ADMIN_EMAIL: z.string().email().optional(),
    SEED_ADMIN_PASSWORD: z.string().optional(),
    SEED_DEMO_EMAIL: z.string().email().optional(),
    SEED_DEMO_PASSWORD: z.string().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.NODE_ENV !== 'production') return;
    if (value.COOKIE_SECURE === 'false') {
      ctx.addIssue({
        code: 'custom',
        path: ['COOKIE_SECURE'],
        message: 'Production requires secure cookies',
      });
    }
    const httpsOrigins =
      value.CORS_ORIGINS.length > 0 &&
      value.CORS_ORIGINS.every((origin) => {
        try {
          const url = new URL(origin);
          return url.protocol === 'https:' && url.origin === origin;
        } catch {
          return false;
        }
      });
    if (!httpsOrigins) {
      ctx.addIssue({
        code: 'custom',
        path: ['CORS_ORIGINS'],
        message: 'Production requires explicit HTTPS origins without paths',
      });
    }
    if (
      value.JWT_ACCESS_SECRET === value.JWT_REFRESH_SECRET ||
      [value.JWT_ACCESS_SECRET, value.JWT_REFRESH_SECRET].some((secret) =>
        secret.startsWith('change_me_'),
      )
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['JWT_ACCESS_SECRET'],
        message: 'Set distinct, randomly generated JWT secrets',
      });
    }
  })
  .transform((value) => ({
    ...value,
    COOKIE_SECURE:
      value.COOKIE_SECURE === 'true' ||
      (value.COOKIE_SECURE === undefined && value.NODE_ENV === 'production'),
    TRY_ON_ENABLED:
      value.TRY_ON_ENABLED === 'true' ||
      (value.TRY_ON_ENABLED === undefined && value.NODE_ENV !== 'production'),
    GARMENT_URL_IMPORT_ENABLED: value.GARMENT_URL_IMPORT_ENABLED === 'true',
  }));

export function parseEnv(input: NodeJS.ProcessEnv) {
  return envSchema.safeParse(input);
}

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const result = parseEnv(process.env);

  if (!result.success) {
    const issues = result.error.issues.map(
      (issue) => `  - ${issue.path.join('.') || 'environment'}: ${issue.message}`,
    );
    process.stderr.write(`[config] Invalid environment configuration:\n${issues.join('\n')}\n`);
    throw new Error('Failed to load environment configuration');
  }

  return result.data;
}

export const env: Env = loadEnv();
export const isProduction = env.NODE_ENV === 'production';
