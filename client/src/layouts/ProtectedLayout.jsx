/**
 * @module layouts/ProtectedLayout
 * @description Persistent authenticated workspace shell combining responsive MuiSidebar,
 * protected MuiAppbar with ThemeToggle and MuiAvatarMenu, and scrollable main content outlet.
 */

import { useState } from 'react';
import { Outlet, useNavigation } from 'react-router';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import MenuIcon from '@mui/icons-material/Menu';
import MuiSidebar from './MuiSidebar.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import MuiAppbar from '../components/reusable/MuiAppbar.jsx';
import MuiAvatarMenu from '../components/reusable/MuiAvatarMenu.jsx';
import LoadingSpinner from '../components/reusable/LoadingSpinner.jsx';
import { SIDEBAR_STORAGE_KEY } from '../utils/constants.js';

/**
 * Safely restores persisted sidebar collapse preference without throwing in restricted storage contexts.
 *
 * @function readInitialSidebarMode
 * @returns {'full' | 'mini'} Resolved initial desktop sidebar mode.
 */
const readInitialSidebarMode = () => {
  try {
    const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
    return saved === 'mini' ? 'mini' : 'full';
  } catch {
    return 'full';
  }
};

/**
 * Authenticated application shell layout wrapping protected workspace pages cleanly.
 *
 * @component ProtectedLayout
 * @returns {JSX.Element} Full workspace container with sidebar, topbar, and router outlet.
 */
export const ProtectedLayout = () => {
  const navigation = useNavigation();
  const [sidebarMode, setSidebarMode] = useState(readInitialSidebarMode);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isNavigating = navigation.state === 'loading';

  const handleToggleSidebarMode = () => {
    setSidebarMode((prev) => {
      const next = prev === 'full' ? 'mini' : 'full';
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next);
      } catch {
        // Ignore storage persistence errors in restricted browsing modes
      }
      return next;
    });
  };

  const handleMobileDrawerToggle = () => {
    setMobileOpen((prev) => !prev);
  };

  return (
    <Box
      sx={{
        display: 'flex',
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
      <MuiSidebar
        mode={sidebarMode}
        onToggleMode={handleToggleSidebarMode}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />

      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          flex: '1 1 0%',
          minWidth: 0,
          minHeight: 0,
          height: '100%',
          overflow: 'hidden',
        }}
      >
        <MuiAppbar
          variant="protected"
          leading={
            <IconButton
              size="small"
              onClick={handleMobileDrawerToggle}
              aria-label="Open navigation menu"
              sx={{
                display: { xs: 'inline-flex', md: 'none' },
                border: 'none',
                bgcolor: 'transparent',
                color: 'text.primary',
                '&:hover': { bgcolor: 'action.hover' },
              }}
            >
              <MenuIcon fontSize="small" />
            </IconButton>
          }
          actions={
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
              <ThemeToggle />
              <MuiAvatarMenu variant="appbar" />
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
          {isNavigating ? (
            <LoadingSpinner message="Loading workspace..." height="100%" />
          ) : (
            <Outlet />
          )}
        </Box>
      </Box>
    </Box>
  );
};

export default ProtectedLayout;
