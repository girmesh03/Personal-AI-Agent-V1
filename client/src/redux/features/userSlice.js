/**
 * @module redux/features/userSlice
 * @description User profile, Option A Cloudinary avatar upload signature/commit, BYOK & agent config (Protocol 70),
 * canonical directives (Protocol 37), Three-Tier deletion (Protocol 42), and symmetrical `/users/integrations/:service/*`
 * RTK Query endpoints (Protocol 66) consuming flat Protocol 78 responses directly.
 */

import { apiSlice } from './apiSlice.js';
import { logout, setCredentials } from './authSlice.js';
import { HTTP_STATUS, INTEGRATION_SERVICES } from '../../utils/constants.js';

/**
 * Syncs returned `data.user` directly into `auth.user` when a mutation yields an updated user snapshot.
 *
 * @function syncUserFromResponse
 * @param {Function} dispatch - Redux dispatch function.
 * @param {Promise<{ data?: { user?: object } }>} queryFulfilled - RTK Query fulfillment promise.
 * @returns {Promise<void>}
 */
const syncUserFromResponse = async (dispatch, queryFulfilled) => {
  try {
    const { data } = await queryFulfilled;
    if (data?.user) {
      dispatch(setCredentials({ user: data.user }));
    }
  } catch {
    // Error handled cleanly by caller UI
  }
};

/**
 * User domain & integration RTK Query slice (`Protocol 78` flat payloads, zero `.data` unwrapping).
 */
export const userApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getProfile: builder.query({
      query: () => '/users/profile',
      providesTags: ['User'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data?.user) {
            dispatch(setCredentials({ user: data.user }));
          }
        } catch (err) {
          if (err?.error?.status === HTTP_STATUS.UNAUTHENTICATED) {
            dispatch(logout());
          }
        }
      },
    }),

    updateProfile: builder.mutation({
      query: (profileData) => ({
        url: '/users/profile',
        method: 'PATCH',
        body: profileData,
      }),
      invalidatesTags: ['User'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await syncUserFromResponse(dispatch, queryFulfilled);
      },
    }),

    createAvatarSignature: builder.mutation({
      query: (payload = {}) => ({
        url: '/users/avatar/signature',
        method: 'POST',
        body: payload,
      }),
    }),

    updateAvatar: builder.mutation({
      query: ({ avatar, avatarPublicId }) => ({
        url: '/users/avatar',
        method: 'PATCH',
        body: { avatar, avatarPublicId },
      }),
      invalidatesTags: ['User'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await syncUserFromResponse(dispatch, queryFulfilled);
      },
    }),

    removeAvatar: builder.mutation({
      query: () => ({
        url: '/users/avatar',
        method: 'DELETE',
      }),
      invalidatesTags: ['User'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await syncUserFromResponse(dispatch, queryFulfilled);
      },
    }),

    updatePassword: builder.mutation({
      query: (passwordPayload) => ({
        url: '/users/password',
        method: 'PATCH',
        body: passwordPayload,
      }),
      invalidatesTags: ['User'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await syncUserFromResponse(dispatch, queryFulfilled);
      },
    }),

    getUserAgentConfig: builder.query({
      query: () => '/users/agent-config',
      providesTags: ['User'],
    }),

    updateAgentConfig: builder.mutation({
      query: (configPayload) => ({
        url: '/users/agent-config',
        method: 'PATCH',
        body: configPayload,
      }),
      invalidatesTags: ['User'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await syncUserFromResponse(dispatch, queryFulfilled);
      },
    }),

    updateDirectives: builder.mutation({
      query: (directivesPayload) => ({
        url: '/users/directives',
        method: 'PATCH',
        body: directivesPayload,
      }),
      invalidatesTags: ['User'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await syncUserFromResponse(dispatch, queryFulfilled);
      },
    }),

    deleteAccount: builder.mutation({
      query: (deletePayload) => ({
        url: '/users/account',
        method: 'DELETE',
        body: deletePayload,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(apiSlice.util.resetApiState());
        } catch {
          // Handled cleanly at call site via toast notifications
        }
      },
    }),

    // Canonical Integrations: Cloudinary (/users/integrations/cloudinary/*)
    getCloudinaryStatus: builder.query({
      query: () => `/users/integrations/${INTEGRATION_SERVICES.CLOUDINARY}/status`,
      providesTags: [{ type: 'Integration', id: INTEGRATION_SERVICES.CLOUDINARY }, 'User'],
    }),

    verifyCloudinary: builder.mutation({
      query: (credentials) => ({
        url: `/users/integrations/${INTEGRATION_SERVICES.CLOUDINARY}/verify`,
        method: 'POST',
        body: credentials,
      }),
    }),

    connectCloudinary: builder.mutation({
      query: (credentials) => ({
        url: `/users/integrations/${INTEGRATION_SERVICES.CLOUDINARY}/connect`,
        method: 'PATCH',
        body: credentials,
      }),
      invalidatesTags: [{ type: 'Integration', id: INTEGRATION_SERVICES.CLOUDINARY }, 'User'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await syncUserFromResponse(dispatch, queryFulfilled);
      },
    }),

    toggleCloudinary: builder.mutation({
      query: (enabled) => ({
        url: `/users/integrations/${INTEGRATION_SERVICES.CLOUDINARY}/toggle`,
        method: 'PATCH',
        body: { enabled: Boolean(enabled) },
      }),
      invalidatesTags: [{ type: 'Integration', id: INTEGRATION_SERVICES.CLOUDINARY }, 'User'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await syncUserFromResponse(dispatch, queryFulfilled);
      },
    }),

    disconnectCloudinary: builder.mutation({
      query: () => ({
        url: `/users/integrations/${INTEGRATION_SERVICES.CLOUDINARY}/disconnect`,
        method: 'POST',
      }),
      invalidatesTags: [{ type: 'Integration', id: INTEGRATION_SERVICES.CLOUDINARY }, 'User'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await syncUserFromResponse(dispatch, queryFulfilled);
      },
    }),

    // Canonical Integrations: Google Drive (/users/integrations/google-drive/*)
    getGoogleDriveStatus: builder.query({
      query: () => `/users/integrations/${INTEGRATION_SERVICES.GOOGLE_DRIVE}/status`,
      providesTags: [{ type: 'Integration', id: INTEGRATION_SERVICES.GOOGLE_DRIVE }, 'User'],
    }),

    getGoogleDriveConnectUrl: builder.query({
      query: (returnUrl = '/profile?tab=cloud-integrations') =>
        `/users/integrations/${INTEGRATION_SERVICES.GOOGLE_DRIVE}/connect?json=true&returnUrl=${encodeURIComponent(returnUrl)}`,
    }),

    verifyGoogleDrive: builder.mutation({
      query: () => ({
        url: `/users/integrations/${INTEGRATION_SERVICES.GOOGLE_DRIVE}/verify`,
        method: 'POST',
        body: {},
      }),
    }),

    toggleGoogleDrive: builder.mutation({
      query: (enabled) => ({
        url: `/users/integrations/${INTEGRATION_SERVICES.GOOGLE_DRIVE}/toggle`,
        method: 'PATCH',
        body: { enabled: Boolean(enabled) },
      }),
      invalidatesTags: [{ type: 'Integration', id: INTEGRATION_SERVICES.GOOGLE_DRIVE }, 'User'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await syncUserFromResponse(dispatch, queryFulfilled);
      },
    }),

    disconnectGoogleDrive: builder.mutation({
      query: () => ({
        url: `/users/integrations/${INTEGRATION_SERVICES.GOOGLE_DRIVE}/disconnect`,
        method: 'POST',
      }),
      invalidatesTags: [{ type: 'Integration', id: INTEGRATION_SERVICES.GOOGLE_DRIVE }, 'User'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await syncUserFromResponse(dispatch, queryFulfilled);
      },
    }),

    // Canonical Integrations: Telegram (/users/integrations/telegram/*)
    getTelegramStatus: builder.query({
      query: () => `/users/integrations/${INTEGRATION_SERVICES.TELEGRAM}/status`,
      providesTags: [{ type: 'Integration', id: INTEGRATION_SERVICES.TELEGRAM }, 'User'],
    }),

    verifyTelegramBotToken: builder.mutation({
      query: (botTokenPayload) => ({
        url: `/users/integrations/${INTEGRATION_SERVICES.TELEGRAM}/verify`,
        method: 'POST',
        body: botTokenPayload,
      }),
    }),

    connectTelegram: builder.mutation({
      query: (telegramPayload) => ({
        url: `/users/integrations/${INTEGRATION_SERVICES.TELEGRAM}/connect`,
        method: 'PATCH',
        body: telegramPayload,
      }),
      invalidatesTags: [{ type: 'Integration', id: INTEGRATION_SERVICES.TELEGRAM }, 'User'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await syncUserFromResponse(dispatch, queryFulfilled);
      },
    }),

    toggleTelegram: builder.mutation({
      query: (enabled) => ({
        url: `/users/integrations/${INTEGRATION_SERVICES.TELEGRAM}/toggle`,
        method: 'PATCH',
        body: { enabled: Boolean(enabled) },
      }),
      invalidatesTags: [{ type: 'Integration', id: INTEGRATION_SERVICES.TELEGRAM }, 'User'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await syncUserFromResponse(dispatch, queryFulfilled);
      },
    }),

    disconnectTelegram: builder.mutation({
      query: () => ({
        url: `/users/integrations/${INTEGRATION_SERVICES.TELEGRAM}/disconnect`,
        method: 'POST',
      }),
      invalidatesTags: [{ type: 'Integration', id: INTEGRATION_SERVICES.TELEGRAM }, 'User'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await syncUserFromResponse(dispatch, queryFulfilled);
      },
    }),
  }),
});

export const {
  useGetProfileQuery,
  useUpdateProfileMutation,
  useCreateAvatarSignatureMutation,
  useUpdateAvatarMutation,
  useRemoveAvatarMutation,
  useUpdatePasswordMutation,
  useGetUserAgentConfigQuery,
  useUpdateAgentConfigMutation,
  useUpdateDirectivesMutation,
  useDeleteAccountMutation,
  useGetCloudinaryStatusQuery,
  useVerifyCloudinaryMutation,
  useConnectCloudinaryMutation,
  useToggleCloudinaryMutation,
  useDisconnectCloudinaryMutation,
  useGetGoogleDriveStatusQuery,
  useLazyGetGoogleDriveConnectUrlQuery,
  useVerifyGoogleDriveMutation,
  useToggleGoogleDriveMutation,
  useDisconnectGoogleDriveMutation,
  useGetTelegramStatusQuery,
  useVerifyTelegramBotTokenMutation,
  useConnectTelegramMutation,
  useToggleTelegramMutation,
  useDisconnectTelegramMutation,
} = userApiSlice;

export default userApiSlice;
