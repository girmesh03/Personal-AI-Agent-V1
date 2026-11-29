/**
 * @module pages/NotFound
 * @description 404 Not Found recovery view featuring vector artwork and authentication-aware routing (Protocols 4, 29, 71).
 */

import { Link, useNavigate } from 'react-router';
import { useSelector } from 'react-redux';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DashboardIcon from '@mui/icons-material/Dashboard';
import HomeIcon from '@mui/icons-material/Home';
import MuiButton from '../components/reusable/MuiButton.jsx';
import { selectIsAuthenticated } from '../redux/features/authSlice.js';
import { ROUTES } from '../utils/constants.js';
import notFoundArtwork from '../assets/notFound_404.svg';

/**
 * Catch-all 404 route screen with previous-view and home/dashboard navigation recovery.
 *
 * @component NotFound
 * @returns {JSX.Element} Centered 404 recovery container.
 */
export const NotFound = () => {
  const navigate = useNavigate();
  const isAuthenticated = useSelector(selectIsAuthenticated);

  const destinationRoute = isAuthenticated ? ROUTES.DASHBOARD : ROUTES.LANDING;
  const destinationLabel = isAuthenticated ? 'Back to Dashboard' : 'Back to Home';
  const DestinationIcon = isAuthenticated ? DashboardIcon : HomeIcon;

  const handleGoBack = () => {
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate(destinationRoute, { replace: true });
    }
  };

  return (
    <Container
      maxWidth="md"
      sx={{
        minHeight: '80dvh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        py: 5,
      }}
    >
      <Box
        component="img"
        src={notFoundArtwork}
        alt="Page not found artwork"
        sx={{ width: '100%', maxWidth: 320, height: 'auto', mb: 3 }}
      />

      <Typography variant="h5" color="text.primary" gutterBottom sx={{ fontWeight: 700 }}>
        Page Not Found
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 440, mb: 3 }}>
        The route you requested does not exist or may have moved during the V1 platform upgrade.
      </Typography>

      <Stack
        direction="row"
        spacing={1.5}
        useFlexGap
        sx={{ justifyContent: 'center', flexWrap: 'wrap' }}
      >
        <MuiButton
          variant="outlined"
          startIcon={<ArrowBackIcon fontSize="small" />}
          onClick={handleGoBack}
        >
          Go Back
        </MuiButton>
        <MuiButton
          component={Link}
          to={destinationRoute}
          variant="contained"
          startIcon={<DestinationIcon fontSize="small" />}
        >
          {destinationLabel}
        </MuiButton>
      </Stack>
    </Container>
  );
};

export default NotFound;
