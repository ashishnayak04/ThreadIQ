import type { ErrorCode } from '../constants/index.js';

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: ErrorCode;
    message: string;
    details?: unknown;
    requestId?: string;
  };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedData<T> {
  items: T[];
  pagination: PaginationMeta;
}

export function successResponse<T>(data: T): ApiSuccessResponse<T> {
  return { success: true, data };
}

export function errorResponse(
  code: ErrorCode,
  message: string,
  options: { details?: unknown; requestId?: string } = {},
): ApiErrorResponse {
  return {
    success: false,
    error: {
      code,
      message,
      ...(options.details !== undefined ? { details: options.details } : {}),
      ...(options.requestId ? { requestId: options.requestId } : {}),
    },
  };
}

export function paginatedResponse<T>(
  items: T[],
  pagination: PaginationMeta,
): ApiSuccessResponse<PaginatedData<T>> {
  return successResponse({ items, pagination });
}
