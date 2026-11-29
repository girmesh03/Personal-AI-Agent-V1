/**
 * @module routes/ProtectedRoute
 * @description Authenticated route guard verifying session cookies lazily when authenticated
 * or landing from Google SSO (`?auth=sso`), redirecting unauthenticated requests to Login without spurious 401 calls.
 */

import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router';
import {
  selectAuthLoading,
  selectCurrentUser,
  selectIsAuthenticated,
} from '../redux/features/authSlice.js';
import { useGetProfileQuery } from '../redux/features/userSlice.js';
import LoadingSpinner from '../components/reusable/LoadingSpinner.jsx';
import { ROUTES } from '../utils/constants.js';

/**
 * Guards authenticated routes by hydrating profile metadata via `useGetProfileQuery` and redirecting
 * unauthenticated visitors to `ROUTES.LOGIN` preserving intended return destination.
 *
 * @component ProtectedRoute
 * @returns {JSX.Element} Guarded outlet, loading indicator, or redirect.
 */
export const ProtectedRoute = () => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const isAuthLoading = useSelector(selectAuthLoading);
  const user = useSelector(selectCurrentUser);

  const isSsoAuth = searchParams.get('auth') === 'sso';

  const { isLoading, isFetching, isError, isUninitialized } = useGetProfileQuery(undefined, {
    skip: !isAuthenticated && !isSsoAuth,
    refetchOnMountOrArgChange: false,
  });

  if (
    isAuthLoading ||
    (!user && (isLoading || isFetching || (isSsoAuth && !isError && isUninitialized)))
  ) {
    return <LoadingSpinner message="Verifying session..." height="100dvh" size="large" />;
  }

  if (!isAuthenticated || (!user && isError)) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
