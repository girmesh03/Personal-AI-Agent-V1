/**
 * @module pages/Branches
 * @description Phase 2 protected workspace placeholder for Branches directory rendered cleanly via `MuiEmptyState`.
 */

import { Link } from 'react-router';
import Container from '@mui/material/Container';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import MuiButton from '../components/reusable/MuiButton.jsx';
import MuiEmptyState from '../components/reusable/MuiEmptyState.jsx';
import { ROUTES } from '../utils/constants.js';

/**
 * Protected Branches directory placeholder page rendered cleanly via `MuiEmptyState`.
 *
 * @component Branches
 * @returns {JSX.Element} Branches empty state canvas.
 */
export const Branches = () => (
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
      icon={<StorefrontOutlinedIcon sx={{ fontSize: 34 }} />}
      title="Branches Directory"
      description="Operational branch profiles, contextual aliases, and location telemetry will be enabled in the Branch & Report phase."
      action={
        <MuiButton component={Link} to={ROUTES.DASHBOARD} variant="outlined">
          Back to Dashboard
        </MuiButton>
      }
    />
  </Container>
);

export default Branches;
