/**
 * Application-wide constants.
 */

export const ErrorCodes = {
  BAD_REQUEST: 'BAD_REQUEST',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
  INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  AI_SERVICE_ERROR: 'AI_SERVICE_ERROR',
  AI_SERVICE_TIMEOUT: 'AI_SERVICE_TIMEOUT',
  QUOTA_EXCEEDED: 'QUOTA_EXCEEDED',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export const ACCESS_TOKEN_COOKIE = 'accessToken';
export const REFRESH_TOKEN_COOKIE = 'threadiq_refresh';

/** How many recent messages are sent to the AI service as conversation context. */
export const CHAT_CONTEXT_MESSAGE_LIMIT = 20;

export const USER_PASSWORD_MIN_LENGTH = 8;
export const USER_PASSWORD_MAX_LENGTH = 72; // bcrypt truncates at 72 bytes

/** Auth token defaults (overridable via env). */
export const TOKEN_DEFAULTS = {
  accessTokenTtlSeconds: 15 * 60,
  refreshTokenTtlDays: 7,
} as const;
