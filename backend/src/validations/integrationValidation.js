/**
 * @module validations/integrationValidation
 * @description Unified Zod 4 validation schemas governing canonical `/users/integrations/:service/*`
 * lifecycle endpoints across Cloudinary, Google Drive, and Telegram connectors (Protocols 66, 71, 77).
 */

import { z } from 'zod';
import {
  INTEGRATION_SERVICES,
  SUPPORTED_INTEGRATION_SERVICES,
  SUPPORTED_TELEGRAM_FORMATS,
  TELEGRAM_CONSTANTS,
} from '../utils/constants.js';

/**
 * Shared route param schema enforcing supported integration service identifiers.
 * @type {import('zod').ZodObject<any>}
 */
export const serviceParamSchema = z
  .object({
    service: z.enum(SUPPORTED_INTEGRATION_SERVICES, {
      error: `Service must be one of: ${SUPPORTED_INTEGRATION_SERVICES.join(', ')}.`,
    }),
  })
  .strict();

/** @typedef {import('zod').infer<typeof serviceParamSchema>} ServiceParam */

/**
 * Validates uniform `:service/status` and `:service/disconnect` route parameters.
 * @type {import('zod').ZodObject<any>}
 */
export const statusOrDisconnectIntegrationSchema = z.object({
  params: serviceParamSchema,
});

/**
 * Unified boolean toggle schema shared identically across Cloudinary, Google Drive, and Telegram (Protocol 66).
 * @type {import('zod').ZodObject<any>}
 */
export const toggleIntegrationSchema = z.object({
  params: serviceParamSchema,
  body: z
    .object({
      enabled: z.boolean({ error: 'The "enabled" boolean field is required.' }),
    })
    .strict(),
});

/** @typedef {import('zod').infer<typeof toggleIntegrationSchema>['body']} ToggleIntegrationInput */

/** @type {Record<string, import('zod').ZodType>} */
const SERVICE_VERIFY_BODY_SCHEMAS = {
  [INTEGRATION_SERVICES.TELEGRAM]: z
    .object({
      botToken: z
        .string({ error: 'Telegram bot token is required.' })
        .trim()
        .regex(TELEGRAM_CONSTANTS.BOT_TOKEN_REGEX, 'Invalid Telegram bot token format.'),
    })
    .strict(),
  [INTEGRATION_SERVICES.CLOUDINARY]: z
    .object({
      cloudName: z.string({ error: 'Cloud Name is required.' }).trim().min(1, 'Cloud Name is required.').max(100),
      apiKey: z.string({ error: 'API Key is required.' }).trim().min(1, 'API Key is required.').max(100),
      apiSecret: z.string({ error: 'API Secret is required.' }).trim().min(1, 'API Secret is required.').max(200),
    })
    .strict(),
  [INTEGRATION_SERVICES.GOOGLE_DRIVE]: z.object({}).strict().default({}),
};

/**
 * Service-aware verification schema validating pre-flight credential pings across connectors.
 * @type {import('zod').ZodType<any>}
 */
export const verifyIntegrationSchema = z
  .object({
    params: serviceParamSchema,
    body: z.unknown().optional(),
  })
  .superRefine((val, ctx) => {
    const schema = SERVICE_VERIFY_BODY_SCHEMAS[val.params?.service];
    if (!schema) return;
    const candidate = val.body === undefined ? {} : val.body;
    const parsed = schema.safeParse(candidate);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        ctx.addIssue({
          ...issue,
          path: ['body', ...issue.path],
        });
      }
    }
  })
  .transform((val) => {
    const schema = SERVICE_VERIFY_BODY_SCHEMAS[val.params.service];
    const parsed = schema.parse(val.body === undefined ? {} : val.body);
    return {
      ...val,
      body: parsed,
    };
  });

/** @typedef {import('zod').infer<typeof verifyIntegrationSchema>['body']} VerifyIntegrationInput */

/**
 * Shared optional/clearable Telegram channel identifier schema allowing clearing (`""` / `null`)
 * or valid `@username` / numeric chat ID matching `TELEGRAM_CONSTANTS.CHANNEL_ID_REGEX`.
 * @type {import('zod').ZodType<string|null|undefined>}
 */
const telegramChannelField = z
  .union([
    z.literal(''),
    z
      .string()
      .trim()
      .regex(TELEGRAM_CONSTANTS.CHANNEL_ID_REGEX, 'Channel ID must be a @username or numeric chat ID.')
      .max(100),
    z.null(),
  ])
  .optional();

/** @type {Record<string, import('zod').ZodType>} */
const SERVICE_CONNECT_BODY_SCHEMAS = {
  [INTEGRATION_SERVICES.TELEGRAM]: z
    .object({
      botToken: z
        .string()
        .trim()
        .regex(TELEGRAM_CONSTANTS.BOT_TOKEN_REGEX, 'Invalid Telegram bot token format.')
        .optional(),
      managementChatId: telegramChannelField,
      maintenanceChatId: telegramChannelField,
      generalChatId: telegramChannelField,
      defaultFormat: z.enum(SUPPORTED_TELEGRAM_FORMATS).optional(),
    })
    .strict()
    .refine((body) => Object.keys(body).length > 0, {
      message: 'At least one Telegram configuration field is required.',
    }),
  [INTEGRATION_SERVICES.CLOUDINARY]: z
    .object({
      cloudName: z.string({ error: 'Cloud Name is required.' }).trim().min(1, 'Cloud Name is required.').max(100),
      apiKey: z.string({ error: 'API Key is required.' }).trim().min(1, 'API Key is required.').max(100),
      apiSecret: z.string().trim().min(1, 'API Secret cannot be empty.').max(200).optional(),
    })
    .strict(),
};

/**
 * Service-aware connection payload validator for Telegram and Cloudinary.
 * Direct PATCH connect is rejected for Google Drive (which authenticates via OAuth GET /google-drive/connect).
 *
 * @type {import('zod').ZodType<any>}
 */
export const connectIntegrationSchema = z
  .object({
    params: serviceParamSchema,
    body: z.unknown().optional(),
  })
  .superRefine((val, ctx) => {
    if (val.params?.service === INTEGRATION_SERVICES.GOOGLE_DRIVE) {
      ctx.addIssue({
        code: 'custom',
        path: ['params', 'service'],
        message: 'Google Drive uses OAuth initiation via GET /api/v1/users/integrations/google-drive/connect.',
      });
      return;
    }

    const schema = SERVICE_CONNECT_BODY_SCHEMAS[val.params?.service];
    if (!schema) return;

    const candidate = val.body === undefined ? {} : val.body;
    const parsed = schema.safeParse(candidate);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        ctx.addIssue({
          ...issue,
          path: ['body', ...issue.path],
        });
      }
    }
  })
  .transform((val) => {
    const schema = SERVICE_CONNECT_BODY_SCHEMAS[val.params.service];
    return {
      ...val,
      body: schema.parse(val.body === undefined ? {} : val.body),
    };
  });

/** @typedef {import('zod').infer<typeof connectIntegrationSchema>['body']} ConnectIntegrationInput */

/**
 * Validates Google Drive OAuth initiation query parameters.
 * @type {import('zod').ZodObject<any>}
 */
export const googleDriveConnectQuerySchema = z.object({
  query: z
    .object({
      json: z.enum(['true', 'false']).optional(),
      returnUrl: z.string().trim().max(500).optional(),
    })
    .strict(),
});

/** @typedef {import('zod').infer<typeof googleDriveConnectQuerySchema>['query']} GoogleDriveConnectQuery */

/**
 * Validates Google Drive OAuth callback query parameters.
 * @type {import('zod').ZodObject<any>}
 */
export const googleDriveCallbackQuerySchema = z.object({
  query: z
    .object({
      code: z.string().trim().min(1).optional(),
      state: z.string().trim().min(1).optional(),
      iss: z.string().trim().optional(),
      error: z.string().trim().optional(),
      error_description: z.string().trim().optional(),
      error_uri: z.string().trim().optional(),
      scope: z.string().optional(),
      authuser: z.string().optional(),
      prompt: z.string().optional(),
      hd: z.string().optional(),
      hl: z.string().optional(),
    })
    .strict(),
});

/** @typedef {import('zod').infer<typeof googleDriveCallbackQuerySchema>['query']} GoogleDriveCallbackQuery */

export default {
  serviceParamSchema,
  statusOrDisconnectIntegrationSchema,
  toggleIntegrationSchema,
  verifyIntegrationSchema,
  connectIntegrationSchema,
  googleDriveConnectQuerySchema,
  googleDriveCallbackQuerySchema,
};
