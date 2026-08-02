import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '../constants/index.js';

export interface Pagination {
  page: number;
  limit: number;
  skip: number;
  take: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

/**
 * Parses and clamps `page` / `limit` query parameters into a safe pagination
 * object. Invalid values fall back to defaults instead of erroring.
 */
export function parsePagination(
  query: { page?: unknown; limit?: unknown },
  options: { defaultLimit?: number; maxLimit?: number } = {},
): Pagination {
  const defaultLimit = options.defaultLimit ?? DEFAULT_PAGE_SIZE;
  const maxLimit = options.maxLimit ?? MAX_PAGE_SIZE;

  const page = toPositiveInt(query.page) ?? 1;
  const limit = Math.min(toPositiveInt(query.limit) ?? defaultLimit, maxLimit);

  return { page, limit, skip: (page - 1) * limit, take: limit };
}

function toPositiveInt(value: unknown): number | null {
  let num: number;
  if (typeof value === 'number') {
    num = value;
  } else if (typeof value === 'string') {
    num = Number.parseInt(value, 10);
  } else {
    return null;
  }
  return Number.isInteger(num) && num > 0 ? num : null;
}

export function buildPaginationMeta(total: number, page: number, limit: number): PaginationMeta {
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}
