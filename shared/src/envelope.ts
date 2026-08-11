import type { ErrorCode } from "./errors.js";

/** Success envelope returned by every ThreadIQ endpoint. */
export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

/** Error envelope returned by every ThreadIQ endpoint. */
export interface ApiErrorResponse {
  success: false;
  error: {
    code: ErrorCode;
    message: string;
    details?: unknown;
    requestId?: string;
  };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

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
