/**
 * @module controllers/integrationController
 * @description Unified parameter-driven controllers handling symmetrical `/users/integrations/:service/*`
 * operations across Cloudinary, Google Drive, and Telegram connectors (Protocols 60, 66, 78).
 */

import asyncHandler from 'express-async-handler';
import { BadRequestError } from '../errors/CustomError.js';
import { HTTP_STATUS, INTEGRATION_SERVICES } from '../utils/constants.js';
import {
  connectCloudinary,
  disconnectCloudinary,
  getCloudinaryStatus,
  toggleCloudinaryIntegration,
  verifyCloudinaryCredentials,
} from '../services/storageService.js';
import {
  buildDriveAuthUrl,
  disconnectDriveIntegration,
  getDriveStatus,
  handleDriveCallback,
  toggleDriveIntegration,
  verifyDriveConnection,
} from '../services/googleDriveService.js';
import {
  connectTelegram,
  disconnectTelegram,
  getTelegramStatus,
  toggleTelegramIntegration,
  verifyBotToken,
} from '../services/telegramService.js';

/**
 * Throws explicit BadRequestError for unexpected connector identifiers (defense in depth behind Zod).
 *
 * @function throwUnsupportedService
 * @param {string} service - Parameter service string.
 * @returns {never}
 * @throws {BadRequestError} Always throws explicit unsupported service error.
 */
const throwUnsupportedService = (service) => {
  throw new BadRequestError(
    `Unsupported integration service: ${String(service || 'unknown')}.`,
    'UNSUPPORTED_INTEGRATION_SERVICE'
  );
};

/**
 * Retrieves sanitized status for `:service` (`cloudinary` | `google-drive` | `telegram`).
 *
 * @function getIntegrationStatus
 * @route GET /api/v1/users/integrations/:service/status
 * @access Private
 * @param {import('express').Request} req - Validated Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<import('express').Response>} HTTP 200 JSON payload containing `service` and `integration`.
 * @throws {BadRequestError|NotFoundError} When service is invalid or user does not exist.
 */
export const getIntegrationStatus = asyncHandler(async (req, res) => {
  const { service } = req.validated.params;
  let integration;

  switch (service) {
    case INTEGRATION_SERVICES.CLOUDINARY:
      integration = await getCloudinaryStatus(req.user._id);
      break;
    case INTEGRATION_SERVICES.GOOGLE_DRIVE:
      integration = await getDriveStatus(req.user._id);
      break;
    case INTEGRATION_SERVICES.TELEGRAM:
      integration = await getTelegramStatus(req.user._id);
      break;
    default:
      throwUnsupportedService(service);
  }

  return res.status(HTTP_STATUS.OK).json({
    success: true,
    service,
    integration,
  });
});

/**
 * Runs live pre-flight verification for `:service` (`telegram` token, `cloudinary` ping, or `google-drive` connection check).
 *
 * @function verifyIntegration
 * @route POST /api/v1/users/integrations/:service/verify
 * @access Private
 * @param {import('express').Request} req - Validated Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<import('express').Response>} HTTP 200 JSON payload containing verification `details`.
 * @throws {BadRequestError|UnauthenticatedError|NotFoundError} When connector verification fails or service is invalid.
 */
export const verifyIntegration = asyncHandler(async (req, res) => {
  const { service } = req.validated.params;
  const payload = req.validated.body;
  let details;

  switch (service) {
    case INTEGRATION_SERVICES.CLOUDINARY:
      details = await verifyCloudinaryCredentials(payload);
      break;
    case INTEGRATION_SERVICES.GOOGLE_DRIVE:
      details = await verifyDriveConnection(req.user._id);
      break;
    case INTEGRATION_SERVICES.TELEGRAM:
      details = await verifyBotToken(payload.botToken);
      break;
    default:
      throwUnsupportedService(service);
  }

  return res.status(HTTP_STATUS.OK).json({
    success: true,
    message: 'Verification succeeded.',
    service,
    valid: true,
    details,
  });
});

/**
 * Connects or updates credentials for non-OAuth connectors (`cloudinary` | `telegram`).
 *
 * @function connectIntegration
 * @route PATCH /api/v1/users/integrations/:service/connect
 * @access Private
 * @param {import('express').Request} req - Validated Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<import('express').Response>} HTTP 200 JSON payload containing `integration` and updated `user`.
 * @throws {BadRequestError|ValidationError|NotFoundError} When Google Drive OAuth endpoint is required, service invalid, or verification fails.
 */
export const connectIntegration = asyncHandler(async (req, res) => {
  const { service } = req.validated.params;
  const payload = req.validated.body;
  let result;

  switch (service) {
    case INTEGRATION_SERVICES.CLOUDINARY:
      result = await connectCloudinary(req.user._id, payload);
      break;
    case INTEGRATION_SERVICES.TELEGRAM:
      result = await connectTelegram(req.user._id, payload);
      break;
    default:
      if (service === INTEGRATION_SERVICES.GOOGLE_DRIVE) {
        throw new BadRequestError(
          'Google Drive uses OAuth initiation via GET /api/v1/users/integrations/google-drive/connect.',
          'GOOGLE_DRIVE_OAUTH_REQUIRED'
        );
      }
      throwUnsupportedService(service);
  }

  return res.status(HTTP_STATUS.OK).json({
    success: true,
    message: `${service} connected successfully.`,
    service,
    integration: result.integration,
    user: result.user,
  });
});

/**
 * Unified boolean toggle handler (`{ enabled }`) across all three connectors (Protocol 66).
 *
 * @function toggleIntegration
 * @route PATCH /api/v1/users/integrations/:service/toggle
 * @access Private
 * @param {import('express').Request} req - Validated Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<import('express').Response>} HTTP 200 JSON payload containing `enabled`, `integration`, and `user`.
 * @throws {BadRequestError|NotFoundError} When service is disconnected/invalid or user does not exist.
 */
export const toggleIntegration = asyncHandler(async (req, res) => {
  const { service } = req.validated.params;
  const { enabled } = req.validated.body;
  let result;

  switch (service) {
    case INTEGRATION_SERVICES.CLOUDINARY:
      result = await toggleCloudinaryIntegration(req.user._id, enabled);
      break;
    case INTEGRATION_SERVICES.GOOGLE_DRIVE:
      result = await toggleDriveIntegration(req.user._id, enabled);
      break;
    case INTEGRATION_SERVICES.TELEGRAM:
      result = await toggleTelegramIntegration(req.user._id, enabled);
      break;
    default:
      throwUnsupportedService(service);
  }

  return res.status(HTTP_STATUS.OK).json({
    success: true,
    message: `${service} status updated.`,
    service,
    enabled: result.enabled,
    integration: result.integration,
    user: result.user,
  });
});

/**
 * Disconnects `:service` and scrubs encrypted connector secrets at rest.
 *
 * @function disconnectIntegration
 * @route POST /api/v1/users/integrations/:service/disconnect
 * @access Private
 * @param {import('express').Request} req - Validated Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<import('express').Response>} HTTP 200 JSON payload containing cleared `integration` and `user`.
 * @throws {BadRequestError|NotFoundError} When service is invalid or user does not exist.
 */
export const disconnectIntegration = asyncHandler(async (req, res) => {
  const { service } = req.validated.params;
  let result;

  switch (service) {
    case INTEGRATION_SERVICES.CLOUDINARY:
      result = await disconnectCloudinary(req.user._id);
      break;
    case INTEGRATION_SERVICES.GOOGLE_DRIVE:
      result = await disconnectDriveIntegration(req.user._id);
      break;
    case INTEGRATION_SERVICES.TELEGRAM:
      result = await disconnectTelegram(req.user._id);
      break;
    default:
      throwUnsupportedService(service);
  }

  return res.status(HTTP_STATUS.OK).json({
    success: true,
    message: `${service} disconnected successfully.`,
    service,
    integration: result.integration,
    user: result.user,
  });
});

/**
 * Initiates Google Drive OAuth 2.0 flow returning JSON URL (`?json=true`) or HTTP 302 redirect.
 *
 * @function initiateGoogleDriveConnect
 * @route GET /api/v1/users/integrations/google-drive/connect
 * @access Private
 * @param {import('express').Request} req - Validated Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<import('express').Response|void>} JSON payload with `authUrl` or HTTP 302 redirect.
 * @throws {ServiceUnavailableError} When Google Drive OAuth credentials are unset.
 */
export const initiateGoogleDriveConnect = asyncHandler(async (req, res) => {
  const { json, returnUrl } = req.validated.query;
  const authUrl = buildDriveAuthUrl(req.user._id, returnUrl);

  if (json === 'true') {
    return res.status(HTTP_STATUS.OK).json({
      success: true,
      service: INTEGRATION_SERVICES.GOOGLE_DRIVE,
      authUrl,
    });
  }

  return res.redirect(authUrl);
});

/**
 * Processes Google Drive OAuth callback and redirects cleanly back to the client workspace.
 *
 * @function handleGoogleDriveCallback
 * @route GET /api/v1/users/integrations/google-drive/callback
 * @access Public (Secured by signed JWT state token)
 * @param {import('express').Request} req - Validated Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} HTTP 302 redirect back to client application.
 */
export const handleGoogleDriveCallback = asyncHandler(async (req, res) => {
  const { redirectUrl } = await handleDriveCallback(req.validated.query);
  return res.redirect(redirectUrl);
});

export default {
  getIntegrationStatus,
  verifyIntegration,
  connectIntegration,
  toggleIntegration,
  disconnectIntegration,
  initiateGoogleDriveConnect,
  handleGoogleDriveCallback,
};
