/**
 * @module controllers/userController
 * @description User domain controllers reading exclusively from `req.user._id` and `req.validated` (Protocols 21, 60)
 * and returning flat Protocol 78 JSON responses.
 */

import asyncHandler from 'express-async-handler';
import { HTTP_STATUS } from '../utils/constants.js';
import { clearAuthCookies } from '../utils/token.js';
import {
  createAvatarUploadSignature,
  deleteUserAccount,
  getUserAgentConfig,
  getUserProfile,
  removeUserAvatar,
  updateUserAgentConfig,
  updateUserAvatar,
  updateUserDirectives,
  updateUserPassword,
  updateUserProfile,
} from '../services/userService.js';

/**
 * Retrieves the authenticated user's profile.
 *
 * @function getProfile
 * @route GET /api/v1/users/profile
 * @access Private
 * @param {import('express').Request} req - Authenticated Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<import('express').Response>} HTTP 200 JSON response containing flat `user`.
 * @throws {NotFoundError} When user does not exist.
 */
export const getProfile = asyncHandler(async (req, res) => {
  const user = await getUserProfile(req.user._id);

  return res.status(HTTP_STATUS.OK).json({
    success: true,
    message: 'Profile retrieved successfully.',
    user,
  });
});

/**
 * Updates allowed profile metadata fields for the authenticated user.
 *
 * @function updateProfile
 * @route PATCH /api/v1/users/profile
 * @access Private
 * @param {import('express').Request} req - Validated Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<import('express').Response>} HTTP 200 JSON response containing updated `user`.
 * @throws {NotFoundError|ConflictError} When user does not exist or updated email collides.
 */
export const updateProfile = asyncHandler(async (req, res) => {
  const user = await updateUserProfile(req.user._id, req.validated.body);

  return res.status(HTTP_STATUS.OK).json({
    success: true,
    message: 'Profile updated successfully.',
    user,
  });
});

/**
 * Issues signed Option A Cloudinary parameters for direct browser avatar upload.
 * Fails closed with 403 CLOUDINARY_NOT_CONFIGURED when user Cloudinary is disconnected/disabled (Protocol 72).
 *
 * @function createAvatarSignature
 * @route POST /api/v1/users/avatar/signature
 * @access Private
 * @param {import('express').Request} req - Validated Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<import('express').Response>} HTTP 200 JSON response containing signed upload fields.
 * @throws {NotFoundError|ForbiddenError} When user is missing or Cloudinary BYOK is inactive.
 */
export const createAvatarSignature = asyncHandler(async (req, res) => {
  const uploadParams = await createAvatarUploadSignature(req.user._id, req.validated.body);

  return res.status(HTTP_STATUS.OK).json({
    success: true,
    message: 'Upload signature generated.',
    ...uploadParams,
  });
});

/**
 * Verifies and saves a direct-to-Cloudinary uploaded avatar URL and public ID.
 *
 * @function updateAvatar
 * @route PATCH /api/v1/users/avatar
 * @access Private
 * @param {import('express').Request} req - Validated Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<import('express').Response>} HTTP 200 JSON response containing updated `user`.
 * @throws {NotFoundError|ForbiddenError|BadRequestError} When user is missing, Cloudinary BYOK inactive, or URL invalid.
 */
export const updateAvatar = asyncHandler(async (req, res) => {
  const user = await updateUserAvatar(req.user._id, req.validated.body);

  return res.status(HTTP_STATUS.OK).json({
    success: true,
    message: 'Avatar updated successfully.',
    user,
  });
});

/**
 * Removes the authenticated user's persisted avatar reference and cleans up Cloudinary best-effort.
 *
 * @function removeAvatar
 * @route DELETE /api/v1/users/avatar
 * @access Private
 * @param {import('express').Request} req - Authenticated Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<import('express').Response>} HTTP 200 JSON response containing updated `user`.
 * @throws {NotFoundError} When user does not exist.
 */
export const removeAvatar = asyncHandler(async (req, res) => {
  const user = await removeUserAvatar(req.user._id);

  return res.status(HTTP_STATUS.OK).json({
    success: true,
    message: 'Avatar removed successfully.',
    user,
  });
});

/**
 * Sets or updates the authenticated user's account password.
 *
 * @function updatePassword
 * @route PATCH /api/v1/users/password
 * @access Private
 * @param {import('express').Request} req - Validated Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<import('express').Response>} HTTP 200 JSON response containing updated `user`.
 * @throws {NotFoundError|BadRequestError|UnauthenticatedError} When user is missing, current password missing, or invalid.
 */
export const updatePassword = asyncHandler(async (req, res) => {
  const user = await updateUserPassword(req.user._id, req.validated.body);

  return res.status(HTTP_STATUS.OK).json({
    success: true,
    message: 'Password updated successfully.',
    user,
  });
});

/**
 * Retrieves the authenticated user's agent config, TTS preferences, templates, BYOK flags, and directives.
 *
 * @function getAgentConfig
 * @route GET /api/v1/users/agent-config
 * @access Private
 * @param {import('express').Request} req - Authenticated Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<import('express').Response>} HTTP 200 flat agent configuration snapshot.
 * @throws {NotFoundError} When user does not exist.
 */
export const getAgentConfig = asyncHandler(async (req, res) => {
  const config = await getUserAgentConfig(req.user._id);

  return res.status(HTTP_STATUS.OK).json({
    success: true,
    ...config,
  });
});

/**
 * Updates AI model/provider defaults, TTS, report templates, and consolidated BYOK keys (Protocol 70).
 *
 * @function updateAgentConfig
 * @route PATCH /api/v1/users/agent-config
 * @access Private
 * @param {import('express').Request} req - Validated Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<import('express').Response>} HTTP 200 flat updated configuration slices + `user`.
 * @throws {NotFoundError|ValidationError} When user is missing or bounds mismatch active provider.
 */
export const updateAgentConfig = asyncHandler(async (req, res) => {
  const result = await updateUserAgentConfig(req.user._id, req.validated.body);

  return res.status(HTTP_STATUS.OK).json({
    success: true,
    message: 'Agent configuration updated successfully.',
    ...result,
  });
});

/**
 * Updates canonical user directives (`negativeVocabulary`, `phraseMappings`, `userInstructions`) (Protocol 37).
 *
 * @function updateDirectives
 * @route PATCH /api/v1/users/directives
 * @access Private
 * @param {import('express').Request} req - Validated Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<import('express').Response>} HTTP 200 flat `directives` and `user`.
 * @throws {NotFoundError} When user does not exist.
 */
export const updateDirectives = asyncHandler(async (req, res) => {
  const result = await updateUserDirectives(req.user._id, req.validated.body);

  return res.status(HTTP_STATUS.OK).json({
    success: true,
    message: 'User directives updated successfully.',
    ...result,
  });
});

/**
 * Executes permanent Three-Tier account deletion: storage + DB purge (Tier 1), cookie purge (Tier 2) (Protocol 42).
 *
 * @function deleteAccount
 * @route DELETE /api/v1/users/account
 * @access Private
 * @param {import('express').Request} req - Validated Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<import('express').Response>} HTTP 200 JSON deletion confirmation.
 * @throws {NotFoundError|BadRequestError|UnauthenticatedError} When user is missing, password missing, or password incorrect.
 */
export const deleteAccount = asyncHandler(async (req, res) => {
  await deleteUserAccount(req.user._id, req.validated.body);
  clearAuthCookies(res);

  return res.status(HTTP_STATUS.OK).json({
    success: true,
    message: 'Account permanently deleted.',
  });
});

export default {
  getProfile,
  updateProfile,
  createAvatarSignature,
  updateAvatar,
  removeAvatar,
  updatePassword,
  getAgentConfig,
  updateAgentConfig,
  updateDirectives,
  deleteAccount,
};
