/**
 * @module components/reusable/MuiGoogleSsoButton
 * @description Reusable compact (`size="small"`) Google SSO button styled cleanly via MUI theme tokens
 * (moved from components/auth per directory-structure architecture) with forwarded refs and displayName.
 */

import { forwardRef } from 'react';
import { alpha } from '@mui/material/styles';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';

/**
 * Official multi-color Google brand emblem vector SVG.
 * @component GoogleBrandIcon
 * @returns {JSX.Element} 18x18 brand glyph.
 */
const GoogleBrandIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.09.73-2.49 1.16-4.23 1.16-3.25 0-6.01-2.19-7-5.14H1.01v3.14C3.03 21.15 7.21 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5 14.01c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.15H1.01C.37 7.43 0 8.87 0 10.37s.37 2.94 1.01 4.22l3.99-3.14z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.08 1.19 15.3 0 12 0 7.21 0 3.03 2.85 1.01 6.15l3.99 3.14c.99-2.95 3.75-5.14 7-5.14z"
    />
  </svg>
);

/**
 * Reusable compact Google Single Sign-On CTA button.
 *
 * @component MuiGoogleSsoButton
 * @param {object} props
 * @param {string} [props.label='Continue with Google'] - CTA text.
 * @param {() => void} props.onClick - OAuth trigger callback.
 * @param {boolean} [props.disabled=false] - Disables button interaction.
 * @param {boolean} [props.isLoading=false] - Shows loading spinner state.
 * @param {object} [props.sx] - Additional MUI style overrides.
 * @param {import('react').Ref<HTMLButtonElement>} ref - Forwarded ref.
 * @returns {JSX.Element} Styled Material UI Button.
 */
export const MuiGoogleSsoButton = forwardRef(
  ({ label = 'Continue with Google', onClick, disabled = false, isLoading = false, sx = {}, ...rest }, ref) => (
    <Button
      ref={ref}
      type="button"
      fullWidth
      size="small"
      variant="outlined"
      disabled={disabled || isLoading}
      onClick={onClick}
      startIcon={isLoading ? <CircularProgress size={16} color="inherit" /> : <GoogleBrandIcon />}
      sx={{
        py: 1,
        bgcolor: 'background.paper',
        color: 'text.primary',
        borderColor: 'divider',
        fontWeight: 600,
        textTransform: 'none',
        boxShadow: (theme) => theme.shadows[1],
        '&:hover': {
          bgcolor: (theme) => alpha(theme.palette.text.primary, 0.04),
          borderColor: 'text.secondary',
        },
        ...sx,
      }}
      {...rest}
    >
      {isLoading ? 'Connecting to Google...' : label}
    </Button>
  )
);

MuiGoogleSsoButton.displayName = 'MuiGoogleSsoButton';

export default MuiGoogleSsoButton;
