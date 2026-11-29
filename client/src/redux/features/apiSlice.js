/**
 * @module redux/features/apiSlice
 * @description Centralized RTK Query base API engine housing single-flight HttpOnly cookie refresh synchronization
 * (Protocol 17) and consuming flat Protocol 78 JSON/error envelopes directly with zero normalization wrappers.
 */

import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { API_BASE_URL, HTTP_STATUS } from '../../utils/constants.js';

/**
 * Module-scoped single-flight refresh mutex preventing concurrent 401 rotation races.
 * @type {Promise<boolean>|null}
 */
let activeRefreshPromise = null;

/**
 * Determines whether an endpoint URL should bypass automatic 401 token refresh attempts.
 *
 * @function shouldSkipReauth
 * @param {string|Record<string, any>} args - RTK Query request arguments.
 * @returns {boolean} True when auto-refresh must be skipped.
 */
const shouldSkipReauth = (args) => {
  const url = typeof args === 'string' ? args : args?.url || '';
  return (
    url.includes('/auth/refresh') ||
    url.includes('/auth/login') ||
    url.includes('/auth/register') ||
    url.includes('/auth/logout')
  );
};

/**
 * Serializes refresh requests through a single-flight mutex via `/auth/refresh` HttpOnly cookie exchange.
 * Uses plain action type objects (`auth/setCredentials`, `auth/logout`) to eliminate circular slice imports.
 *
 * @function refreshSession
 * @param {{ dispatch: Function, baseUrl?: string }} params - Redux dispatch & API origin.
 * @returns {Promise<boolean>} True if refresh succeeded and renewed session cookies; false otherwise.
 */
export const refreshSession = async ({ dispatch, baseUrl = API_BASE_URL }) => {
  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  activeRefreshPromise = (async () => {
    try {
      const response = await fetch(`${baseUrl}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
      });

      const payload = await response.json().catch(() => null);
      if (response.ok && payload?.success && payload?.user) {
        dispatch({
          type: 'auth/setCredentials',
          payload: { user: payload.user },
        });
        return true;
      }

      dispatch({ type: 'auth/logout' });
      return false;
    } catch {
      dispatch({ type: 'auth/logout' });
      return false;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
};

/**
 * Reusable standalone wrapper synchronizing custom non-RTK requests (e.g., streaming endpoints)
 * with the same single-flight cookie refresh mutex (Protocol 17).
 *
 * @function executeWithReauth
 * @param {(options?: object) => Promise<Response>} requestFn - Async fetch factory returning HTTP Response.
 * @param {{ dispatch: Function, baseUrl?: string }} params - Store helpers.
 * @returns {Promise<Response>} Verified response or final unauthorized response after attempted refresh.
 */
export const executeWithReauth = async (requestFn, { dispatch, baseUrl = API_BASE_URL }) => {
  let response = await requestFn();
  if (response.status !== HTTP_STATUS.UNAUTHENTICATED) {
    return response;
  }

  const refreshed = await refreshSession({ dispatch, baseUrl });
  if (!refreshed) {
    return response;
  }

  response = await requestFn();
  return response;
};

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  credentials: 'include',
  prepareHeaders: (headers) => {
    if (!headers.has('Accept')) {
      headers.set('Accept', 'application/json');
    }
    return headers;
  },
});

/**
 * RTK Query baseQuery enforcing cookie credentials, 401-only single-flight silent refresh
 * (never clearing session on 403 BYOK/Cloudinary errors per Protocol 72), and direct flat responses (Protocol 78).
 *
 * @function baseQueryWithReauth
 * @param {string|Record<string, any>} args - Request arguments.
 * @param {import('@reduxjs/toolkit/query').BaseQueryApi} api - RTK Query API context.
 * @param {object} extraOptions - Extra options.
 * @returns {Promise<any>} Raw server response or error envelope.
 */
const baseQueryWithReauth = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(args, api, extraOptions);

  if (
    result.error?.status === HTTP_STATUS.UNAUTHENTICATED &&
    result.error?.data?.errorCode !== 'INVALID_CREDENTIALS' &&
    !shouldSkipReauth(args)
  ) {
    const refreshed = await refreshSession({
      dispatch: api.dispatch,
      baseUrl: API_BASE_URL,
    });

    if (refreshed) {
      result = await rawBaseQuery(args, api, extraOptions);
    } else {
      api.dispatch(apiSlice.util.resetApiState());
    }
  }

  return result;
};

/**
 * Root RTK Query API service shared across feature domain slices (`Protocol 78` flat payloads).
 * @constant
 */
export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['User', 'Integration', 'Branch', 'Chat', 'Report', 'Dashboard'],
  endpoints: () => ({}),
});

export default apiSlice;
