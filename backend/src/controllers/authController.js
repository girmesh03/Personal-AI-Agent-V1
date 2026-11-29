/**
 * @module controllers/authController
 * @description Authentication request handlers reading strictly from `req.validated` (Protocol 60),
 * storing JWTs exclusively in HttpOnly cookies (Protocol 61), and emitting flat Protocol 78 JSON envelopes.
 */

import asyncHandler from 'express-async-handler';
import { HTTP_STATUS } from '../utils/constants.js';
import {
  clearAuthCookies,
  generateAccessToken,
  generateRefreshToken,
  setAuthCookies,
} from '../utils/token.js';
import {
  completeGoogleSsoCallback,
  initiateGoogleSso,
  loginLocalUser,
  refreshUserSession,
  registerLocalUser,
} from '../services/authService.js';

/**
 * Registers a new local user account.
 *
 * @function register
 * @route POST /api/v1/auth/register
 * @access Public
 * @param {import('express').Request} req - Validated Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<import('express').Response>} HTTP 201 JSON response containing flat `user`.
 * @throws {ConflictError} When email is already registered.
 */
export const register = asyncHandler(async (req, res) => {
  const user = await registerLocalUser(req.validated.body);

  return res.status(HTTP_STATUS.CREATED).json({
    success: true,
    message: 'User registered successfully. Please log in.',
    user,
  });
});

/**
 * Authenticates a local user and sets HttpOnly access/refresh cookies without exposing tokens in JSON.
 *
 * @function login
 * @route POST /api/v1/auth/login
 * @access Public
 * @param {import('express').Request} req - Validated Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<import('express').Response>} HTTP 200 JSON response containing flat `user`.
 * @throws {UnauthenticatedError} When credentials fail or account requires Google Sign-In.
 */
export const login = asyncHandler(async (req, res) => {
  const { userId, user } = await loginLocalUser(req.validated.body);

  const accessToken = generateAccessToken(userId);
  const refreshToken = generateRefreshToken(userId);
  setAuthCookies(res, accessToken, refreshToken);

  return res.status(HTTP_STATUS.OK).json({
    success: true,
    message: 'Login successful.',
    user,
  });
});

/**
 * Clears HttpOnly authentication cookies cleanly on logout.
 *
 * @function logout
 * @route POST /api/v1/auth/logout
 * @access Public
 * @param {import('express').Request} _req - Express request (unused).
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<import('express').Response>} HTTP 200 JSON confirmation.
 */
export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookies(res);

  return res.status(HTTP_STATUS.OK).json({
    success: true,
    message: 'Logged out successfully.',
  });
});

/**
 * Rotates both JWT access and refresh HttpOnly cookies exclusively using `req.cookies.refreshToken`.
 *
 * @function refreshToken
 * @route POST /api/v1/auth/refresh
 * @access Public (HttpOnly refreshToken cookie required)
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<import('express').Response>} HTTP 200 JSON response containing flat `user`.
 * @throws {UnauthenticatedError} When refresh cookie is missing, expired, invalid, or user removed.
 */
export const refreshToken = asyncHandler(async (req, res) => {
  const cookieToken = req.cookies?.refreshToken;
  const { userId, user } = await refreshUserSession(cookieToken);

  const newAccessToken = generateAccessToken(userId);
  const newRefreshToken = generateRefreshToken(userId);
  setAuthCookies(res, newAccessToken, newRefreshToken);

  return res.status(HTTP_STATUS.OK).json({
    success: true,
    message: 'Session refreshed successfully.',
    user,
  });
});

/**
 * Initiates Google SSO flow via JSON authorization URL (`?json=true`) or HTTP 302 redirect.
 *
 * @function googleSso
 * @route GET /api/v1/auth/google/sso
 * @access Public
 * @param {import('express').Request} req - Validated Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<import('express').Response|void>} JSON payload with `authUrl` or HTTP 302 redirect.
 * @throws {ServiceUnavailableError} When Google SSO credentials are unset on server.
 */
export const googleSso = asyncHandler(async (req, res) => {
  const { json, returnUrl } = req.validated.query;
  const authUrl = initiateGoogleSso({ returnUrl });

  if (json === 'true') {
    return res.status(HTTP_STATUS.OK).json({
      success: true,
      authUrl,
    });
  }

  return res.redirect(authUrl);
});

/**
 * Handles Google SSO OAuth callback, sets HttpOnly cookies on verified email success, and redirects to client.
 *
 * @function googleSsoCallback
 * @route GET /api/v1/auth/google/sso/callback
 * @access Public (Secured by signed JWT state token)
 * @param {import('express').Request} req - Validated Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} HTTP 302 redirect to dashboard or login error query target.
 */
export const googleSsoCallback = asyncHandler(async (req, res) => {
  const result = await completeGoogleSsoCallback(req.validated.query);

  if (result.ok && result.userId) {
    const accessToken = generateAccessToken(result.userId);
    const nextRefreshToken = generateRefreshToken(result.userId);
    setAuthCookies(res, accessToken, nextRefreshToken);
  }

  return res.redirect(result.redirectUrl);
});

export default {
  register,
  login,
  logout,
  refreshToken,
  googleSso,
  googleSsoCallback,
};
