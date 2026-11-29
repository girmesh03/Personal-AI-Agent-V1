/**
 * @module middleware/validate
 * @description Express 5 safe Zod 4 schema validation middleware (Protocols 18, 39, 40, 60, 77).
 * Writes validated and transformed values exclusively to req.validated.{body, params, query}
 * without overwriting Express 5 read-only IncomingMessage descriptors.
 */

import { ValidationError } from '../errors/CustomError.js';

/**
 * Maps Zod validation issues into standardized flat Protocol 78 field error entries.
 *
 * @function formatZodIssues
 * @param {import('zod').ZodIssue[]} issues - Raw Zod issue list.
 * @returns {Array<{ field: string, message: string, code: string }>} Normalized field errors.
 */
export const formatZodIssues = (issues) =>
  issues.map((issue) => {
    const subPath = issue.path.slice(1);
    const field = subPath.length > 0 ? subPath.join('.') : issue.path.join('.') || 'request';
    return {
      field,
      message: issue.message,
      code: issue.code,
    };
  });

/**
 * Returns an Express middleware validating req.body, req.params, and req.query against a Zod object schema.
 * Accepts schemas structured as `z.object({ body?: ..., params?: ..., query?: ... })`.
 *
 * @function validateRequest
 * @param {import('zod').ZodType} schema - Compiled Zod schema guarding one or more request sections.
 * @returns {import('express').RequestHandler} Express validation middleware populating `req.validated`.
 */
export const validateRequest = (schema) => async (req, _res, next) => {
  try {
    const result = await schema.safeParseAsync({
      body: req.body,
      params: req.params,
      query: req.query,
    });

    if (!result.success) {
      return next(
        new ValidationError(
          'Please check the entered information and correct any validation issues.',
          formatZodIssues(result.error.issues)
        )
      );
    }

    req.validated = {
      body: result.data.body ?? {},
      params: result.data.params ?? {},
      query: result.data.query ?? {},
    };

    return next();
  } catch (err) {
    return next(err);
  }
};

export default validateRequest;
