/**
 * @module layouts/PublicLayout
 * @description Responsive public wrapper framing landing, login, and registration pages
 * with unified sticky MuiAppbar, mobile-compact icon buttons, ThemeToggle, and scrollable main outlet.
 */

import { Link as RouterLink, Outlet, useNavigate, useNavigation } from 'react-router';
import { useSelector } from 'react-redux';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import DashboardIcon from '@mui/icons-material/Dashboard';
import LoginIcon from '@mui/icons-material/Login';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import Logo from './Logo.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import MuiAppbar from '../components/reusable/MuiAppbar.jsx';
import MuiButton from '../components/reusable/MuiButton.jsx';
import LoadingSpinner from '../components/reusable/LoadingSpinner.jsx';
import { selectIsAuthenticated, useLogoutMutation } from '../redux/features/authSlice.js';
import { ROUTES } from '../utils/constants.js';

/**
 * Unauthenticated entry chrome displaying public navigation controls and scrollable page content.
 *
 * @component PublicLayout
 * @param {object} [props]
 * @param {import('react').ReactNode} [props.children] - Optional wrapped children (defaults to React Router Outlet).
 * @returns {JSX.Element} Public application chrome.
 */
export const PublicLayout = ({ children }) => {
  const navigate = useNavigate();
  const navigation = useNavigation();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const [logoutMutation, { isLoading: isLoggingOut }] = useLogoutMutation();

  const isNavigating = navigation.state === 'loading';

  const handleLogout = async () => {
    await logoutMutation().unwrap().catch(() => {});
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100dvh',
        '@supports not (height: 100dvh)': {
          height: '100vh',
        },
        width: '100vw',
        maxWidth: '100%',
        overflow: 'hidden',
        bgcolor: 'background.default',
      }}
    >
      <MuiAppbar
        variant="public"
        leading={<Logo showName to={ROUTES.LANDING} />}
        actions={
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <ThemeToggle />
            {isAuthenticated ? (
              <>
                <MuiButton
                  component={RouterLink}
                  to={ROUTES.DASHBOARD}
                  variant="contained"
                  startIcon={<DashboardIcon fontSize="small" />}
                  sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
                >
                  Dashboard
                </MuiButton>
                <Tooltip title="Dashboard">
                  <IconButton
                    component={RouterLink}
                    to={ROUTES.DASHBOARD}
                    size="small"
                    color="primary"
                    aria-label="Go to Dashboard"
                    sx={{
                      display: { xs: 'inline-flex', sm: 'none' },
                      border: 'none',
                      bgcolor: 'transparent',
                      '&:hover': { bgcolor: 'action.hover' },
                    }}
                  >
                    <DashboardIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <MuiButton
                  variant="outlined"
                  disabled={isLoggingOut}
                  onClick={handleLogout}
                  sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
                >
                  Sign Out
                </MuiButton>
                <Tooltip title="Sign Out">
                  <IconButton
                    size="small"
                    disabled={isLoggingOut}
                    onClick={handleLogout}
                    aria-label="Sign Out"
                    sx={{
                      display: { xs: 'inline-flex', sm: 'none' },
                      border: 'none',
                      bgcolor: 'transparent',
                      '&:hover': { bgcolor: 'action.hover' },
                    }}
                  >
                    <LogoutIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </>
            ) : (
              <>
                <MuiButton
                  component={RouterLink}
                  to={ROUTES.LOGIN}
                  variant="text"
                  startIcon={<LoginIcon fontSize="small" />}
                  sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
                >
                  Log in
                </MuiButton>
                <Tooltip title="Log in">
                  <IconButton
                    component={RouterLink}
                    to={ROUTES.LOGIN}
                    size="small"
                    aria-label="Log in"
                    sx={{
                      display: { xs: 'inline-flex', sm: 'none' },
                      border: 'none',
                      bgcolor: 'transparent',
                      '&:hover': { bgcolor: 'action.hover' },
                    }}
                  >
                    <LoginIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <MuiButton
                  component={RouterLink}
                  to={ROUTES.REGISTER}
                  variant="contained"
                  startIcon={<PersonAddIcon fontSize="small" />}
                  sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
                >
                  Sign up
                </MuiButton>
                <Tooltip title="Sign up">
                  <IconButton
                    component={RouterLink}
                    to={ROUTES.REGISTER}
                    size="small"
                    color="primary"
                    aria-label="Sign up"
                    sx={{
                      display: { xs: 'inline-flex', sm: 'none' },
                      border: 'none',
                      bgcolor: 'transparent',
                      '&:hover': { bgcolor: 'action.hover' },
                    }}
                  >
                    <PersonAddIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </>
            )}
          </Stack>
        }
      />

      <Box
        component="main"
        sx={{
          flex: '1 1 0%',
          minHeight: 0,
          width: '100%',
          overflowY: 'auto',
          overflowX: 'hidden',
        }}
      >
        {children ?? (isNavigating ? <LoadingSpinner message="Loading page..." height="100%" /> : <Outlet />)}
      </Box>
    </Box>
  );
};

export default PublicLayout;
