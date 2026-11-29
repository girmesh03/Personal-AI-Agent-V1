/**
 * @module components/reusable/MuiAvatarMenu
 * @description Reusable authenticated user avatar dropdown powering both the top `MuiAppbar`
 * and the `MuiSidebar` footer trigger (expanded & collapsed modes), routing to Profile & Settings
 * or executing cookie session sign-out via `useLogoutMutation` (Protocols 4, 7, 15, 44, 61, 71).
 */

import { useId, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import LogoutIcon from '@mui/icons-material/Logout';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import PersonIcon from '@mui/icons-material/Person';
import { selectCurrentUser, useLogoutMutation } from '../../redux/features/authSlice.js';
import { getAvatarUrl, getInitials } from '../../utils/avatarUtils.js';
import { ROUTES } from '../../utils/constants.js';

/**
 * Unified interactive account avatar menu used across both `MuiAppbar` (`variant="appbar"`)
 * and `MuiSidebar` (`variant="sidebar"`).
 *
 * @component MuiAvatarMenu
 * @param {object} [props]
 * @param {'appbar' | 'sidebar'} [props.variant='appbar'] - Trigger geometry and popover placement variant.
 * @param {boolean} [props.collapsed=false] - Compact mini drawer mode when rendered inside `MuiSidebar`.
 * @param {() => void} [props.onBeforeNavigate] - Optional callback invoked before Profile/Logout navigation (e.g. close mobile drawer).
 * @returns {JSX.Element} Account menu trigger and accessible popover menu.
 */
export const MuiAvatarMenu = ({ variant = 'appbar', collapsed = false, onBeforeNavigate }) => {
  const menuId = useId();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const [logoutMutation] = useLogoutMutation();
  const [anchorEl, setAnchorEl] = useState(null);

  const open = Boolean(anchorEl);
  const isSidebar = variant === 'sidebar';

  const handleOpenMenu = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleCloseMenu = () => {
    setAnchorEl(null);
  };

  const handleGoToProfile = () => {
    handleCloseMenu();
    onBeforeNavigate?.();
    navigate(ROUTES.PROFILE);
  };

  const handleLogout = async () => {
    handleCloseMenu();
    onBeforeNavigate?.();
    await logoutMutation().unwrap().catch(() => {});
    navigate(ROUTES.LOGIN, { replace: true });
  };

  const displayName =
    user?.fullName || [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'User';
  const avatarSrc = getAvatarUrl(user?.avatar) || undefined;
  const initials = getInitials(user);

  const renderTrigger = () => {
    if (!isSidebar || collapsed) {
      return (
        <Box sx={isSidebar ? { display: 'flex', justifyContent: 'center' } : undefined}>
          <Tooltip
            title={isSidebar ? displayName : 'User menu'}
            placement={isSidebar ? 'right' : 'bottom'}
          >
            <IconButton
              size="small"
              onClick={handleOpenMenu}
              aria-label="User menu"
              aria-controls={open ? menuId : undefined}
              aria-haspopup="true"
              aria-expanded={open ? 'true' : undefined}
              sx={{
                width: 34,
                height: 34,
                p: 0,
                border: 'none',
                bgcolor: 'transparent',
                borderRadius: '50%',
                '&:hover': { bgcolor: 'action.hover' },
              }}
            >
              <Avatar
                src={avatarSrc}
                alt={displayName}
                sx={{
                  width: 32,
                  height: 32,
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                }}
              >
                {initials}
              </Avatar>
            </IconButton>
          </Tooltip>
        </Box>
      );
    }

    return (
      <Box
        role="button"
        tabIndex={0}
        onClick={handleOpenMenu}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            handleOpenMenu(event);
          }
        }}
        aria-label="Open user account menu"
        aria-controls={open ? menuId : undefined}
        aria-haspopup="true"
        aria-expanded={open ? 'true' : undefined}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          width: '100%',
          px: 0.75,
          py: 0.65,
          borderRadius: 1,
          cursor: 'pointer',
          '&:hover': { bgcolor: 'action.hover' },
          '&:focus-visible': {
            outline: '2px solid',
            outlineColor: 'primary.main',
            outlineOffset: 1,
          },
        }}
      >
        <Avatar
          src={avatarSrc}
          alt={displayName}
          sx={{
            width: 30,
            height: 30,
            fontSize: '0.78rem',
            fontWeight: 600,
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            flexShrink: 0,
          }}
        >
          {initials}
        </Avatar>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography
            variant="body2"
            noWrap
            sx={{ fontWeight: 600, color: 'text.primary', lineHeight: 1.25 }}
          >
            {displayName}
          </Typography>
          {user?.email ? (
            <Typography
              variant="caption"
              color="text.secondary"
              noWrap
              sx={{ display: 'block', lineHeight: 1.2 }}
            >
              {user.email}
            </Typography>
          ) : null}
        </Box>
        <MoreVertIcon fontSize="small" color="action" sx={{ flexShrink: 0 }} />
      </Box>
    );
  };

  return (
    <>
      {renderTrigger()}

      <Menu
        id={menuId}
        anchorEl={anchorEl}
        open={open}
        onClose={handleCloseMenu}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={
          isSidebar
            ? { vertical: 'bottom', horizontal: 'left' }
            : { vertical: 'top', horizontal: 'right' }
        }
        slotProps={{
          paper: {
            sx: {
              minWidth: 200,
              ...(isSidebar ? { ml: 0.75 } : { mt: 1 }),
            },
          },
        }}
      >
        <Box sx={{ px: 1.75, py: 1 }}>
          <Typography variant="subtitle2" noWrap sx={{ fontWeight: 600, color: 'text.primary' }}>
            {displayName}
          </Typography>
          {user?.email ? (
            <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
              {user.email}
            </Typography>
          ) : null}
        </Box>
        <Divider />
        <MenuItem onClick={handleGoToProfile}>
          <ListItemIcon sx={{ minWidth: 32 }}>
            <PersonIcon fontSize="small" />
          </ListItemIcon>
          Profile &amp; Settings
        </MenuItem>
        <MenuItem onClick={handleLogout}>
          <ListItemIcon sx={{ minWidth: 32, color: 'error.main' }}>
            <LogoutIcon fontSize="small" />
          </ListItemIcon>
          <Typography variant="body2" color="error">
            Sign Out
          </Typography>
        </MenuItem>
      </Menu>
    </>
  );
};

MuiAvatarMenu.displayName = 'MuiAvatarMenu';

export default MuiAvatarMenu;
