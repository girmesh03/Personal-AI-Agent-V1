/**
 * @module models/User
 * @description Mongoose schema and model definition for the application User.
 * Enforces single-user operational constraints, AES-256-GCM envelope encryption at rest,
 * and canonical directives naming (Protocol 22, Protocol 37).
 */

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import {
  USER_NAME_LENGTH,
  PASSWORD_MIN_LENGTH,
  POSITION_MAX_LENGTH,
  EMAIL_REGEX,
  AUTH_PROVIDERS,
  SUPPORTED_AUTH_PROVIDERS,
  AI_MODELS,
  AI_PROVIDER_CONFIG,
  MODEL_PROVIDER_MAP,
  CHAT_CONSTANTS,
  TTS_CONSTANTS,
  REPORT_CONSTANTS,
  TELEGRAM_FORMATS,
  SUPPORTED_TELEGRAM_FORMATS,
} from '../utils/constants.js';
import { encryptSecret } from '../utils/crypto.js';

/**
 * Backend-only bcrypt cost factor used strictly by User password hashing.
 * Intentionally excluded from shared client constants (Protocol 30).
 * @constant
 * @type {number}
 */
const BCRYPT_SALT_ROUNDS = 12;

/**
 * @typedef {object} IUserSettingsDirectives
 * @property {string[]} negativeVocabulary - Forbidden words strictly excluded from all outputs.
 * @property {Map<string, string>} phraseMappings - Shorthand-to-corporate wording and jargon mappings.
 * @property {string[]} userInstructions - Canonical user instructions and behavioral directives (Protocol 37).
 */

/**
 * @typedef {object} IUserSettingsAgentConfig
 * @property {string} persona - Configurable operational persona description.
 * @property {'google' | 'addis'} defaultProvider - Default foundation model provider identifier (Protocol 63).
 * @property {string} defaultModel - Default foundation model identifier (Protocol 28).
 * @property {number} defaultTemperature - Default sampling temperature constrained by provider bounds (Protocol 76).
 * @property {number} defaultThinkingBudget - Default reasoning token budget (coerced to 0 for non-thinking providers).
 * @property {'auto' | 'am' | 'en'} defaultLanguage - Default interaction language.
 */

/**
 * @typedef {object} IUserSettingsTts
 * @property {string} amharicVoice - Preferred Addis Voices 2 Amharic voice identifier.
 * @property {string} englishVoice - Preferred Addis Voices 2 English voice identifier.
 * @property {number} speed - Speech narration speed multiplier (`0.75`..`1.5`).
 * @property {boolean} autoPlay - Auto-play preference for newly generated responses.
 */

/**
 * @typedef {object} IUserSettingsReportTemplates
 * @property {string|null} singleBranch - Optional custom single-branch Markdown report template.
 * @property {string|null} multiBranch - Optional custom multi-branch Markdown digest template.
 */

/**
 * @typedef {object} IUserSettingsApiKeys
 * @property {boolean} hasGeminiKey - Presence flag indicating encrypted Google Gemini BYOK key.
 * @property {boolean} hasAddisKey - Presence flag indicating encrypted Addis AI BYOK key.
 * @property {string|null} [geminiApiKey] - Envelope-encrypted Gemini API key (`select: false`).
 * @property {string|null} [addisApiKey] - Envelope-encrypted Addis API key (`select: false`).
 */

/**
 * @typedef {object} IUserIntegrations
 * @property {{
 *   connected: boolean,
 *   enabled: boolean,
 *   cloudName: string|null,
 *   apiKey: string|null,
 *   apiSecret?: string|null,
 *   connectedAt: Date|null
 * }} cloudinary - BYOK Cloudinary workspace state.
 * @property {{
 *   connected: boolean,
 *   enabled: boolean,
 *   email: string|null,
 *   accessToken?: string|null,
 *   refreshToken?: string|null,
 *   expiryDate?: number|null,
 *   scope: string[],
 *   rootFolderId: string|null,
 *   connectedAt: Date|null
 * }} googleDrive - Google Drive OAuth connector state.
 * @property {{
 *   connected: boolean,
 *   enabled: boolean,
 *   botToken?: string|null,
 *   botUsername: string|null,
 *   managementChatId: string|null,
 *   maintenanceChatId: string|null,
 *   generalChatId: string|null,
 *   defaultFormat: 'text' | 'image',
 *   imageCardOptions: Record<string, any>,
 *   connectedAt: Date|null
 * }} telegram - Telegram Bot connector state.
 */

/**
 * @typedef {object} IUserSettings
 * @property {string} sttEngine - Default Speech-to-Text engine.
 * @property {IUserSettingsAgentConfig} agentConfig - Agent persona and default reasoning configuration.
 * @property {IUserSettingsTts} tts - Text-to-speech preferences.
 * @property {IUserSettingsReportTemplates} reportTemplates - Report structure layout templates.
 * @property {IUserSettingsDirectives} directives - User vocabulary rules, constraints, and instructions.
 * @property {IUserSettingsApiKeys} apiKeys - BYOK credential flags and encrypted storage references.
 */

/**
 * @typedef {object} IUser
 * @property {import('mongoose').Types.ObjectId} _id - Unique user ID.
 * @property {string} firstName - User first name (2-50 chars).
 * @property {string} lastName - User last name (2-50 chars).
 * @property {string} email - Unique lowercase email address.
 * @property {string} password - Bcrypt hashed password (hidden by default).
 * @property {'local' | 'google' | 'both'} authProvider - Active authentication methods linked to account.
 * @property {boolean} isPasswordSet - False for passwordless Google SSO accounts until initial password set.
 * @property {string} position - Job position (default: empty string '', max 100 chars).
 * @property {string|null} avatar - Profile avatar image URL or asset reference placeholder.
 * @property {string|null} avatarPublicId - Cloudinary public identifier owning the persisted avatar asset.
 * @property {IUserSettings} settings - User operational settings, STT/TTS, templates, BYOK flags, and directives.
 * @property {IUserIntegrations} integrations - Connected third-party cloud service states.
 * @property {string} fullName - Virtual property combining first and last name.
 * @property {Date} createdAt - Timestamp of user creation.
 * @property {Date} updatedAt - Timestamp of last user update.
 */

/**
 * Shared Mongoose output transform stripping credentials/internal keys
 * and converting Map structures to plain JSON-serializable objects.
 *
 * @function transformUserOutput
 * @param {unknown} _doc - Source Mongoose document.
 * @param {Record<string, any>} ret - Serialized plain object.
 * @returns {Record<string, any>} Sanitized user representation.
 */
const transformUserOutput = (_doc, ret) => {
  delete ret.__v;
  delete ret.id;
  delete ret.password;

  if (ret.integrations?.cloudinary) {
    delete ret.integrations.cloudinary.apiSecret;
  }
  if (ret.integrations?.googleDrive) {
    delete ret.integrations.googleDrive.accessToken;
    delete ret.integrations.googleDrive.refreshToken;
    delete ret.integrations.googleDrive.expiryDate;
  }
  if (ret.integrations?.telegram) {
    delete ret.integrations.telegram.botToken;
  }

  if (ret.settings?.directives?.phraseMappings instanceof Map) {
    ret.settings.directives.phraseMappings = Object.fromEntries(ret.settings.directives.phraseMappings);
  }

  if (ret.settings?.apiKeys) {
    const hasGeminiKey = ret.settings.apiKeys.geminiApiKey !== undefined
      ? Boolean(ret.settings.apiKeys.geminiApiKey)
      : Boolean(ret.settings.apiKeys.hasGeminiKey);
    const hasAddisKey = ret.settings.apiKeys.addisApiKey !== undefined
      ? Boolean(ret.settings.apiKeys.addisApiKey)
      : Boolean(ret.settings.apiKeys.hasAddisKey);
    delete ret.settings.apiKeys.geminiApiKey;
    delete ret.settings.apiKeys.addisApiKey;
    ret.settings.apiKeys.hasGeminiKey = hasGeminiKey;
    ret.settings.apiKeys.hasAddisKey = hasAddisKey;
  } else if (ret.settings) {
    ret.settings.apiKeys = {
      hasGeminiKey: false,
      hasAddisKey: false,
    };
  }
  return ret;
};

/** @type {import('mongoose').Schema<IUser>} */
const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: [true, 'First name is required.'],
      trim: true,
      minlength: [USER_NAME_LENGTH.MIN, `First name must be at least ${USER_NAME_LENGTH.MIN} characters.`],
      maxlength: [USER_NAME_LENGTH.MAX, `First name cannot exceed ${USER_NAME_LENGTH.MAX} characters.`],
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required.'],
      trim: true,
      minlength: [USER_NAME_LENGTH.MIN, `Last name must be at least ${USER_NAME_LENGTH.MIN} characters.`],
      maxlength: [USER_NAME_LENGTH.MAX, `Last name cannot exceed ${USER_NAME_LENGTH.MAX} characters.`],
    },
    email: {
      type: String,
      required: [true, 'Email address is required.'],
      lowercase: true,
      trim: true,
      match: [EMAIL_REGEX, 'Please provide a valid email address.'],
    },
    password: {
      type: String,
      required: [true, 'Password is required.'],
      minlength: [PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`],
      select: false,
    },
    authProvider: {
      type: String,
      enum: SUPPORTED_AUTH_PROVIDERS,
      default: AUTH_PROVIDERS.LOCAL,
    },
    isPasswordSet: {
      type: Boolean,
      default: true,
    },
    position: {
      type: String,
      default: '',
      trim: true,
      maxlength: [POSITION_MAX_LENGTH, `Position cannot exceed ${POSITION_MAX_LENGTH} characters.`],
    },
    avatar: {
      type: String,
      default: null,
    },
    avatarPublicId: {
      type: String,
      default: null,
      trim: true,
    },
    settings: {
      sttEngine: {
        type: String,
        enum: CHAT_CONSTANTS.STT_ENGINES,
        default: CHAT_CONSTANTS.DEFAULT_STT_ENGINE,
      },
      agentConfig: {
        persona: {
          type: String,
          default: CHAT_CONSTANTS.DEFAULT_PERSONA,
          trim: true,
          maxlength: [
            CHAT_CONSTANTS.PERSONA_MAX_LENGTH,
            `Persona cannot exceed ${CHAT_CONSTANTS.PERSONA_MAX_LENGTH} characters.`,
          ],
        },
        defaultProvider: {
          type: String,
          enum: CHAT_CONSTANTS.SUPPORTED_PROVIDERS,
          default() {
            return (
              MODEL_PROVIDER_MAP[this.settings?.agentConfig?.defaultModel] ||
              CHAT_CONSTANTS.DEFAULT_PROVIDER
            );
          },
        },
        defaultModel: {
          type: String,
          enum: CHAT_CONSTANTS.SUPPORTED_MODELS,
          default() {
            return (
              AI_MODELS[this.settings?.agentConfig?.defaultProvider]?.DEFAULT ||
              CHAT_CONSTANTS.DEFAULT_MODEL
            );
          },
        },
        defaultTemperature: {
          type: Number,
          default: CHAT_CONSTANTS.DEFAULT_TEMPERATURE,
          min: CHAT_CONSTANTS.MIN_TEMPERATURE,
          max: CHAT_CONSTANTS.MAX_TEMPERATURE,
        },
        defaultThinkingBudget: {
          type: Number,
          default: CHAT_CONSTANTS.DEFAULT_THINKING_BUDGET,
          min: CHAT_CONSTANTS.MIN_THINKING_BUDGET,
          max: CHAT_CONSTANTS.MAX_THINKING_BUDGET,
        },
        defaultLanguage: {
          type: String,
          enum: CHAT_CONSTANTS.SUPPORTED_LANGUAGES,
          default: CHAT_CONSTANTS.DEFAULT_LANGUAGE,
        },
      },
      tts: {
        amharicVoice: {
          type: String,
          default: TTS_CONSTANTS.DEFAULT_AMHARIC_VOICE,
          trim: true,
        },
        englishVoice: {
          type: String,
          default: TTS_CONSTANTS.DEFAULT_ENGLISH_VOICE,
          trim: true,
        },
        speed: {
          type: Number,
          default: TTS_CONSTANTS.DEFAULT_SPEED,
          min: TTS_CONSTANTS.MIN_SPEED,
          max: TTS_CONSTANTS.MAX_SPEED,
        },
        autoPlay: {
          type: Boolean,
          default: false,
        },
      },
      reportTemplates: {
        singleBranch: {
          type: String,
          default: null,
          trim: true,
          maxlength: [
            REPORT_CONSTANTS.TEMPLATE_MAX_LENGTH,
            `Single branch template cannot exceed ${REPORT_CONSTANTS.TEMPLATE_MAX_LENGTH} characters.`,
          ],
        },
        multiBranch: {
          type: String,
          default: null,
          trim: true,
          maxlength: [
            REPORT_CONSTANTS.TEMPLATE_MAX_LENGTH,
            `Multi branch template cannot exceed ${REPORT_CONSTANTS.TEMPLATE_MAX_LENGTH} characters.`,
          ],
        },
      },
      directives: {
        negativeVocabulary: [{ type: String, trim: true }],
        phraseMappings: { type: Map, of: String, default: () => new Map() },
        userInstructions: [{ type: String, trim: true }],
      },
      apiKeys: {
        hasGeminiKey: { type: Boolean, default: false },
        hasAddisKey: { type: Boolean, default: false },
        geminiApiKey: { type: String, default: null, trim: true, select: false },
        addisApiKey: { type: String, default: null, trim: true, select: false },
      },
    },
    integrations: {
      cloudinary: {
        connected: { type: Boolean, default: false },
        enabled: { type: Boolean, default: true },
        cloudName: { type: String, default: null, trim: true },
        apiKey: { type: String, default: null, trim: true },
        apiSecret: { type: String, default: null, trim: true, select: false },
        connectedAt: { type: Date, default: null },
      },
      googleDrive: {
        connected: { type: Boolean, default: false },
        enabled: { type: Boolean, default: true },
        email: { type: String, default: null },
        accessToken: { type: String, default: null, select: false },
        refreshToken: { type: String, default: null, select: false },
        expiryDate: { type: Number, default: null, select: false },
        scope: [{ type: String }],
        rootFolderId: { type: String, default: null },
        connectedAt: { type: Date, default: null },
      },
      telegram: {
        connected: { type: Boolean, default: false },
        enabled: { type: Boolean, default: true },
        botToken: { type: String, default: null, trim: true, select: false },
        botUsername: { type: String, default: null, trim: true },
        managementChatId: { type: String, default: null, trim: true },
        maintenanceChatId: { type: String, default: null, trim: true },
        generalChatId: { type: String, default: null, trim: true },
        defaultFormat: {
          type: String,
          enum: SUPPORTED_TELEGRAM_FORMATS,
          default: TELEGRAM_FORMATS.TEXT,
        },
        imageCardOptions: {
          type: Object,
          default: {},
        },
        connectedAt: { type: Date, default: null },
      },
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: transformUserOutput,
    },
    toObject: {
      virtuals: true,
      transform: transformUserOutput,
    },
  }
);

// Explicit schema-level unique index on email
userSchema.index({ email: 1 }, { unique: true });

/**
 * Virtual getter for the user's computed full name.
 * @memberof userSchema
 * @returns {string} Combined first and last name.
 */
userSchema.virtual('fullName').get(function () {
  const name = [this.firstName, this.lastName].filter(Boolean).join(' ').trim();
  return name || undefined;
});

/**
 * Mongoose pre-validate hook enforcing provider-model alignment and provider capability limits (Protocols 63, 76).
 *
 * @function preValidateAgentConfig
 * @this {import('mongoose').HydratedDocument<IUser>}
 * @returns {void}
 */
userSchema.pre('validate', function () {
  const agentConfig = this.settings?.agentConfig;
  if (!agentConfig) return;

  const modelProvider = MODEL_PROVIDER_MAP[agentConfig.defaultModel];
  if (modelProvider) {
    if (
      !agentConfig.defaultProvider ||
      (!this.isNew &&
        this.isModified('settings.agentConfig.defaultModel') &&
        !this.isModified('settings.agentConfig.defaultProvider'))
    ) {
      agentConfig.defaultProvider = modelProvider;
    } else if (
      !this.isNew &&
      this.isModified('settings.agentConfig.defaultProvider') &&
      !this.isModified('settings.agentConfig.defaultModel') &&
      AI_MODELS[agentConfig.defaultProvider]
    ) {
      agentConfig.defaultModel = AI_MODELS[agentConfig.defaultProvider].DEFAULT;
    } else if (agentConfig.defaultProvider !== modelProvider) {
      this.invalidate(
        'settings.agentConfig.defaultModel',
        `Model "${agentConfig.defaultModel}" belongs to provider "${modelProvider}", not "${agentConfig.defaultProvider}".`
      );
      return;
    }
  }

  const providerConfig = AI_PROVIDER_CONFIG[agentConfig.defaultProvider];
  if (!providerConfig) return;

  if (!providerConfig.capabilities.thinking) {
    agentConfig.defaultThinkingBudget = 0;
  }

  if (typeof agentConfig.defaultTemperature === 'number') {
    const { min, max } = providerConfig.temperature;
    if (agentConfig.defaultTemperature < min || agentConfig.defaultTemperature > max) {
      this.invalidate(
        'settings.agentConfig.defaultTemperature',
        `Temperature for provider "${providerConfig.label}" must be between ${min} and ${max}.`
      );
    }
  }
});

/**
 * Mongoose pre-save hook to synchronize BYOK status flags and envelope-encrypt secrets (Protocol 22).
 *
 * @function preSaveEncryptCredentials
 * @this {import('mongoose').HydratedDocument<IUser>}
 * @returns {void}
 */
userSchema.pre('save', function () {
  if (this.settings?.apiKeys) {
    if (this.isModified('settings.apiKeys.geminiApiKey')) {
      const encryptedGemini = encryptSecret(this.settings.apiKeys.geminiApiKey);
      this.settings.apiKeys.geminiApiKey = encryptedGemini;
      this.settings.apiKeys.hasGeminiKey = Boolean(encryptedGemini);
    }

    if (this.isModified('settings.apiKeys.addisApiKey')) {
      const encryptedAddis = encryptSecret(this.settings.apiKeys.addisApiKey);
      this.settings.apiKeys.addisApiKey = encryptedAddis;
      this.settings.apiKeys.hasAddisKey = Boolean(encryptedAddis);
    }
  }

  // Envelope-encrypt integration secrets if modified
  if (this.isModified('integrations.cloudinary.apiSecret') && this.integrations?.cloudinary?.apiSecret) {
    this.integrations.cloudinary.apiSecret = encryptSecret(this.integrations.cloudinary.apiSecret);
  }
  if (this.isModified('integrations.telegram.botToken') && this.integrations?.telegram?.botToken) {
    this.integrations.telegram.botToken = encryptSecret(this.integrations.telegram.botToken);
  }
  if (this.isModified('integrations.googleDrive.accessToken') && this.integrations?.googleDrive?.accessToken) {
    this.integrations.googleDrive.accessToken = encryptSecret(this.integrations.googleDrive.accessToken);
  }
  if (this.isModified('integrations.googleDrive.refreshToken') && this.integrations?.googleDrive?.refreshToken) {
    this.integrations.googleDrive.refreshToken = encryptSecret(this.integrations.googleDrive.refreshToken);
  }
});

/**
 * Mongoose pre-save hook to hash user password using bcrypt with salt factor 12.
 *
 * @function preSaveHashPassword
 * @this {import('mongoose').HydratedDocument<IUser>}
 * @returns {Promise<void>}
 */
userSchema.pre('save', async function () {
  if (!this.isModified('password')) {
    return;
  }

  const salt = await bcrypt.genSalt(BCRYPT_SALT_ROUNDS);
  this.password = await bcrypt.hash(this.password, salt);
});

/**
 * Compares an incoming plain-text password with the stored bcrypt hash.
 * Single canonical password comparison method (zero aliases).
 *
 * @function matchPassword
 * @memberof userSchema.methods
 * @param {string} enteredPassword - Candidate plain-text password.
 * @returns {Promise<boolean>} True if password matches hash, false otherwise.
 */
userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

/** @type {import('mongoose').Model<IUser>} */
export const User = mongoose.model('User', userSchema);
export default User;
