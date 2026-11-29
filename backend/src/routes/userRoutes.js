/**
 * @module routes/userRoutes
 * @description Protected User account, profile, Option A avatar upload, password, unified BYOK agent config,
 * canonical directives, and Three-Tier account deletion routes mounted under `/api/v1/users` (Protocols 21, 37, 42, 43, 70, 71, 72).
 */

import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validate.js';
import {
  updateProfileSchema,
  avatarSignatureSchema,
  updateAvatarSchema,
  updatePasswordSchema,
  updateAgentConfigSchema,
  updateDirectivesSchema,
  deleteAccountSchema,
} from '../validations/userValidation.js';
import {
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
} from '../controllers/userController.js';

/** @type {import('express').Router} */
const router = express.Router();

// Enforce authenticated single-user isolation across all User routes (Protocol 21)
router.use(protect);

/**
 * @route GET /api/v1/users/profile
 * @access Private
 * @middleware protect
 * @controller getProfile
 * @governs Protocols 21, 61, 78
 */
router.get('/profile', getProfile);

/**
 * @route PATCH /api/v1/users/profile
 * @access Private
 * @middleware protect, validateRequest(updateProfileSchema)
 * @controller updateProfile
 * @governs Protocols 21, 60, 78
 */
router.patch('/profile', validateRequest(updateProfileSchema), updateProfile);

/**
 * @route POST /api/v1/users/avatar/signature
 * @access Private (Requires active BYOK Cloudinary; 403 CLOUDINARY_NOT_CONFIGURED otherwise)
 * @middleware protect, validateRequest(avatarSignatureSchema)
 * @controller createAvatarSignature
 * @governs Protocols 43, 60, 72, 78
 */
router.post('/avatar/signature', validateRequest(avatarSignatureSchema), createAvatarSignature);

/**
 * @route PATCH /api/v1/users/avatar
 * @access Private (Requires active BYOK Cloudinary and matching res.cloudinary.com/<cloudName> URL)
 * @middleware protect, validateRequest(updateAvatarSchema)
 * @controller updateAvatar
 * @governs Protocols 43, 60, 72, 78
 */
router.patch('/avatar', validateRequest(updateAvatarSchema), updateAvatar);

/**
 * @route DELETE /api/v1/users/avatar
 * @access Private
 * @middleware protect
 * @controller removeAvatar
 * @governs Protocols 21, 43, 78
 */
router.delete('/avatar', removeAvatar);

/**
 * @route PATCH /api/v1/users/password
 * @access Private
 * @middleware protect, validateRequest(updatePasswordSchema)
 * @controller updatePassword
 * @governs Protocols 21, 60, 78
 */
router.patch('/password', validateRequest(updatePasswordSchema), updatePassword);

/**
 * @route GET /api/v1/users/agent-config
 * @access Private
 * @middleware protect
 * @controller getAgentConfig
 * @governs Protocols 21, 22, 69, 78
 */
router.get('/agent-config', getAgentConfig);

/**
 * @route PATCH /api/v1/users/agent-config
 * @access Private (Consolidated BYOK credential management; legacy /api-keys permanently purged)
 * @middleware protect, validateRequest(updateAgentConfigSchema)
 * @controller updateAgentConfig
 * @governs Protocols 22, 28, 60, 63, 69, 70, 76, 78
 */
router.patch('/agent-config', validateRequest(updateAgentConfigSchema), updateAgentConfig);

/**
 * @route PATCH /api/v1/users/directives
 * @access Private
 * @middleware protect, validateRequest(updateDirectivesSchema)
 * @controller updateDirectives
 * @governs Protocols 21, 37, 60, 65, 78
 */
router.patch('/directives', validateRequest(updateDirectivesSchema), updateDirectives);

/**
 * @route DELETE /api/v1/users/account
 * @access Private
 * @middleware protect, validateRequest(deleteAccountSchema)
 * @controller deleteAccount
 * @governs Protocols 21, 42, 60, 61, 78
 */
router.delete('/account', validateRequest(deleteAccountSchema), deleteAccount);

export default router;
