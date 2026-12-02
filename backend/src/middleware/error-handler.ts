import type { ErrorRequestHandler, RequestHandler } from 'express';

import type { ErrorCode } from '../constants/index.js';
import { ErrorCodes } from '../constants/index.js';
import { logger } from '../config/logger.js';
import { ApiError } from '../utils/api-error.js';
import { errorResponse } from '../utils/api-response.js';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { MulterError } from 'multer';

interface MappedError {
  status: number;
  code: ErrorCode;
  message: string;
  details?: unknown;
}

export function mapToResponseError(error: unknown): MappedError {
  if (error instanceof ApiError) {
    return {
      status: error.statusCode,
      code: error.errorCode,
      message: error.message,
      details: error.details,
    };
  }

  if (error instanceof ZodError) {
    return {
      status: 422,
      code: ErrorCodes.VALIDATION_ERROR,
      message: 'Validation failed',
      details: { fields: error.flatten() },
    };
  }

  if (error instanceof MulterError) {
    const tooLarge = error.code === 'LIMIT_FILE_SIZE';
    return {
      status: tooLarge ? 413 : 422,
      code: tooLarge ? ErrorCodes.PAYLOAD_TOO_LARGE : ErrorCodes.VALIDATION_ERROR,
      message: tooLarge
        ? 'Each image must be under 10 MB'
        : 'Please upload one person image and one garment image',
    };
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return mapPrismaError(error);
  }

  if (isBodyParserError(error)) {
    const tooLarge = error.type === 'entity.too.large';
    return {
      status: tooLarge ? 413 : error.status,
      code: tooLarge ? ErrorCodes.PAYLOAD_TOO_LARGE : ErrorCodes.BAD_REQUEST,
      message: tooLarge ? 'Request payload too large' : 'Malformed request payload',
    };
  }

  // Unknown / programming errors never leak details to the client.
  return {
    status: 500,
    code: ErrorCodes.INTERNAL_SERVER_ERROR,
    message: 'Internal server error',
  };
}

export const notFoundHandler: RequestHandler = (req, res) => {
  res
    .status(404)
    .json(errorResponse(ErrorCodes.NOT_FOUND, `Route ${req.method} ${req.originalUrl} not found`));
};

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  const { status, code, message, details } = mapToResponseError(err);
  const requestId = (res.getHeader('X-Request-Id') as string) ?? undefined;

  if (status >= 500) {
    logger.error({ err, method: req.method, url: req.originalUrl, requestId }, 'request.failed');
  } else {
    logger.warn(
      { code, message, method: req.method, url: req.originalUrl, requestId },
      'request.rejected',
    );
  }

  res.status(status).json(errorResponse(code, message, { details, requestId }));
};

function mapPrismaError(error: Prisma.PrismaClientKnownRequestError): MappedError {
  switch (error.code) {
    case 'P2002': {
      const target = Array.isArray(error.meta?.target) ? error.meta.target : undefined;
      return {
        status: 409,
        code: ErrorCodes.CONFLICT,
        message: 'Resource already exists',
        ...(target ? { details: { fields: target } } : {}),
      };
    }
    case 'P2025':
      return { status: 404, code: ErrorCodes.NOT_FOUND, message: 'Resource not found' };
    case 'P2003':
      return { status: 409, code: ErrorCodes.CONFLICT, message: 'Related resource not found' };
    default:
      return { status: 500, code: ErrorCodes.INTERNAL_SERVER_ERROR, message: 'Database error' };
  }
}

function isBodyParserError(error: unknown): error is { status: number; type: string } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    'type' in error &&
    typeof (error as { status: unknown }).status === 'number'
  );
}
