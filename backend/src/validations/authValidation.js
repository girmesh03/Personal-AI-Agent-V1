/**
 * @module validations/authValidation
 * @description Strict Zod 4 validation schemas for authentication and Google SSO endpoints
 * (Protocols 18, 32, 39, 40, 71, 77).
 */

import { z } from 'zod';
import {
  EMAIL_REGEX,
  PASSWORD_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_REGEX,
} from '../utils/constants.js';

/**
 * Shared normalized email field schema.
 * @type {import('zod').ZodString}
 */
const emailField = z
  .string({ error: 'Email address is required.' })
  .trim()
  .toLowerCase()
  .regex(EMAIL_REGEX, 'Please provide a valid email address.');

/**
 * Strictly validates local user registration payload ({ email, password } only per Protocol 32).
 * Rejects extra identity or role fields via .strict().
 *
 * @type {import('zod').ZodObject<any>}
 */
export const registerSchema = z.object({
  body: z
    .object({
      email: emailField,
      password: z
        .string({ error: 'Password is required.' })
        .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`)
        .max(PASSWORD_MAX_LENGTH, `Password cannot exceed ${PASSWORD_MAX_LENGTH} characters.`)
        .regex(
          PASSWORD_REGEX,
          'Password must contain at least one uppercase letter, lowercase letter, number, and special character.'
        ),
    })
    .strict(),
});

/** @typedef {import('zod').infer<typeof registerSchema>} RegisterRequestSchema */
/** @typedef {RegisterRequestSchema['body']} RegisterInput */

/**
 * Strictly validates local user login payload ({ email, password }).
 *
 * @type {import('zod').ZodObject<any>}
 */
export const loginSchema = z.object({
  body: z
    .object({
      email: emailField,
      password: z
        .string({ error: 'Password is required.' })
        .min(1, 'Password is required.')
        .max(PASSWORD_MAX_LENGTH, `Password cannot exceed ${PASSWORD_MAX_LENGTH} characters.`),
    })
    .strict(),
});

/** @typedef {import('zod').infer<typeof loginSchema>} LoginRequestSchema */
/** @typedef {LoginRequestSchema['body']} LoginInput */

/**
 * Validates optional query parameters on Google SSO initiation.
 *
 * @type {import('zod').ZodObject<any>}
 */
export const googleSsoInitSchema = z.object({
  query: z
    .object({
      json: z.enum(['true', 'false']).optional(),
      returnUrl: z.string().trim().max(500).optional(),
    })
    .strict(),
});

/** @typedef {import('zod').infer<typeof googleSsoInitSchema>['query']} GoogleSsoInitQuery */

/**
 * Validates query parameters received on Google SSO OAuth callback.
 *
 * @type {import('zod').ZodObject<any>}
 */
export const googleSsoCallbackSchema = z.object({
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

/** @typedef {import('zod').infer<typeof googleSsoCallbackSchema>['query']} GoogleSsoCallbackQuery */

export default {
  registerSchema,
  loginSchema,
  googleSsoInitSchema,
  googleSsoCallbackSchema,
};
