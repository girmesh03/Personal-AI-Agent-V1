/**
 * @module utils/constants
 * @description Centralized client-side constants, validation boundaries, HTTP status codes,
 * and multi-provider AI configuration matrices in 1-to-1 parity with backend constants (Protocols 8, 27, 28, 63, 69, 76).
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
