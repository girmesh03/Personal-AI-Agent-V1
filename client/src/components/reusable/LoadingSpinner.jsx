/**
 * @module components/reusable/LoadingSpinner
 * @description Centered accessible Material UI CircularProgress indicator (Protocols 15, 29, 71).
 */

import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';

const SPINNER_SIZES = Object.freeze({
  small: 22,
  medium: 32,
  large: 42,
});

/**
 * Standardized loading indicator with optional accessible caption.
 *
 * @component LoadingSpinner
 * @param {object} [props]
 * @param {string} [props.message='Loading...'] - Accessible status message displayed beneath indicator.
 * @param {string|number} [props.height='100%'] - Container height CSS value.
 * @param {'small' | 'medium' | 'large'} [props.size='medium'] - Spinner diameter token.
 * @returns {JSX.Element} Centered status indicator.
 */
export const LoadingSpinner = ({ message = 'Loading...', height = '100%', size = 'medium' }) => (
  <Box
    role="status"
    aria-live="polite"
    sx={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 1.5,
      height,
      minHeight: height === '100%' ? 160 : undefined,
      width: '100%',
      p: 3,
      bgcolor: 'background.default',
    }}
  >
    <CircularProgress size={SPINNER_SIZES[size] || SPINNER_SIZES.medium} thickness={4} disableShrink />
    {message ? (
      <Typography variant="body2" color="text.secondary">
        {message}
      </Typography>
    ) : null}
  </Box>
);

export default LoadingSpinner;
