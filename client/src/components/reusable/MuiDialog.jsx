/**
 * @module components/reusable/MuiDialog
 * @description Memoized responsive modal dialog supporting mobile full-screen transitions,
 * safe `slotProps.paper.sx` merging, and native focus restoration (Protocols 4, 7, 15, 29, 76).
 */

import { memo } from 'react';
import { alpha } from '@mui/material/styles';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';

/**
 * Standardized accessible modal dialog with header close affordance and action footer slot.
 *
 * @component MuiDialog
 */
export const MuiDialog = memo(
  ({
    open,
    onClose,
    title,
    children,
    actions,
    maxWidth = 'sm',
    fullWidth = true,
    fullScreenOnMobile = true,
    disablePortal = false,
    slotProps = {},
  }) => {
    const isMobile = useMediaQuery((theme) => theme.breakpoints.down('sm'));
    const { paper: callerPaperSlot, ...otherSlotProps } = slotProps || {};
    const callerPaperSx = callerPaperSlot?.sx;

    return (
      <Dialog
        open={Boolean(open)}
        onClose={onClose}
        maxWidth={maxWidth}
        fullWidth={fullWidth}
        fullScreen={fullScreenOnMobile && isMobile}
        disablePortal={disablePortal}
        slotProps={{
          ...otherSlotProps,
          paper: {
            ...callerPaperSlot,
            sx: [
              {
                borderRadius: isMobile && fullScreenOnMobile ? 0 : 2,
                backgroundImage: 'none',
                border: 1,
                borderColor: 'divider',
              },
              ...(Array.isArray(callerPaperSx)
                ? callerPaperSx
                : callerPaperSx
                  ? [callerPaperSx]
                  : []),
            ],
          },
        }}
      >
        {title ? (
          <DialogTitle
            sx={{
              borderBottom: 1,
              borderColor: 'divider',
              bgcolor: (theme) => alpha(theme.palette.text.primary, 0.02),
              px: 3,
              py: 1.75,
            }}
          >
            <Stack
              direction="row"
              spacing={1}
              sx={{ alignItems: 'center', justifyContent: 'space-between' }}
            >
              <Typography variant="subtitle1" component="span" sx={{ fontWeight: 700 }}>
                {title}
              </Typography>
              {onClose ? (
                <IconButton
                  size="small"
                  onClick={onClose}
                  aria-label="Close dialog"
                  sx={{
                    border: 'none',
                    bgcolor: 'transparent',
                    color: 'text.secondary',
                    '&:hover': { bgcolor: 'action.hover', color: 'text.primary' },
                  }}
                >
                  <CloseOutlinedIcon fontSize="small" />
                </IconButton>
              ) : null}
            </Stack>
          </DialogTitle>
        ) : null}

        <DialogContent sx={{ px: 3, py: 2.5 }}>{children}</DialogContent>

        {actions ? (
          <DialogActions
            sx={{
              px: 3,
              py: 1.75,
              borderTop: 1,
              borderColor: 'divider',
              gap: 1,
            }}
          >
            {actions}
          </DialogActions>
        ) : null}
      </Dialog>
    );
  }
);

MuiDialog.displayName = 'MuiDialog';

export default MuiDialog;
