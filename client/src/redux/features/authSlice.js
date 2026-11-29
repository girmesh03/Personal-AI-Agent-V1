/**
 * @module redux/features/authSlice
 * @description Authentication session identity slice, canonical selectors (Protocol 44),
 * and RTK Query endpoints consuming flat Protocol 78 server payloads with cookie-only transport (Protocol 61).
 */

import { createSlice } from '@reduxjs/toolkit';
import { apiSlice } from './apiSlice.js';
import { AUTH_STATUSES } from '../../utils/constants.js';

/**
 * @typedef {object} AuthState
 * @property {Record<string, any>|null} user - Active authenticated user profile.
 * @property {boolean} isAuthenticated - Whether the user currently holds an active session.
 * @property {boolean} isLoading - Whether an auth transition is in progress.
 */

/** @type {AuthState} */
const initialState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
};

const USER_SYNC_ENDPOINTS = new Set([
  'login',
  'refreshToken',
  'getProfile',
  'updateProfile',
  'updateAvatar',
  'removeAvatar',
  'updatePassword',
  'updateAgentConfig',
  'updateDirectives',
  'connectCloudinary',
  'toggleCloudinary',
  'disconnectCloudinary',
  'toggleGoogleDrive',
  'disconnectGoogleDrive',
  'connectTelegram',
  'toggleTelegram',
  'disconnectTelegram',
]);

const CLEAR_SESSION_ENDPOINTS = new Set(['logout', 'deleteAccount']);

/**
 * Auth Redux slice maintaining session user identity and boolean auth flag cleanly.
 */
const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action) {
      const user = action.payload?.user ?? null;
      state.user = user;
      state.isAuthenticated = Boolean(user);
      state.isLoading = false;
    },
    logout(state) {
      state.user = null;
      state.isAuthenticated = false;
      state.isLoading = false;
    },
    setLoading(state, action) {
      state.isLoading = Boolean(action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addMatcher(
        (action) =>
          action.type?.endsWith('/fulfilled') &&
          USER_SYNC_ENDPOINTS.has(action.meta?.arg?.endpointName) &&
          Boolean(action.payload?.user),
        (state, action) => {
          state.user = action.payload.user;
          state.isAuthenticated = true;
          state.isLoading = false;
        }
      )
      .addMatcher(
        (action) =>
          action.type?.endsWith('/fulfilled') &&
          CLEAR_SESSION_ENDPOINTS.has(action.meta?.arg?.endpointName),
        (state) => {
          state.user = null;
          state.isAuthenticated = false;
          state.isLoading = false;
        }
      );
  },
});

export const { setCredentials, logout, setLoading } = authSlice.actions;

/**
 * Single canonical selector for authenticated user object (Protocol 44).
 * @param {Record<string, any>} state - Root Redux state.
 * @returns {Record<string, any>|null} Active user object or null.
 */
export const selectCurrentUser = (state) => state.auth?.user ?? null;

/**
 * Returns whether an active authenticated user session is established.
 * @param {Record<string, any>} state - Root Redux state.
 * @returns {boolean} Authentication boolean.
 */
export const selectIsAuthenticated = (state) => Boolean(state.auth?.isAuthenticated);

/**
 * Returns whether an auth lifecycle transition is currently loading.
 * @param {Record<string, any>} state - Root Redux state.
 * @returns {boolean} Loading boolean.
 */
export const selectAuthLoading = (state) => Boolean(state.auth?.isLoading);

/**
 * Derives canonical auth lifecycle status from centralized `AUTH_STATUSES` enum.
 * @param {Record<string, any>} state - Root Redux state.
 * @returns {'loading' | 'authenticated' | 'unauthenticated'} Canonical auth status.
 */
export const selectAuthStatus = (state) => {
  if (state.auth?.isLoading) return AUTH_STATUSES.LOADING;
  return state.auth?.isAuthenticated ? AUTH_STATUSES.AUTHENTICATED : AUTH_STATUSES.UNAUTHENTICATED;
};

/**
 * Auth API endpoints injected into `apiSlice` consuming flat `{ success, message, user }` payloads directly.
 */
export const authApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    register: builder.mutation({
      query: (credentials) => ({
        url: '/auth/register',
        method: 'POST',
        body: credentials,
      }),
    }),
    login: builder.mutation({
      query: (credentials) => ({
        url: '/auth/login',
        method: 'POST',
        body: credentials,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data?.user) {
            dispatch(setCredentials({ user: data.user }));
          }
        } catch {
          // Handled cleanly at call site via toast notifications (Protocol 33)
        }
      },
    }),
    logout: builder.mutation({
      query: () => ({
        url: '/auth/logout',
        method: 'POST',
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
        } finally {
          dispatch(logout());
          dispatch(apiSlice.util.resetApiState());
        }
      },
    }),
    refreshToken: builder.mutation({
      query: () => ({
        url: '/auth/refresh',
        method: 'POST',
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data?.user) {
            dispatch(setCredentials({ user: data.user }));
          }
        } catch {
          dispatch(logout());
        }
      },
    }),
  }),
});

export const {
  useRegisterMutation,
  useLoginMutation,
  useLogoutMutation,
  useRefreshTokenMutation,
} = authApiSlice;

export default authSlice.reducer;
