/**
 * @module middleware/authMiddleware
 * @description Authentication middleware verifying JWT access tokens strictly from HttpOnly cookies (Protocol 61)
 * and attaching the authenticated user to the request. Enforces single-user operational security (Protocol 21)
 * with a single canonical export (Protocol 35).
 */

import asyncHandler from 'express-async-handler';
import { verifyAccessToken } from '../utils/token.js';
import { User } from '../models/User.js';
import { UnauthenticatedError } from '../errors/CustomError.js';

/**
 * Protects downstream routes by verifying incoming JWT access tokens exclusively from HttpOnly cookies (Protocol 61).
 * Attaches the resolved User document (excluding password) to req.user.
 *
 * @function protect
 * @param {import('express').Request} req - Express request object.
 * @param {import('express').Response} _res - Express response object (unused).
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void>}
 * @throws {UnauthenticatedError} If cookie token is missing, malformed, expired, invalid, or user no longer exists.
 */
export const protect = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.accessToken;

  if (!token) {
    throw new UnauthenticatedError('Authentication required. Please log in.', 'NO_ACCESS_TOKEN');
  }

  // verifyAccessToken throws UnauthenticatedError on expired or invalid token
  const decoded = verifyAccessToken(token);

  const user = await User.findById(decoded.id).select('-password');
  if (!user) {
    throw new UnauthenticatedError('Account not found. Please log in again.', 'USER_NOT_FOUND');
  }

  req.user = user;
  next();
});

export default protect;
