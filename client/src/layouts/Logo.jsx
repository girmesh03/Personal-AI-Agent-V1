/**
 * @module layouts/Logo
 * @description Crisp geometric Operon brand mark derived solely from theme palette tokens (Protocols 5, 7, 29, 71).
 */

import { Link } from 'react-router';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { APP_NAME, ROUTES } from '../utils/constants.js';

/**
 * Clickable application brand identity emblem linking to home or workspace landing.
 *
 * @component Logo
 * @param {object} props
 * @param {boolean} [props.showName=true] - Whether to display text beside mark.
 * @param {string} [props.to=ROUTES.LANDING] - Target navigation path.
 * @param {object} [props.sx] - Additional MUI system styles.
 * @returns {JSX.Element} Brand emblem element.
 */
export const Logo = ({ showName = true, to = ROUTES.LANDING, sx = {} }) => (
  <Stack
    component={Link}
    to={to}
    direction="row"
    spacing={1.25}
    aria-label={`${APP_NAME} home`}
    sx={{
      alignItems: 'center',
      textDecoration: 'none',
      color: 'text.primary',
      minWidth: 0,
      '&:hover': { opacity: 0.9 },
      ...sx,
    }}
  >
    <Box
      aria-hidden="true"
      sx={{
        width: 28,
        height: 28,
        borderRadius: 1,
        border: 1,
        borderColor: 'divider',
        bgcolor: 'background.default',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-evenly',
        px: 0.65,
        py: 0.45,
        flexShrink: 0,
      }}
    >
      <Box component="span" sx={{ display: 'block', borderTop: 1, borderColor: 'text.disabled', width: '100%' }} />
      <Box component="span" sx={{ display: 'block', borderTop: 1, borderColor: 'text.disabled', width: '100%' }} />
      <Box component="span" sx={{ display: 'block', borderTop: 2, borderColor: 'primary.main', width: '64%' }} />
    </Box>
    {showName ? (
      <Typography
        variant="subtitle2"
        noWrap
        sx={{ fontWeight: 700, letterSpacing: '-0.02em', color: 'text.primary' }}
      >
        {APP_NAME}
      </Typography>
    ) : null}
  </Stack>
);

export default Logo;
