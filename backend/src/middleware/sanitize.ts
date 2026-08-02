import type { RequestHandler } from 'express';
import xss from 'xss';

/**
 * Defense-in-depth input sanitization. Escapes HTML/script in every string
 * value of the request body so stored XSS payloads never execute on the
 * client. Runs before validation (values are already normalized).
 */
export function sanitizeBody(): RequestHandler {
  return (req, _res, next) => {
    if (req.body !== null && typeof req.body === 'object') {
      req.body = sanitizeValue(req.body);
    }
    next();
  };
}

function sanitizeValue<T>(value: T): T {
  if (typeof value === 'string') {
    return xss(value) as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item)) as T;
  }
  if (value !== null && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      result[key] = sanitizeValue(item);
    }
    return result as T;
  }
  return value;
}
