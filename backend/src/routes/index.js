/**
 * @module routes/index
 * @description Central API v1 router consolidating and mounting domain route modules.
 */

import express from 'express';
import { HTTP_STATUS } from '../utils/constants.js';
import authRoutes from './authRoutes.js';
import integrationRoutes from './integrationRoutes.js';
import userRoutes from './userRoutes.js';

/**
 * Central API v1 router instance mounting `/auth`, `/users/integrations`, and `/users` sub-routers.
 * @type {import('express').Router}
 */
const router = express.Router();

/**
 * Root API v1 operational status ping.
 * @route GET /api/v1/ping
 * @access Public
 * @returns {void}
 */
router.get('/ping', (_req, res) => {
  res.status(HTTP_STATUS.OK).json({
    success: true,
    message: 'Operon API v1 operational',
    timestamp: new Date().toISOString(),
  });
});

/**
 * Mounted domain routers:
 * - `/api/v1/auth` -> `authRoutes`
 * - `/api/v1/users/integrations` -> `integrationRoutes`
 * - `/api/v1/users` -> `userRoutes`
 */
router.use('/auth', authRoutes);
router.use('/users/integrations', integrationRoutes);
router.use('/users', userRoutes);

export default router;
