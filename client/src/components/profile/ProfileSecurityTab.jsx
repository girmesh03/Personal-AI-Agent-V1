/**
 * @module components/profile/ProfileSecurityTab
 * @description Dual-mode Security settings panel handling initial password creation for Google SSO users
 * as well as existing password rotation, paired with ProfileDangerZone (Protocols 13, 27, 42, 71, 78).
 */

import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';
import FormControl from '@mui/material/FormControl';
import FormLabel from '@mui/material/FormLabel';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import LockResetIcon from '@mui/icons-material/LockReset';
import InfoCallout from '../reusable/InfoCallout.jsx';
import MuiButton from '../reusable/MuiButton.jsx';
import MuiTextField from '../reusable/MuiTextField.jsx';
import ProfileDangerZone from './ProfileDangerZone.jsx';
import { useUpdatePasswordMutation } from '../../redux/features/userSlice.js';
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_REGEX,
} from '../../utils/constants.js';

/**
 * Security & Danger Zone profile tab.
 *
 * @component ProfileSecurityTab
 * @param {object} props
 * @param {Record<string, any>|null} props.user - Active user profile document.
 * @returns {JSX.Element} Security settings card + danger zone controls.
 */
export const ProfileSecurityTab = ({ user }) => {
  const [updatePassword, { isLoading }] = useUpdatePasswordMutation();
  const isPasswordSet = user?.isPasswordSet !== false;

  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    mode: 'onBlur',
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values) => {
    try {
      const payload = {
        newPassword: values.newPassword,
        confirmNewPassword: values.confirmPassword,
      };
      if (isPasswordSet) {
        payload.currentPassword = values.currentPassword;
      }

      const result = await updatePassword(payload).unwrap();
      reset();
      toast.success(result.message || 'Password updated successfully.');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to update password.');
    }
  };

  return (
    <Stack spacing={3}>
      <Card variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
        <CardContent>
          <Typography
            variant="h6"
            color="text.primary"
            sx={{ fontSize: { xs: '0.95rem', sm: '1.05rem' }, fontWeight: 600, mb: 0.5 }}
          >
            Account Security &amp; Password
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ fontSize: { xs: '0.8rem', sm: '0.875rem' }, mb: { xs: 2, sm: 2.5 } }}
          >
            {isPasswordSet
              ? 'Protect your workspace account with a strong password rotated whenever needed.'
              : 'Your account uses Google Sign-In. Set a local password below to enable dual-mode email sign-in.'}
          </Typography>

          {!isPasswordSet ? (
            <InfoCallout
              severity="info"
              title="Google Sign-In Account (Dual-Mode Login)"
              sx={{ mb: 2.5 }}
            >
              Setting an application password keeps Google SSO active while letting you sign in with
              email and password as well.
            </InfoCallout>
          ) : null}

          <Box component="form" noValidate onSubmit={handleSubmit(onSubmit)}>
            <Grid container spacing={{ xs: 1.5, sm: 2.5 }}>
              {isPasswordSet ? (
                <Grid size={{ xs: 12 }}>
                  <FormControl fullWidth error={Boolean(errors.currentPassword)}>
                    <FormLabel sx={{ mb: 0.5, fontSize: '0.8125rem', fontWeight: 500 }}>
                      Current Password
                    </FormLabel>
                    <MuiTextField
                      placeholder="Enter current password"
                      isPassword
                      autoComplete="current-password"
                      startAdornment={<LockOutlinedIcon fontSize="small" color="action" />}
                      error={Boolean(errors.currentPassword)}
                      helperText={errors.currentPassword?.message || 'Enter your existing account password'}
                      {...register('currentPassword', {
                        required: 'Current password is required.',
                      })}
                    />
                  </FormControl>
                </Grid>
              ) : null}

              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth error={Boolean(errors.newPassword)}>
                  <FormLabel sx={{ mb: 0.5, fontSize: '0.8125rem', fontWeight: 500 }}>
                    New Password
                  </FormLabel>
                  <MuiTextField
                    placeholder="Enter new password"
                    isPassword
                    autoComplete="new-password"
                    startAdornment={<LockOutlinedIcon fontSize="small" color="action" />}
                    error={Boolean(errors.newPassword)}
                    helperText={errors.newPassword?.message || `Minimum ${PASSWORD_MIN_LENGTH} characters`}
                    {...register('newPassword', {
                      required: 'New password is required.',
                      minLength: {
                        value: PASSWORD_MIN_LENGTH,
                        message: `Minimum ${PASSWORD_MIN_LENGTH} characters.`,
                      },
                      maxLength: {
                        value: PASSWORD_MAX_LENGTH,
                        message: `Maximum ${PASSWORD_MAX_LENGTH} characters.`,
                      },
                      pattern: {
                        value: PASSWORD_REGEX,
                        message: 'Must include uppercase, lowercase, numeric digit, and special character.',
                      },
                    })}
                  />
                </FormControl>
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth error={Boolean(errors.confirmPassword)}>
                  <FormLabel sx={{ mb: 0.5, fontSize: '0.8125rem', fontWeight: 500 }}>
                    Confirm New Password
                  </FormLabel>
                  <MuiTextField
                    placeholder="Re-enter new password"
                    isPassword
                    autoComplete="new-password"
                    startAdornment={<LockOutlinedIcon fontSize="small" color="action" />}
                    error={Boolean(errors.confirmPassword)}
                    helperText={errors.confirmPassword?.message || 'Re-enter your new password'}
                    {...register('confirmPassword', {
                      required: 'Please confirm your new password.',
                      validate: (value) =>
                        value === getValues('newPassword') || 'The passwords do not match.',
                    })}
                  />
                </FormControl>
              </Grid>
            </Grid>

            <Box
              sx={{
                mt: { xs: 2, sm: 2.5 },
                p: 1.5,
                borderRadius: 1.5,
                bgcolor: (theme) => alpha(theme.palette.text.primary, 0.03),
                border: 1,
                borderColor: 'divider',
              }}
            >
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ fontWeight: 600, display: 'block', mb: 0.75 }}
              >
                Password Complexity Guidelines:
              </Typography>
              <Stack spacing={0.5}>
                {[
                  `At least ${PASSWORD_MIN_LENGTH} characters long (up to ${PASSWORD_MAX_LENGTH} characters)`,
                  'Includes at least one uppercase letter (A-Z) and one lowercase letter (a-z)',
                  'Includes at least one numeric digit (0-9) and one special symbol (!@#$%^&*)',
                ].map((rule) => (
                  <Stack key={rule} direction="row" spacing={0.75} sx={{ alignItems: 'flex-start' }}>
                    <CheckCircleOutlinedIcon fontSize="small" color="primary" sx={{ pt: 0.125, flexShrink: 0 }} />
                    <Typography variant="caption" color="text.secondary">
                      {rule}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            </Box>

            <Stack
              direction="row"
              sx={{ justifyContent: 'flex-end', mt: { xs: 2, sm: 2.5 } }}
            >
              <MuiButton
                type="submit"
                variant="contained"
                color="primary"
                disabled={isLoading || !isDirty}
                startIcon={
                  isLoading ? <CircularProgress size={14} color="inherit" /> : <LockResetIcon fontSize="small" />
                }
                sx={{ width: { xs: '100%', sm: 'auto' } }}
              >
                {isLoading
                  ? isPasswordSet
                    ? 'Updating Password...'
                    : 'Setting Password...'
                  : isPasswordSet
                    ? 'Update Account Password'
                    : 'Set Account Password'}
              </MuiButton>
            </Stack>
          </Box>
        </CardContent>
      </Card>

      <ProfileDangerZone user={user} />
    </Stack>
  );
};

export default ProfileSecurityTab;
