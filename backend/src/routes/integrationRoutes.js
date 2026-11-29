/**
 * @module routes/integrationRoutes
 * @description Canonical symmetrical connector lifecycle routes mounted under `/api/v1/users/integrations`
 * across `cloudinary`, `google-drive`, and `telegram` (Protocols 21, 60, 66, 71, 77).
 */

import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validate.js';
import {
  statusOrDisconnectIntegrationSchema,
  verifyIntegrationSchema,
  connectIntegrationSchema,
  toggleIntegrationSchema,
  googleDriveConnectQuerySchema,
  googleDriveCallbackQuerySchema,
} from '../validations/integrationValidation.js';
import {
  getIntegrationStatus,
  verifyIntegration,
  connectIntegration,
  toggleIntegration,
  disconnectIntegration,
  initiateGoogleDriveConnect,
  handleGoogleDriveCallback,
} from '../controllers/integrationController.js';

/** @type {import('express').Router} */
const router = express.Router();

/**
 * @route GET /api/v1/users/integrations/google-drive/callback
 * @access Public (Secured by signed JWT state token)
 * @middleware validateRequest(googleDriveCallbackQuerySchema)
 * @controller handleGoogleDriveCallback
 * @governs Protocols 60, 66, 77
 */
router.get('/google-drive/callback', validateRequest(googleDriveCallbackQuerySchema), handleGoogleDriveCallback);

/**
 * @route GET /api/v1/users/integrations/google-drive/connect
 * @access Private
 * @middleware protect, validateRequest(googleDriveConnectQuerySchema)
 * @controller initiateGoogleDriveConnect
 * @governs Protocols 21, 60, 66, 77, 78
 */
router.get(
  '/google-drive/connect',
  protect,
  validateRequest(googleDriveConnectQuerySchema),
  initiateGoogleDriveConnect
);

// Enforce authenticated single-user isolation across all uniform connector endpoints (Protocol 21)
router.use(protect);

/**
 * @route GET /api/v1/users/integrations/:service/status
 * @access Private
 * @middleware protect, validateRequest(statusOrDisconnectIntegrationSchema)
 * @controller getIntegrationStatus
 * @governs Protocols 21, 60, 66, 78
 */
router.get('/:service/status', validateRequest(statusOrDisconnectIntegrationSchema), getIntegrationStatus);

/**
 * @route POST /api/v1/users/integrations/:service/verify
 * @access Private
 * @middleware protect, validateRequest(verifyIntegrationSchema)
 * @controller verifyIntegration
 * @governs Protocols 21, 60, 66, 78
 */
router.post('/:service/verify', validateRequest(verifyIntegrationSchema), verifyIntegration);

/**
 * @route PATCH /api/v1/users/integrations/:service/connect
 * @access Private
 * @middleware protect, validateRequest(connectIntegrationSchema)
 * @controller connectIntegration
 * @governs Protocols 21, 22, 60, 66, 78
 */
router.patch('/:service/connect', validateRequest(connectIntegrationSchema), connectIntegration);

/**
 * @route PATCH /api/v1/users/integrations/:service/toggle
 * @access Private
 * @middleware protect, validateRequest(toggleIntegrationSchema)
 * @controller toggleIntegration
 * @governs Protocols 21, 60, 66, 78
 */
router.patch('/:service/toggle', validateRequest(toggleIntegrationSchema), toggleIntegration);

/**
 * @route POST /api/v1/users/integrations/:service/disconnect
 * @access Private
 * @middleware protect, validateRequest(statusOrDisconnectIntegrationSchema)
 * @controller disconnectIntegration
 * @governs Protocols 21, 60, 66, 78
 */
router.post('/:service/disconnect', validateRequest(statusOrDisconnectIntegrationSchema), disconnectIntegration);

export default router;
