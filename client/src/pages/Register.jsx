/**
 * @module pages/Register
 * @description Minimalist local registration screen accepting strictly `{ email, password }` (Protocol 32),
 * Google SSO onboarding, toast-only notifications (Protocol 33), and 0ms typing latency (Protocol 13).
 */

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import FormLabel from '@mui/material/FormLabel';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PersonAddOutlinedIcon from '@mui/icons-material/PersonAddOutlined';
import MuiButton from '../components/reusable/MuiButton.jsx';
import MuiGoogleSsoButton from '../components/reusable/MuiGoogleSsoButton.jsx';
import MuiTextField from '../components/reusable/MuiTextField.jsx';
import { useRegisterMutation } from '../redux/features/authSlice.js';
import {
  API_BASE_URL,
  EMAIL_REGEX,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_REGEX,
  ROUTES,
} from '../utils/constants.js';

const EMAIL_ADORNMENT = <EmailOutlinedIcon fontSize="small" color="action" />;
const PASSWORD_ADORNMENT = <LockOutlinedIcon fontSize="small" color="action" />;

/**
 * Account creation page enforcing minimal 2-field registration payload (`{ email, password }`).
 *
 * @component Register
 * @returns {JSX.Element} Registration card container.
 */
export const Register = () => {
  const navigate = useNavigate();
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const [registerMutation, { isLoading }] = useRegisterMutation();

  useEffect(() => {
    const resetSsoLoading = () => setIsGoogleLoading(false);
    window.addEventListener('pageshow', resetSsoLoading);
    window.addEventListener('focus', resetSsoLoading);
    return () => {
      window.removeEventListener('pageshow', resetSsoLoading);
      window.removeEventListener('focus', resetSsoLoading);
    };
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    mode: 'onBlur',
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    try {
      const result = await registerMutation({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      }).unwrap();

      toast.success(result.message || 'Account created successfully! Please sign in.');
      navigate(ROUTES.LOGIN, { replace: true });
    } catch (err) {
      const msg = err?.data?.message || 'Registration failed. Please check your information.';
      if (msg.includes('Google SSO')) {
        toast.info(msg, { toastId: 'sso-register-exists' });
      } else {
        toast.error(msg);
      }
    }
  };

  const handleGoogleSso = async () => {
    setIsGoogleLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/auth/google/sso?json=true`, {
        credentials: 'include',
        headers: { Accept: 'application/json' },
      });
      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.authUrl) {
        throw new Error(data?.message || 'Google Sign-Up is currently unavailable.');
      }

      window.location.assign(data.authUrl);
    } catch (err) {
      setIsGoogleLoading(false);
      toast.error(err?.message || 'Failed to initiate Google Sign-Up.');
    }
  };

  return (
    <Container
      maxWidth="xs"
      sx={{
        minHeight: 'calc(100dvh - 80px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        py: { xs: 4, sm: 6 },
      }}
    >
      <Card
        variant="outlined"
        sx={{
          p: { xs: 2.5, sm: 4 },
          width: '100%',
          boxShadow: (theme) => theme.shadows[1],
        }}
      >
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
            <Box
              sx={{
                display: 'inline-flex',
                p: 1.5,
                borderRadius: '50%',
                bgcolor: (theme) => alpha(theme.palette.primary.main, 0.12),
                color: 'primary.main',
              }}
            >
              <PersonAddOutlinedIcon fontSize="small" sx={{ fontSize: 24 }} />
            </Box>
          </Box>

          <Typography
            variant="h5"
            color="text.primary"
            align="center"
            sx={{ fontWeight: 700, fontSize: { xs: '1.25rem', sm: '1.5rem' }, mb: 3 }}
          >
            Create Your Account
          </Typography>

          <Box component="form" noValidate onSubmit={handleSubmit(onSubmit)}>
            <Stack spacing={2}>
              <FormControl fullWidth error={Boolean(errors.email)}>
                <FormLabel sx={{ mb: 0.5, fontSize: '0.8125rem', fontWeight: 500 }}>
                  Email Address
                </FormLabel>
                <MuiTextField
                  type="email"
                  placeholder="name@company.com"
                  autoComplete="email"
                  startAdornment={EMAIL_ADORNMENT}
                  error={Boolean(errors.email)}
                  helperText={errors.email?.message}
                  disabled={isLoading || isGoogleLoading}
                  {...register('email', {
                    required: 'Email address is required.',
                    pattern: {
                      value: EMAIL_REGEX,
                      message: 'Please enter a valid email address.',
                    },
                  })}
                />
              </FormControl>

              <FormControl fullWidth error={Boolean(errors.password)}>
                <FormLabel sx={{ mb: 0.5, fontSize: '0.8125rem', fontWeight: 500 }}>
                  Password
                </FormLabel>
                <MuiTextField
                  placeholder="Create a strong password"
                  isPassword
                  autoComplete="new-password"
                  startAdornment={PASSWORD_ADORNMENT}
                  error={Boolean(errors.password)}
                  helperText={
                    errors.password?.message ||
                    `Min ${PASSWORD_MIN_LENGTH} characters with upper, lower, number, and symbol.`
                  }
                  disabled={isLoading || isGoogleLoading}
                  {...register('password', {
                    required: 'Password is required.',
                    minLength: {
                      value: PASSWORD_MIN_LENGTH,
                      message: `Minimum ${PASSWORD_MIN_LENGTH} characters required.`,
                    },
                    maxLength: {
                      value: PASSWORD_MAX_LENGTH,
                      message: `Maximum ${PASSWORD_MAX_LENGTH} characters allowed.`,
                    },
                    pattern: {
                      value: PASSWORD_REGEX,
                      message: 'Include uppercase, lowercase, numeric digit, and special symbol.',
                    },
                  })}
                />
              </FormControl>

              <MuiButton
                type="submit"
                fullWidth
                variant="contained"
                disabled={isLoading || isGoogleLoading}
                startIcon={isLoading ? <CircularProgress size={14} color="inherit" /> : null}
              >
                {isLoading ? 'Creating Account...' : 'Create Account'}
              </MuiButton>

              <Divider>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                  OR
                </Typography>
              </Divider>

              <MuiGoogleSsoButton
                label="Sign up with Google"
                onClick={handleGoogleSso}
                isLoading={isGoogleLoading}
                disabled={isLoading || isGoogleLoading}
              />
            </Stack>
          </Box>

          <Box sx={{ textAlign: 'center', mt: 2 }}>
            <MuiButton component={Link} to={ROUTES.LOGIN} variant="text">
              Already have an account? Sign In
            </MuiButton>
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
};

export default Register;
