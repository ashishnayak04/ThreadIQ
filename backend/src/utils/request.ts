import type { Request } from 'express';

/**
 * Reads a route parameter. Express 5 types `req.params` values as
 * `string | string[] | undefined`; parameters declared in the route path
 * (e.g. `/sessions/:sessionId`) are always a single string.
 */
export function getRouteParam(req: Request, name: string): string {
  const value = req.params[name];
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}
