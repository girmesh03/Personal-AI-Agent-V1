/**
 * @module components/profile/CloudinaryIntegrationCard
 * @description BYOK Cloudinary media workspace integration card built onto shared `MuiIntegrationCard`,
 * powering Option A Direct-to-Cloudinary signed avatars and cloud media storage (Protocols 43, 66, 71, 72, 78).
 */

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import FormControl from '@mui/material/FormControl';
import FormLabel from '@mui/material/FormLabel';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined';
import SaveIcon from '@mui/icons-material/Save';
import SignalCellularAltIcon from '@mui/icons-material/SignalCellularAlt';
import InfoCallout from '../reusable/InfoCallout.jsx';
import MuiButton from '../reusable/MuiButton.jsx';
import MuiIntegrationCard from '../reusable/MuiIntegrationCard.jsx';
import MuiTextField from '../reusable/MuiTextField.jsx';
import {
  useConnectCloudinaryMutation,
  useDisconnectCloudinaryMutation,
  useGetCloudinaryStatusQuery,
  useToggleCloudinaryMutation,
  useVerifyCloudinaryMutation,
} from '../../redux/features/userSlice.js';

/**
 * BYOK Cloudinary credentials management card.
 *
 * @component CloudinaryIntegrationCard
 * @param {object} props
 * @param {Record<string, any>|null} props.user - Active user profile document.
 * @returns {JSX.Element} Cloudinary connector card.
 */
export const CloudinaryIntegrationCard = ({ user }) => {
  const { data: statusRes } = useGetCloudinaryStatusQuery();
  const [verifyCloudinary, { isLoading: isVerifying }] = useVerifyCloudinaryMutation();
  const [connectCloudinary, { isLoading: isConnecting }] = useConnectCloudinaryMutation();
  const [toggleCloudinary, { isLoading: isToggling }] = useToggleCloudinaryMutation();
  const [disconnectCloudinary, { isLoading: isDisconnecting }] = useDisconnectCloudinaryMutation();

  const cld = statusRes?.integration || user?.integrations?.cloudinary || {};
  const isConnected = Boolean(cld.connected);
  const isEnabled = cld.enabled !== false;

  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors },
  } = useForm({
    mode: 'onBlur',
    defaultValues: {
      cloudName: cld.cloudName || '',
      apiKey: cld.apiKey || '',
      apiSecret: '',
    },
  });

  useEffect(() => {
    reset({
      cloudName: cld.cloudName || '',
      apiKey: cld.apiKey || '',
      apiSecret: '',
    });
  }, [cld.cloudName, cld.apiKey, reset]);

  const handleVerifyCredentials = async () => {
    const { cloudName, apiKey, apiSecret } = getValues();
    if (!cloudName?.trim() || !apiKey?.trim() || !apiSecret?.trim()) {
      toast.info('Provide Cloud Name, API Key, and API Secret to verify your Cloudinary workspace.');
      return;
    }

    try {
      const result = await verifyCloudinary({
        cloudName: cloudName.trim(),
        apiKey: apiKey.trim(),
        apiSecret: apiSecret.trim(),
      }).unwrap();
      toast.success(result.message || 'Cloudinary workspace credentials verified.');
    } catch (err) {
      toast.error(err?.data?.message || 'Cloudinary credential verification failed.');
    }
  };

  const handleSubmitConnect = async (values) => {
    const trimmedSecret = values.apiSecret?.trim();
    if (!isConnected && !trimmedSecret) {
      toast.error('API Secret is required for initial Cloudinary connection.');
      return;
    }

    try {
      const payload = {
        cloudName: values.cloudName.trim(),
        apiKey: values.apiKey.trim(),
        ...(trimmedSecret ? { apiSecret: trimmedSecret } : {}),
      };
      const result = await connectCloudinary(payload).unwrap();
      reset({
        cloudName: result.integration?.cloudName || payload.cloudName,
        apiKey: result.integration?.apiKey || payload.apiKey,
        apiSecret: '',
      });
      toast.success(result.message || 'Cloudinary workspace connected.');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to connect Cloudinary workspace.');
    }
  };

  const handleToggleEnabled = async (nextEnabled) => {
    try {
      const result = await toggleCloudinary(nextEnabled).unwrap();
      toast.success(result.enabled ? 'Cloudinary storage enabled.' : 'Cloudinary storage paused.');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to toggle Cloudinary state.');
    }
  };

  const handleDisconnect = async () => {
    try {
      await disconnectCloudinary().unwrap();
      reset({ cloudName: '', apiKey: '', apiSecret: '' });
      toast.success('Cloudinary workspace disconnected.');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to disconnect Cloudinary.');
    }
  };

  return (
    <Box component="form" noValidate onSubmit={handleSubmit(handleSubmitConnect)}>
      <MuiIntegrationCard
        icon={<CloudUploadOutlinedIcon fontSize="small" sx={{ fontSize: 22 }} />}
        title="Cloudinary Media Storage (BYOK)"
        subtitle="Direct user-owned cloud storage for profile avatars and uploaded media assets"
        connected={isConnected}
        enabled={isEnabled}
        badgeLabel={cld.cloudName || null}
        onToggle={handleToggleEnabled}
        isToggling={isToggling}
        onDisconnect={handleDisconnect}
        isDisconnecting={isDisconnecting}
        disconnectTitle="Disconnect Cloudinary Storage"
        disconnectMessage="Disconnecting Cloudinary erases your stored API secret and disables new avatar or media uploads until reconnected."
        actions={
          <Stack
            direction={{ xs: 'column-reverse', sm: 'row' }}
            spacing={1.5}
            sx={{ width: '100%', alignItems: 'center', justifyContent: 'space-between' }}
          >
            <MuiButton
              variant="outlined"
              color="inherit"
              disabled={isVerifying || isConnecting}
              onClick={handleVerifyCredentials}
              startIcon={
                isVerifying ? (
                  <CircularProgress size={14} color="inherit" />
                ) : (
                  <SignalCellularAltIcon fontSize="small" />
                )
              }
              sx={{ width: { xs: '100%', sm: 'auto' }, color: 'text.secondary' }}
            >
              {isVerifying ? 'Verifying...' : 'Verify Credentials'}
            </MuiButton>
            <MuiButton
              type="submit"
              variant="contained"
              color="primary"
              disabled={isConnecting || isVerifying}
              startIcon={
                isConnecting ? (
                  <CircularProgress size={14} color="inherit" />
                ) : (
                  <SaveIcon fontSize="small" />
                )
              }
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              {isConnecting ? 'Connecting...' : isConnected ? 'Update Cloudinary' : 'Connect Cloudinary'}
            </MuiButton>
          </Stack>
        }
      >
        <Stack spacing={2}>
          <Grid container spacing={{ xs: 1.5, sm: 2 }}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <FormControl fullWidth error={Boolean(errors.cloudName)}>
                <FormLabel sx={{ mb: 0.5, fontSize: '0.8125rem', fontWeight: 500 }}>
                  Cloud Name
                </FormLabel>
                <MuiTextField
                  placeholder="e.g., my-cloud-name"
                  error={Boolean(errors.cloudName)}
                  helperText={errors.cloudName?.message || 'From your Cloudinary Dashboard'}
                  {...register('cloudName', { required: 'Cloud Name is required.' })}
                />
              </FormControl>
            </Grid>

            <Grid size={{ xs: 12, sm: 4 }}>
              <FormControl fullWidth error={Boolean(errors.apiKey)}>
                <FormLabel sx={{ mb: 0.5, fontSize: '0.8125rem', fontWeight: 500 }}>
                  API Key
                </FormLabel>
                <MuiTextField
                  placeholder="Numeric Cloudinary API key"
                  error={Boolean(errors.apiKey)}
                  helperText={errors.apiKey?.message || 'Public Cloudinary key'}
                  {...register('apiKey', { required: 'API Key is required.' })}
                />
              </FormControl>
            </Grid>

            <Grid size={{ xs: 12, sm: 4 }}>
              <FormControl fullWidth error={Boolean(errors.apiSecret)}>
                <FormLabel sx={{ mb: 0.5, fontSize: '0.8125rem', fontWeight: 500 }}>
                  API Secret
                </FormLabel>
                <MuiTextField
                  isPassword
                  autoComplete="off"
                  placeholder={isConnected ? 'Leave blank to keep existing secret' : 'Enter API secret'}
                  error={Boolean(errors.apiSecret)}
                  helperText={errors.apiSecret?.message || 'Encrypted at rest on server'}
                  {...register('apiSecret')}
                />
              </FormControl>
            </Grid>
          </Grid>

          <InfoCallout severity="info">
            Avatars upload directly from your browser using short-lived signatures without temporary
            disk files. Connect and keep Cloudinary active to upload or replace profile photos.
          </InfoCallout>
        </Stack>
      </MuiIntegrationCard>
    </Box>
  );
};

export default CloudinaryIntegrationCard;
