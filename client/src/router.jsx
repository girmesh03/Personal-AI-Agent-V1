/**
 * @module router
 * @description Centralized React Router v8 route tree wiring public landing/auth pages,
 * authenticated ProtectedLayout workspace, lazy-loaded routes, RootHydrateFallback, and GlobalErrorFallback.
 */

import { createBrowserRouter } from 'react-router';
import App from './App.jsx';
import PublicRoute from './routes/PublicRoute.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import PublicLayout from './layouts/PublicLayout.jsx';
import ProtectedLayout from './layouts/ProtectedLayout.jsx';
import GlobalErrorFallback from './components/common/GlobalErrorFallback.jsx';
import RootHydrateFallback from './components/common/RootHydrateFallback.jsx';
import { ROUTES } from './utils/constants.js';

/**
 * Helper adapting default-exported React page modules for React Router lazy loading.
 *
 * @function lazyPage
 * @param {() => Promise<{ default: import('react').ComponentType<any> }>} loader - Dynamic import factory.
 * @returns {() => Promise<{ Component: import('react').ComponentType<any> }>} Route component loader.
 */
const lazyPage = (loader) => async () => {
  const mod = await loader();
  return { Component: mod.default };
};

/**
 * Application browser router tree enforcing public/protected boundaries across all workspaces.
 * @constant
 */
export const router = createBrowserRouter([
  {
    path: ROUTES.LANDING,
    Component: App,
    HydrateFallback: RootHydrateFallback,
    ErrorBoundary: GlobalErrorFallback,
    children: [
      {
        Component: PublicLayout,
        children: [
          {
            index: true,
            lazy: lazyPage(() => import('./pages/Landing.jsx')),
          },
          {
            Component: PublicRoute,
            children: [
              {
                path: 'login',
                lazy: lazyPage(() => import('./pages/Login.jsx')),
              },
              {
                path: 'register',
                lazy: lazyPage(() => import('./pages/Register.jsx')),
              },
            ],
          },
        ],
      },
      {
        Component: ProtectedRoute,
        children: [
          {
            Component: ProtectedLayout,
            children: [
              {
                path: 'dashboard',
                lazy: lazyPage(() => import('./pages/Dashboard.jsx')),
              },
              {
                path: 'chat',
                lazy: lazyPage(() => import('./pages/Chat.jsx')),
              },
              {
                path: 'chat/:chatId',
                lazy: lazyPage(() => import('./pages/Chat.jsx')),
              },
              {
                path: 'branches',
                lazy: lazyPage(() => import('./pages/Branches.jsx')),
              },
              {
                path: 'branches/:branchId/details',
                lazy: lazyPage(() => import('./pages/BranchDetail.jsx')),
              },
              {
                path: 'reports',
                lazy: lazyPage(() => import('./pages/Reports.jsx')),
              },
              {
                path: 'reports/:reportId/details',
                lazy: lazyPage(() => import('./pages/ReportDetail.jsx')),
              },
              {
                path: 'reports/:reportId/edit',
                lazy: lazyPage(() => import('./pages/ReportEdit.jsx')),
              },
              {
                path: 'profile',
                lazy: lazyPage(() => import('./pages/Profile.jsx')),
              },
            ],
          },
        ],
      },
      {
        path: '*',
        lazy: lazyPage(() => import('./pages/NotFound.jsx')),
      },
    ],
  },
]);

export default router;
