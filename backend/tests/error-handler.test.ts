import { Prisma } from '@prisma/client';
import { MulterError } from 'multer';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { describe, expect, it, vi } from 'vitest';

import { ErrorCodes } from '../src/constants/index.js';
import { errorHandler, mapToResponseError } from '../src/middleware/error-handler.js';
import { NotFoundError, ValidationError } from '../src/utils/api-error.js';

describe('mapToResponseError', () => {
  it('reports oversized uploads as 413 instead of a server error', () => {
    expect(mapToResponseError(new MulterError('LIMIT_FILE_SIZE')).status).toBe(413);
    expect(mapToResponseError(new MulterError('LIMIT_UNEXPECTED_FILE')).status).toBe(422);
  });
  it('maps an ApiError to its status, code, message and details', () => {
    const result = mapToResponseError(
      new NotFoundError('Session not found', { sessionId: 'sess_1' }),
    );

    expect(result).toEqual({
      status: 404,
      code: ErrorCodes.NOT_FOUND,
      message: 'Session not found',
      details: { sessionId: 'sess_1' },
    });
  });

  it('maps a ZodError to a 422 validation error with field details', () => {
    const schema = z.object({ email: z.string().email() });
    const parsed = schema.safeParse({ email: 'not-an-email' });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;

    const result = mapToResponseError(parsed.error);

    expect(result.status).toBe(422);
    expect(result.code).toBe(ErrorCodes.VALIDATION_ERROR);
    expect(result.message).toBe('Validation failed');
    expect(result.details).toHaveProperty('fields');
  });

  it('maps a Prisma unique constraint error (P2002) to a 409', () => {
    const error = new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
      code: 'P2002',
      clientVersion: '6.19.3',
      meta: { target: ['email'] },
    });

    const result = mapToResponseError(error);

    expect(result.status).toBe(409);
    expect(result.code).toBe(ErrorCodes.CONFLICT);
    expect(result.details).toEqual({ fields: ['email'] });
  });

  it('maps a Prisma not-found error (P2025) to a 404', () => {
    const error = new Prisma.PrismaClientKnownRequestError('Record not found', {
      code: 'P2025',
      clientVersion: '6.19.3',
    });

    const result = mapToResponseError(error);

    expect(result.status).toBe(404);
    expect(result.code).toBe(ErrorCodes.NOT_FOUND);
  });

  it('maps a Prisma foreign-key error (P2003) to a 409', () => {
    const error = new Prisma.PrismaClientKnownRequestError('FK constraint failed', {
      code: 'P2003',
      clientVersion: '6.19.3',
    });

    const result = mapToResponseError(error);

    expect(result.status).toBe(409);
    expect(result.code).toBe(ErrorCodes.CONFLICT);
  });

  it('maps a body-parser payload-too-large error to a 413', () => {
    const result = mapToResponseError({ status: 413, type: 'entity.too.large' });

    expect(result.status).toBe(413);
    expect(result.code).toBe(ErrorCodes.PAYLOAD_TOO_LARGE);
  });

  it('maps a malformed JSON body error to a 400', () => {
    const result = mapToResponseError({ status: 400, type: 'entity.parse.failed' });

    expect(result.status).toBe(400);
    expect(result.code).toBe(ErrorCodes.BAD_REQUEST);
  });

  it('never leaks details of unknown errors to the client', () => {
    const result = mapToResponseError(
      new Error('connection string leaked: postgres://admin:hunter2@db'),
    );

    expect(result).toEqual({
      status: 500,
      code: ErrorCodes.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
    });
  });
});

describe('errorHandler', () => {
  function makeRes(): Response {
    return {
      headersSent: false,
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
      getHeader: vi.fn().mockReturnValue('req-123'),
    } as unknown as Response;
  }

  function makeReq(): Request {
    return { method: 'GET', originalUrl: '/api/v1/test' } as unknown as Request;
  }

  it('responds with the standardized error envelope', () => {
    const res = makeRes();
    const req = makeReq();
    const next = vi.fn();

    errorHandler(new ValidationError('Bad input'), req, res, next);

    expect(res.status).toHaveBeenCalledWith(422);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: expect.objectContaining({
          code: ErrorCodes.VALIDATION_ERROR,
          message: 'Bad input',
          requestId: 'req-123',
        }),
      }),
    );
    expect(next).not.toHaveBeenCalled();
  });

  it('delegates to next when headers are already sent', () => {
    const res = { headersSent: true } as unknown as Response;
    const req = makeReq();
    const next = vi.fn();
    const error = new Error('late failure');

    errorHandler(error, req, res, next);

    expect(next).toHaveBeenCalledWith(error);
  });
});
