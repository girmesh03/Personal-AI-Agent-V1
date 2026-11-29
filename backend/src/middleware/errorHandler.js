/**
 * @module middleware/errorHandler
 * @description Centralized global error handling middleware normalizing all application exceptions
 * into a uniform JSON response envelope.
 */

import { HTTP_STATUS } from '../utils/constants.js';
import {
  CustomError,
  ConflictError,
  ValidationError,
  BadRequestError,
  UnauthenticatedError,
} from '../errors/CustomError.js';
import { logger } from '../config/logger.js';

/**
 * Global Express 4-argument error-handling middleware.
 * Intercepts operational errors, body-parser errors (400/413/415), Mongoose driver errors,
 * and unhandled exceptions, serializing them into the flat Protocol 78 JSON error envelope.
 *
 * @function errorHandler
 * @param {Error} err - Error object thrown or forwarded by route handlers.
 * @param {import('express').Request} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function (required for 4-arg signature).
 * @returns {import('express').Response | void} Structured JSON error response.
 */
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  let error = err;

  // 0. Body-parser malformed JSON / oversized payload / unsupported encoding (Protocols 62, 77)
  if (
    err.type === 'entity.parse.failed' ||
    (err instanceof SyntaxError && err.status === HTTP_STATUS.BAD_REQUEST && 'body' in err)
  ) {
    error = new BadRequestError('Malformed JSON payload in request body.', 'MALFORMED_JSON');
  } else if (err.type === 'entity.too.large' || err.status === HTTP_STATUS.PAYLOAD_TOO_LARGE) {
    error = new CustomError(
      'Request payload exceeds the maximum allowed size.',
      HTTP_STATUS.PAYLOAD_TOO_LARGE,
      'PAYLOAD_TOO_LARGE',
      null
    );
  } else if (err.type === 'encoding.unsupported' || err.status === HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE) {
    error = new CustomError(
      'Unsupported Media Type. Expected application/json.',
      HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE,
      'UNSUPPORTED_MEDIA_TYPE',
      null
    );
  }

  // 1. Mongoose duplicate key error (code 11000)
  else if (err.code === 11000) {
    const field = err.keyValue ? Object.keys(err.keyValue)[0] : 'field';
    error = new ConflictError(`A record with this ${field} already exists. Please provide a different value.`);
  }

  // 2. Mongoose validation error
  else if (err.name === 'ValidationError' && err.errors) {
    const errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
      code: e.kind || 'invalid',
    }));
    error = new ValidationError('Please check the entered information and correct any validation issues.', errors);
  }

  // 3. Mongoose CastError (e.g. invalid ObjectId format)
  else if (err.name === 'CastError') {
    error = new BadRequestError('The provided identifier format is invalid.', 'INVALID_ID');
  }

  // 4. JWT Authentication errors
  else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    const isExpired = err.name === 'TokenExpiredError';
    const message = isExpired
      ? 'Your session has expired. Please log in again.'
      : 'Please log in again.';
    error = new UnauthenticatedError(message, isExpired ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN');
  }

  // Handle known operational CustomError subclasses (Protocol 78 flat error shape)
  if (error instanceof CustomError) {
    if (error.statusCode >= 500) {
      logger.error(`[${req.method}] ${req.originalUrl} - ${error.statusCode} ${error.errorCode}: ${error.message}\n${error.stack}`);
    } else {
      logger.warn(`[${req.method}] ${req.originalUrl} - ${error.statusCode} ${error.errorCode}: ${error.message}`);
    }

    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      errorCode: error.errorCode,
      errors: error.errors ?? null,
    });
  }

  // Unhandled unexpected internal server errors (500)
  logger.error(`[UNHANDLED_EXCEPTION] [${req.method}] ${req.originalUrl} - ${err.message}\n${err.stack}`);

  return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
    success: false,
    message: 'An unexpected internal error occurred. Please try again later.',
    errorCode: 'INTERNAL_SERVER_ERROR',
    errors: null,
  });
};

export default errorHandler;
