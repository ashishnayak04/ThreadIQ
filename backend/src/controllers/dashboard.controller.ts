import type { Container } from '../config/container.js';
import { successResponse } from '../utils/api-response.js';
import { asyncHandler } from '../utils/async-handler.js';

export function createDashboardController(c: Container) {
  const { dashboardService } = c;

  const getSummary = asyncHandler(async (req, res) => {
    const summary = await dashboardService.getSummary(req.user!.id);
    res.json(successResponse(summary));
  });

  return { getSummary };
}

export type DashboardController = ReturnType<typeof createDashboardController>;
