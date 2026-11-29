/**
 * @module services/userService
 * @description User domain business logic covering profile retrieval/updates, Option A Cloudinary avatar lifecycle,
 * dual-mode password management, consolidated BYOK & agent config, canonical userInstructions directives (Protocol 37),
 * and Three-Tier permanent account deletion (Protocol 42).
 */

import mongoose from 'mongoose';
import { User } from '../models/User.js';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  UnauthenticatedError,
  ValidationError,
} from '../errors/CustomError.js';
import {
  AI_MODELS,
  AI_PROVIDER_CONFIG,
  AUTH_PROVIDERS,
  MODEL_PROVIDER_MAP,
} from '../utils/constants.js';
import {
  destroyFile,
  generateSignedUploadParams,
  resolveUserCloudinaryCreds,
  tryResolveUserCloudinaryCreds,
  verifyCloudinaryAssetUrl,
} from './storageService.js';
import { tryRevokeDriveToken } from './googleDriveService.js';
import { decryptSecret } from '../utils/crypto.js';

/**
 * Retrieves an isolated user's sanitized profile (Protocol 21).
 *
 * @function getUserProfile
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @returns {Promise<Record<string, unknown>>} Sanitized User JSON document.
 * @throws {NotFoundError} When user does not exist.
 */
export const getUserProfile = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
  }
  return user.toJSON();
};

/**
 * Updates allowed user profile metadata transactionally while preventing email collisions.
 *
 * @function updateUserProfile
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @param {{ firstName?: string, lastName?: string, email?: string, position?: string }} payload - Validated updates.
 * @returns {Promise<Record<string, unknown>>} Updated sanitized User JSON document.
 * @throws {NotFoundError|ConflictError} When user does not exist or new email is already taken.
 */
export const updateUserProfile = async (userId, payload) => {
  const session = await mongoose.startSession();
  try {
    let updatedUser = null;

    await session.withTransaction(async () => {
      const user = await User.findById(userId).session(session);
      if (!user) {
        throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
      }

      if (payload.email && payload.email !== user.email) {
        const duplicate = await User.findOne({
          email: payload.email,
          _id: { $ne: user._id },
        }).session(session);
        if (duplicate) {
          throw new ConflictError('An account with this email address already exists.', 'EMAIL_ALREADY_EXISTS');
        }
        user.email = payload.email;
      }

      if (payload.firstName !== undefined) user.firstName = payload.firstName;
      if (payload.lastName !== undefined) user.lastName = payload.lastName;
      if (payload.position !== undefined) user.position = payload.position;

      await user.save({ session });
      updatedUser = user.toJSON();
    });

    return updatedUser;
  } finally {
    await session.endSession();
  }
};

/**
 * Generates short-lived Option A direct-to-Cloudinary upload parameters.
 * Fails closed with 403 CLOUDINARY_NOT_CONFIGURED if user's Cloudinary BYOK is disconnected or paused (Protocol 72).
 *
 * @function createAvatarUploadSignature
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @param {{ folder?: string }} [options={}] - Upload destination options.
 * @returns {Promise<{ signature: string, timestamp: number, apiKey: string, cloudName: string, folder: string }>} Signed Cloudinary parameters.
 * @throws {NotFoundError|ForbiddenError} When user is missing or Cloudinary BYOK is not active.
 */
export const createAvatarUploadSignature = async (userId, options = {}) => {
  const creds = await resolveUserCloudinaryCreds(userId);
  return generateSignedUploadParams(creds, options);
};

/**
 * Persists a validated Option A Cloudinary avatar URL and destroys the prior avatar cleanly.
 *
 * @function updateUserAvatar
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @param {{ avatar: string, avatarPublicId: string }} payload - Direct Cloudinary upload result.
 * @returns {Promise<Record<string, unknown>>} Updated sanitized User JSON document.
 * @throws {NotFoundError|ForbiddenError|BadRequestError} When user is missing, Cloudinary BYOK is inactive, or URL/publicId mismatches workspace.
 */
export const updateUserAvatar = async (userId, { avatar, avatarPublicId }) => {
  const creds = await resolveUserCloudinaryCreds(userId);
  const verified = verifyCloudinaryAssetUrl(avatar, avatarPublicId, creds.cloudName);

  const session = await mongoose.startSession();
  let previousPublicId = null;
  let updatedUser = null;

  try {
    await session.withTransaction(async () => {
      const user = await User.findById(userId).session(session);
      if (!user) {
        throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
      }

      previousPublicId = user.avatarPublicId;
      user.avatar = verified.avatarUrl;
      user.avatarPublicId = verified.avatarPublicId;

      await user.save({ session });
      updatedUser = user.toJSON();
    });
  } finally {
    await session.endSession();
  }

  if (previousPublicId && previousPublicId !== verified.avatarPublicId) {
    await destroyFile(previousPublicId, 'image', creds);
  }

  return updatedUser;
};

/**
 * Clears the user's persisted avatar and destroys the remote Cloudinary asset best-effort.
 *
 * @function removeUserAvatar
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @returns {Promise<Record<string, unknown>>} Updated sanitized User JSON document.
 * @throws {NotFoundError} When user does not exist.
 */
export const removeUserAvatar = async (userId) => {
  const session = await mongoose.startSession();
  let existingPublicId = null;
  let updatedUser = null;

  try {
    await session.withTransaction(async () => {
      const user = await User.findById(userId).session(session);
      if (!user) {
        throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
      }

      existingPublicId = user.avatarPublicId;
      user.avatar = null;
      user.avatarPublicId = null;

      await user.save({ session });
      updatedUser = user.toJSON();
    });
  } finally {
    await session.endSession();
  }

  if (existingPublicId) {
    const creds = await tryResolveUserCloudinaryCreds(userId);
    if (creds) {
      await destroyFile(existingPublicId, 'image', creds);
    }
  }

  return updatedUser;
};

/**
 * Creates a first-time password for passwordless Google SSO users or rotates an existing password.
 * Upgrades `authProvider` from `'google'` to `'both'` when initial password is set.
 *
 * @function updateUserPassword
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @param {{ currentPassword?: string, newPassword: string }} payload - Validated password update payload.
 * @returns {Promise<Record<string, unknown>>} Updated sanitized User JSON document.
 * @throws {NotFoundError|BadRequestError|UnauthenticatedError} When user is missing, currentPassword omitted, or currentPassword invalid.
 */
export const updateUserPassword = async (userId, { currentPassword, newPassword }) => {
  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
  }

  if (user.isPasswordSet !== false) {
    if (!currentPassword) {
      throw new BadRequestError('Current password is required to update password.', 'CURRENT_PASSWORD_REQUIRED');
    }
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      throw new UnauthenticatedError('Current password is incorrect.', 'INVALID_CREDENTIALS');
    }
  }

  user.password = newPassword;
  user.isPasswordSet = true;
  if (user.authProvider === AUTH_PROVIDERS.GOOGLE) {
    user.authProvider = AUTH_PROVIDERS.BOTH;
  }

  await user.save();
  return user.toJSON();
};

/**
 * Returns normalized AI agent defaults, TTS preferences, templates, BYOK flags, and directives.
 *
 * @function getUserAgentConfig
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @returns {Promise<Record<string, unknown>>} Flat configuration snapshot.
 * @throws {NotFoundError} When user does not exist.
 */
export const getUserAgentConfig = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
  }

  const safeUser = user.toJSON();
  return {
    sttEngine: safeUser.settings.sttEngine,
    agentConfig: safeUser.settings.agentConfig,
    tts: safeUser.settings.tts,
    reportTemplates: safeUser.settings.reportTemplates,
    apiKeys: safeUser.settings.apiKeys,
    directives: safeUser.settings.directives,
  };
};

/**
 * Atomically updates multi-provider agent configuration, TTS preferences, report templates,
 * and envelope-encrypted BYOK API keys (`Protocol 70`).
 *
 * @function updateUserAgentConfig
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @param {import('../validations/userValidation.js').UpdateAgentConfigInput} payload - Validated config fields.
 * @returns {Promise<Record<string, unknown>>} Updated configuration slices + sanitized user.
 * @throws {NotFoundError|ValidationError} When user is missing or bounds mismatch active provider.
 */
export const updateUserAgentConfig = async (userId, payload) => {
  const user = await User.findById(userId).select(
    '+settings.apiKeys.geminiApiKey +settings.apiKeys.addisApiKey'
  );
  if (!user) {
    throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
  }

  if (payload.sttEngine !== undefined) {
    user.settings.sttEngine = payload.sttEngine;
  }

  const config = user.settings.agentConfig;
  if (payload.persona !== undefined) config.persona = payload.persona;
  if (payload.defaultLanguage !== undefined) config.defaultLanguage = payload.defaultLanguage;

  // Resolve synchronized (defaultProvider, defaultModel) cleanly
  if (payload.defaultProvider !== undefined && payload.defaultModel !== undefined) {
    config.defaultProvider = payload.defaultProvider;
    config.defaultModel = payload.defaultModel;
  } else if (payload.defaultModel !== undefined) {
    config.defaultModel = payload.defaultModel;
    config.defaultProvider = MODEL_PROVIDER_MAP[payload.defaultModel];
  } else if (payload.defaultProvider !== undefined) {
    config.defaultProvider = payload.defaultProvider;
    if (MODEL_PROVIDER_MAP[config.defaultModel] !== payload.defaultProvider) {
      config.defaultModel = AI_MODELS[payload.defaultProvider].DEFAULT;
    }
  }

  const effectiveProvider = config.defaultProvider;
  const providerSpec = AI_PROVIDER_CONFIG[effectiveProvider];

  if (payload.defaultTemperature !== undefined) {
    if (
      providerSpec &&
      (payload.defaultTemperature < providerSpec.temperature.min ||
        payload.defaultTemperature > providerSpec.temperature.max)
    ) {
      throw new ValidationError('Invalid temperature for the active AI provider.', [
        {
          field: 'defaultTemperature',
          message: `Temperature for ${providerSpec.label} must be between ${providerSpec.temperature.min} and ${providerSpec.temperature.max}.`,
          code: 'custom',
        },
      ]);
    }
    config.defaultTemperature = payload.defaultTemperature;
  } else if (
    providerSpec &&
    (config.defaultTemperature < providerSpec.temperature.min ||
      config.defaultTemperature > providerSpec.temperature.max)
  ) {
    config.defaultTemperature = Math.min(
      providerSpec.temperature.max,
      Math.max(providerSpec.temperature.min, config.defaultTemperature)
    );
  }

  if (payload.defaultThinkingBudget !== undefined) {
    config.defaultThinkingBudget = providerSpec?.capabilities?.thinking
      ? payload.defaultThinkingBudget
      : 0;
  } else if (providerSpec && !providerSpec.capabilities.thinking) {
    config.defaultThinkingBudget = 0;
  }

  if (payload.tts) {
    if (payload.tts.amharicVoice !== undefined) user.settings.tts.amharicVoice = payload.tts.amharicVoice;
    if (payload.tts.englishVoice !== undefined) user.settings.tts.englishVoice = payload.tts.englishVoice;
    if (payload.tts.speed !== undefined) user.settings.tts.speed = payload.tts.speed;
    if (payload.tts.autoPlay !== undefined) user.settings.tts.autoPlay = payload.tts.autoPlay;
  }

  if (payload.reportTemplates) {
    if (payload.reportTemplates.singleBranch !== undefined) {
      user.settings.reportTemplates.singleBranch = payload.reportTemplates.singleBranch || null;
    }
    if (payload.reportTemplates.multiBranch !== undefined) {
      user.settings.reportTemplates.multiBranch = payload.reportTemplates.multiBranch || null;
    }
  }

  if (payload.apiKeys) {
    if ('geminiApiKey' in payload.apiKeys) {
      user.settings.apiKeys.geminiApiKey = payload.apiKeys.geminiApiKey || null;
    }
    if ('addisApiKey' in payload.apiKeys) {
      user.settings.apiKeys.addisApiKey = payload.apiKeys.addisApiKey || null;
    }
  }

  await user.save();
  const safeUser = user.toJSON();

  return {
    sttEngine: safeUser.settings.sttEngine,
    agentConfig: safeUser.settings.agentConfig,
    tts: safeUser.settings.tts,
    reportTemplates: safeUser.settings.reportTemplates,
    apiKeys: safeUser.settings.apiKeys,
    user: safeUser,
  };
};

/**
 * Updates canonical user directives (`negativeVocabulary`, `phraseMappings`, `userInstructions`) (Protocol 37).
 *
 * @function updateUserDirectives
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @param {import('../validations/userValidation.js').UpdateDirectivesInput} payload - Validated directives payload.
 * @returns {Promise<{ directives: Record<string, unknown>, user: Record<string, unknown> }>} Updated directives slice + user.
 * @throws {NotFoundError} When user does not exist.
 */
export const updateUserDirectives = async (userId, payload) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
  }

  if (payload.negativeVocabulary !== undefined) {
    user.settings.directives.negativeVocabulary = [...new Set(payload.negativeVocabulary)];
  }
  if (payload.phraseMappings !== undefined) {
    user.settings.directives.phraseMappings = new Map(Object.entries(payload.phraseMappings));
  }
  if (payload.userInstructions !== undefined) {
    user.settings.directives.userInstructions = payload.userInstructions;
  }

  await user.save();
  const safeUser = user.toJSON();

  return {
    directives: safeUser.settings.directives,
    user: safeUser,
  };
};

/**
 * Executes Tier 1 of Three-Tier Account Deletion (Protocol 42):
 * verifies credentials, deletes persisted user records inside a transaction,
 * removes Cloudinary avatar assets best-effort, and revokes any Google Drive OAuth token best-effort.
 *
 * @function deleteUserAccount
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @param {{ confirmation: string, password?: string }} payload - Validated deletion confirmation.
 * @returns {Promise<void>}
 * @throws {NotFoundError|BadRequestError|UnauthenticatedError} When user is missing, password required, or password invalid.
 */
export const deleteUserAccount = async (userId, { password }) => {
  const userForAuth = await User.findById(userId).select(
    '+password +integrations.googleDrive.accessToken +integrations.googleDrive.refreshToken'
  );
  if (!userForAuth) {
    throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
  }

  if (userForAuth.isPasswordSet !== false) {
    if (!password) {
      throw new BadRequestError('Password is required to delete your account.', 'PASSWORD_REQUIRED');
    }
    const isMatch = await userForAuth.matchPassword(password);
    if (!isMatch) {
      throw new UnauthenticatedError('Password is incorrect.', 'INVALID_CREDENTIALS');
    }
  }

  const avatarPublicId = userForAuth.avatarPublicId;
  const cloudinaryCreds = avatarPublicId ? await tryResolveUserCloudinaryCreds(userId) : null;
  const driveTokenToRevoke = userForAuth.integrations?.googleDrive?.connected
    ? decryptSecret(userForAuth.integrations.googleDrive.refreshToken) ||
      decryptSecret(userForAuth.integrations.googleDrive.accessToken)
    : null;

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await User.deleteOne({ _id: userId }).session(session);
    });
  } finally {
    await session.endSession();
  }

  if (avatarPublicId && cloudinaryCreds) {
    await destroyFile(avatarPublicId, 'image', cloudinaryCreds);
  }
  if (driveTokenToRevoke) {
    await tryRevokeDriveToken(driveTokenToRevoke);
  }
};

export default {
  getUserProfile,
  updateUserProfile,
  createAvatarUploadSignature,
  updateUserAvatar,
  removeUserAvatar,
  updateUserPassword,
  getUserAgentConfig,
  updateUserAgentConfig,
  updateUserDirectives,
  deleteUserAccount,
};
