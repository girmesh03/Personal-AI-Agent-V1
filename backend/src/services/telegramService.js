/**
 * @module services/telegramService
 * @description Telegram Bot API connector service with AES-256-GCM decrypted tokens, link-scheme sanitization,
 * supergroup chat ID normalization, and uniform lifecycle operations (Protocols 22, 66, 77).
 */

import { User } from '../models/User.js';
import {
  BadRequestError,
  NotFoundError,
  ValidationError,
} from '../errors/CustomError.js';
import {
  EXTERNAL_TIMEOUTS_MS,
  TELEGRAM_API_BASE_URL,
  TELEGRAM_CONSTANTS,
  TELEGRAM_FORMATS,
} from '../utils/constants.js';
import { decryptSecret } from '../utils/crypto.js';

const ALLOWED_LINK_PROTOCOLS = new Set(['https:', 'http:', 'mailto:', 'tg:']);

/**
 * Resolves and decrypts the authenticated user's Telegram integration credentials.
 *
 * @function resolveTelegramCredentials
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @returns {Promise<{ botToken: string, botUsername: string|null, managementChatId: string|null, maintenanceChatId: string|null, generalChatId: string|null, defaultFormat: string }>}
 * @throws {NotFoundError|BadRequestError} When user is missing or Telegram connector is disconnected/paused.
 */
export const resolveTelegramCredentials = async (userId) => {
  const user = await User.findById(userId).select('+integrations.telegram.botToken');
  if (!user) {
    throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
  }

  const tg = user.integrations?.telegram;
  const botToken = decryptSecret(tg?.botToken);
  if (!tg?.connected || tg.enabled === false || !botToken) {
    throw new BadRequestError(
      'Telegram integration must be connected and enabled.',
      'TELEGRAM_NOT_CONFIGURED'
    );
  }

  return {
    botToken,
    botUsername: tg.botUsername || null,
    managementChatId: tg.managementChatId || null,
    maintenanceChatId: tg.maintenanceChatId || null,
    generalChatId: tg.generalChatId || null,
    defaultFormat: tg.defaultFormat || TELEGRAM_FORMATS.TEXT,
  };
};

/**
 * Normalizes Telegram channel/group chat IDs, prefixing raw 9+ digit positive or bare-negative channel IDs with `-100`.
 *
 * @function normalizeTelegramChatId
 * @param {string|null|undefined} chatId - User-provided chat ID or `@username`.
 * @returns {string|null} Normalized chat ID or null if blank.
 */
export const normalizeTelegramChatId = (chatId) => {
  if (!chatId || typeof chatId !== 'string') {
    return null;
  }
  const trimmed = chatId.trim();
  if (!trimmed) {
    return null;
  }
  if (trimmed.startsWith('@') || trimmed.startsWith(TELEGRAM_CONSTANTS.SUPERGROUP_PREFIX)) {
    return trimmed;
  }
  if (trimmed.startsWith('-')) {
    const digitsAfterDash = trimmed.slice(1);
    if (/^\d+$/.test(digitsAfterDash) && digitsAfterDash.length >= TELEGRAM_CONSTANTS.MIN_CHANNEL_DIGITS) {
      return `${TELEGRAM_CONSTANTS.SUPERGROUP_PREFIX}${digitsAfterDash}`;
    }
    return trimmed;
  }
  if (/^\d+$/.test(trimmed) && trimmed.length >= TELEGRAM_CONSTANTS.MIN_CHANNEL_DIGITS) {
    return `${TELEGRAM_CONSTANTS.SUPERGROUP_PREFIX}${trimmed}`;
  }
  return trimmed;
};

/**
 * Sanitizes Markdown hyperlinks to permit exclusively safe URI schemes (`https:`, `http:`, `mailto:`, `tg:`) (Protocol 77).
 *
 * @function sanitizeTelegramMarkdownLinks
 * @param {string} text - Outbound Markdown message text.
 * @returns {string} Sanitized message text with unsafe link schemes stripped.
 */
export const sanitizeTelegramMarkdownLinks = (text) => {
  if (!text || typeof text !== 'string') {
    return '';
  }
  return text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (fullMatch, label, rawUrl) => {
    try {
      const parsed = new URL(rawUrl);
      if (ALLOWED_LINK_PROTOCOLS.has(parsed.protocol.toLowerCase())) {
        return fullMatch;
      }
    } catch {
      return label;
    }
    return label;
  });
};

/**
 * Returns sanitized Telegram integration configuration without exposing the encrypted bot token.
 *
 * @function getTelegramStatus
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @returns {Promise<Record<string, unknown>>} Safe Telegram integration state.
 * @throws {NotFoundError} When target user account does not exist.
 */
export const getTelegramStatus = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
  }

  const tg = user.integrations?.telegram || {};
  return {
    connected: Boolean(tg.connected),
    enabled: tg.enabled !== false,
    botUsername: tg.botUsername || null,
    managementChatId: tg.managementChatId || null,
    maintenanceChatId: tg.maintenanceChatId || null,
    generalChatId: tg.generalChatId || null,
    defaultFormat: tg.defaultFormat || TELEGRAM_FORMATS.TEXT,
    connectedAt: tg.connectedAt || null,
  };
};

/**
 * Verifies a candidate Telegram Bot token against Telegram's `/getMe` endpoint.
 *
 * @function verifyBotToken
 * @param {string} botToken - Candidate Telegram bot API token.
 * @returns {Promise<{ valid: true, botUsername: string, botName: string }>} Bot metadata from Telegram.
 * @throws {BadRequestError} When token format is invalid, rejected by Telegram, or times out.
 */
export const verifyBotToken = async (botToken) => {
  if (!botToken || !TELEGRAM_CONSTANTS.BOT_TOKEN_REGEX.test(botToken.trim())) {
    throw new BadRequestError('Invalid Telegram bot token format.', 'INVALID_TELEGRAM_TOKEN');
  }

  const trimmedToken = botToken.trim();
  let response;
  try {
    response = await fetch(`${TELEGRAM_API_BASE_URL}/bot${trimmedToken}/getMe`, {
      method: 'GET',
      signal: AbortSignal.timeout(EXTERNAL_TIMEOUTS_MS.TELEGRAM),
    });
  } catch (err) {
    throw new BadRequestError(
      `Unable to reach Telegram Bot API (${err.name === 'TimeoutError' ? 'timeout' : 'network error'}).`,
      'TELEGRAM_UNREACHABLE'
    );
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.ok || !data?.result) {
    throw new BadRequestError(
      data?.description || 'Telegram rejected the provided bot token.',
      'INVALID_TELEGRAM_TOKEN'
    );
  }

  return {
    valid: true,
    botUsername: data.result.username || 'bot',
    botName: data.result.first_name || 'Operon Bot',
  };
};

/**
 * Connects or updates the user's Telegram bot and destination channel routing configuration.
 * Preserves the stored encrypted botToken when omitted during updates on an existing connection.
 *
 * @function connectTelegram
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @param {{ botToken?: string, managementChatId?: string|null, maintenanceChatId?: string|null, generalChatId?: string|null, defaultFormat?: 'text'|'image' }} payload - Telegram configuration fields.
 * @returns {Promise<{ integration: Record<string, unknown>, user: Record<string, unknown> }>} Updated integration payload.
 * @throws {NotFoundError|BadRequestError|ValidationError} When user is missing, bot token is missing/invalid, or Telegram rejects verification.
 */
export const connectTelegram = async (userId, payload) => {
  const user = await User.findById(userId).select('+integrations.telegram.botToken');
  if (!user) {
    throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
  }

  const existingTg = user.integrations?.telegram || {};
  const existingDecryptedToken = decryptSecret(existingTg.botToken);
  const incomingToken = payload.botToken?.trim();

  let verifiedBotUsername = existingTg.botUsername || null;
  let effectiveToken = existingDecryptedToken || null;

  if (incomingToken) {
    const botInfo = await verifyBotToken(incomingToken);
    verifiedBotUsername = botInfo.botUsername;
    effectiveToken = incomingToken;
  } else if (!existingTg.connected || !existingDecryptedToken) {
    throw new ValidationError('Telegram bot token is required for initial connection.', [
      { field: 'botToken', message: 'Telegram bot token is required.', code: 'custom' },
    ]);
  }

  user.integrations.telegram = {
    connected: true,
    enabled: true,
    botToken: effectiveToken,
    botUsername: verifiedBotUsername,
    managementChatId:
      payload.managementChatId !== undefined
        ? normalizeTelegramChatId(payload.managementChatId)
        : existingTg.managementChatId || null,
    maintenanceChatId:
      payload.maintenanceChatId !== undefined
        ? normalizeTelegramChatId(payload.maintenanceChatId)
        : existingTg.maintenanceChatId || null,
    generalChatId:
      payload.generalChatId !== undefined
        ? normalizeTelegramChatId(payload.generalChatId)
        : existingTg.generalChatId || null,
    defaultFormat: payload.defaultFormat || existingTg.defaultFormat || TELEGRAM_FORMATS.TEXT,
    imageCardOptions: existingTg.imageCardOptions || {},
    connectedAt: existingTg.connectedAt || new Date(),
  };

  await user.save();
  const safeUser = user.toJSON();

  return {
    integration: safeUser.integrations.telegram,
    user: safeUser,
  };
};

/**
 * Toggles Telegram connector enabled state (`PATCH /users/integrations/telegram/toggle`).
 *
 * @function toggleTelegramIntegration
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @param {boolean} enabled - Activation toggle value.
 * @returns {Promise<{ enabled: boolean, integration: Record<string, unknown>, user: Record<string, unknown> }>} Updated integration payload.
 * @throws {NotFoundError|BadRequestError} When user is missing or Telegram is disconnected.
 */
export const toggleTelegramIntegration = async (userId, enabled) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
  }
  if (!user.integrations?.telegram?.connected) {
    throw new BadRequestError('Telegram integration is not connected.', 'INTEGRATION_NOT_CONNECTED');
  }

  user.integrations.telegram.enabled = Boolean(enabled);
  await user.save();
  const safeUser = user.toJSON();

  return {
    enabled: safeUser.integrations.telegram.enabled,
    integration: safeUser.integrations.telegram,
    user: safeUser,
  };
};

/**
 * Disconnects Telegram integration and clears the stored encrypted bot token and chat IDs.
 *
 * @function disconnectTelegram
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @returns {Promise<{ integration: Record<string, unknown>, user: Record<string, unknown> }>} Cleared integration payload.
 * @throws {NotFoundError} When user does not exist.
 */
export const disconnectTelegram = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
  }

  user.integrations.telegram = {
    connected: false,
    enabled: true,
    botToken: null,
    botUsername: null,
    managementChatId: null,
    maintenanceChatId: null,
    generalChatId: null,
    defaultFormat: TELEGRAM_FORMATS.TEXT,
    imageCardOptions: {},
    connectedAt: null,
  };

  await user.save();
  const safeUser = user.toJSON();

  return {
    integration: safeUser.integrations.telegram,
    user: safeUser,
  };
};

/**
 * Sends a sanitized outbound Telegram message using the user's connected bot credentials.
 *
 * @function sendTelegramMessage
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID.
 * @param {{ text: string, targetChatId?: string }} options - Message body and destination override.
 * @returns {Promise<Record<string, unknown>>} Telegram sendMessage API result.
 * @throws {NotFoundError|BadRequestError} When credentials/destination chat are missing or Telegram API fails.
 */
export const sendTelegramMessage = async (userId, { text, targetChatId }) => {
  const creds = await resolveTelegramCredentials(userId);
  const chatId = normalizeTelegramChatId(targetChatId) || creds.generalChatId || creds.managementChatId;
  if (!chatId) {
    throw new BadRequestError('No destination Telegram chat ID configured.', 'TELEGRAM_CHAT_MISSING');
  }

  const response = await fetch(`${TELEGRAM_API_BASE_URL}/bot${creds.botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: sanitizeTelegramMarkdownLinks(text),
      parse_mode: 'Markdown',
    }),
    signal: AbortSignal.timeout(EXTERNAL_TIMEOUTS_MS.TELEGRAM),
  });

  const data = await response.json();
  if (!response.ok || !data?.ok) {
    throw new BadRequestError(data?.description || 'Failed to dispatch Telegram message.', 'TELEGRAM_SEND_FAILED');
  }
  return data.result;
};

export default {
  resolveTelegramCredentials,
  normalizeTelegramChatId,
  sanitizeTelegramMarkdownLinks,
  getTelegramStatus,
  verifyBotToken,
  connectTelegram,
  toggleTelegramIntegration,
  disconnectTelegram,
  sendTelegramMessage,
};
