/**
 * @module utils/constants
 * @description Centralized backend constants, validation boundaries, HTTP status codes,
 * and multi-provider AI configuration matrices in 1-to-1 parity with client constants (Protocols 8, 27, 28, 63, 69, 76).
 */

/**
 * Standard HTTP Status Codes.
 * Strict naming invariant: 0 is NETWORK, 401 is exclusively UNAUTHENTICATED (never UNAUTHORIZED), and 422 is VALIDATION.
 * @constant
 * @type {Readonly<Record<string, number>>}
 */
export const HTTP_STATUS = Object.freeze({
  NETWORK: 0,
  OK: 200,
  CREATED: 201,
  ACCEPTED: 202,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
  VALIDATION: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
  GATEWAY_TIMEOUT: 504,
});

/**
 * Standard email validation regular expression.
 * @constant
 * @type {RegExp}
 */
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Name length boundaries for user profile validation.
 * @constant
 * @type {Readonly<{ MIN: number, MAX: number }>}
 */
export const USER_NAME_LENGTH = Object.freeze({
  MIN: 2,
  MAX: 50,
});

/**
 * Minimum password length requirement enforced across registration, profile updates, and schema validation.
 * @constant
 * @type {number}
 */
export const PASSWORD_MIN_LENGTH = 8;

/**
 * Maximum password length boundary enforced across registration and password update schemas.
 * @constant
 * @type {number}
 */
export const PASSWORD_MAX_LENGTH = 128;

/**
 * Password complexity regular expression requiring lowercase, uppercase, digit, and special character.
 * @constant
 * @type {RegExp}
 */
export const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]).{8,128}$/;

/**
 * Maximum character length allowed for optional user position titles.
 * @constant
 * @type {number}
 */
export const POSITION_MAX_LENGTH = 100;

/**
 * Option A Direct-to-Cloudinary signed avatar upload limits and target metadata (Protocols 43, 72).
 * @constant
 * @type {Readonly<{
 *   MAX_SIZE_BYTES: number,
 *   MAX_DIMENSION: number,
 *   OUTPUT_MIME: string,
 *   OUTPUT_QUALITY: number,
 *   CLOUDINARY_FOLDER: string,
 *   CLOUDINARY_HOST: string
 * }>}
 */
export const AVATAR_CONSTANTS = Object.freeze({
  MAX_SIZE_BYTES: 5 * 1024 * 1024,
  MAX_DIMENSION: 512,
  OUTPUT_MIME: 'image/webp',
  OUTPUT_QUALITY: 0.85,
  CLOUDINARY_FOLDER: 'operon/avatars',
  CLOUDINARY_HOST: 'res.cloudinary.com',
});

/**
 * Supported third-party integration service route identifiers (Protocol 66).
 * @constant
 * @type {Readonly<{ CLOUDINARY: 'cloudinary', GOOGLE_DRIVE: 'google-drive', TELEGRAM: 'telegram' }>}
 */
export const INTEGRATION_SERVICES = Object.freeze({
  CLOUDINARY: 'cloudinary',
  GOOGLE_DRIVE: 'google-drive',
  TELEGRAM: 'telegram',
});

/**
 * Frozen list of supported integration service identifiers.
 * @constant
 * @type {readonly ('cloudinary' | 'google-drive' | 'telegram')[]}
 */
export const SUPPORTED_INTEGRATION_SERVICES = Object.freeze(Object.values(INTEGRATION_SERVICES));

/**
 * Telegram integration bot formatting and channel normalization constants.
 * @constant
 * @type {Readonly<{
 *   BOT_TOKEN_REGEX: RegExp,
 *   CHANNEL_ID_REGEX: RegExp,
 *   SUPERGROUP_PREFIX: string,
 *   MIN_CHANNEL_DIGITS: number
 * }>}
 */
export const TELEGRAM_CONSTANTS = Object.freeze({
  BOT_TOKEN_REGEX: /^\d+:[A-Za-z0-9_-]{20,}$/,
  CHANNEL_ID_REGEX: /^(@[A-Za-z0-9_]{5,}|-?\d{5,20})$/,
  SUPERGROUP_PREFIX: '-100',
  MIN_CHANNEL_DIGITS: 9,
});

/**
 * Behavioral directives array and mapping size bounds (Protocol 37).
 * @constant
 * @type {Readonly<{
 *   MAX_NEGATIVE_WORDS: number,
 *   MAX_PHRASE_MAPPINGS: number,
 *   MAX_USER_INSTRUCTIONS: number,
 *   MAX_ITEM_LENGTH: number,
 *   MAX_MAPPING_KEY_LENGTH: number
 * }>}
 */
export const DIRECTIVES_CONSTANTS = Object.freeze({
  MAX_NEGATIVE_WORDS: 100,
  MAX_PHRASE_MAPPINGS: 100,
  MAX_USER_INSTRUCTIONS: 50,
  MAX_ITEM_LENGTH: 500,
  MAX_MAPPING_KEY_LENGTH: 100,
});

/**
 * Exact confirmation phrase required to execute permanent Three-Tier account deletion (Protocol 42).
 * @constant
 * @type {string}
 */
export const ACCOUNT_DELETION_CONFIRMATION = 'DELETE';

/**
 * Supported authentication provider modes persisted on User records.
 * @constant
 * @type {Readonly<{ LOCAL: 'local', GOOGLE: 'google', BOTH: 'both' }>}
 */
export const AUTH_PROVIDERS = Object.freeze({
  LOCAL: 'local',
  GOOGLE: 'google',
  BOTH: 'both',
});

/**
 * Frozen list of supported authentication provider modes.
 * @constant
 * @type {readonly ('local' | 'google' | 'both')[]}
 */
export const SUPPORTED_AUTH_PROVIDERS = Object.freeze(Object.values(AUTH_PROVIDERS));

/**
 * Canonical AI foundation model provider identifiers (Protocols 63, 69).
 * @constant
 * @type {Readonly<{ GOOGLE: 'google', ADDIS: 'addis' }>}
 */
export const AI_PROVIDERS = Object.freeze({
  GOOGLE: 'google',
  ADDIS: 'addis',
});

/**
 * Frozen list of supported AI foundation model providers.
 * @constant
 * @type {readonly ('google' | 'addis')[]}
 */
export const SUPPORTED_AI_PROVIDERS = Object.freeze(Object.values(AI_PROVIDERS));

/**
 * Authoritative AI foundation model rosters strictly namespaced by provider (Protocols 28, 69).
 * Pure verified models only; zero legacy (gemini-2.5-*) or phantom (gemini-3.5-flash) endpoints.
 * Zero root fallback/default aliases inside AI_MODELS.
 * @constant
 * @type {Readonly<{
 *   google: Readonly<{ DEFAULT: string, PRO: string, FALLBACK: string, MODELS: readonly string[] }>,
 *   addis: Readonly<{ DEFAULT: string, PRO: string, FALLBACK: string, MODELS: readonly string[] }>
 * }>}
 */
export const AI_MODELS = Object.freeze({
  [AI_PROVIDERS.GOOGLE]: Object.freeze({
    DEFAULT: 'gemini-3.1-flash-lite',
    PRO: 'gemini-3.8-flash',
    FALLBACK: 'gemini-3-flash-preview',
    MODELS: Object.freeze([
      'gemini-3.1-flash-lite',
      'gemini-3.8-flash',
      'gemini-3-flash-preview',
    ]),
  }),
  [AI_PROVIDERS.ADDIS]: Object.freeze({
    DEFAULT: 'addis-1',
    PRO: 'addis-1',
    FALLBACK: 'addis-1',
    MODELS: Object.freeze(['addis-1']),
  }),
});

/**
 * Global flat frozen array combining all verified model identifiers across providers (Protocol 69).
 * @constant
 * @type {readonly string[]}
 */
export const SUPPORTED_AI_MODELS = Object.freeze(
  Object.values(AI_MODELS).flatMap((providerEntry) => providerEntry.MODELS)
);

/**
 * Dynamic lookup map resolving any supported model identifier to its owning provider key (Protocol 69).
 * @constant
 * @type {Readonly<Record<string, 'google' | 'addis'>>}
 */
export const MODEL_PROVIDER_MAP = Object.freeze(
  Object.fromEntries(
    Object.entries(AI_MODELS).flatMap(([provider, providerEntry]) =>
      providerEntry.MODELS.map((modelId) => [modelId, provider])
    )
  )
);

/**
 * Canonical human-friendly display labels for supported AI foundation models.
 * @constant
 * @type {Readonly<Record<string, string>>}
 */
export const AI_MODEL_LABELS = Object.freeze({
  [AI_MODELS[AI_PROVIDERS.GOOGLE].DEFAULT]: 'Gemini 3.1 Flash Lite',
  [AI_MODELS[AI_PROVIDERS.GOOGLE].PRO]: 'Gemini 3.8 Flash',
  [AI_MODELS[AI_PROVIDERS.GOOGLE].FALLBACK]: 'Gemini 3 Flash Preview',
  [AI_MODELS[AI_PROVIDERS.ADDIS].DEFAULT]: 'Addis 1 (Amharic)',
});

/**
 * Per-provider LangChain constructor options, bounds, and runtime capabilities (Protocols 63, 76).
 * Scoped strictly to properties consumed by @langchain/google (ChatGoogle), @langchain/openai (ChatOpenAI),
 * schema validation, and UI controls—zero unused or conflicting transport fields.
 * @constant
 * @type {Readonly<Record<'google' | 'addis', Record<string, any>>>}
 */
export const AI_PROVIDER_CONFIG = Object.freeze({
  [AI_PROVIDERS.GOOGLE]: Object.freeze({
    id: AI_PROVIDERS.GOOGLE,
    label: 'Google Gemini',
    byokFlag: 'hasGeminiKey',
    maxRetries: 2,
    capabilities: Object.freeze({
      thinking: true,
      vision: true,
    }),
    thinkingBudget: Object.freeze({
      min: 0,
      max: 24576,
      step: 512,
      default: 0,
    }),
    temperature: Object.freeze({
      min: 0.0,
      max: 2.0,
      step: 0.1,
      default: 0.2,
    }),
    failoverChain: Object.freeze([
      AI_MODELS[AI_PROVIDERS.GOOGLE].DEFAULT,
      AI_MODELS[AI_PROVIDERS.GOOGLE].FALLBACK,
      AI_MODELS[AI_PROVIDERS.GOOGLE].PRO,
    ]),
  }),
  [AI_PROVIDERS.ADDIS]: Object.freeze({
    id: AI_PROVIDERS.ADDIS,
    label: 'Addis AI',
    byokFlag: 'hasAddisKey',
    baseURL: 'https://api.addisassistant.com/v1',
    maxRetries: 3,
    capabilities: Object.freeze({
      thinking: false,
      vision: false,
    }),
    thinkingBudget: Object.freeze({
      min: 0,
      max: 0,
      step: 0,
      default: 0,
    }),
    temperature: Object.freeze({
      min: 0.0,
      max: 1.0,
      step: 0.1,
      default: 0.2,
    }),
    failoverChain: Object.freeze([AI_MODELS[AI_PROVIDERS.ADDIS].DEFAULT]),
  }),
});

/**
 * Per-model capability overrides and defaults compiled from provider configurations.
 * Enables fine-grained per-model tuning (e.g. Lite vs Pro reasoning defaults) without branching code.
 * @constant
 * @type {Readonly<Record<string, Record<string, any>>>}
 */
export const AI_MODEL_CONFIG = Object.freeze(
  Object.fromEntries(
    [
      { id: AI_MODELS[AI_PROVIDERS.GOOGLE].DEFAULT, tier: 'fast', thinkingDefault: 0 },
      { id: AI_MODELS[AI_PROVIDERS.GOOGLE].PRO, tier: 'pro', thinkingDefault: 2048 },
      { id: AI_MODELS[AI_PROVIDERS.GOOGLE].FALLBACK, tier: 'fallback', thinkingDefault: 0 },
      { id: AI_MODELS[AI_PROVIDERS.ADDIS].DEFAULT, tier: 'regional', thinkingDefault: 0 },
    ].map(({ id, tier, thinkingDefault }) => {
      const provider = MODEL_PROVIDER_MAP[id];
      const providerConfig = AI_PROVIDER_CONFIG[provider];
      return [
        id,
        Object.freeze({
          id,
          provider,
          label: AI_MODEL_LABELS[id],
          tier,
          maxRetries: providerConfig.maxRetries,
          capabilities: providerConfig.capabilities,
          thinkingBudget: Object.freeze({
            ...providerConfig.thinkingBudget,
            default: providerConfig.capabilities.thinking ? thinkingDefault : 0,
          }),
          temperature: providerConfig.temperature,
        }),
      ];
    })
  )
);

/**
 * Canonical Speech-to-Text (STT) engine identifiers.
 * @constant
 * @type {Readonly<{ ADDIS_AI: 'addis_ai', GEMINI_FLASH: string, GEMINI_FLASH_LITE: string }>}
 */
export const STT_ENGINES = Object.freeze({
  ADDIS_AI: 'addis_ai',
  GEMINI_FLASH: AI_MODELS[AI_PROVIDERS.GOOGLE].PRO,
  GEMINI_FLASH_LITE: AI_MODELS[AI_PROVIDERS.GOOGLE].DEFAULT,
});

/**
 * Frozen list of supported STT engine identifiers.
 * @constant
 * @type {readonly string[]}
 */
export const SUPPORTED_STT_ENGINES = Object.freeze(Object.values(STT_ENGINES));

/**
 * Canonical display labels for Speech-to-Text (STT) engines.
 * @constant
 * @type {Readonly<Record<string, string>>}
 */
export const STT_ENGINE_LABELS = Object.freeze({
  [STT_ENGINES.ADDIS_AI]: 'Addis AI',
  [STT_ENGINES.GEMINI_FLASH]: AI_MODEL_LABELS[STT_ENGINES.GEMINI_FLASH],
  [STT_ENGINES.GEMINI_FLASH_LITE]: AI_MODEL_LABELS[STT_ENGINES.GEMINI_FLASH_LITE],
});

/**
 * Addis Voices 2 Text-to-Speech (TTS) configuration defaults, endpoints, and bounds.
 * @constant
 * @type {Readonly<{
 *   ADDIS_TTS_ENDPOINT: string,
 *   ADDIS_VOICES_ENDPOINT: string,
 *   DEFAULT_AMHARIC_VOICE: string,
 *   DEFAULT_ENGLISH_VOICE: string,
 *   DEFAULT_SPEED: number,
 *   MIN_SPEED: number,
 *   MAX_SPEED: number,
 *   MAX_TEXT_LENGTH: number,
 *   VOICES_CACHE_TTL_MS: number
 * }>}
 */
export const TTS_CONSTANTS = Object.freeze({
  ADDIS_TTS_ENDPOINT: 'https://api.addisassistant.com/api/v1/voice/generations',
  ADDIS_VOICES_ENDPOINT: 'https://api.addisassistant.com/api/v1/voice/voices',
  DEFAULT_AMHARIC_VOICE: 'am-hamen',
  DEFAULT_ENGLISH_VOICE: 'en-emma',
  DEFAULT_SPEED: 1.0,
  MIN_SPEED: 0.75,
  MAX_SPEED: 1.5,
  MAX_TEXT_LENGTH: 5000,
  VOICES_CACHE_TTL_MS: 3600 * 1000,
});

/**
 * Provider-aware conversational runtime configuration defaults, boundaries, and limits (Protocols 69, 76).
 * @constant
 * @type {Readonly<Record<string, any>>}
 */
export const CHAT_CONSTANTS = Object.freeze({
  DEFAULT_PROVIDER: AI_PROVIDERS.GOOGLE,
  SUPPORTED_PROVIDERS: SUPPORTED_AI_PROVIDERS,
  DEFAULT_MODEL: AI_MODELS[AI_PROVIDERS.GOOGLE].DEFAULT,
  SUPPORTED_MODELS: SUPPORTED_AI_MODELS,
  MODEL_PROVIDER_MAP,
  PROVIDERS: AI_PROVIDER_CONFIG,
  MODELS: AI_MODEL_CONFIG,
  STT_ENGINES: SUPPORTED_STT_ENGINES,
  DEFAULT_STT_ENGINE: STT_ENGINES.ADDIS_AI,
  DEFAULT_THINKING_BUDGET: AI_PROVIDER_CONFIG[AI_PROVIDERS.GOOGLE].thinkingBudget.default,
  MIN_THINKING_BUDGET: AI_PROVIDER_CONFIG[AI_PROVIDERS.GOOGLE].thinkingBudget.min,
  MAX_THINKING_BUDGET: AI_PROVIDER_CONFIG[AI_PROVIDERS.GOOGLE].thinkingBudget.max,
  DEFAULT_TEMPERATURE: AI_PROVIDER_CONFIG[AI_PROVIDERS.GOOGLE].temperature.default,
  MIN_TEMPERATURE: 0.0,
  MAX_TEMPERATURE: 2.0,
  TEMPERATURE_STEP: 0.1,
  DEFAULT_LANGUAGE: 'auto',
  SUPPORTED_LANGUAGES: Object.freeze(['auto', 'am', 'en']),
  DEFAULT_PERSONA: 'Professional Operational Assistant',
  PERSONA_MAX_LENGTH: 2000,
  TITLE_MAX_LENGTH: 100,
  MAX_MESSAGE_LENGTH: 10000,
});

/**
 * Operational report configuration thresholds shared with User report templates.
 * @constant
 * @type {Readonly<{ TEMPLATE_MAX_LENGTH: number }>}
 */
export const REPORT_CONSTANTS = Object.freeze({
  TEMPLATE_MAX_LENGTH: 5000,
});

/**
 * Supported Telegram outbound formatting modes persisted on User integration preferences.
 * @constant
 * @type {Readonly<{ TEXT: 'text', IMAGE: 'image' }>}
 */
export const TELEGRAM_FORMATS = Object.freeze({
  TEXT: 'text',
  IMAGE: 'image',
});

/**
 * Frozen list of supported Telegram formatting modes.
 * @constant
 * @type {readonly ('text' | 'image')[]}
 */
export const SUPPORTED_TELEGRAM_FORMATS = Object.freeze(Object.values(TELEGRAM_FORMATS));

/**
 * ============================================================================
 * Backend-Only Transport, Security & External Connector Constants (Protocol 30)
 * Excluded from shared client constants to avoid leaking server mechanics.
 * ============================================================================
 */

/**
 * Upstream HTTP request timeouts (milliseconds) passed to AbortSignal.timeout (Protocol 77).
 * @constant
 * @type {Readonly<{ GOOGLE_OAUTH: number, GOOGLE_DRIVE: number, TELEGRAM: number, CLOUDINARY: number }>}
 */
export const EXTERNAL_TIMEOUTS_MS = Object.freeze({
  GOOGLE_OAUTH: 10000,
  GOOGLE_DRIVE: 15000,
  TELEGRAM: 10000,
  CLOUDINARY: 15000,
});

/**
 * Express rate-limit windows and quotas guarding authentication and OAuth initiation routes.
 * Disabled/relaxed cleanly only when explicitly bypassed in non-rate-limit functional assertions if needed.
 * @constant
 * @type {Readonly<{ WINDOW_MS: number, MAX_REQUESTS: number, SSO_WINDOW_MS: number, SSO_MAX_REQUESTS: number }>}
 */
export const AUTH_RATE_LIMIT = Object.freeze({
  WINDOW_MS: 15 * 60 * 1000,
  MAX_REQUESTS: 100,
  SSO_WINDOW_MS: 15 * 60 * 1000,
  SSO_MAX_REQUESTS: 100,
});

/**
 * Google OAuth 2.0 endpoints and scope requirements for SSO and Google Drive connectors.
 * @constant
 * @type {Readonly<{
 *   AUTH_BASE_URL: string,
 *   TOKEN_URL: string,
 *   USERINFO_URL: string,
 *   REVOKE_URL: string,
 *   DRIVE_API_BASE_URL: string,
 *   SSO_SCOPES: readonly string[],
 *   DRIVE_SCOPES: readonly string[]
 * }>}
 */
export const GOOGLE_OAUTH_CONSTANTS = Object.freeze({
  AUTH_BASE_URL: 'https://accounts.google.com/o/oauth2/v2/auth',
  TOKEN_URL: 'https://oauth2.googleapis.com/token',
  USERINFO_URL: 'https://www.googleapis.com/oauth2/v2/userinfo',
  REVOKE_URL: 'https://oauth2.googleapis.com/revoke',
  DRIVE_API_BASE_URL: 'https://www.googleapis.com/drive/v3',
  SSO_SCOPES: Object.freeze(['openid', 'email', 'profile']),
  DRIVE_SCOPES: Object.freeze([
    'https://www.googleapis.com/auth/drive.file',
    'https://www.googleapis.com/auth/documents',
    'https://www.googleapis.com/auth/spreadsheets',
    'https://www.googleapis.com/auth/userinfo.email',
  ]),
});

/**
 * Cloudinary REST Admin/Upload endpoints and batch thresholds (Protocols 43, 72).
 * @constant
 * @type {Readonly<{ API_BASE_URL: string, MAX_BATCH_DESTROY: number }>}
 */
export const CLOUDINARY_API_CONSTANTS = Object.freeze({
  API_BASE_URL: 'https://api.cloudinary.com/v1_1',
  MAX_BATCH_DESTROY: 100,
});

/**
 * Official Telegram Bot API origin URL.
 * @constant
 * @type {string}
 */
export const TELEGRAM_API_BASE_URL = 'https://api.telegram.org';
