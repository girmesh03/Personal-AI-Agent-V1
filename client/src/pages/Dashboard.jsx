/**
 * @module pages/Dashboard
 * @description Phase 2 protected workspace placeholder for Operational Dashboard rendered cleanly via `MuiEmptyState`.
 */

import { Link } from 'react-router';
import Container from '@mui/material/Container';
import DashboardIcon from '@mui/icons-material/Dashboard';
import MuiButton from '../components/reusable/MuiButton.jsx';
import MuiEmptyState from '../components/reusable/MuiEmptyState.jsx';
import { ROUTES } from '../utils/constants.js';

/**
 * Protected Dashboard placeholder page rendered cleanly via `MuiEmptyState`.
 *
 * @component Dashboard
 * @returns {JSX.Element} Dashboard empty state canvas.
 */
export const Dashboard = () => (
  <Container
    maxWidth="md"
    sx={{
      minHeight: '100%',
      py: { xs: 3, sm: 5 },
      display: 'flex',
      alignItems: 'center',
    }}
  >
    <MuiEmptyState
      icon={<DashboardIcon sx={{ fontSize: 34 }} />}
      title="Operational Dashboard"
      description="Activity summaries, branch analytics, and agent insights will populate here once the intelligence phases are enabled."
      action={
        <MuiButton component={Link} to={ROUTES.PROFILE} variant="contained">
          Configure Profile &amp; AI Settings
        </MuiButton>
      }
    />
  </Container>
);

export default Dashboard;
