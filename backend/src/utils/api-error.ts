import { ErrorCodes, type ErrorCode } from '../constants/index.js';

interface ApiErrorOptions {
  statusCode: number;
  errorCode: ErrorCode;
  message: string;
  details?: unknown;
  cause?: unknown;
}

/**
 * Base class for all application errors. Errors marked `isOperational` are
 * expected failures (validation, auth, 4xx) and are logged without stack
 * traces; unexpected errors are logged with full detail.
 */
export class ApiError extends Error {
  readonly statusCode: number;
  errorCode: ErrorCode;
  readonly details?: unknown;
  readonly isOperational: boolean;

  constructor({ statusCode, errorCode, message, details, cause }: ApiErrorOptions) {
    super(message, { cause });
    this.name = new.target.name;
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;
    this.isOperational = true;
  }
}

export class BadRequestError extends ApiError {
  constructor(message = 'Bad request', details?: unknown) {
    super({ statusCode: 400, errorCode: ErrorCodes.BAD_REQUEST, message, details });
  }
}

export class UnauthorizedError extends ApiError {
  constructor(message = 'Authentication required', details?: unknown) {
    super({ statusCode: 401, errorCode: ErrorCodes.UNAUTHORIZED, message, details });
  }
}

export class ForbiddenError extends ApiError {
  constructor(message = 'Insufficient permissions', details?: unknown) {
    super({ statusCode: 403, errorCode: ErrorCodes.FORBIDDEN, message, details });
  }
}

export class NotFoundError extends ApiError {
  constructor(message = 'Resource not found', details?: unknown) {
    super({ statusCode: 404, errorCode: ErrorCodes.NOT_FOUND, message, details });
  }
}

export class ConflictError extends ApiError {
  constructor(message = 'Resource already exists', details?: unknown) {
    super({ statusCode: 409, errorCode: ErrorCodes.CONFLICT, message, details });
  }
}

export class ValidationError extends ApiError {
  constructor(message = 'Validation failed', details?: unknown) {
    super({ statusCode: 422, errorCode: ErrorCodes.VALIDATION_ERROR, message, details });
  }
}

export class RateLimitError extends ApiError {
  constructor(message = 'Too many requests, please slow down', details?: unknown) {
    super({ statusCode: 429, errorCode: ErrorCodes.RATE_LIMIT_EXCEEDED, message, details });
  }
}

export class AiServiceError extends ApiError {
  constructor(message = 'AI service error', details?: unknown, cause?: unknown) {
    super({
      statusCode: 502,
      errorCode: ErrorCodes.AI_SERVICE_ERROR,
      message,
      details,
      cause,
    });
  }
}

export class AiServiceTimeoutError extends AiServiceError {
  constructor(message = 'AI service timed out', details?: unknown, cause?: unknown) {
    super(message, details, cause);
    this.errorCode = ErrorCodes.AI_SERVICE_TIMEOUT;
  }
}

export class ServiceUnavailableError extends ApiError {
  constructor(message = 'Service temporarily unavailable', details?: unknown) {
    super({ statusCode: 503, errorCode: ErrorCodes.SERVICE_UNAVAILABLE, message, details });
  }
}

export class QuotaExceededError extends ApiError {
  constructor(message = 'Daily quota exceeded', details?: unknown) {
    super({ statusCode: 429, errorCode: ErrorCodes.QUOTA_EXCEEDED, message, details });
  }
}

export class UnsupportedMediaTypeError extends ApiError {
  constructor(message = 'Unsupported media type', details?: unknown) {
    super({ statusCode: 415, errorCode: ErrorCodes.VALIDATION_ERROR, message, details });
  }
}
