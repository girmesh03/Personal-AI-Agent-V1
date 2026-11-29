/**
 * @module routes/authRoutes
 * @description Authentication and Google SSO API routes mounted under `/api/v1/auth`
 * (Protocols 17, 32, 60, 61, 71).
 */

import express from 'express';
import rateLimit from 'express-rate-limit';
import { validateRequest } from '../middleware/validate.js';
import {
  registerSchema,
  loginSchema,
  googleSsoInitSchema,
  googleSsoCallbackSchema,
} from '../validations/authValidation.js';
import {
  register,
  login,
  logout,
  refreshToken,
  googleSso,
  googleSsoCallback,
} from '../controllers/authController.js';
import { AUTH_RATE_LIMIT, HTTP_STATUS } from '../utils/constants.js';

/**
 * Shared rate-limiter handler returning standardized Protocol 78 429 error payloads.
 *
 * @function createAuthLimiter
 * @param {number} windowMs - Window length in milliseconds.
 * @param {number} limit - Max permitted requests per window.
 * @returns {import('express-rate-limit').RateLimitRequestHandler}
 */
const createAuthLimiter = (windowMs, limit) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) =>
      res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({
        success: false,
        message: 'Too many authentication requests. Please wait a moment and try again.',
        errorCode: 'TOO_MANY_REQUESTS',
        errors: null,
      }),
  });

const authRateLimiter = createAuthLimiter(AUTH_RATE_LIMIT.WINDOW_MS, AUTH_RATE_LIMIT.MAX_REQUESTS);
const ssoRateLimiter = createAuthLimiter(AUTH_RATE_LIMIT.SSO_WINDOW_MS, AUTH_RATE_LIMIT.SSO_MAX_REQUESTS);

/** @type {import('express').Router} */
const router = express.Router();

/**
 * @route POST /api/v1/auth/register
 * @access Public
 * @middleware authRateLimiter, validateRequest(registerSchema)
 * @controller register
 * @governs Protocols 32, 38, 39, 60, 78
 */
router.post('/register', authRateLimiter, validateRequest(registerSchema), register);

/**
 * @route POST /api/v1/auth/login
 * @access Public
 * @middleware authRateLimiter, validateRequest(loginSchema)
 * @controller login
 * @governs Protocols 17, 60, 61, 78
 */
router.post('/login', authRateLimiter, validateRequest(loginSchema), login);

/**
 * @route POST /api/v1/auth/refresh
 * @access Public (HttpOnly refreshToken cookie required)
 * @middleware authRateLimiter
 * @controller refreshToken
 * @governs Protocols 17, 61, 78
 */
router.post('/refresh', authRateLimiter, refreshToken);

/**
 * @route POST /api/v1/auth/logout
 * @access Public
 * @middleware none
 * @controller logout
 * @governs Protocols 61, 78
 */
router.post('/logout', logout);

/**
 * @route GET /api/v1/auth/google/sso
 * @access Public
 * @middleware ssoRateLimiter, validateRequest(googleSsoInitSchema)
 * @controller googleSso
 * @governs Protocols 60, 77, 78
 */
router.get('/google/sso', ssoRateLimiter, validateRequest(googleSsoInitSchema), googleSso);

/**
 * @route GET /api/v1/auth/google/sso/callback
 * @access Public
 * @middleware ssoRateLimiter, validateRequest(googleSsoCallbackSchema)
 * @controller googleSsoCallback
 * @governs Protocols 60, 61, 77
 */
router.get('/google/sso/callback', ssoRateLimiter, validateRequest(googleSsoCallbackSchema), googleSsoCallback);

export default router;
