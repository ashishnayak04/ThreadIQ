import type { Container } from '../config/container.js';
import { successResponse } from '../utils/api-response.js';
import { asyncHandler } from '../utils/async-handler.js';

export function createUserController(c: Container) {
  const { userService } = c;

  const getMe = asyncHandler(async (req, res) => {
    const profile = await userService.getProfile(req.user!.id);
    res.json(successResponse(profile));
  });

  const updateMe = asyncHandler(async (req, res) => {
    const user = await userService.updateProfile(req.user!.id, req.body);
    res.json(successResponse({ user }));
  });

  const changePassword = asyncHandler(async (req, res) => {
    await userService.changePassword(req.user!.id, req.body);
    res.json(successResponse(null));
  });

  const deleteAccount = asyncHandler(async (req, res) => {
    await userService.deleteAccount(req.user!.id);
    res.status(204).send();
  });

  return { getMe, updateMe, changePassword, deleteAccount };
}

export type UserController = ReturnType<typeof createUserController>;
