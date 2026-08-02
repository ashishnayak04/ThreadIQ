import type { Container } from '../config/container.js';
import { env } from '../config/env.js';
import { clearRefreshTokenCookie, setRefreshTokenCookie } from '../helpers/cookie.js';
import { extractTokenContext } from '../helpers/request-context.js';
import { successResponse } from '../utils/api-response.js';
import { asyncHandler } from '../utils/async-handler.js';

export function createAuthController(c: Container) {
  const { authService, userService } = c;

  const register = asyncHandler(async (req, res) => {
    const context = extractTokenContext(req);
    const result = await authService.register(req.body, context);
    setRefreshTokenCookie(res, result.tokens.refreshToken);
    res
      .status(201)
      .json(successResponse({ user: result.user, accessToken: result.tokens.accessToken }));
  });

  const login = asyncHandler(async (req, res) => {
    const context = extractTokenContext(req);
    const result = await authService.login(req.body, context);
    setRefreshTokenCookie(res, result.tokens.refreshToken);
    res.json(successResponse({ user: result.user, accessToken: result.tokens.accessToken }));
  });

  const google = asyncHandler(async (req, res) => {
    const context = extractTokenContext(req);
    const result = await authService.loginWithGoogle(req.body, context);
    setRefreshTokenCookie(res, result.tokens.refreshToken);
    res.json(successResponse({ user: result.user, accessToken: result.tokens.accessToken }));
  });

  const refresh = asyncHandler(async (req, res) => {
    const context = extractTokenContext(req);
    const rawToken = req.body.refreshToken ?? req.cookies?.[env.REFRESH_TOKEN_COOKIE_NAME];
    const tokens = await authService.refresh(rawToken, context);
    setRefreshTokenCookie(res, tokens.refreshToken);
    res.json(successResponse(tokens));
  });

  const logout = asyncHandler(async (req, res) => {
    const rawToken = req.body?.refreshToken ?? req.cookies?.[env.REFRESH_TOKEN_COOKIE_NAME];
    await authService.logout(rawToken, req.user?.id ?? '');
    clearRefreshTokenCookie(res);
    res.json(successResponse(null));
  });

  const me = asyncHandler(async (req, res) => {
    const profile = await userService.getProfile(req.user!.id);
    res.json(successResponse(profile));
  });

  return { register, login, google, refresh, logout, me };
}

export type AuthController = ReturnType<typeof createAuthController>;
