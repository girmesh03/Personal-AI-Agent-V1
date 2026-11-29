/**
 * @module app
 * @description Core Express 5 application setup, security middleware pipeline, and route mounting.
 */

import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import mongoSanitize from 'express-mongo-sanitize';
import { env } from './config/env.js';
import { logStream } from './config/logger.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';
import { errorHandler } from './middleware/errorHandler.js';
import { CustomError } from './errors/CustomError.js';
import { HTTP_STATUS } from './utils/constants.js';
import apiV1Routes from './routes/index.js';

const app = express();

/**
 * Filters response compression to bypass Server-Sent Events (text/event-stream) cleanly (Protocol 74).
 *
 * @function shouldCompress
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {boolean} True when response compression should apply.
 */
const shouldCompress = (req, res) => {
  const acceptHeader = req.headers.accept || '';
  const contentType = String(res.getHeader('Content-Type') || '');
  if (acceptHeader.includes('text/event-stream') || contentType.includes('text/event-stream')) {
    return false;
  }
  return compression.filter(req, res);
};

/**
 * Rejects state-changing payloads arriving with unsupported non-JSON media types (Protocol 77).
 *
 * @function rejectUnsupportedContentType
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} _res - Express response (unused).
 * @param {import('express').NextFunction} next - Express next callback.
 * @returns {void}
 */
const rejectUnsupportedContentType = (req, _res, next) => {
  const hasPayload = Number(req.headers['content-length'] || 0) > 0 || Boolean(req.headers['transfer-encoding']);
  if (
    ['POST', 'PUT', 'PATCH'].includes(req.method) &&
    hasPayload &&
    req.headers['content-type'] &&
    !req.is('application/json') &&
    !req.is('application/x-www-form-urlencoded')
  ) {
    return next(
      new CustomError(
        'Unsupported Media Type. Expected application/json.',
        HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE,
        'UNSUPPORTED_MEDIA_TYPE',
        null
      )
    );
  }
  return next();
};

/**
 * Express 5 safe in-place MongoDB operator sanitization helper (Protocol 77).
 * Mutates object properties in-place without reassigning read-only IncomingMessage getters (req.query).
 *
 * @function sanitizeMongoRequest
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} _res - Express response (unused).
 * @param {import('express').NextFunction} next - Express next callback.
 * @returns {void}
 */
const sanitizeMongoRequest = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    mongoSanitize.sanitize(req.body);
  }
  if (req.params && typeof req.params === 'object') {
    mongoSanitize.sanitize(req.params);
  }
  if (req.query && typeof req.query === 'object') {
    mongoSanitize.sanitize(req.query);
  }
  next();
};

// 1. Helmet security headers
app.use(helmet());

// 2. CORS configuration with credentials support
const configuredOrigins = env.CLIENT_ORIGIN
  ? env.CLIENT_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
  : [];

const allowedOrigins = [
  ...configuredOrigins,
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:5173',
];

app.use(
  cors({
    origin: (origin, callback) => {
      try {
        if (
          !origin ||
          allowedOrigins.includes(origin) ||
          (env.NODE_ENV === 'production' && /\.vercel\.app$/.test(new URL(origin).hostname))
        ) {
          callback(null, true);
        } else {
          callback(new Error(`CORS blocked for origin: ${origin}`));
        }
      } catch {
        callback(new Error(`CORS error parsing origin: ${origin}`));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// 3. Cookie parser for authentication tokens
app.use(cookieParser());

// 4. Response compression (SSE-safe)
app.use(compression({ filter: shouldCompress }));

// 5. Reject unsupported Content-Type payloads cleanly (HTTP 415)
app.use(rejectUnsupportedContentType);

// 6. JSON body parser with 10MB payload limit
app.use(express.json({ limit: '10mb' }));

// 7. URL-encoded body parser
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 8. In-place NoSQL injection sanitization (Express 5 getter-safe)
app.use(sanitizeMongoRequest);

// 9. HTTP request logger streaming to Winston
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    logStream.write(`${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`);
  });
  next();
});

// 10. Canonical system health check endpoint (Protocol 35)
app.get('/api/v1/health', (_req, res) => {
  res.status(HTTP_STATUS.OK).json({
    status: 'UP',
    timestamp: new Date().toISOString(),
    uptime: Math.round(process.uptime()),
    environment: env.NODE_ENV,
  });
});

// 11. API v1 Router Mount
app.use('/api/v1', apiV1Routes);

// 12. Unmatched Route Handler (404)
app.use(notFoundHandler);

// 13. Global Error Handler
app.use(errorHandler);

export default app;
