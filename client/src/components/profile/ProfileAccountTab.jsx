/**
 * @module components/profile/ProfileAccountTab
 * @description User identity form allowing first name, last name, email, and optional position updates
 * with V0 Card/CardContent proportions and 0ms typing latency (Protocols 8, 13, 27, 65, 67, 71, 78).
 */

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';
import FormControl from '@mui/material/FormControl';
import FormLabel from '@mui/material/FormLabel';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import SaveIcon from '@mui/icons-material/Save';
import WorkOutlineIcon from '@mui/icons-material/WorkOutlineOutlined';
import MuiButton from '../reusable/MuiButton.jsx';
import MuiTextField from '../reusable/MuiTextField.jsx';
import { useUpdateProfileMutation } from '../../redux/features/userSlice.js';
import {
  EMAIL_REGEX,
  POSITION_MAX_LENGTH,
  USER_NAME_LENGTH,
} from '../../utils/constants.js';

/**
 * Profile account metadata editor tab.
 *
 * @component ProfileAccountTab
 * @param {object} props
 * @param {Record<string, any>|null} props.user - Active user profile object.
 * @returns {JSX.Element} Profile identity form card.
 */
export const ProfileAccountTab = ({ user }) => {
  const [updateProfile, { isLoading: isUpdatingProfile }] = useUpdateProfileMutation();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    mode: 'onBlur',
    defaultValues: {
      firstName: user?.firstName || '',
      lastName: user?.lastName || '',
      email: user?.email || '',
      position: user?.position || '',
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        position: user.position || '',
      });
    }
  }, [user, reset]);

  const onSubmit = async (values) => {
    try {
      const result = await updateProfile({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim().toLowerCase(),
        position: values.position.trim(),
      }).unwrap();

      reset({
        firstName: result.user?.firstName || values.firstName.trim(),
        lastName: result.user?.lastName || values.lastName.trim(),
        email: result.user?.email || values.email.trim().toLowerCase(),
        position: result.user?.position ?? values.position.trim(),
      });
      toast.success(result.message || 'Account profile updated.');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to update profile.');
    }
  };

  return (
    <Card variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
      <CardContent>
        <Typography
          variant="h6"
          color="text.primary"
          sx={{ fontSize: { xs: '0.95rem', sm: '1.05rem' }, fontWeight: 600, mb: 0.5 }}
        >
          Personal Identity &amp; Contact Information
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ fontSize: { xs: '0.8rem', sm: '0.875rem' }, mb: { xs: 2, sm: 2.5 } }}
        >
          Manage your display name, workspace role title, and communication email address.
        </Typography>

        <Box component="form" noValidate onSubmit={handleSubmit(onSubmit)}>
          <Grid container spacing={{ xs: 1.5, sm: 2.5 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth error={Boolean(errors.firstName)}>
                <FormLabel sx={{ mb: 0.5, fontSize: '0.8125rem', fontWeight: 500 }}>
                  First Name
                </FormLabel>
                <MuiTextField
                  placeholder="Enter first name"
                  autoComplete="given-name"
                  startAdornment={<PersonOutlinedIcon fontSize="small" color="action" />}
                  error={Boolean(errors.firstName)}
                  helperText={
                    errors.firstName?.message ||
                    `Required (${USER_NAME_LENGTH.MIN}-${USER_NAME_LENGTH.MAX} characters)`
                  }
                  {...register('firstName', {
                    required: 'First name is required.',
                    minLength: {
                      value: USER_NAME_LENGTH.MIN,
                      message: `Minimum ${USER_NAME_LENGTH.MIN} characters.`,
                    },
                    maxLength: {
                      value: USER_NAME_LENGTH.MAX,
                      message: `Maximum ${USER_NAME_LENGTH.MAX} characters.`,
                    },
                  })}
                />
              </FormControl>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth error={Boolean(errors.lastName)}>
                <FormLabel sx={{ mb: 0.5, fontSize: '0.8125rem', fontWeight: 500 }}>
                  Last Name
                </FormLabel>
                <MuiTextField
                  placeholder="Enter last name"
                  autoComplete="family-name"
                  startAdornment={<PersonOutlinedIcon fontSize="small" color="action" />}
                  error={Boolean(errors.lastName)}
                  helperText={
                    errors.lastName?.message ||
                    `Required (${USER_NAME_LENGTH.MIN}-${USER_NAME_LENGTH.MAX} characters)`
                  }
                  {...register('lastName', {
                    required: 'Last name is required.',
                    minLength: {
                      value: USER_NAME_LENGTH.MIN,
                      message: `Minimum ${USER_NAME_LENGTH.MIN} characters.`,
                    },
                    maxLength: {
                      value: USER_NAME_LENGTH.MAX,
                      message: `Maximum ${USER_NAME_LENGTH.MAX} characters.`,
                    },
                  })}
                />
              </FormControl>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth error={Boolean(errors.email)}>
                <FormLabel sx={{ mb: 0.5, fontSize: '0.8125rem', fontWeight: 500 }}>
                  Email Address
                </FormLabel>
                <MuiTextField
                  placeholder="name@company.com"
                  type="email"
                  autoComplete="email"
                  startAdornment={<EmailOutlinedIcon fontSize="small" color="action" />}
                  error={Boolean(errors.email)}
                  helperText={errors.email?.message || 'Unique sign-in and notification email'}
                  {...register('email', {
                    required: 'Email address is required.',
                    pattern: {
                      value: EMAIL_REGEX,
                      message: 'Please provide a valid email address.',
                    },
                  })}
                />
              </FormControl>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth error={Boolean(errors.position)}>
                <FormLabel sx={{ mb: 0.5, fontSize: '0.8125rem', fontWeight: 500 }}>
                  Role / Position Title (Optional)
                </FormLabel>
                <MuiTextField
                  placeholder="e.g., Operations Lead"
                  startAdornment={<WorkOutlineIcon fontSize="small" color="action" />}
                  error={Boolean(errors.position)}
                  helperText={errors.position?.message || 'Optional display title shown on profile & briefs'}
                  {...register('position', {
                    maxLength: {
                      value: POSITION_MAX_LENGTH,
                      message: `Role title cannot exceed ${POSITION_MAX_LENGTH} characters.`,
                    },
                  })}
                />
              </FormControl>
            </Grid>
          </Grid>

          <Stack
            direction="row"
            sx={{ justifyContent: 'flex-end', mt: { xs: 2, sm: 2.5 } }}
          >
            <MuiButton
              type="submit"
              variant="contained"
              color="primary"
              disabled={isUpdatingProfile || !isDirty}
              startIcon={
                isUpdatingProfile ? (
                  <CircularProgress size={14} color="inherit" />
                ) : (
                  <SaveIcon fontSize="small" />
                )
              }
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              {isUpdatingProfile ? 'Saving Changes...' : 'Save Profile Changes'}
            </MuiButton>
          </Stack>
        </Box>
      </CardContent>
    </Card>
  );
};

export default ProfileAccountTab;
