import type { Container } from '../config/container.js';
import { successResponse } from '../utils/api-response.js';
import { asyncHandler } from '../utils/async-handler.js';

export function createStyleProfileController(c: Container) {
  const { styleProfileService } = c;

  const getStyleProfile = asyncHandler(async (req, res) => {
    const styleProfile = await styleProfileService.get(req.user!.id);
    res.json(successResponse({ styleProfile }));
  });

  const upsertStyleProfile = asyncHandler(async (req, res) => {
    const styleProfile = await styleProfileService.upsert(req.user!.id, req.body);
    res.json(successResponse({ styleProfile }));
  });

  const deleteStyleProfile = asyncHandler(async (req, res) => {
    await styleProfileService.remove(req.user!.id);
    res.status(204).send();
  });

  return { getStyleProfile, upsertStyleProfile, deleteStyleProfile };
}

export type StyleProfileController = ReturnType<typeof createStyleProfileController>;
