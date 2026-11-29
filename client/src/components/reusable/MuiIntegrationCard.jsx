/**
 * @module components/reusable/MuiIntegrationCard
 * @description Shared reusable integration connector card extracting header icon badge, status chip,
 * enable/pause Switch control, responsive Disconnect action + MuiConfirmDialog, and body/action slots
 * across Cloudinary, Google Drive, and Telegram integration panels (Protocols 4, 7, 11, 15, 66, 71).
 */

import { useState } from 'react';
import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import LinkOffIcon from '@mui/icons-material/LinkOff';
import MuiButton from './MuiButton.jsx';
import MuiConfirmDialog from './MuiConfirmDialog.jsx';
import MuiStatusChip from './MuiStatusChip.jsx';

/**
 * Shared integration card frame handling uniform lifecycle states (`connected`, `enabled`, `disconnect`).
 *
 * @component MuiIntegrationCard
 * @param {object} props
 * @param {import('react').ReactNode} props.icon - Connector emblem icon.
 * @param {string} props.title - Connector display name.
 * @param {string} props.subtitle - Concise connector description.
 * @param {boolean} props.connected - Whether connector is authenticated/linked.
 * @param {boolean} [props.enabled=true] - Activation toggle state when connected.
 * @param {string|null} [props.badgeLabel=null] - Optional secondary identifier chip (e.g. `@bot`, email, cloudName).
 * @param {(enabled: boolean) => void} props.onToggle - Handler receiving updated enabled boolean.
 * @param {boolean} [props.isToggling=false] - Disables switch during toggle mutation.
 * @param {() => Promise<void>|void} props.onDisconnect - Confirmed disconnect handler.
 * @param {boolean} [props.isDisconnecting=false] - Shows loading state during disconnect mutation.
 * @param {string} [props.disconnectTitle] - Confirmation dialog heading.
 * @param {string} [props.disconnectMessage] - Confirmation dialog body message.
 * @param {import('react').ReactNode} [props.actions] - Optional footer button bar.
 * @param {import('react').ReactNode} props.children - Form/guidance/details body slot.
 * @returns {JSX.Element} Stylized connector card with disconnect dialog.
 */
export const MuiIntegrationCard = ({
  icon,
  title,
  subtitle,
  connected,
  enabled = true,
  badgeLabel = null,
  onToggle,
  isToggling = false,
  onDisconnect,
  isDisconnecting = false,
  disconnectTitle = `Disconnect ${title}`,
  disconnectMessage = `Are you sure you want to disconnect ${title}? Stored credentials will be wiped.`,
  actions,
  children,
}) => {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const handleOpenDisconnect = () => setIsConfirmOpen(true);
  const handleCloseDisconnect = () => {
    if (!isDisconnecting) setIsConfirmOpen(false);
  };

  const handleConfirmDisconnect = async () => {
    await onDisconnect?.();
    setIsConfirmOpen(false);
  };

  const handleSwitchChange = (event) => {
    onToggle?.(event.target.checked);
  };

  return (
    <Card
      variant="outlined"
      sx={{
        p: { xs: 2, sm: 3 },
        borderColor: connected && enabled ? 'success.light' : 'divider',
      }}
    >
      <CardContent>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{
            justifyContent: 'space-between',
            alignItems: 'flex-start',
          }}
        >
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start', minWidth: 0 }}>
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: 1.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                bgcolor: (theme) =>
                  connected && enabled
                    ? alpha(theme.palette.success.main, 0.12)
                    : alpha(theme.palette.primary.main, 0.08),
                color: connected && enabled ? 'success.main' : 'primary.main',
              }}
            >
              {icon}
            </Box>

            <Box sx={{ minWidth: 0 }}>
              <Stack
                direction="row"
                spacing={1}
                useFlexGap
                sx={{ alignItems: 'center', flexWrap: 'wrap' }}
              >
                <Typography
                  variant="h6"
                  color="text.primary"
                  sx={{ fontSize: { xs: '0.95rem', sm: '1.05rem' }, fontWeight: 600 }}
                >
                  {title}
                </Typography>
                <MuiStatusChip
                  status={connected ? (enabled ? 'connected' : 'disabled') : 'disconnected'}
                  label={connected ? (enabled ? 'Connected' : 'Paused') : 'Disconnected'}
                />
                {connected && badgeLabel ? (
                  <Chip
                    size="small"
                    variant="outlined"
                    color="primary"
                    label={badgeLabel}
                    sx={{
                      height: 'auto',
                      minHeight: 22,
                      maxHeight: 'none',
                      '& .MuiChip-label': {
                        whiteSpace: 'normal',
                        wordBreak: 'break-word',
                      },
                    }}
                  />
                ) : null}
              </Stack>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
                {subtitle}
              </Typography>
            </Box>
          </Stack>

          {connected ? (
            <Stack
              direction="row"
              spacing={1.5}
              sx={{
                alignItems: 'center',
                justifyContent: { xs: 'space-between', sm: 'flex-end' },
                width: { xs: '100%', sm: 'auto' },
                flexShrink: 0,
              }}
            >
              <FormControlLabel
                control={
                  <Switch
                    size="small"
                    color="success"
                    checked={Boolean(enabled)}
                    disabled={isToggling}
                    onChange={handleSwitchChange}
                    slotProps={{
                      input: { 'aria-label': `Toggle ${title} integration` },
                    }}
                  />
                }
                label={
                  <Typography variant="caption" color="text.primary" sx={{ fontWeight: 600 }}>
                    {enabled ? 'Active' : 'Paused'}
                  </Typography>
                }
                sx={{ m: 0 }}
              />

              <MuiButton
                variant="outlined"
                color="error"
                startIcon={<LinkOffIcon fontSize="small" />}
                onClick={handleOpenDisconnect}
                disabled={isDisconnecting}
                sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
              >
                Disconnect
              </MuiButton>

              <Tooltip title={`Disconnect ${title}`}>
                <span>
                  <IconButton
                    size="small"
                    color="error"
                    onClick={handleOpenDisconnect}
                    disabled={isDisconnecting}
                    aria-label={`Disconnect ${title}`}
                    sx={{
                      display: { xs: 'inline-flex', sm: 'none' },
                      border: 1,
                      borderColor: 'error.main',
                    }}
                  >
                    <LinkOffIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
            </Stack>
          ) : null}
        </Stack>

        <Divider sx={{ my: 2 }} />

        <Box>{children}</Box>

        {actions ? (
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.25}
            useFlexGap
            sx={{ justifyContent: 'flex-end', flexWrap: 'wrap', mt: 2.5 }}
          >
            {actions}
          </Stack>
        ) : null}

        <MuiConfirmDialog
          open={isConfirmOpen}
          onClose={handleCloseDisconnect}
          onConfirm={handleConfirmDisconnect}
          title={disconnectTitle}
          message={disconnectMessage}
          confirmText="Disconnect"
          confirmColor="error"
          loading={isDisconnecting}
        />
      </CardContent>
    </Card>
  );
};

export default MuiIntegrationCard;
