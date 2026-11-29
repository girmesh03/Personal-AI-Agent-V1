/**
 * @module validations/userValidation
 * @description Strict Zod 4 schemas guarding User profile, Option A Cloudinary avatar upload,
 * password lifecycle, unified BYOK/agent config, behavioral directives (Protocol 37), and account deletion (Protocol 42).
 */

import { z } from 'zod';
import {
  EMAIL_REGEX,
  USER_NAME_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_REGEX,
  POSITION_MAX_LENGTH,
  AVATAR_CONSTANTS,
  SUPPORTED_AI_PROVIDERS,
  SUPPORTED_AI_MODELS,
  MODEL_PROVIDER_MAP,
  AI_PROVIDER_CONFIG,
  SUPPORTED_STT_ENGINES,
  CHAT_CONSTANTS,
  TTS_CONSTANTS,
  REPORT_CONSTANTS,
  DIRECTIVES_CONSTANTS,
  ACCOUNT_DELETION_CONFIRMATION,
} from '../utils/constants.js';

/**
 * Validates profile metadata updates while restricting mutation strictly to allowed identity fields.
 *
 * @type {import('zod').ZodObject<any>}
 */
export const updateProfileSchema = z.object({
  body: z
    .object({
      firstName: z
        .string()
        .trim()
        .min(USER_NAME_LENGTH.MIN, `First name must be at least ${USER_NAME_LENGTH.MIN} characters.`)
        .max(USER_NAME_LENGTH.MAX, `First name cannot exceed ${USER_NAME_LENGTH.MAX} characters.`)
        .optional(),
      lastName: z
        .string()
        .trim()
        .min(USER_NAME_LENGTH.MIN, `Last name must be at least ${USER_NAME_LENGTH.MIN} characters.`)
        .max(USER_NAME_LENGTH.MAX, `Last name cannot exceed ${USER_NAME_LENGTH.MAX} characters.`)
        .optional(),
      email: z
        .string()
        .trim()
        .toLowerCase()
        .regex(EMAIL_REGEX, 'Please provide a valid email address.')
        .optional(),
      position: z
        .string()
        .trim()
        .max(POSITION_MAX_LENGTH, `Position cannot exceed ${POSITION_MAX_LENGTH} characters.`)
        .optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one profile field must be provided.',
    }),
});

/** @typedef {import('zod').infer<typeof updateProfileSchema>['body']} UpdateProfileInput */

/**
 * Validates Option A signed avatar parameter generation request.
 *
 * @type {import('zod').ZodObject<any>}
 */
export const avatarSignatureSchema = z.object({
  body: z
    .object({
      folder: z.literal(AVATAR_CONSTANTS.CLOUDINARY_FOLDER).optional(),
    })
    .strict()
    .optional(),
});

/** @typedef {NonNullable<import('zod').infer<typeof avatarSignatureSchema>['body']>} AvatarSignatureInput */

/**
 * Validates Option A uploaded Cloudinary avatar persistence payload ({ avatar, avatarPublicId }).
 *
 * @type {import('zod').ZodObject<any>}
 */
export const updateAvatarSchema = z.object({
  body: z
    .object({
      avatar: z
        .string({ error: 'Avatar URL is required.' })
        .trim()
        .url('Avatar must be a valid HTTPS URL.')
        .refine((url) => url.startsWith('https://'), 'Avatar URL must use HTTPS.'),
      avatarPublicId: z
        .string({ error: 'Cloudinary public ID is required.' })
        .trim()
        .min(1, 'Cloudinary public ID is required.')
        .max(300, 'Cloudinary public ID is too long.'),
    })
    .strict(),
});

/** @typedef {import('zod').infer<typeof updateAvatarSchema>['body']} UpdateAvatarInput */

/**
 * Validates dual-mode password creation (for SSO accounts) and credential rotation.
 *
 * @type {import('zod').ZodObject<any>}
 */
export const updatePasswordSchema = z.object({
  body: z
    .object({
      currentPassword: z.string().max(PASSWORD_MAX_LENGTH).optional(),
      newPassword: z
        .string({ error: 'New password is required.' })
        .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`)
        .max(PASSWORD_MAX_LENGTH, `Password cannot exceed ${PASSWORD_MAX_LENGTH} characters.`)
        .regex(
          PASSWORD_REGEX,
          'Password must contain at least one uppercase letter, lowercase letter, number, and special character.'
        ),
      confirmNewPassword: z
        .string({ error: 'Password confirmation is required.' })
        .min(1, 'Password confirmation is required.')
        .max(PASSWORD_MAX_LENGTH),
    })
    .strict()
    .refine((data) => data.newPassword === data.confirmNewPassword, {
      path: ['confirmNewPassword'],
      message: 'Password confirmation does not match new password.',
    }),
});

/** @typedef {import('zod').infer<typeof updatePasswordSchema>['body']} UpdatePasswordInput */

/**
 * Strictly validates unified AI agent defaults, TTS preferences, report templates,
 * and consolidated BYOK API credentials (Protocols 28, 63, 69, 70, 76, 77).
 *
 * @type {import('zod').ZodObject<any>}
 */
export const updateAgentConfigSchema = z.object({
  body: z
    .object({
      persona: z
        .string()
        .trim()
        .min(1, 'Persona description cannot be empty.')
        .max(
          CHAT_CONSTANTS.PERSONA_MAX_LENGTH,
          `Persona cannot exceed ${CHAT_CONSTANTS.PERSONA_MAX_LENGTH} characters.`
        )
        .optional(),
      defaultProvider: z.enum(SUPPORTED_AI_PROVIDERS).optional(),
      defaultModel: z.enum(SUPPORTED_AI_MODELS).optional(),
      defaultTemperature: z
        .number()
        .min(CHAT_CONSTANTS.MIN_TEMPERATURE)
        .max(CHAT_CONSTANTS.MAX_TEMPERATURE)
        .optional(),
      defaultThinkingBudget: z
        .number()
        .int('Thinking budget must be a whole integer.')
        .min(CHAT_CONSTANTS.MIN_THINKING_BUDGET)
        .max(CHAT_CONSTANTS.MAX_THINKING_BUDGET)
        .optional(),
      defaultLanguage: z.enum(CHAT_CONSTANTS.SUPPORTED_LANGUAGES).optional(),
      sttEngine: z.enum(SUPPORTED_STT_ENGINES).optional(),
      tts: z
        .object({
          amharicVoice: z.string().trim().min(1).max(64).optional(),
          englishVoice: z.string().trim().min(1).max(64).optional(),
          speed: z.number().min(TTS_CONSTANTS.MIN_SPEED).max(TTS_CONSTANTS.MAX_SPEED).optional(),
          autoPlay: z.boolean().optional(),
        })
        .strict()
        .optional(),
      reportTemplates: z
        .object({
          singleBranch: z
            .union([z.string().trim().max(REPORT_CONSTANTS.TEMPLATE_MAX_LENGTH), z.null()])
            .optional(),
          multiBranch: z
            .union([z.string().trim().max(REPORT_CONSTANTS.TEMPLATE_MAX_LENGTH), z.null()])
            .optional(),
        })
        .strict()
        .optional(),
      apiKeys: z
        .object({
          geminiApiKey: z.union([z.string().trim().max(512), z.null()]).optional(),
          addisApiKey: z.union([z.string().trim().max(512), z.null()]).optional(),
        })
        .strict()
        .optional(),
    })
    .strict()
    .superRefine((data, ctx) => {
      if (Object.keys(data).length === 0) {
        ctx.addIssue({
          code: 'custom',
          message: 'At least one configuration field must be provided.',
        });
        return;
      }

      if (data.defaultProvider && data.defaultModel) {
        const expectedProvider = MODEL_PROVIDER_MAP[data.defaultModel];
        if (expectedProvider !== data.defaultProvider) {
          ctx.addIssue({
            code: 'custom',
            path: ['defaultModel'],
            message: `Model "${data.defaultModel}" belongs to provider "${expectedProvider}", not "${data.defaultProvider}".`,
          });
        }
      }

      if (typeof data.defaultTemperature === 'number') {
        const effectiveProvider =
          data.defaultProvider ||
          (data.defaultModel ? MODEL_PROVIDER_MAP[data.defaultModel] : undefined);
        if (effectiveProvider && AI_PROVIDER_CONFIG[effectiveProvider]) {
          const { min, max } = AI_PROVIDER_CONFIG[effectiveProvider].temperature;
          const { label } = AI_PROVIDER_CONFIG[effectiveProvider];
          if (data.defaultTemperature < min || data.defaultTemperature > max) {
            ctx.addIssue({
              code: 'custom',
              path: ['defaultTemperature'],
              message: `Temperature for provider "${label}" must be between ${min} and ${max}.`,
            });
          }
        }
      }

      if (typeof data.defaultThinkingBudget === 'number') {
        const effectiveProvider =
          data.defaultProvider ||
          (data.defaultModel ? MODEL_PROVIDER_MAP[data.defaultModel] : undefined);
        const providerSpec = effectiveProvider ? AI_PROVIDER_CONFIG[effectiveProvider] : undefined;
        if (providerSpec?.capabilities?.thinking && providerSpec.thinkingBudget) {
          const { min, max } = providerSpec.thinkingBudget;
          if (data.defaultThinkingBudget < min || data.defaultThinkingBudget > max) {
            ctx.addIssue({
              code: 'custom',
              path: ['defaultThinkingBudget'],
              message: `Thinking budget for provider "${providerSpec.label}" must be between ${min} and ${max}.`,
            });
          }
        }
      }
    }),
});

/** @typedef {import('zod').infer<typeof updateAgentConfigSchema>['body']} UpdateAgentConfigInput */

/**
 * Strictly validates user behavioral directives using canonical `userInstructions` (Protocol 37)
 * and rejects legacy `customInstructions` or unbounded collections (Protocol 77).
 *
 * @type {import('zod').ZodObject<any>}
 */
export const updateDirectivesSchema = z.object({
  body: z
    .object({
      negativeVocabulary: z
        .array(z.string().trim().min(1).max(DIRECTIVES_CONSTANTS.MAX_ITEM_LENGTH))
        .max(
          DIRECTIVES_CONSTANTS.MAX_NEGATIVE_WORDS,
          `Cannot exceed ${DIRECTIVES_CONSTANTS.MAX_NEGATIVE_WORDS} negative vocabulary terms.`
        )
        .optional(),
      phraseMappings: z
        .record(
          z.string().trim().min(1, 'Mapping key cannot be empty.').max(DIRECTIVES_CONSTANTS.MAX_MAPPING_KEY_LENGTH),
          z.string().trim().min(1, 'Mapping value cannot be empty.').max(DIRECTIVES_CONSTANTS.MAX_ITEM_LENGTH)
        )
        .refine(
          (record) => Object.keys(record).length <= DIRECTIVES_CONSTANTS.MAX_PHRASE_MAPPINGS,
          `Cannot exceed ${DIRECTIVES_CONSTANTS.MAX_PHRASE_MAPPINGS} phrase mappings.`
        )
        .optional(),
      userInstructions: z
        .array(z.string().trim().min(1).max(DIRECTIVES_CONSTANTS.MAX_ITEM_LENGTH))
        .max(
          DIRECTIVES_CONSTANTS.MAX_USER_INSTRUCTIONS,
          `Cannot exceed ${DIRECTIVES_CONSTANTS.MAX_USER_INSTRUCTIONS} user instructions.`
        )
        .optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one directives section must be provided.',
    }),
});

/** @typedef {import('zod').infer<typeof updateDirectivesSchema>['body']} UpdateDirectivesInput */

/**
 * Strictly validates permanent Three-Tier account deletion payload (Protocol 42).
 *
 * @type {import('zod').ZodObject<any>}
 */
export const deleteAccountSchema = z.object({
  body: z
    .object({
      confirmation: z.literal(ACCOUNT_DELETION_CONFIRMATION, {
        error: `Confirmation must match "${ACCOUNT_DELETION_CONFIRMATION}".`,
      }),
      password: z.string().min(1, 'Password cannot be empty.').max(PASSWORD_MAX_LENGTH).optional(),
    })
    .strict(),
});

/** @typedef {import('zod').infer<typeof deleteAccountSchema>['body']} DeleteAccountInput */

export default {
  updateProfileSchema,
  avatarSignatureSchema,
  updateAvatarSchema,
  updatePasswordSchema,
  updateAgentConfigSchema,
  updateDirectivesSchema,
  deleteAccountSchema,
};
