import type { Container } from '../config/container.js';
import { paginatedResponse, successResponse } from '../utils/api-response.js';
import { asyncHandler } from '../utils/async-handler.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { getRouteParam } from '../utils/request.js';

export function createSavedLookController(c: Container) {
  const { savedLookService } = c;

  const createSavedLook = asyncHandler(async (req, res) => {
    const savedLook = await savedLookService.createFromRecommendation(
      req.user!.id,
      getRouteParam(req, 'recommendationId'),
      { note: req.body?.note },
    );
    res.status(201).json(successResponse({ savedLook }));
  });

  const listSavedLooks = asyncHandler(async (req, res) => {
    const pagination = parsePagination(req.query);
    const { items, total } = await savedLookService.list(req.user!.id, pagination);
    res.json(
      paginatedResponse(items, buildPaginationMeta(total, pagination.page, pagination.limit)),
    );
  });

  const getSavedLook = asyncHandler(async (req, res) => {
    const savedLook = await savedLookService.get(req.user!.id, getRouteParam(req, 'savedLookId'));
    res.json(successResponse({ savedLook }));
  });

  const deleteSavedLook = asyncHandler(async (req, res) => {
    await savedLookService.remove(req.user!.id, getRouteParam(req, 'savedLookId'));
    res.status(204).send();
  });

  return { createSavedLook, listSavedLooks, getSavedLook, deleteSavedLook };
}

export type SavedLookController = ReturnType<typeof createSavedLookController>;
