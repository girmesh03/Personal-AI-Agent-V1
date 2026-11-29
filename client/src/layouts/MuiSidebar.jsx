/**
 * @module layouts/MuiSidebar
 * @description Responsive workspace navigation drawer matching V0 chrome geometry cleanly:
 * mini/full toggle header (without squeezed mini logo), close toggle in mobile drawer,
 * clean `[aria-current="page"]` highlighting (`Protocol 6`), zero disabled focus traps (`Protocol 15`),
 * and shared `MuiAvatarMenu` footer trigger.
 */

import { NavLink, useNavigate } from 'react-router';
import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Tooltip from '@mui/material/Tooltip';
import useMediaQuery from '@mui/material/useMediaQuery';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import DashboardIcon from '@mui/icons-material/Dashboard';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import PersonIcon from '@mui/icons-material/Person';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import Logo from './Logo.jsx';
import MuiAvatarMenu from '../components/reusable/MuiAvatarMenu.jsx';
import {
  APPBAR_MIN_HEIGHT,
  ROUTES,
  SIDEBAR_FULL_WIDTH,
  SIDEBAR_MINI_WIDTH,
} from '../utils/constants.js';

/**
 * Primary workspace navigation items rendered inside `MuiSidebar`.
 * @constant
 * @type {ReadonlyArray<{ path: string, icon: import('react').ElementType, label: string, exact: boolean }>}
 */
const NAV_ITEMS = Object.freeze([
  { label: 'Dashboard', path: ROUTES.DASHBOARD, icon: DashboardIcon, exact: true },
  { label: 'Chat', path: ROUTES.CHAT, icon: SmartToyOutlinedIcon, exact: false },
  { label: 'Reports', path: ROUTES.REPORTS, icon: DescriptionOutlinedIcon, exact: false },
  { label: 'Branches', path: ROUTES.BRANCHES, icon: StorefrontOutlinedIcon, exact: false },
  { label: 'Profile', path: ROUTES.PROFILE, icon: PersonIcon, exact: true },
]);

const compactToggleSx = {
  color: 'text.secondary',
  flexShrink: 0,
  border: 'none',
  bgcolor: 'transparent',
  '&:hover': {
    bgcolor: 'action.hover',
    color: 'text.primary',
  },
};

/**
 * Navigation drawer supporting desktop `full`/`mini` modes and temporary mobile drawer overlay.
 * Renders a single active Drawer instance per viewport using native `MuiDrawer` & `MuiListItemText` theme tokens.
 *
 * @component MuiSidebar
 * @param {object} props
 * @param {'full' | 'mini'} props.mode - Current desktop expansion mode.
 * @param {() => void} props.onToggleMode - Desktop collapse/expand toggle callback.
 * @param {boolean} props.mobileOpen - Mobile temporary drawer visibility flag.
 * @param {() => void} props.onMobileClose - Mobile drawer close handler.
 * @returns {JSX.Element} Responsive navigation drawer.
 */
export const MuiSidebar = ({ mode, onToggleMode, mobileOpen, onMobileClose }) => {
  const navigate = useNavigate();
  const isDesktop = useMediaQuery((theme) => theme.breakpoints.up('md'));

  const isMini = isDesktop && mode === 'mini';
  const drawerWidth = isMini ? SIDEBAR_MINI_WIDTH : SIDEBAR_FULL_WIDTH;

  const headerContent = isMini ? (
    <Tooltip title="Expand sidebar" placement="right" disableInteractive>
      <IconButton
        size="small"
        onClick={onToggleMode}
        aria-label="Expand sidebar"
        sx={compactToggleSx}
      >
        <ChevronRightIcon fontSize="small" />
      </IconButton>
    </Tooltip>
  ) : (
    <>
      <Logo showName to={ROUTES.LANDING} sx={{ minWidth: 0 }} />
      <Tooltip title={!isDesktop ? 'Close navigation' : 'Collapse sidebar'} disableInteractive>
        <IconButton
          size="small"
          onClick={!isDesktop ? onMobileClose : onToggleMode}
          aria-label={!isDesktop ? 'Close navigation' : 'Collapse sidebar'}
          sx={compactToggleSx}
        >
          <ChevronLeftIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </>
  );

  const sidebarContent = (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: isMini ? 'center' : 'space-between',
          minHeight: APPBAR_MIN_HEIGHT,
          px: isMini ? 1 : 2,
          borderBottom: 1,
          borderColor: 'divider',
          flexShrink: 0,
        }}
      >
        {headerContent}
      </Box>

      <Box
        sx={{
          flexGrow: 1,
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
          overflow: 'hidden',
          py: 1,
        }}
      >
        <List
          dense
          disablePadding
          aria-label="Main navigation"
          sx={{ flexShrink: 0, overflowY: 'auto', px: 1 }}
        >
          {NAV_ITEMS.map((item) => {
            const IconComponent = item.icon;
            return (
              <ListItem key={item.path} disablePadding sx={{ mb: 0.25 }}>
                <Tooltip
                  title={isMini ? item.label : ''}
                  placement="right"
                  disableInteractive
                >
                  <ListItemButton
                    component={NavLink}
                    to={item.path}
                    end={item.exact}
                    onClick={(event) => {
                      if (item.path === ROUTES.CHAT) {
                        event.preventDefault();
                        navigate(ROUTES.CHAT, { state: { newChatAt: Date.now() } });
                      }
                      if (!isDesktop) onMobileClose();
                    }}
                    sx={{
                      width: '100%',
                      minHeight: 38,
                      borderRadius: 1,
                      justifyContent: isMini ? 'center' : 'flex-start',
                      alignItems: 'center',
                      px: isMini ? 0.5 : 1.25,
                      py: 0.75,
                      gap: isMini ? 0 : 1.25,
                      color: 'text.secondary',
                      '&:hover': {
                        bgcolor: 'action.hover',
                        color: 'text.primary',
                      },
                      '&[aria-current="page"]': {
                        bgcolor: (theme) => alpha(theme.palette.primary.main, 0.12),
                        color: 'primary.main',
                        '& .MuiListItemIcon-root': {
                          color: 'primary.main',
                        },
                        '& .MuiListItemText-primary': {
                          fontWeight: 600,
                        },
                      },
                    }}
                  >
                    <ListItemIcon
                      sx={{
                        minWidth: isMini ? 0 : 20,
                        justifyContent: 'center',
                        color: 'inherit',
                      }}
                    >
                      <IconComponent fontSize="small" />
                    </ListItemIcon>
                    {!isMini ? (
                      <ListItemText
                        primary={item.label}
                        slotProps={{
                          primary: {
                            variant: 'body2',
                            noWrap: true,
                            color: 'inherit',
                          },
                        }}
                      />
                    ) : null}
                  </ListItemButton>
                </Tooltip>
              </ListItem>
            );
          })}
        </List>
      </Box>

      <Divider />

      <Box sx={{ px: isMini ? 1 : 2, py: 1.25, flexShrink: 0 }}>
        <MuiAvatarMenu
          variant="sidebar"
          collapsed={isMini}
          onBeforeNavigate={!isDesktop ? onMobileClose : undefined}
        />
      </Box>
    </Box>
  );

  return (
    <Box
      component="nav"
      aria-label="Primary workspace navigation"
      sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}
    >
      {!isDesktop ? (
        <Drawer
          variant="temporary"
          anchor="left"
          open={mobileOpen}
          onClose={onMobileClose}
          ModalProps={{ keepMounted: false }}
          slotProps={{
            paper: {
              sx: {
                width: SIDEBAR_FULL_WIDTH,
                boxSizing: 'border-box',
                borderRight: 1,
                borderColor: 'divider',
              },
            },
          }}
        >
          {sidebarContent}
        </Drawer>
      ) : (
        <Drawer
          variant="permanent"
          anchor="left"
          open
          slotProps={{
            paper: {
              sx: {
                width: drawerWidth,
                boxSizing: 'border-box',
                borderRight: 1,
                borderColor: 'divider',
                transition: (theme) =>
                  theme.transitions.create('width', {
                    easing: theme.transitions.easing.sharp,
                    duration: theme.transitions.duration.shorter,
                  }),
              },
            },
          }}
        >
          {sidebarContent}
        </Drawer>
      )}
    </Box>
  );
};

export default MuiSidebar;
