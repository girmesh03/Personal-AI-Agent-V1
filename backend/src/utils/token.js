/**
 * @module utils/token
 * @description Dual JWT token management engine and secure HTTP cookie utilities (Protocol 17).
 * Derives lifespans dynamically from environment configuration.
 */

import jwt from 'jsonwebtoken';
import { env, parseDurationToMs } from '../config/env.js';
import { UnauthenticatedError } from '../errors/CustomError.js';

/**
 * JWT token lifespan configuration derived from validated environment variables.
 * @constant
 * @type {Readonly<{ ACCESS: string, REFRESH: string }>}
 */
const JWT_EXPIRY = Object.freeze({
  ACCESS: env.JWT_ACCESS_EXPIRES_IN,
  REFRESH: env.JWT_REFRESH_EXPIRES_IN,
});

/**
 * HTTP cookie maximum age in milliseconds derived dynamically from validated environment variables.
 * @constant
 * @type {Readonly<{ ACCESS: number, REFRESH: number }>}
 */
const COOKIE_MAX_AGE = Object.freeze({
  ACCESS: parseDurationToMs(env.JWT_ACCESS_EXPIRES_IN, 15 * 60 * 1000),
  REFRESH: parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN, 7 * 24 * 60 * 60 * 1000),
});

/**
 * Generates a signed short-lived JWT access token for user authentication.
 *
 * @function generateAccessToken
 * @param {string|import('mongoose').Types.ObjectId} userId - Unique identifier of the authenticated user.
 * @returns {string} Signed JWT access token.
 */
export const generateAccessToken = (userId) => {
  return jwt.sign({ id: String(userId) }, env.JWT_ACCESS_SECRET, {
    expiresIn: JWT_EXPIRY.ACCESS,
  });
};

/**
 * Generates a signed long-lived JWT refresh token.
 *
 * @function generateRefreshToken
 * @param {string|import('mongoose').Types.ObjectId} userId - Unique identifier of the authenticated user.
 * @returns {string} Signed JWT refresh token.
 */
export const generateRefreshToken = (userId) => {
  return jwt.sign({ id: String(userId) }, env.JWT_REFRESH_SECRET, {
    expiresIn: JWT_EXPIRY.REFRESH,
  });
};

/**
 * Verifies and decodes a JWT access token.
 *
 * @function verifyAccessToken
 * @param {string} token - Raw JWT access token string.
 * @returns {import('jsonwebtoken').JwtPayload} Decoded token payload containing user id.
 * @throws {UnauthenticatedError} If token is expired, corrupted, or signature is invalid.
 */
export const verifyAccessToken = (token) => {
  try {
    return jwt.verify(token, env.JWT_ACCESS_SECRET);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new UnauthenticatedError('Session has expired. Please log in again.', 'TOKEN_EXPIRED');
    }
    throw new UnauthenticatedError('Invalid authentication session. Please log in again.', 'INVALID_TOKEN');
  }
};

/**
 * Verifies and decodes a JWT refresh token.
 *
 * @function verifyRefreshToken
 * @param {string} token - Raw JWT refresh token string.
 * @returns {import('jsonwebtoken').JwtPayload} Decoded token payload containing user id.
 * @throws {UnauthenticatedError} If token is expired, corrupted, or signature is invalid.
 */
export const verifyRefreshToken = (token) => {
  try {
    return jwt.verify(token, env.JWT_REFRESH_SECRET);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new UnauthenticatedError('Refresh session has expired. Please log in again.', 'TOKEN_EXPIRED');
    }
    throw new UnauthenticatedError('Invalid refresh session. Please log in again.', 'INVALID_REFRESH_TOKEN');
  }
};

/**
 * Generates a short-lived signed JWT OAuth CSRF state token.
 *
 * @function signOAuthStateToken
 * @param {Record<string, unknown>} payload - State claims (must include flow identifier).
 * @param {string} [expiresIn='15m'] - Token expiry window.
 * @returns {string} Signed OAuth state JWT.
 */
export const signOAuthStateToken = (payload, expiresIn = '15m') => {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, { expiresIn });
};

/**
 * Verifies an OAuth callback state JWT and validates its expected flow discriminator.
 *
 * @function verifyOAuthStateToken
 * @param {string} stateToken - Signed OAuth state parameter received from callback query.
 * @param {'sso' | 'drive'} expectedFlow - Expected OAuth flow identifier.
 * @returns {import('jsonwebtoken').JwtPayload | null} Verified state claims or null if invalid.
 */
export const verifyOAuthStateToken = (stateToken, expectedFlow) => {
  if (!stateToken || typeof stateToken !== 'string') {
    return null;
  }
  try {
    const decoded = jwt.verify(stateToken, env.JWT_ACCESS_SECRET);
    if (!decoded || typeof decoded !== 'object' || decoded.flow !== expectedFlow) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
};

/**
 * Standard cookie configuration options for access token (Protocols 17, 61).
 * @constant
 * @type {Readonly<import('express').CookieOptions>}
 */
export const ACCESS_COOKIE_OPTIONS = Object.freeze({
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: COOKIE_MAX_AGE.ACCESS,
  path: '/',
});

/**
 * Standard cookie configuration options for refresh token (Protocols 17, 61).
 * @constant
 * @type {Readonly<import('express').CookieOptions>}
 */
export const REFRESH_COOKIE_OPTIONS = Object.freeze({
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: COOKIE_MAX_AGE.REFRESH,
  path: '/',
});

/**
 * Attaches the access token to the HTTP response as a secure, httpOnly cookie.
 *
 * @function setAccessTokenCookie
 * @param {import('express').Response} res - Express response object.
 * @param {string} accessToken - Signed JWT access token.
 * @returns {void}
 */
export const setAccessTokenCookie = (res, accessToken) => {
  res.cookie('accessToken', accessToken, ACCESS_COOKIE_OPTIONS);
};

/**
 * Clears the access token cookie from the client across root and API paths.
 *
 * @function clearAccessTokenCookie
 * @param {import('express').Response} res - Express response object.
 * @returns {void}
 */
export const clearAccessTokenCookie = (res) => {
  const clearOptions = { ...ACCESS_COOKIE_OPTIONS };
  delete clearOptions.maxAge;
  res.clearCookie('accessToken', { ...clearOptions, path: '/' });
  res.clearCookie('accessToken', { ...clearOptions, path: '/api/v1' });
  res.clearCookie('accessToken', { ...clearOptions, path: '/api/v1/auth' });
};

/**
 * Attaches the refresh token to the HTTP response as a secure, httpOnly cookie.
 *
 * @function setRefreshTokenCookie
 * @param {import('express').Response} res - Express response object.
 * @param {string} refreshToken - Signed JWT refresh token.
 * @returns {void}
 */
export const setRefreshTokenCookie = (res, refreshToken) => {
  res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);
};

/**
 * Clears the refresh token cookie defensively from the client upon logout or invalidation.
 *
 * @function clearRefreshTokenCookie
 * @param {import('express').Response} res - Express response object.
 * @returns {void}
 */
export const clearRefreshTokenCookie = (res) => {
  const clearOptions = { ...REFRESH_COOKIE_OPTIONS };
  delete clearOptions.maxAge;
  res.clearCookie('refreshToken', { ...clearOptions, path: '/' });
  res.clearCookie('refreshToken', { ...clearOptions, path: '/api/v1' });
  res.clearCookie('refreshToken', { ...clearOptions, path: '/api/v1/auth' });
  res.clearCookie('refreshToken', { ...clearOptions, path: '/api/v1/auth/refresh' });
};

/**
 * Attaches both access and refresh tokens to the HTTP response as secure cookies.
 *
 * @function setAuthCookies
 * @param {import('express').Response} res - Express response object.
 * @param {string} accessToken - Signed JWT access token.
 * @param {string} refreshToken - Signed JWT refresh token.
 * @returns {void}
 */
export const setAuthCookies = (res, accessToken, refreshToken) => {
  setAccessTokenCookie(res, accessToken);
  setRefreshTokenCookie(res, refreshToken);
};

/**
 * Clears both access and refresh cookies on logout or account deletion (Protocols 42, 61).
 *
 * @function clearAuthCookies
 * @param {import('express').Response} res - Express response object.
 * @returns {void}
 */
export const clearAuthCookies = (res) => {
  clearAccessTokenCookie(res);
  clearRefreshTokenCookie(res);
};

export default {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  signOAuthStateToken,
  verifyOAuthStateToken,
  ACCESS_COOKIE_OPTIONS,
  REFRESH_COOKIE_OPTIONS,
  setAccessTokenCookie,
  clearAccessTokenCookie,
  setRefreshTokenCookie,
  clearRefreshTokenCookie,
  setAuthCookies,
  clearAuthCookies,
};
