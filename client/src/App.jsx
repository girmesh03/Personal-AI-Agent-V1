/**
 * @module App
 * @description Root router shell cleaning Google SSO callback query parameters reactively
 * via React Router `setSearchParams` without raw history mutations (Protocol 73).
 */

import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Outlet, useSearchParams } from 'react-router';
import { toast } from 'react-toastify';
import { selectIsAuthenticated } from './redux/features/authSlice.js';

/**
 * Top-level root layout shell rendering active router outlets.
 *
 * @component App
 * @returns {JSX.Element} Active router outlet.
 */
export const App = () => {
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    if (isAuthenticated && searchParams.get('auth') === 'sso') {
      toast.success('Signed in with Google.', { toastId: 'sso-welcome' });
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('auth');
      setSearchParams(nextParams, { replace: true });
    }
  }, [isAuthenticated, searchParams, setSearchParams]);

  return <Outlet />;
};

export default App;
