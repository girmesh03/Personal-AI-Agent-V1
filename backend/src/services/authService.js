/**
 * @module services/authService
 * @description Core authentication business logic: transactional local registration with deterministic name derivation (Protocol 38),
 * credential login, refresh token rotation, and CSRF/verified-email Google SSO (Protocols 21, 32, 61, 77).
 */

import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { env } from '../config/env.js';
import {
  ConflictError,
  ServiceUnavailableError,
  UnauthenticatedError,
} from '../errors/CustomError.js';
import {
  AUTH_PROVIDERS,
  EXTERNAL_TIMEOUTS_MS,
  GOOGLE_OAUTH_CONSTANTS,
  PASSWORD_MIN_LENGTH,
  USER_NAME_LENGTH,
} from '../utils/constants.js';
import {
  signOAuthStateToken,
  verifyOAuthStateToken,
  verifyRefreshToken,
} from '../utils/token.js';
import { getSafeRelativeReturnUrl } from './googleDriveService.js';
import { logger } from '../config/logger.js';

/**
 * Capitalizes a name segment safely while enforcing length bounds.
 *
 * @function formatNameToken
 * @param {string} token - Raw alphanumeric token.
 * @returns {string} Capitalized name token.
 */
const formatNameToken = (token) => {
  const cleaned = token.replace(/[^a-zA-Z0-9]/g, '').slice(0, USER_NAME_LENGTH.MAX);
  if (!cleaned) return '';
  return `${cleaned.charAt(0).toUpperCase()}${cleaned.slice(1).toLowerCase()}`;
};

/**
 * Deterministically derives `{ firstName, lastName }` from an email address (Protocol 38).
 * - Multi-token local parts (split on `.`, `_`, `-`, `+`): capitalizes 1st -> `firstName`, 2nd -> `lastName`.
 * - Single-token local parts (e.g. `dawit@example.com`): `firstName` = `'Dawit'`, `lastName` = `'dawit'`.
 *
 * @function deriveNamesFromEmail
 * @param {string} email - Registered user email address.
 * @returns {{ firstName: string, lastName: string }} Validated User name pair.
 */
export const deriveNamesFromEmail = (email) => {
  const localPart = String(email || '').split('@')[0] || 'user';
  const rawTokens = localPart
    .split(/[._\-+]+/)
    .map((part) => part.replace(/[^a-zA-Z0-9]/g, ''))
    .filter(Boolean);

  if (rawTokens.length >= 2) {
    let firstName = formatNameToken(rawTokens[0]) || 'Operon';
    let lastName = formatNameToken(rawTokens[1]) || 'User';
    if (firstName.length < USER_NAME_LENGTH.MIN) firstName = firstName.padEnd(USER_NAME_LENGTH.MIN, 'x');
    if (lastName.length < USER_NAME_LENGTH.MIN) lastName = lastName.padEnd(USER_NAME_LENGTH.MIN, 'x');
    return { firstName, lastName };
  }

  const single = (rawTokens[0] || 'user').slice(0, USER_NAME_LENGTH.MAX);
  let firstName = formatNameToken(single) || 'User';
  let lastName = single.toLowerCase();
  if (firstName.length < USER_NAME_LENGTH.MIN) firstName = `${firstName}User`.slice(0, USER_NAME_LENGTH.MAX);
  if (lastName.length < USER_NAME_LENGTH.MIN) lastName = `${lastName}user`.slice(0, USER_NAME_LENGTH.MAX);

  return { firstName, lastName };
};

/**
 * Registers a local email/password user inside a MongoDB transaction (Protocols 32, 38).
 *
 * @function registerLocalUser
 * @param {{ email: string, password: string }} payload - Validated `{ email, password }` payload.
 * @returns {Promise<Record<string, unknown>>} Newly created sanitized User JSON object.
 * @throws {ConflictError} When email is already registered (with Google SSO guidance if passwordless).
 */
export const registerLocalUser = async ({ email, password }) => {
  const session = await mongoose.startSession();
  try {
    let createdUser = null;

    await session.withTransaction(async () => {
      const existing = await User.findOne({ email }).session(session);
      if (existing) {
        const message =
          existing.authProvider === AUTH_PROVIDERS.GOOGLE && !existing.isPasswordSet
            ? 'An account with this email already exists via Google SSO. Please sign in with Google and set a password in Security Settings.'
            : 'An account with this email address already exists.';
        throw new ConflictError(message, 'EMAIL_ALREADY_EXISTS');
      }

      const { firstName, lastName } = deriveNamesFromEmail(email);
      const user = new User({
        firstName,
        lastName,
        email,
        password,
        position: '',
        authProvider: AUTH_PROVIDERS.LOCAL,
        isPasswordSet: true,
      });

      await user.save({ session });
      createdUser = user.toJSON();
    });

    return createdUser;
  } finally {
    await session.endSession();
  }
};

/**
 * Authenticates a user using email and password credentials cleanly.
 *
 * @function loginLocalUser
 * @param {{ email: string, password: string }} payload - Validated login credentials.
 * @returns {Promise<{ userId: import('mongoose').Types.ObjectId, user: Record<string, unknown> }>}
 * @throws {UnauthenticatedError} If credentials fail or account uses passwordless Google SSO.
 */
export const loginLocalUser = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new UnauthenticatedError('Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  if (user.isPasswordSet === false && user.authProvider === AUTH_PROVIDERS.GOOGLE) {
    throw new UnauthenticatedError(
      'This account uses Google Sign-In. Please sign in with Google and set a password in Profile Security.',
      'SSO_PASSWORD_NOT_SET'
    );
  }

  const isPasswordValid = await user.matchPassword(password);
  if (!isPasswordValid) {
    throw new UnauthenticatedError('Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  return {
    userId: user._id,
    user: user.toJSON(),
  };
};

/**
 * Validates an incoming HttpOnly refresh token cookie and resolves the owning active user (Protocols 17, 61).
 *
 * @function refreshUserSession
 * @param {string|undefined} refreshToken - Raw JWT extracted exclusively from `req.cookies.refreshToken`.
 * @returns {Promise<{ userId: import('mongoose').Types.ObjectId, user: Record<string, unknown> }>}
 * @throws {UnauthenticatedError} If token is absent, expired, invalid, or user was deleted.
 */
export const refreshUserSession = async (refreshToken) => {
  if (!refreshToken || typeof refreshToken !== 'string') {
    throw new UnauthenticatedError('Refresh session missing. Please log in again.', 'NO_REFRESH_TOKEN');
  }

  const decoded = verifyRefreshToken(refreshToken);
  const user = await User.findById(decoded.id);
  if (!user) {
    throw new UnauthenticatedError('Account no longer exists. Please log in again.', 'USER_NOT_FOUND');
  }

  return {
    userId: user._id,
    user: user.toJSON(),
  };
};

/**
 * Generates a Google SSO authorization URL secured by a signed CSRF state JWT.
 *
 * @function initiateGoogleSso
 * @param {{ returnUrl?: string }} [options={}] - Optional safe client post-auth redirect target.
 * @returns {string} Full Google OAuth 2.0 consent URL.
 * @throws {ServiceUnavailableError} When Google SSO credentials are missing from environment config.
 */
export const initiateGoogleSso = ({ returnUrl } = {}) => {
  if (!env.GOOGLE_SSO_CLIENT_ID || !env.GOOGLE_SSO_CLIENT_SECRET) {
    throw new ServiceUnavailableError(
      'Google SSO is not configured on this server.',
      'GOOGLE_SSO_NOT_CONFIGURED'
    );
  }

  const safeReturnUrl = getSafeRelativeReturnUrl(returnUrl, '/dashboard');
  const state = signOAuthStateToken({
    flow: 'sso',
    nonce: crypto.randomUUID(),
    returnUrl: safeReturnUrl,
  });

  const authUrl = new URL(GOOGLE_OAUTH_CONSTANTS.AUTH_BASE_URL);
  authUrl.searchParams.set('client_id', env.GOOGLE_SSO_CLIENT_ID);
  authUrl.searchParams.set('redirect_uri', env.GOOGLE_SSO_CALLBACK_URL);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', GOOGLE_OAUTH_CONSTANTS.SSO_SCOPES.join(' '));
  authUrl.searchParams.set('access_type', 'online');
  authUrl.searchParams.set('prompt', 'select_account');
  authUrl.searchParams.set('state', state);

  return authUrl.toString();
};

/**
 * Builds an error redirect URL back to `/login?error=<CODE>`.
 *
 * @function buildSsoErrorRedirect
 * @param {string} errorCode - Machine-readable SSO error code.
 * @returns {string} Login error redirect URL.
 */
const buildSsoErrorRedirect = (errorCode) => {
  const url = new URL('/login', env.CLIENT_ORIGIN);
  url.searchParams.set('error', errorCode);
  return url.toString();
};

/**
 * Completes Google SSO callback verification, enforces `verified_email === true` (Protocol 77),
 * and creates or links the User account inside a MongoDB transaction.
 *
 * @function completeGoogleSsoCallback
 * @param {{ code?: string, state?: string, iss?: string, error?: string }} query - Validated callback query params.
 * @returns {Promise<{ ok: boolean, userId?: import('mongoose').Types.ObjectId, redirectUrl: string }>}
 */
export const completeGoogleSsoCallback = async ({ code, state, iss, error }) => {
  if (error) {
    return {
      ok: false,
      redirectUrl: buildSsoErrorRedirect(
        error === 'access_denied' ? 'OAUTH_ACCESS_DENIED' : 'GOOGLE_AUTH_FAILED'
      ),
    };
  }

  if (iss && iss !== 'https://accounts.google.com') {
    return {
      ok: false,
      redirectUrl: buildSsoErrorRedirect('INVALID_OAUTH_STATE'),
    };
  }

  const decodedState = verifyOAuthStateToken(state, 'sso');
  if (!decodedState || !code) {
    return {
      ok: false,
      redirectUrl: buildSsoErrorRedirect('INVALID_OAUTH_STATE'),
    };
  }

  if (!env.GOOGLE_SSO_CLIENT_ID || !env.GOOGLE_SSO_CLIENT_SECRET) {
    return {
      ok: false,
      redirectUrl: buildSsoErrorRedirect('GOOGLE_SSO_NOT_CONFIGURED'),
    };
  }

  try {
    const tokenRes = await fetch(GOOGLE_OAUTH_CONSTANTS.TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_SSO_CLIENT_ID,
        client_secret: env.GOOGLE_SSO_CLIENT_SECRET,
        redirect_uri: env.GOOGLE_SSO_CALLBACK_URL,
        grant_type: 'authorization_code',
      }),
      signal: AbortSignal.timeout(EXTERNAL_TIMEOUTS_MS.GOOGLE_OAUTH),
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_description || tokenData.error || 'OAuth code exchange failed');
    }

    const userInfoRes = await fetch(GOOGLE_OAUTH_CONSTANTS.USERINFO_URL, {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
      signal: AbortSignal.timeout(EXTERNAL_TIMEOUTS_MS.GOOGLE_OAUTH),
    });
    const profile = await userInfoRes.json();

    // Enforce verified email ownership before auto-linking onto any local account (Protocol 77)
    if (!userInfoRes.ok || !profile?.email || profile?.verified_email !== true) {
      return {
        ok: false,
        redirectUrl: buildSsoErrorRedirect('UNVERIFIED_GOOGLE_EMAIL'),
      };
    }

    const normalizedEmail = String(profile.email).trim().toLowerCase();
    const derived = deriveNamesFromEmail(normalizedEmail);
    const session = await mongoose.startSession();
    let authenticatedUserId = null;

    try {
      await session.withTransaction(async () => {
        let user = await User.findOne({ email: normalizedEmail }).session(session);

        if (user) {
          let dirty = false;
          if (user.authProvider === AUTH_PROVIDERS.LOCAL) {
            user.authProvider = AUTH_PROVIDERS.BOTH;
            dirty = true;
          }
          if (!user.avatar && profile.picture) {
            user.avatar = profile.picture;
            dirty = true;
          }
          if (dirty) {
            await user.save({ session });
          }
        } else {
          const rawFirst = formatNameToken(profile.given_name || '') || derived.firstName;
          const rawLast = formatNameToken(profile.family_name || '') || derived.lastName;
          const randomPassword = `${crypto.randomBytes(Math.max(16, PASSWORD_MIN_LENGTH)).toString('hex')}Aa1!`;

          user = new User({
            firstName: rawFirst.length >= USER_NAME_LENGTH.MIN ? rawFirst : derived.firstName,
            lastName: rawLast.length >= USER_NAME_LENGTH.MIN ? rawLast : derived.lastName,
            email: normalizedEmail,
            password: randomPassword,
            position: '',
            avatar: profile.picture || null,
            authProvider: AUTH_PROVIDERS.GOOGLE,
            isPasswordSet: false,
          });
          await user.save({ session });
        }

        authenticatedUserId = user._id;
      });
    } finally {
      await session.endSession();
    }

    const safeReturnUrl = getSafeRelativeReturnUrl(decodedState.returnUrl, '/dashboard');
    const redirectTarget = new URL(safeReturnUrl, env.CLIENT_ORIGIN);
    redirectTarget.searchParams.set('auth', 'sso');

    return {
      ok: true,
      userId: authenticatedUserId,
      redirectUrl: redirectTarget.toString(),
    };
  } catch (err) {
    logger.error(`[AuthSSO] Google SSO callback error: ${err.message}`);
    return {
      ok: false,
      redirectUrl: buildSsoErrorRedirect('GOOGLE_AUTH_FAILED'),
    };
  }
};

export default {
  deriveNamesFromEmail,
  registerLocalUser,
  loginLocalUser,
  refreshUserSession,
  initiateGoogleSso,
  completeGoogleSsoCallback,
};
