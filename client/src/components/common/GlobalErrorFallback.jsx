/**
 * @module components/common/GlobalErrorFallback
 * @description Root-level ErrorBoundary and router fallback screen providing theme-token compliant
 * recovery actions to retry rendering or return safely to landing (Protocols 7, 29, 71).
 */

import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import MuiButton from '../reusable/MuiButton.jsx';
import { ROUTES } from '../../utils/constants.js';

/**
 * Top-level unrecoverable render error fallback screen.
 *
 * @component GlobalErrorFallback
 * @param {object} props
 * @param {Error} [props.error] - Captured boundary exception.
 * @param {() => void} [props.resetErrorBoundary] - Optional recovery callback.
 * @returns {JSX.Element} Fallback card container.
 */
export const GlobalErrorFallback = ({ error, resetErrorBoundary }) => {
  const handleRetry = () => {
    if (typeof resetErrorBoundary === 'function') {
      resetErrorBoundary();
    } else {
      window.location.reload();
    }
  };

  const handleReturnHome = () => {
    window.location.assign(ROUTES.LANDING);
  };

  return (
    <Box
      role="alert"
      sx={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        p: 3,
      }}
    >
      <Card
        variant="outlined"
        sx={{
          maxWidth: 460,
          width: '100%',
          p: 4,
          textAlign: 'center',
          borderColor: 'divider',
        }}
      >
        <Stack spacing={2.5} sx={{ alignItems: 'center' }}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: (theme) => alpha(theme.palette.error.main, 0.12),
              color: 'error.main',
            }}
          >
            <ErrorOutlineOutlinedIcon fontSize="small" sx={{ fontSize: 24 }} />
          </Box>

          <Box>
            <Typography variant="h6" color="text.primary" gutterBottom sx={{ fontWeight: 700 }}>
              Something went wrong
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {error?.message || 'An unexpected application error interrupted rendering.'}
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'center' }}>
            <MuiButton
              variant="outlined"
              startIcon={<HomeOutlinedIcon fontSize="small" />}
              onClick={handleReturnHome}
            >
              Return Home
            </MuiButton>
            <MuiButton
              variant="contained"
              startIcon={<RefreshOutlinedIcon fontSize="small" />}
              onClick={handleRetry}
            >
              Try Again
            </MuiButton>
          </Stack>
        </Stack>
      </Card>
    </Box>
  );
};

export default GlobalErrorFallback;
