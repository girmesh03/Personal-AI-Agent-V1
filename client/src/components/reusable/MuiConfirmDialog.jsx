/**
 * @module components/reusable/MuiConfirmDialog
 * @description Reusable confirmation dialog with theme-token contrast styling, compact `size="small"` actions,
 * loading state locking, and native focus restoration (Protocols 4, 7, 15, 76).
 */

import { useId } from 'react';
import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import MuiButton from './MuiButton.jsx';

/**
 * Destructive or sensitive workflow confirmation dialog.
 *
 * @component MuiConfirmDialog
 * @param {object} props
 * @param {boolean} props.open - Dialog open visibility.
 * @param {() => void} props.onClose - Cancel/backdrop dismiss callback.
 * @param {() => void} props.onConfirm - Confirm click callback.
 * @param {string} [props.title='Confirm Action'] - Dialog heading.
 * @param {import('react').ReactNode} [props.message='Are you sure you want to proceed?'] - Prompt copy or body slot.
 * @param {string} [props.confirmText='Confirm'] - Confirm CTA label.
 * @param {string} [props.cancelText='Cancel'] - Cancel CTA label.
 * @param {'error' | 'warning' | 'primary' | 'secondary' | 'info' | 'success'} [props.confirmColor='error'] - Confirm button color.
 * @param {boolean} [props.loading=false] - Disables dismissal and renders spinner on async submission.
 * @param {boolean} [props.confirmDisabled=false] - Extra guard disabling confirm button (e.g. typed check).
 * @param {boolean} [props.disablePortal=false] - Controls portal attachment.
 * @returns {JSX.Element} Confirmation Dialog.
 */
export const MuiConfirmDialog = ({
  open,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  confirmColor = 'error',
  loading = false,
  confirmDisabled = false,
  disablePortal = false,
}) => {
  const titleId = useId();
  const handleConfirm = () => {
    if (!loading && !confirmDisabled) {
      onConfirm?.();
    }
  };

  return (
    <Dialog
      open={Boolean(open)}
      onClose={loading ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      disablePortal={disablePortal}
      aria-labelledby={titleId}
      slotProps={{
        paper: {
          sx: { borderRadius: 2, p: 0.5 },
        },
      }}
    >
      <DialogTitle id={titleId} sx={{ pb: 1 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              bgcolor: (theme) => alpha(theme.palette[confirmColor]?.main || theme.palette.error.main, 0.12),
              color: `${confirmColor}.main`,
            }}
          >
            <WarningAmberIcon fontSize="small" />
          </Box>
          <Typography variant="subtitle1" component="span" sx={{ fontWeight: 700 }}>
            {title}
          </Typography>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ pt: 1, pb: 2 }}>
        {typeof message === 'string' ? (
          <Typography variant="body2" color="text.secondary">
            {message}
          </Typography>
        ) : (
          message
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
        <MuiButton variant="outlined" color="inherit" onClick={onClose} disabled={loading}>
          {cancelText}
        </MuiButton>
        <MuiButton
          variant="contained"
          color={confirmColor}
          onClick={handleConfirm}
          disabled={loading || confirmDisabled}
          startIcon={loading ? <CircularProgress size={14} color="inherit" /> : null}
        >
          {loading ? 'Processing...' : confirmText}
        </MuiButton>
      </DialogActions>
    </Dialog>
  );
};

export default MuiConfirmDialog;
