import { AiServiceError, AiServiceTimeoutError } from '../utils/api-error.js';

/** Raised when the AI service responds with a retryable status (429, 5xx). */
export class RetryableHttpError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`AI service returned retryable HTTP status ${status}`);
    this.name = 'RetryableHttpError';
    this.status = status;
  }
}

/** Raised when the AI service response shape does not match the contract. */
export class InvalidAiResponseError extends AiServiceError {
  constructor(details?: unknown) {
    super('AI service returned an invalid response', details);
    this.name = 'InvalidAiResponseError';
  }
}

/** Raised when the AI service cannot be reached within the timeout. */
export class AiTimeoutError extends AiServiceTimeoutError {
  constructor(details?: unknown) {
    super(undefined, details);
    this.name = 'AiTimeoutError';
  }
}
