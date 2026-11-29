/**
 * @module components/landing/LandingHero
 * @description Typographic public landing hero banner with centered headline, bilingual Operon value proposition,
 * and responsive compact (`size="small"`) CTA buttons (Protocols 4, 7, 29, 65, 71).
 */

import { memo } from 'react';
import { Link } from 'react-router';
import { useSelector } from 'react-redux';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import LoginIcon from '@mui/icons-material/Login';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import MuiButton from '../reusable/MuiButton.jsx';
import { selectIsAuthenticated } from '../../redux/features/authSlice.js';
import { APP_NAME, ROUTES } from '../../utils/constants.js';

/**
 * Centered hero banner highlighting Operon Personal AI Agent capabilities
 * with session-aware primary call-to-action controls.
 *
 * @component LandingHero
 * @returns {JSX.Element} Public landing hero section.
 */
export const LandingHero = memo(() => {
  const isAuthenticated = useSelector(selectIsAuthenticated);

  return (
    <Box component="section" sx={{ textAlign: 'center', mb: { xs: 6, md: 10 } }}>
      <Box sx={{ display: 'inline-flex', alignItems: 'center', mb: 3 }}>
        <Chip
          size="small"
          icon={<SmartToyOutlinedIcon fontSize="small" />}
          label={`${APP_NAME} · Personal AI Agent Platform`}
          color="primary"
          variant="outlined"
          sx={{
            fontWeight: 700,
            fontSize: '0.8rem',
            height: 'auto',
            minHeight: 28,
            maxHeight: 'none',
            py: 0.4,
            px: 0.75,
            '& .MuiChip-label': { whiteSpace: 'normal' },
          }}
        />
      </Box>

      <Typography
        variant="h1"
        component="h1"
        sx={{
          fontWeight: 900,
          fontSize: { xs: '2rem', sm: '3.1rem', md: '3.85rem' },
          lineHeight: { xs: 1.15, sm: 1.1 },
          letterSpacing: '-0.03em',
          color: 'text.primary',
          mb: 3,
        }}
      >
        Your Intelligent Personal AI Agent <br />
        <Box component="span" sx={{ color: 'primary.main' }}>
          &amp; Executive Operations Partner
        </Box>
      </Typography>

      <Typography
        variant="body1"
        sx={{
          color: 'text.secondary',
          maxWidth: 700,
          mx: 'auto',
          fontSize: { xs: '0.98rem', sm: '1.12rem' },
          lineHeight: 1.65,
          mb: { xs: 4, sm: 5 },
        }}
      >
        Empowering professionals, operators, and decision-makers across strategic planning,
        bilingual Amharic &amp; English intelligence, BYOK cloud integrations, and human-approved
        operational workflows.
      </Typography>

      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{
          justifyContent: 'center',
          alignItems: 'center',
          maxWidth: { xs: 320, sm: 'none' },
          mx: 'auto',
        }}
      >
        {isAuthenticated ? (
          <>
            <MuiButton
              component={Link}
              to={ROUTES.DASHBOARD}
              variant="contained"
              startIcon={<DashboardOutlinedIcon fontSize="small" />}
              sx={{ width: { xs: '100%', sm: 'auto' }, px: 2.5, py: 1 }}
            >
              Open Workspace
            </MuiButton>

            <MuiButton
              component={Link}
              to={ROUTES.CHAT}
              variant="outlined"
              endIcon={<ArrowForwardIcon fontSize="small" />}
              sx={{ width: { xs: '100%', sm: 'auto' }, px: 2.5, py: 1 }}
            >
              Start Agent Chat
            </MuiButton>
          </>
        ) : (
          <>
            <MuiButton
              component={Link}
              to={ROUTES.REGISTER}
              variant="contained"
              endIcon={<ArrowForwardIcon fontSize="small" />}
              sx={{ width: { xs: '100%', sm: 'auto' }, px: 2.5, py: 1 }}
            >
              Get Started Free
            </MuiButton>

            <MuiButton
              component={Link}
              to={ROUTES.LOGIN}
              variant="outlined"
              startIcon={<LoginIcon fontSize="small" />}
              sx={{ width: { xs: '100%', sm: 'auto' }, px: 2.5, py: 1 }}
            >
              Sign In to Workspace
            </MuiButton>
          </>
        )}
      </Stack>
    </Box>
  );
});

LandingHero.displayName = 'LandingHero';

export default LandingHero;
