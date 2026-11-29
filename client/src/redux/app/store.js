/**
 * @module redux/app/store
 * @description Global Redux Toolkit store configuring RTK Query cache, auth identity persistence
 * via Vite-safe Promise-wrapped localStorage (Protocol 77), and strict separation from streaming UI deltas (Protocol 16).
 */

import { combineReducers, configureStore } from '@reduxjs/toolkit';
import {
  FLUSH,
  PAUSE,
  PERSIST,
  persistReducer,
  persistStore,
  PURGE,
  REGISTER,
  REHYDRATE,
} from 'redux-persist';
import { apiSlice } from '../features/apiSlice.js';
import authReducer from '../features/authSlice.js';

/**
 * Vite-ESM safe Promise-wrapped storage adapter over `window.localStorage` (Protocol 77).
 *
 * @function createPersistStorage
 * @returns {{ getItem: Function, setItem: Function, removeItem: Function }} Async storage adapter.
 */
const createPersistStorage = () => ({
  getItem: (key) => {
    try {
      return Promise.resolve(window.localStorage.getItem(key));
    } catch {
      return Promise.resolve(null);
    }
  },
  setItem: (key, value) => {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage quota / private-browsing exceptions gracefully
    }
    return Promise.resolve();
  },
  removeItem: (key) => {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage removal errors gracefully
    }
    return Promise.resolve();
  },
});

const authPersistConfig = {
  key: 'auth',
  storage: createPersistStorage(),
  whitelist: ['user', 'isAuthenticated'],
};

const rootReducer = combineReducers({
  auth: persistReducer(authPersistConfig, authReducer),
  [apiSlice.reducerPath]: apiSlice.reducer,
});

/**
 * Application Redux store instance.
 * @constant
 */
export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }).concat(apiSlice.middleware),
  devTools: import.meta.env.DEV,
});

/**
 * Redux-Persist store persistor instance consumed by PersistGate.
 * @constant
 */
export const persistor = persistStore(store);

export default store;
