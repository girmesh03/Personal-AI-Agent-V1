/**
 * @module components/reusable/MuiAppbar
 * @description Unified top application bar for both PublicLayout and ProtectedLayout
 * matching sidebar header height (`APPBAR_MIN_HEIGHT`) cleanly across all breakpoints (Protocols 4, 7, 15, 71).
 */

import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Toolbar from '@mui/material/Toolbar';
import { APPBAR_MIN_HEIGHT } from '../../utils/constants.js';

/**
 * Reusable top navigation bar with leading and trailing action slots.
 *
 * @component MuiAppbar
 * @param {object} [props]
 * @param {'public' | 'protected'} [props.variant='public'] - Layout context variant.
 * @param {import('react').ReactNode} [props.leading] - Left-aligned logo or mobile drawer toggle.
 * @param {import('react').ReactNode} [props.actions] - Right-aligned action buttons and profile controls.
 * @param {object} [props.sx] - Additional MUI style overrides.
 * @returns {JSX.Element} Sticky top AppBar element.
 */
export const MuiAppbar = ({ variant = 'public', leading, actions, sx = {} }) => (
  <AppBar
    position="static"
    elevation={0}
    color="inherit"
    data-variant={variant}
    sx={{
      bgcolor: 'background.paper',
      color: 'text.primary',
      borderBottom: 1,
      borderColor: 'divider',
      flexShrink: 0,
      zIndex: (theme) => theme.zIndex.appBar,
      ...sx,
    }}
  >
    <Toolbar
      disableGutters
      sx={{
        minHeight: { xs: APPBAR_MIN_HEIGHT, sm: APPBAR_MIN_HEIGHT },
        px: { xs: 1.5, sm: 3 },
        gap: { xs: 1, sm: 1.5 },
        justifyContent: 'space-between',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
        {leading}
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
        {actions}
      </Box>
    </Toolbar>
  </AppBar>
);

export default MuiAppbar;
