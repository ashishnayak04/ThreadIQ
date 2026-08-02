import type { Container } from '../config/container.js';
import { paginatedResponse, successResponse } from '../utils/api-response.js';
import { asyncHandler } from '../utils/async-handler.js';
import { buildPaginationMeta } from '../utils/pagination.js';
import { parsePagination } from '../utils/pagination.js';
import { getRouteParam } from '../utils/request.js';

export function createRecommendationController(c: Container) {
  const { recommendationService } = c;

  const listRecommendations = asyncHandler(async (req, res) => {
    const pagination = parsePagination(req.query);
    const { items, total } = await recommendationService.list(req.user!.id, pagination);
    res.json(
      paginatedResponse(items, buildPaginationMeta(total, pagination.page, pagination.limit)),
    );
  });

  const getRecommendation = asyncHandler(async (req, res) => {
    const recommendation = await recommendationService.get(
      req.user!.id,
      getRouteParam(req, 'recommendationId'),
    );
    res.json(successResponse({ recommendation }));
  });

  const listSessionRecommendations = asyncHandler(async (req, res) => {
    const pagination = parsePagination(req.query);
    const { items, total } = await recommendationService.listForSession(
      req.user!.id,
      getRouteParam(req, 'sessionId'),
      pagination,
    );
    res.json(
      paginatedResponse(items, buildPaginationMeta(total, pagination.page, pagination.limit)),
    );
  });

  return { listRecommendations, getRecommendation, listSessionRecommendations };
}

export type RecommendationController = ReturnType<typeof createRecommendationController>;
