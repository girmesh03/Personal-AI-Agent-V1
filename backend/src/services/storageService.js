/**
 * @module services/storageService
 * @description Cloud media storage service powered exclusively by per-user BYOK Cloudinary (Protocols 43, 66, 72).
 * Zero local disk storage and zero unauthenticated /uploads fallbacks. Uses native Node fetch, FormData, and node:crypto.
 */

import crypto from 'node:crypto';
import { User } from '../models/User.js';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../errors/CustomError.js';
import {
  AVATAR_CONSTANTS,
  CLOUDINARY_API_CONSTANTS,
  EXTERNAL_TIMEOUTS_MS,
} from '../utils/constants.js';
import { decryptSecret } from '../utils/crypto.js';
import { logger } from '../config/logger.js';

/**
 * Resolves and decrypts the user's BYOK Cloudinary credentials, failing closed with HTTP 403 if inactive (Protocol 72).
 *
 * @function resolveUserCloudinaryCreds
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @returns {Promise<{ cloudName: string, apiKey: string, apiSecret: string }>} Decrypted Cloudinary credentials.
 * @throws {NotFoundError|ForbiddenError} When user is missing or BYOK Cloudinary is not connected/enabled.
 */
export const resolveUserCloudinaryCreds = async (userId) => {
  const user = await User.findById(userId).select('+integrations.cloudinary.apiSecret');
  if (!user) {
    throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
  }

  const cloud = user.integrations?.cloudinary;
  const decryptedSecret = decryptSecret(cloud?.apiSecret);

  if (
    !cloud?.connected ||
    cloud.enabled === false ||
    !cloud.cloudName ||
    !cloud.apiKey ||
    !decryptedSecret
  ) {
    throw new ForbiddenError(
      'Cloudinary BYOK integration must be connected and enabled before uploading or managing cloud assets.',
      'CLOUDINARY_NOT_CONFIGURED'
    );
  }

  return {
    cloudName: cloud.cloudName,
    apiKey: cloud.apiKey,
    apiSecret: decryptedSecret,
  };
};

/**
 * Non-throwing credential resolution used during teardown cleanup (avatar removal or Three-Tier deletion).
 *
 * @function tryResolveUserCloudinaryCreds
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @returns {Promise<{ cloudName: string, apiKey: string, apiSecret: string } | null>} Decrypted credentials or null.
 */
export const tryResolveUserCloudinaryCreds = async (userId) => {
  try {
    const user = await User.findById(userId).select('+integrations.cloudinary.apiSecret');
    const cloud = user?.integrations?.cloudinary;
    const decryptedSecret = decryptSecret(cloud?.apiSecret);
    if (!cloud?.connected || !cloud.cloudName || !cloud.apiKey || !decryptedSecret) {
      return null;
    }
    return {
      cloudName: cloud.cloudName,
      apiKey: cloud.apiKey,
      apiSecret: decryptedSecret,
    };
  } catch {
    return null;
  }
};

/**
 * Computes a Cloudinary REST Upload/Admin API SHA-1 parameter signature.
 *
 * @function signCloudinaryParams
 * @param {Record<string, string|number|undefined|null>} params - Upload parameters excluding file/api_key/signature.
 * @param {string} apiSecret - Plaintext Cloudinary API secret.
 * @returns {string} Hexadecimal SHA-1 signature.
 */
export const signCloudinaryParams = (params, apiSecret) => {
  const excludedKeys = new Set(['file', 'api_key', 'signature', 'resource_type']);
  const serialized = Object.keys(params)
    .filter((key) => !excludedKeys.has(key) && params[key] !== undefined && params[key] !== null && params[key] !== '')
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');

  return crypto.createHash('sha1').update(`${serialized}${apiSecret}`).digest('hex');
};

/**
 * Generates short-lived Option A direct-to-Cloudinary upload parameters for client FormData uploads.
 *
 * @function generateSignedUploadParams
 * @param {{ cloudName: string, apiKey: string, apiSecret: string }} creds - Decrypted BYOK credentials.
 * @param {{ folder?: string }} [options={}] - Upload destination options.
 * @returns {{ signature: string, timestamp: number, apiKey: string, cloudName: string, folder: string }} Signed payload.
 */
export const generateSignedUploadParams = (creds, { folder = AVATAR_CONSTANTS.CLOUDINARY_FOLDER } = {}) => {
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryParams({ folder, timestamp }, creds.apiSecret);

  return {
    signature,
    timestamp,
    apiKey: creds.apiKey,
    cloudName: creds.cloudName,
    folder,
  };
};

/**
 * Validates that a client-submitted Option A Cloudinary asset URL belongs strictly to the user's cloud workspace.
 *
 * @function verifyCloudinaryAssetUrl
 * @param {string} avatarUrl - HTTPS secure_url returned by Cloudinary direct upload.
 * @param {string} avatarPublicId - Cloudinary public_id returned by Cloudinary direct upload.
 * @param {string} cloudName - Expected owning Cloudinary cloud name.
 * @returns {{ avatarUrl: string, avatarPublicId: string }} Validated identifiers.
 * @throws {BadRequestError} When URL host, protocol, cloud path, or public_id checks fail.
 */
export const verifyCloudinaryAssetUrl = (avatarUrl, avatarPublicId, cloudName) => {
  let parsedUrl;
  try {
    parsedUrl = new URL(avatarUrl);
  } catch {
    throw new BadRequestError('Invalid avatar URL format.', 'INVALID_AVATAR_URL');
  }

  const normalizedPublicId = avatarPublicId.replace(/^\/+|\/+$/g, '');
  if (!normalizedPublicId || normalizedPublicId.includes('..') || /\s/.test(normalizedPublicId)) {
    throw new BadRequestError('Invalid Cloudinary public ID.', 'INVALID_AVATAR_URL');
  }

  const expectedPrefix = `/${cloudName}/image/upload/`;
  if (
    parsedUrl.protocol !== 'https:' ||
    parsedUrl.hostname.toLowerCase() !== AVATAR_CONSTANTS.CLOUDINARY_HOST ||
    !parsedUrl.pathname.startsWith(expectedPrefix)
  ) {
    throw new BadRequestError(
      'Avatar URL must originate from your configured Cloudinary workspace.',
      'INVALID_AVATAR_URL'
    );
  }

  const escapedId = normalizedPublicId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const suffixMatcher = new RegExp(`/${escapedId}(?:\\.[a-z0-9]+)?$`, 'i');
  if (!suffixMatcher.test(parsedUrl.pathname)) {
    throw new BadRequestError(
      'Avatar URL path does not match the provided asset public ID.',
      'INVALID_AVATAR_URL'
    );
  }

  return { avatarUrl, avatarPublicId: normalizedPublicId };
};

/**
 * Verifies Cloudinary credentials by pinging the Cloudinary Admin API health endpoint.
 *
 * @function verifyCloudinaryCredentials
 * @param {{ cloudName: string, apiKey: string, apiSecret: string }} creds - Candidate Cloudinary credentials.
 * @returns {Promise<{ valid: true, cloudName: string, status: string }>} Verification result.
 * @throws {BadRequestError} If Cloudinary rejects credentials or times out.
 */
export const verifyCloudinaryCredentials = async ({ cloudName, apiKey, apiSecret }) => {
  const url = `${CLOUDINARY_API_CONSTANTS.API_BASE_URL}/${encodeURIComponent(cloudName)}/ping`;
  const authHeader = `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString('base64')}`;

  let response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: { Authorization: authHeader },
      signal: AbortSignal.timeout(EXTERNAL_TIMEOUTS_MS.CLOUDINARY),
    });
  } catch (err) {
    throw new BadRequestError(
      `Unable to reach Cloudinary API (${err.name === 'TimeoutError' ? 'timeout' : 'network error'}).`,
      'CLOUDINARY_UNREACHABLE'
    );
  }

  if (!response.ok) {
    throw new BadRequestError(
      'Cloudinary rejected the provided Cloud Name, API Key, or API Secret.',
      'CLOUDINARY_AUTH_FAILED'
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  return {
    valid: true,
    cloudName,
    status: data?.status || 'ok',
  };
};

/**
 * Returns sanitized Cloudinary BYOK connector status without exposing secrets.
 *
 * @function getCloudinaryStatus
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @returns {Promise<Record<string, unknown>>} Sanitized Cloudinary integration state.
 * @throws {NotFoundError} When user does not exist.
 */
export const getCloudinaryStatus = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
  }

  const cloud = user.integrations?.cloudinary || {};
  return {
    connected: Boolean(cloud.connected),
    enabled: cloud.enabled !== false,
    cloudName: cloud.cloudName || null,
    apiKey: cloud.apiKey || null,
    connectedAt: cloud.connectedAt || null,
  };
};

/**
 * Connects or updates BYOK Cloudinary credentials after live verification against Cloudinary Admin API.
 *
 * @function connectCloudinary
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @param {{ cloudName: string, apiKey: string, apiSecret?: string }} payload - Connector credentials.
 * @returns {Promise<{ integration: Record<string, unknown>, user: Record<string, unknown> }>} Updated state.
 * @throws {NotFoundError|ValidationError|BadRequestError} When user is missing, secret is absent on initial connect, or credentials fail ping check.
 */
export const connectCloudinary = async (userId, { cloudName, apiKey, apiSecret }) => {
  const user = await User.findById(userId).select('+integrations.cloudinary.apiSecret');
  if (!user) {
    throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
  }

  const existingSecret = decryptSecret(user.integrations?.cloudinary?.apiSecret);
  const effectiveSecret = apiSecret || (user.integrations?.cloudinary?.connected ? existingSecret : null);

  if (!effectiveSecret) {
    throw new ValidationError('Cloudinary API Secret is required to connect.', [
      { field: 'apiSecret', message: 'API Secret is required for initial connection.', code: 'custom' },
    ]);
  }

  await verifyCloudinaryCredentials({ cloudName, apiKey, apiSecret: effectiveSecret });

  user.integrations.cloudinary = {
    connected: true,
    enabled: true,
    cloudName,
    apiKey,
    apiSecret: effectiveSecret,
    connectedAt: new Date(),
  };

  await user.save();
  const safeUser = user.toJSON();

  return {
    integration: safeUser.integrations.cloudinary,
    user: safeUser,
  };
};

/**
 * Toggles BYOK Cloudinary activation state on an already connected account (Protocol 66).
 *
 * @function toggleCloudinaryIntegration
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @param {boolean} enabled - Requested activation state.
 * @returns {Promise<{ enabled: boolean, integration: Record<string, unknown>, user: Record<string, unknown> }>} Updated state.
 * @throws {NotFoundError|BadRequestError} When user does not exist or Cloudinary is not connected.
 */
export const toggleCloudinaryIntegration = async (userId, enabled) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
  }
  if (!user.integrations?.cloudinary?.connected) {
    throw new BadRequestError('Cloudinary integration is not connected.', 'INTEGRATION_NOT_CONNECTED');
  }

  user.integrations.cloudinary.enabled = Boolean(enabled);
  await user.save();
  const safeUser = user.toJSON();

  return {
    enabled: safeUser.integrations.cloudinary.enabled,
    integration: safeUser.integrations.cloudinary,
    user: safeUser,
  };
};

/**
 * Disconnects BYOK Cloudinary credentials and wipes encrypted API secret at rest.
 *
 * @function disconnectCloudinary
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @returns {Promise<{ integration: Record<string, unknown>, user: Record<string, unknown> }>} Cleared integration state.
 * @throws {NotFoundError} When user does not exist.
 */
export const disconnectCloudinary = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
  }

  user.integrations.cloudinary = {
    connected: false,
    enabled: true,
    cloudName: null,
    apiKey: null,
    apiSecret: null,
    connectedAt: null,
  };

  await user.save();
  const safeUser = user.toJSON();

  return {
    integration: safeUser.integrations.cloudinary,
    user: safeUser,
  };
};

/**
 * Uploads an in-memory binary Buffer directly to Cloudinary using signed REST parameters.
 *
 * @function uploadBuffer
 * @param {Buffer} buffer - Raw media bytes.
 * @param {{ folder?: string, resourceType?: 'image'|'video'|'raw', mimeType?: string, fileName?: string }} options - Upload destination and content options.
 * @param {{ cloudName: string, apiKey: string, apiSecret: string }} creds - Decrypted BYOK credentials.
 * @returns {Promise<Record<string, unknown>>} Cloudinary upload JSON payload.
 * @throws {BadRequestError} When Cloudinary rejects the upload payload.
 */
export const uploadBuffer = async (buffer, options, creds) => {
  const {
    folder = AVATAR_CONSTANTS.CLOUDINARY_FOLDER,
    resourceType = 'image',
    mimeType = 'application/octet-stream',
    fileName = 'asset.bin',
  } = options;

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryParams({ folder, timestamp }, creds.apiSecret);

  const formData = new FormData();
  formData.append('file', new Blob([buffer], { type: mimeType }), fileName);
  formData.append('api_key', creds.apiKey);
  formData.append('timestamp', String(timestamp));
  formData.append('folder', folder);
  formData.append('signature', signature);

  const response = await fetch(
    `${CLOUDINARY_API_CONSTANTS.API_BASE_URL}/${encodeURIComponent(creds.cloudName)}/${resourceType}/upload`,
    {
      method: 'POST',
      body: formData,
      signal: AbortSignal.timeout(EXTERNAL_TIMEOUTS_MS.CLOUDINARY),
    }
  );

  const data = await response.json();
  if (!response.ok) {
    throw new BadRequestError(data?.error?.message || 'Cloudinary upload failed.', 'CLOUDINARY_UPLOAD_FAILED');
  }
  return data;
};

/**
 * Deletes a single asset from Cloudinary cleanly without crashing DB mutations on missing/stale remote files.
 *
 * @function destroyFile
 * @param {string} publicId - Cloudinary asset public_id.
 * @param {'image'|'video'|'raw'} [resourceType='image'] - Cloudinary resource type.
 * @param {{ cloudName: string, apiKey: string, apiSecret: string } | null} creds - Decrypted BYOK credentials.
 * @returns {Promise<boolean>} True if deleted or already absent; false if external call skipped/errored.
 */
export const destroyFile = async (publicId, resourceType = 'image', creds = null) => {
  if (!publicId || !creds?.cloudName || !creds?.apiKey || !creds?.apiSecret) {
    return false;
  }

  try {
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signCloudinaryParams({ public_id: publicId, timestamp }, creds.apiSecret);

    const body = new URLSearchParams({
      public_id: publicId,
      api_key: creds.apiKey,
      timestamp: String(timestamp),
      signature,
    });

    const response = await fetch(
      `${CLOUDINARY_API_CONSTANTS.API_BASE_URL}/${encodeURIComponent(creds.cloudName)}/${resourceType}/destroy`,
      {
        method: 'POST',
        body,
        signal: AbortSignal.timeout(EXTERNAL_TIMEOUTS_MS.CLOUDINARY),
      }
    );

    return response.ok;
  } catch (err) {
    logger.warn(`[Cloudinary] Non-fatal cleanup error destroying ${publicId}: ${err.message}`);
    return false;
  }
};

/**
 * Batch-deletes multiple assets from Cloudinary cleanly using settled promises.
 *
 * @function batchDestroyFiles
 * @param {string[]} publicIds - List of Cloudinary asset public IDs.
 * @param {'image'|'video'|'raw'} [resourceType='image'] - Resource type.
 * @param {{ cloudName: string, apiKey: string, apiSecret: string } | null} creds - Decrypted BYOK credentials.
 * @returns {Promise<void>}
 */
export const batchDestroyFiles = async (publicIds, resourceType = 'image', creds = null) => {
  if (!Array.isArray(publicIds) || publicIds.length === 0 || !creds) {
    return;
  }
  await Promise.allSettled(
    publicIds.slice(0, CLOUDINARY_API_CONSTANTS.MAX_BATCH_DESTROY).map((id) => destroyFile(id, resourceType, creds))
  );
};

export default {
  resolveUserCloudinaryCreds,
  tryResolveUserCloudinaryCreds,
  signCloudinaryParams,
  generateSignedUploadParams,
  verifyCloudinaryAssetUrl,
  verifyCloudinaryCredentials,
  getCloudinaryStatus,
  connectCloudinary,
  toggleCloudinaryIntegration,
  disconnectCloudinary,
  uploadBuffer,
  destroyFile,
  batchDestroyFiles,
};
