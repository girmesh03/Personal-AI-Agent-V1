/**
 * @module routes/PublicRoute
 * @description Public route wrapper redirecting already authenticated users cleanly into the application workspace.
 */

import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router';
import { selectAuthLoading, selectIsAuthenticated } from '../redux/features/authSlice.js';
import LoadingSpinner from '../components/reusable/LoadingSpinner.jsx';
import { ROUTES } from '../utils/constants.js';

/**
 * Wraps guest-only auth views (`/login`, `/register`) and redirects authenticated sessions cleanly to dashboard.
 * Landing (`/`) stays accessible to all visitors regardless of session state.
 *
 * @component PublicRoute
 * @returns {JSX.Element} Public outlet or dashboard redirect.
 */
export const PublicRoute = () => {
  const location = useLocation();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const isAuthLoading = useSelector(selectAuthLoading);

  if (isAuthLoading) {
    return <LoadingSpinner message="Checking session..." height="100dvh" size="large" />;
  }

  if (isAuthenticated) {
    const target = location.state?.from?.pathname || ROUTES.DASHBOARD;
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
};

export default PublicRoute;
