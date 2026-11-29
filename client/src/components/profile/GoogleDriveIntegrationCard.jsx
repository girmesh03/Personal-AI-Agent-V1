/**
 * @module components/profile/GoogleDriveIntegrationCard
 * @description Google Drive OAuth 2.0 integration card reusing `MuiIntegrationCard` with V0
 * connected account details grid, OAuth scopes chips, disconnected feature overview, and
 * canonical `/users/integrations/google-drive/*` lifecycle (Protocols 66, 71, 78).
 */

import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import AddLinkIcon from '@mui/icons-material/AddLink';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import CloudQueueIcon from '@mui/icons-material/CloudQueue';
import FolderIcon from '@mui/icons-material/Folder';
import VerifiedOutlinedIcon from '@mui/icons-material/VerifiedOutlined';
import InfoCallout from '../reusable/InfoCallout.jsx';
import MuiButton from '../reusable/MuiButton.jsx';
import MuiIntegrationCard from '../reusable/MuiIntegrationCard.jsx';
import {
  useDisconnectGoogleDriveMutation,
  useGetGoogleDriveStatusQuery,
  useLazyGetGoogleDriveConnectUrlQuery,
  useToggleGoogleDriveMutation,
  useVerifyGoogleDriveMutation,
} from '../../redux/features/userSlice.js';
import { APP_NAME, PROFILE_TABS, ROUTES } from '../../utils/constants.js';

/**
 * Google Drive cloud workspace OAuth card.
 *
 * @component GoogleDriveIntegrationCard
 * @param {object} props
 * @param {Record<string, any>|null} props.user - Active user profile document.
 * @returns {JSX.Element} Google Drive connector card.
 */
export const GoogleDriveIntegrationCard = ({ user }) => {
  const [isConnecting, setIsConnecting] = useState(false);

  const { data: statusRes } = useGetGoogleDriveStatusQuery();
  const [triggerGetConnectUrl] = useLazyGetGoogleDriveConnectUrlQuery();
  const [verifyGoogleDrive, { isLoading: isVerifying }] = useVerifyGoogleDriveMutation();
  const [toggleGoogleDrive, { isLoading: isToggling }] = useToggleGoogleDriveMutation();
  const [disconnectGoogleDrive, { isLoading: isDisconnecting }] = useDisconnectGoogleDriveMutation();

  const drive = statusRes?.integration || user?.integrations?.googleDrive || {};
  const isConnected = Boolean(drive.connected);
  const isEnabled = drive.enabled !== false;
  const rootFolder = `${APP_NAME} Workspace`;
  const connectedAtLabel = drive.connectedAt
    ? new Date(drive.connectedAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : null;

  useEffect(() => {
    const resetConnecting = () => setIsConnecting(false);
    window.addEventListener('pageshow', resetConnecting);
    window.addEventListener('focus', resetConnecting);
    return () => {
      window.removeEventListener('pageshow', resetConnecting);
      window.removeEventListener('focus', resetConnecting);
    };
  }, []);

  const handleConnect = async () => {
    setIsConnecting(true);
    try {
      const returnUrl = `${ROUTES.PROFILE}?tab=${PROFILE_TABS.CLOUD_INTEGRATIONS}`;
      const res = await triggerGetConnectUrl(returnUrl).unwrap();
      if (!res?.authUrl) {
        throw new Error('Unable to generate Google Drive authorization URL.');
      }
      window.location.assign(res.authUrl);
    } catch (err) {
      setIsConnecting(false);
      toast.error(err?.data?.message || err?.message || 'Google Drive OAuth initiation failed.');
    }
  };

  const handleVerifyConnection = async () => {
    try {
      const result = await verifyGoogleDrive().unwrap();
      toast.success(
        result?.details?.email
          ? `Google Drive verified (${result.details.email}).`
          : 'Google Drive connection verified.'
      );
    } catch (err) {
      toast.error(err?.data?.message || 'Google Drive verification failed. Please reconnect.');
    }
  };

  const handleToggleEnabled = async (nextEnabled) => {
    try {
      const result = await toggleGoogleDrive(nextEnabled).unwrap();
      toast.success(result.enabled ? 'Google Drive enabled.' : 'Google Drive paused.');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to update Google Drive state.');
    }
  };

  const handleDisconnect = async () => {
    try {
      await disconnectGoogleDrive().unwrap();
      toast.success('Google Drive disconnected.');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to disconnect Google Drive.');
    }
  };

  return (
    <MuiIntegrationCard
      icon={<CloudQueueIcon fontSize="small" sx={{ fontSize: 22 }} />}
      title="Google Drive & Cloud Documents"
      subtitle="Cloud workspace storage, native Google Docs, and Google Sheets export"
      connected={isConnected}
      enabled={isEnabled}
      badgeLabel={drive.email || null}
      onToggle={handleToggleEnabled}
      isToggling={isToggling}
      onDisconnect={handleDisconnect}
      isDisconnecting={isDisconnecting}
      disconnectTitle="Disconnect Google Drive"
      disconnectMessage="Are you sure you want to disconnect Google Drive? Stored OAuth tokens will be revoked immediately and document exports paused."
      actions={
        <>
          {isConnected ? (
            <MuiButton
              variant="outlined"
              disabled={isVerifying || isConnecting}
              onClick={handleVerifyConnection}
              startIcon={
                isVerifying ? (
                  <CircularProgress size={14} color="inherit" />
                ) : (
                  <VerifiedOutlinedIcon fontSize="small" />
                )
              }
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              {isVerifying ? 'Checking...' : 'Verify Drive Access'}
            </MuiButton>
          ) : null}

          <MuiButton
            variant="contained"
            disabled={isConnecting || drive.configured === false}
            onClick={handleConnect}
            startIcon={
              isConnecting ? <CircularProgress size={14} color="inherit" /> : <AddLinkIcon fontSize="small" />
            }
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            {isConnecting
              ? 'Redirecting...'
              : isConnected
                ? 'Reconnect Google Drive'
                : 'Connect Google Drive'}
          </MuiButton>
        </>
      }
    >
      {isConnected ? (
        <Stack spacing={2}>
          <Typography variant="body2" color="text.primary">
            {isEnabled
              ? 'Your Google Drive workspace is active. Approved tools can author and archive documents cleanly inside your Drive account.'
              : 'Google Drive integration is currently paused. Re-enable the switch above to resume Drive access.'}
          </Typography>

          <Box
            sx={{
              p: 2,
              borderRadius: 1.5,
              bgcolor: (theme) => alpha(theme.palette.text.primary, 0.025),
              border: 1,
              borderColor: 'divider',
            }}
          >
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.25 }}>
                  Connected Account
                </Typography>
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'flex-start', minWidth: 0 }}>
                  <CheckCircleOutlinedIcon fontSize="small" color="success" sx={{ flexShrink: 0, pt: 0.125 }} />
                  <Typography
                    variant="body2"
                    color="text.primary"
                    sx={{ fontWeight: 600, wordBreak: 'break-all', minWidth: 0 }}
                  >
                    {drive.email || 'Authorized Google Account'}
                  </Typography>
                </Stack>
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.25 }}>
                  Default Workspace Folder
                </Typography>
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'flex-start', minWidth: 0 }}>
                  <FolderIcon fontSize="small" color="primary" sx={{ flexShrink: 0, pt: 0.125 }} />
                  <Typography
                    variant="body2"
                    color="text.primary"
                    sx={{ fontWeight: 600, wordBreak: 'break-word', minWidth: 0 }}
                  >
                    {rootFolder}
                  </Typography>
                </Stack>
              </Grid>

              <Grid size={12}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.75 }}>
                  Active OAuth Permissions
                </Typography>
                <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                  {[
                    'Google Drive Files (drive.file)',
                    'Google Docs (documents)',
                    'Google Sheets (spreadsheets)',
                  ].map((scopeLabel) => (
                    <Chip
                      key={scopeLabel}
                      size="small"
                      variant="outlined"
                      label={scopeLabel}
                      sx={{
                        height: 'auto',
                        minHeight: 22,
                        maxHeight: 'none',
                        '& .MuiChip-label': { whiteSpace: 'normal' },
                      }}
                    />
                  ))}
                </Stack>
              </Grid>

              {connectedAtLabel ? (
                <Grid size={12}>
                  <Typography variant="caption" color="text.secondary">
                    Connected on {connectedAtLabel}
                  </Typography>
                </Grid>
              ) : null}
            </Grid>
          </Box>
        </Stack>
      ) : (
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
            Connect your Google Drive account so approved tools can save spreadsheets, generated briefs, and summaries cleanly into your personal cloud workspace.
          </Typography>

          {drive.configured === false ? (
            <InfoCallout severity="warning">
              Google Drive OAuth environment credentials are not configured on this server.
            </InfoCallout>
          ) : null}

          <Box
            sx={{
              p: 2,
              borderRadius: 1.5,
              bgcolor: (theme) => alpha(theme.palette.text.primary, 0.025),
              border: 1,
              borderColor: 'divider',
            }}
          >
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontWeight: 600, mb: 0.75 }}>
              What you get when connected:
            </Typography>
            <Stack spacing={0.75}>
              {[
                `Dedicated ${rootFolder} root directory for structured cloud files.`,
                'Human-approved authoring of collaborative Google Docs and Google Sheets.',
                'Encrypted OAuth token storage with automatic silent token refresh.',
              ].map((item) => (
                <Stack key={item} direction="row" spacing={0.75} sx={{ alignItems: 'flex-start' }}>
                  <CheckCircleOutlinedIcon fontSize="small" color="primary" sx={{ pt: 0.125, flexShrink: 0 }} />
                  <Typography variant="caption" color="text.primary">
                    {item}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </Box>

          <InfoCallout severity="info" title="OAuth Testing Mode Note">
            While the Google Cloud OAuth consent screen is in Testing mode, your Google account must be
            listed under OAuth Test users to authorize Drive scopes.
          </InfoCallout>
        </Stack>
      )}
    </MuiIntegrationCard>
  );
};

export default GoogleDriveIntegrationCard;
