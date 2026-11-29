/**
 * @module services/googleDriveService
 * @description Google Drive OAuth 2.0 and Drive REST v3 service built on native Node fetch (Protocols 19, 22, 66, 77).
 * Replaces external `googleapis` SDK dependencies, prevents IDOR/CSRF/open-redirect vulnerabilities,
 * and ensures refreshed access tokens are re-encrypted via encryptSecret before query-level updates.
 */

import crypto from 'node:crypto';
import { User } from '../models/User.js';
import { env } from '../config/env.js';
import {
  BadRequestError,
  NotFoundError,
  ServiceUnavailableError,
  UnauthenticatedError,
} from '../errors/CustomError.js';
import {
  EXTERNAL_TIMEOUTS_MS,
  GOOGLE_OAUTH_CONSTANTS,
} from '../utils/constants.js';
import { decryptSecret, encryptSecret } from '../utils/crypto.js';
import { signOAuthStateToken, verifyOAuthStateToken } from '../utils/token.js';
import { logger } from '../config/logger.js';

const DEFAULT_RETURN_URL = '/profile?tab=cloud-integrations';

/**
 * Checks whether Google Drive OAuth client credentials are configured cleanly in environment config.
 *
 * @function isGoogleDriveConfigured
 * @returns {boolean} True when client ID and client secret are set.
 */
export const isGoogleDriveConfigured = () =>
  Boolean(env.GOOGLE_DRIVE_CLIENT_ID && env.GOOGLE_DRIVE_CLIENT_SECRET);

/**
 * Sanitizes a client redirect path to block open-redirect attacks (Protocol 77).
 * Only local relative paths beginning with single `/` (not `//` or backslashes) are accepted.
 *
 * @function getSafeRelativeReturnUrl
 * @param {string} [candidate] - Optional caller-supplied relative redirect target.
 * @param {string} [fallback='/profile?tab=cloud-integrations'] - Safe fallback path.
 * @returns {string} Guaranteed relative client path.
 */
export const getSafeRelativeReturnUrl = (candidate, fallback = DEFAULT_RETURN_URL) => {
  if (!candidate || typeof candidate !== 'string') {
    return fallback;
  }
  const trimmed = candidate.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback;
  }
  return trimmed;
};

/**
 * Appends query parameters onto a validated relative return path cleanly.
 *
 * @function appendQueryParams
 * @param {string} relativePath - Validated relative path.
 * @param {Record<string, string>} params - Key/value pairs to set on the URL query.
 * @returns {string} Pathname + serialized query string.
 */
const appendQueryParams = (relativePath, params) => {
  const url = new URL(relativePath, 'http://operon.local');
  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.set(key, value);
  });
  return `${url.pathname}${url.search}`;
};

/**
 * Builds the signed Google OAuth 2.0 authorization URL for connecting Google Drive.
 *
 * @function buildDriveAuthUrl
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @param {string} [returnUrl] - Optional relative post-OAuth client redirect path.
 * @returns {string} Complete Google OAuth consent screen URL.
 * @throws {ServiceUnavailableError} When Google Drive OAuth credentials are unset in backend config.
 */
export const buildDriveAuthUrl = (userId, returnUrl) => {
  if (!isGoogleDriveConfigured()) {
    throw new ServiceUnavailableError(
      'Google Drive OAuth is not configured on this server.',
      'GOOGLE_DRIVE_NOT_CONFIGURED'
    );
  }

  const safeReturnUrl = getSafeRelativeReturnUrl(returnUrl);
  const state = signOAuthStateToken({
    flow: 'drive',
    userId: String(userId),
    nonce: crypto.randomUUID(),
    returnUrl: safeReturnUrl,
  });

  const authUrl = new URL(GOOGLE_OAUTH_CONSTANTS.AUTH_BASE_URL);
  authUrl.searchParams.set('client_id', env.GOOGLE_DRIVE_CLIENT_ID);
  authUrl.searchParams.set('redirect_uri', env.GOOGLE_DRIVE_CALLBACK_URL);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', GOOGLE_OAUTH_CONSTANTS.DRIVE_SCOPES.join(' '));
  authUrl.searchParams.set('access_type', 'offline');
  authUrl.searchParams.set('prompt', 'consent');
  authUrl.searchParams.set('state', state);

  return authUrl.toString();
};

/**
 * Handles the Google Drive OAuth callback: verifies signed state JWT, swaps auth code,
 * fetches connected Google email, encrypts tokens at rest, and resolves safe client redirect path.
 *
 * @function handleDriveCallback
 * @param {{ code?: string, state?: string, iss?: string, error?: string }} query - Validated callback query parameters.
 * @returns {Promise<{ redirectUrl: string }>} Absolute client destination URL.
 * @throws {NotFoundError} When decoded target user no longer exists (caught into safe error redirect).
 */
export const handleDriveCallback = async ({ code, state, iss, error }) => {
  const decodedState = verifyOAuthStateToken(state, 'drive');
  const safeReturnUrl = getSafeRelativeReturnUrl(decodedState?.returnUrl);

  if (error) {
    return {
      redirectUrl: `${env.CLIENT_ORIGIN}${appendQueryParams(safeReturnUrl, {
        google_auth: error === 'access_denied' ? 'denied' : 'error',
      })}`,
    };
  }

  if (iss && iss !== 'https://accounts.google.com') {
    return {
      redirectUrl: `${env.CLIENT_ORIGIN}${appendQueryParams(safeReturnUrl, {
        google_auth: 'error',
      })}`,
    };
  }

  if (!decodedState?.userId || !code || !isGoogleDriveConfigured()) {
    return {
      redirectUrl: `${env.CLIENT_ORIGIN}${appendQueryParams(safeReturnUrl, {
        google_auth: 'error',
      })}`,
    };
  }

  try {
    const tokenResponse = await fetch(GOOGLE_OAUTH_CONSTANTS.TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_DRIVE_CLIENT_ID,
        client_secret: env.GOOGLE_DRIVE_CLIENT_SECRET,
        redirect_uri: env.GOOGLE_DRIVE_CALLBACK_URL,
        grant_type: 'authorization_code',
      }),
      signal: AbortSignal.timeout(EXTERNAL_TIMEOUTS_MS.GOOGLE_OAUTH),
    });

    const tokens = await tokenResponse.json();
    if (!tokenResponse.ok || !tokens.access_token) {
      throw new Error(tokens.error_description || tokens.error || 'Token exchange failed');
    }

    const userInfoRes = await fetch(GOOGLE_OAUTH_CONSTANTS.USERINFO_URL, {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
      signal: AbortSignal.timeout(EXTERNAL_TIMEOUTS_MS.GOOGLE_OAUTH),
    });
    const profile = userInfoRes.ok ? await userInfoRes.json() : {};

    const user = await User.findById(decodedState.userId).select(
      '+integrations.googleDrive.accessToken +integrations.googleDrive.refreshToken +integrations.googleDrive.expiryDate'
    );
    if (!user) {
      throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
    }

    const existingRefresh = decryptSecret(user.integrations?.googleDrive?.refreshToken);

    user.integrations.googleDrive = {
      connected: true,
      enabled: true,
      email: profile.email || user.integrations?.googleDrive?.email || null,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token || existingRefresh || null,
      expiryDate: tokens.expires_in ? Date.now() + Number(tokens.expires_in) * 1000 : null,
      scope: typeof tokens.scope === 'string' ? tokens.scope.split(' ') : GOOGLE_OAUTH_CONSTANTS.DRIVE_SCOPES,
      rootFolderId: user.integrations?.googleDrive?.rootFolderId || null,
      connectedAt: new Date(),
    };

    await user.save();

    return {
      redirectUrl: `${env.CLIENT_ORIGIN}${appendQueryParams(safeReturnUrl, {
        google_auth: 'connected',
      })}`,
    };
  } catch (err) {
    logger.error(`[GoogleDrive] OAuth callback failure: ${err.message}`);
    return {
      redirectUrl: `${env.CLIENT_ORIGIN}${appendQueryParams(safeReturnUrl, {
        google_auth: 'error',
      })}`,
    };
  }
};

/**
 * Returns sanitized Google Drive integration status without exposing OAuth tokens.
 *
 * @function getDriveStatus
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @returns {Promise<Record<string, unknown>>} Sanitized Google Drive connection status.
 * @throws {NotFoundError} When user does not exist.
 */
export const getDriveStatus = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
  }

  const drive = user.integrations?.googleDrive || {};
  return {
    connected: Boolean(drive.connected),
    enabled: drive.enabled !== false,
    email: drive.email || null,
    rootFolderId: drive.rootFolderId || null,
    connectedAt: drive.connectedAt || null,
    configured: isGoogleDriveConfigured(),
  };
};

/**
 * Resolves a valid, decrypted Google Drive OAuth access token, refreshing and re-encrypting transparently if expired.
 *
 * @function getAuthorizedToken
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @returns {Promise<string>} Valid plaintext Google OAuth access token.
 * @throws {BadRequestError|UnauthenticatedError} If disconnected or refresh fails.
 */
export const getAuthorizedToken = async (userId) => {
  const user = await User.findById(userId).select(
    '+integrations.googleDrive.accessToken +integrations.googleDrive.refreshToken +integrations.googleDrive.expiryDate'
  );
  if (!user) {
    throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
  }

  const drive = user.integrations?.googleDrive;
  if (!drive?.connected) {
    throw new BadRequestError('Google Drive is not connected.', 'INTEGRATION_NOT_CONNECTED');
  }

  const accessToken = decryptSecret(drive.accessToken);
  const refreshToken = decryptSecret(drive.refreshToken);
  const isExpired = !drive.expiryDate || Date.now() >= drive.expiryDate - 60_000;

  if (accessToken && !isExpired) {
    return accessToken;
  }

  if (!refreshToken || !isGoogleDriveConfigured()) {
    throw new UnauthenticatedError(
      'Google Drive authorization expired. Please reconnect your Google Drive account.',
      'GOOGLE_DRIVE_REAUTH_REQUIRED'
    );
  }

  const refreshRes = await fetch(GOOGLE_OAUTH_CONSTANTS.TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.GOOGLE_DRIVE_CLIENT_ID,
      client_secret: env.GOOGLE_DRIVE_CLIENT_SECRET,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
    signal: AbortSignal.timeout(EXTERNAL_TIMEOUTS_MS.GOOGLE_OAUTH),
  });

  const refreshed = await refreshRes.json();
  if (!refreshRes.ok || !refreshed.access_token) {
    throw new UnauthenticatedError(
      'Failed to refresh Google Drive access token. Please reconnect your account.',
      'GOOGLE_DRIVE_REAUTH_REQUIRED'
    );
  }

  const newExpiry = refreshed.expires_in ? Date.now() + Number(refreshed.expires_in) * 1000 : null;
  // Query-level update bypasses pre('save'); encrypt updated tokens explicitly before persistence (Protocol 22)
  await User.updateOne(
    { _id: userId },
    {
      $set: {
        'integrations.googleDrive.accessToken': encryptSecret(refreshed.access_token),
        ...(refreshed.refresh_token
          ? { 'integrations.googleDrive.refreshToken': encryptSecret(refreshed.refresh_token) }
          : {}),
        'integrations.googleDrive.expiryDate': newExpiry,
      },
    }
  );

  return refreshed.access_token;
};

/**
 * Verifies live Google Drive API connectivity for the user's connected account (`POST .../google-drive/verify`).
 *
 * @function verifyDriveConnection
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @returns {Promise<{ valid: true, email: string|null, displayName: string|null }>} Verification details.
 * @throws {BadRequestError|NotFoundError|UnauthenticatedError} When Drive is disconnected, missing, or token verification fails.
 */
export const verifyDriveConnection = async (userId) => {
  const token = await getAuthorizedToken(userId);
  const response = await fetch(
    `${GOOGLE_OAUTH_CONSTANTS.DRIVE_API_BASE_URL}/about?fields=user(emailAddress,displayName)`,
    {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(EXTERNAL_TIMEOUTS_MS.GOOGLE_DRIVE),
    }
  );

  if (!response.ok) {
    throw new UnauthenticatedError(
      'Google Drive verification failed. Please reconnect your Google Drive account.',
      'GOOGLE_DRIVE_VERIFY_FAILED'
    );
  }

  const data = await response.json();
  return {
    valid: true,
    email: data?.user?.emailAddress || null,
    displayName: data?.user?.displayName || null,
  };
};

/**
 * Toggles Google Drive connector activation status (`PATCH .../google-drive/toggle`).
 *
 * @function toggleDriveIntegration
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @param {boolean} enabled - Activation boolean.
 * @returns {Promise<{ enabled: boolean, integration: Record<string, unknown>, user: Record<string, unknown> }>} Updated integration payload.
 * @throws {NotFoundError|BadRequestError} When user does not exist or Google Drive is not connected.
 */
export const toggleDriveIntegration = async (userId, enabled) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
  }
  if (!user.integrations?.googleDrive?.connected) {
    throw new BadRequestError('Google Drive integration is not connected.', 'INTEGRATION_NOT_CONNECTED');
  }

  user.integrations.googleDrive.enabled = Boolean(enabled);
  await user.save();
  const safeUser = user.toJSON();

  return {
    enabled: safeUser.integrations.googleDrive.enabled,
    integration: safeUser.integrations.googleDrive,
    user: safeUser,
  };
};

/**
 * Best-effort revocation of a decrypted Google OAuth token via `oauth2.googleapis.com/revoke`.
 * Non-fatal so disconnects and three-tier account deletions complete cleanly even offline.
 *
 * @function tryRevokeDriveToken
 * @param {string|null|undefined} token - Decrypted Google OAuth refresh or access token.
 * @returns {Promise<boolean>} True if revocation HTTP request succeeded cleanly.
 */
export const tryRevokeDriveToken = async (token) => {
  if (!token || typeof token !== 'string') {
    return false;
  }
  try {
    const res = await fetch(GOOGLE_OAUTH_CONSTANTS.REVOKE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ token }),
      signal: AbortSignal.timeout(EXTERNAL_TIMEOUTS_MS.GOOGLE_OAUTH),
    });
    return res.ok;
  } catch (err) {
    logger.warn(`[GoogleDrive] Non-fatal revoke failure: ${err.message}`);
    return false;
  }
};

/**
 * Resolves or provisions the dedicated `Operon Workspace` root folder in Google Drive
 * and caches `integrations.googleDrive.rootFolderId` on the user record.
 *
 * @function ensureRootFolder
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @param {string} [accessToken] - Optional pre-resolved valid Google OAuth access token.
 * @returns {Promise<string>} Resolved Google Drive folder ID.
 * @throws {NotFoundError|BadRequestError|UnauthenticatedError|ServiceUnavailableError} When user/connection is missing or Drive API calls fail.
 */
export const ensureRootFolder = async (userId, accessToken) => {
  const user = await User.findById(userId).select('integrations.googleDrive.rootFolderId integrations.googleDrive.connected');
  if (!user) {
    throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
  }
  if (!user.integrations?.googleDrive?.connected) {
    throw new BadRequestError('Google Drive is not connected.', 'INTEGRATION_NOT_CONNECTED');
  }

  if (user.integrations.googleDrive.rootFolderId) {
    return user.integrations.googleDrive.rootFolderId;
  }

  const token = accessToken || (await getAuthorizedToken(userId));
  const query = encodeURIComponent(
    "name = 'Operon Workspace' and mimeType = 'application/vnd.google-apps.folder' and trashed = false"
  );

  const searchRes = await fetch(
    `${GOOGLE_OAUTH_CONSTANTS.DRIVE_API_BASE_URL}/files?q=${query}&fields=files(id,name)&spaces=drive`,
    {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(EXTERNAL_TIMEOUTS_MS.GOOGLE_DRIVE),
    }
  );
  if (!searchRes.ok) {
    throw new ServiceUnavailableError(
      'Unable to inspect Google Drive workspace folder.',
      'GOOGLE_DRIVE_FOLDER_ERROR'
    );
  }

  const searchData = await searchRes.json();
  let folderId = searchData?.files?.[0]?.id || null;

  if (!folderId) {
    const createRes = await fetch(`${GOOGLE_OAUTH_CONSTANTS.DRIVE_API_BASE_URL}/files?fields=id,name`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Operon Workspace',
        mimeType: 'application/vnd.google-apps.folder',
      }),
      signal: AbortSignal.timeout(EXTERNAL_TIMEOUTS_MS.GOOGLE_DRIVE),
    });
    const created = await createRes.json();
    if (!createRes.ok || !created?.id) {
      throw new ServiceUnavailableError(
        'Unable to provision Google Drive workspace folder.',
        'GOOGLE_DRIVE_FOLDER_ERROR'
      );
    }
    folderId = created.id;
  }

  await User.updateOne(
    { _id: userId },
    { $set: { 'integrations.googleDrive.rootFolderId': folderId } }
  );

  return folderId;
};

/**
 * Uploads an in-memory file Buffer directly to the user's Google Drive workspace using Drive REST v3 multipart upload.
 *
 * @function uploadBufferToDrive
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @param {{ buffer: Buffer, fileName: string, mimeType?: string, folderId?: string }} options - File upload options.
 * @returns {Promise<{ fileId: string, name: string, mimeType: string, webViewLink: string|null, folderId: string }>} Uploaded file metadata.
 * @throws {BadRequestError|NotFoundError|UnauthenticatedError|ServiceUnavailableError} When payload is invalid, Drive is disconnected/disabled, or upload fails.
 */
export const uploadBufferToDrive = async (userId, { buffer, fileName, mimeType, folderId }) => {
  if (!Buffer.isBuffer(buffer) || !fileName || typeof fileName !== 'string') {
    throw new BadRequestError('Valid buffer and fileName are required for Google Drive upload.', 'INVALID_UPLOAD_PAYLOAD');
  }

  const token = await getAuthorizedToken(userId);
  const targetFolderId = folderId || (await ensureRootFolder(userId, token));
  const resolvedMimeType = mimeType || 'application/octet-stream';
  const boundary = `operon_drive_${crypto.randomUUID()}`;

  const metadataPart = Buffer.from(
    `--${boundary}\r\n` +
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
      `${JSON.stringify({ name: fileName, parents: [targetFolderId] })}\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: ${resolvedMimeType}\r\n\r\n`,
    'utf8'
  );
  const closingPart = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8');
  const multipartBody = Buffer.concat([metadataPart, buffer, closingPart]);

  const uploadRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary="${boundary}"`,
      },
      body: multipartBody,
      signal: AbortSignal.timeout(EXTERNAL_TIMEOUTS_MS.GOOGLE_DRIVE),
    }
  );

  const data = await uploadRes.json().catch(() => ({}));
  if (!uploadRes.ok || !data?.id) {
    throw new ServiceUnavailableError(
      data?.error?.message || 'Google Drive file upload failed.',
      'GOOGLE_DRIVE_UPLOAD_FAILED'
    );
  }

  return {
    fileId: data.id,
    name: data.name || fileName,
    mimeType: data.mimeType || resolvedMimeType,
    webViewLink: data.webViewLink || getDriveStorageUrl(data.id),
    folderId: targetFolderId,
  };
};

/**
 * Revokes stored Google OAuth tokens (best-effort) and disconnects Google Drive.
 *
 * @function disconnectDriveIntegration
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @returns {Promise<{ integration: Record<string, unknown>, user: Record<string, unknown> }>} Disconnected integration payload.
 * @throws {NotFoundError} When user does not exist.
 */
export const disconnectDriveIntegration = async (userId) => {
  const user = await User.findById(userId).select(
    '+integrations.googleDrive.accessToken +integrations.googleDrive.refreshToken'
  );
  if (!user) {
    throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
  }

  const tokenToRevoke =
    decryptSecret(user.integrations?.googleDrive?.refreshToken) ||
    decryptSecret(user.integrations?.googleDrive?.accessToken);

  await tryRevokeDriveToken(tokenToRevoke);

  user.integrations.googleDrive = {
    connected: false,
    enabled: true,
    email: null,
    accessToken: null,
    refreshToken: null,
    expiryDate: null,
    scope: [],
    rootFolderId: null,
    connectedAt: null,
  };

  await user.save();
  const safeUser = user.toJSON();

  return {
    integration: safeUser.integrations.googleDrive,
    user: safeUser,
  };
};

/**
 * Builds canonical Google Drive web view URL for an uploaded file ID.
 *
 * @function getDriveStorageUrl
 * @param {string|null|undefined} fileId - Google Drive file ID.
 * @returns {string|null} Web view URL or null.
 */
export const getDriveStorageUrl = (fileId) =>
  fileId ? `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/view` : null;

export default {
  isGoogleDriveConfigured,
  getSafeRelativeReturnUrl,
  buildDriveAuthUrl,
  handleDriveCallback,
  getDriveStatus,
  getAuthorizedToken,
  verifyDriveConnection,
  toggleDriveIntegration,
  tryRevokeDriveToken,
  ensureRootFolder,
  uploadBufferToDrive,
  disconnectDriveIntegration,
  getDriveStorageUrl,
};
