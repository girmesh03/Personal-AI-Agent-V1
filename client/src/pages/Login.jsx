/**
 * @module pages/Login
 * @description Authentication login screen supporting cookie-only local login and Google SSO,
 * toast-only error notifications (Protocol 33), React Router URL param cleanup (Protocol 73),
 * and zero-lag React Hook Form `mode: 'onBlur'` controls (Protocol 13).
 */

import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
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
import MuiButton from '../components/reusable/MuiButton.jsx';
import MuiGoogleSsoButton from '../components/reusable/MuiGoogleSsoButton.jsx';
import MuiTextField from '../components/reusable/MuiTextField.jsx';
import { useLoginMutation } from '../redux/features/authSlice.js';
import {
  API_BASE_URL,
  APP_NAME,
  EMAIL_REGEX,
  ROUTES,
  SSO_ERROR_MESSAGES,
} from '../utils/constants.js';

const EMAIL_ADORNMENT = <EmailOutlinedIcon fontSize="small" color="action" />;
const PASSWORD_ADORNMENT = <LockOutlinedIcon fontSize="small" color="action" />;

/**
 * Login page supporting local credentials and Google SSO authentication.
 *
 * @component Login
 * @returns {JSX.Element} Centered authentication card view.
 */
export const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const [loginMutation, { isLoading }] = useLoginMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    mode: 'onBlur',
    defaultValues: { email: '', password: '' },
  });

  useEffect(() => {
    const errorCode = searchParams.get('error');
    if (!errorCode) return;

    const message =
      SSO_ERROR_MESSAGES[errorCode] || 'Authentication could not be completed. Please try again.';
    toast.error(message, { toastId: `sso-${errorCode}` });

    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('error');
    setSearchParams(nextParams, { replace: true });
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const resetSsoLoading = () => setIsGoogleLoading(false);
    window.addEventListener('pageshow', resetSsoLoading);
    window.addEventListener('focus', resetSsoLoading);
    return () => {
      window.removeEventListener('pageshow', resetSsoLoading);
      window.removeEventListener('focus', resetSsoLoading);
    };
  }, []);

  const onSubmit = async (values) => {
    try {
      const result = await loginMutation({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      }).unwrap();

      toast.success(result.message || `Welcome back to ${APP_NAME}.`);
      const redirectTo = location.state?.from?.pathname || ROUTES.DASHBOARD;
      navigate(redirectTo, { replace: true });
    } catch (err) {
      if (err?.data?.errorCode === 'SSO_PASSWORD_NOT_SET') {
        toast.info(
          err?.data?.message ||
            'This account uses Google Sign-In. Please continue with Google below.',
          { toastId: 'sso-password-not-set' }
        );
      } else {
        toast.error(err?.data?.message || 'Sign in failed. Please check your credentials.');
      }
    }
  };

  const handleGoogleSso = async () => {
    setIsGoogleLoading(true);
    try {
      const fromPath = location.state?.from?.pathname;
      const query = new URLSearchParams({ json: 'true' });
      if (fromPath && fromPath.startsWith('/') && !fromPath.startsWith('//')) {
        query.set('returnUrl', fromPath);
      }

      const response = await fetch(`${API_BASE_URL}/auth/google/sso?${query.toString()}`, {
        credentials: 'include',
        headers: { Accept: 'application/json' },
      });
      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.authUrl) {
        throw new Error(data?.message || 'Google Sign-In is currently unavailable.');
      }

      window.location.assign(data.authUrl);
    } catch (err) {
      setIsGoogleLoading(false);
      toast.error(err?.message || 'Failed to initiate Google Sign-In.');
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
              <LockOutlinedIcon fontSize="small" sx={{ fontSize: 24 }} />
            </Box>
          </Box>

          <Typography
            variant="h5"
            color="text.primary"
            align="center"
            sx={{ fontWeight: 700, fontSize: { xs: '1.25rem', sm: '1.5rem' }, mb: 3 }}
          >
            Welcome Back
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
                  placeholder="Enter your password"
                  isPassword
                  autoComplete="current-password"
                  startAdornment={PASSWORD_ADORNMENT}
                  error={Boolean(errors.password)}
                  helperText={errors.password?.message}
                  disabled={isLoading || isGoogleLoading}
                  {...register('password', {
                    required: 'Password is required.',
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
                {isLoading ? 'Signing In...' : 'Sign In'}
              </MuiButton>

              <Divider>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                  OR
                </Typography>
              </Divider>

              <MuiGoogleSsoButton
                label="Sign in with Google"
                onClick={handleGoogleSso}
                isLoading={isGoogleLoading}
                disabled={isLoading || isGoogleLoading}
              />
            </Stack>
          </Box>

          <Box sx={{ textAlign: 'center', mt: 2 }}>
            <MuiButton component={Link} to={ROUTES.REGISTER} variant="text">
              Don&apos;t have an account? Register
            </MuiButton>
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
};

export default Login;
