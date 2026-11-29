/**
 * @module pages/Reports
 * @description Phase 2 protected workspace placeholder for Reports archive rendered cleanly via `MuiEmptyState`.
 */

import { Link } from 'react-router';
import Container from '@mui/material/Container';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import MuiButton from '../components/reusable/MuiButton.jsx';
import MuiEmptyState from '../components/reusable/MuiEmptyState.jsx';
import { ROUTES } from '../utils/constants.js';

/**
 * Protected Reports archive placeholder page rendered cleanly via `MuiEmptyState`.
 *
 * @component Reports
 * @returns {JSX.Element} Reports empty state canvas.
 */
export const Reports = () => (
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
      icon={<DescriptionOutlinedIcon sx={{ fontSize: 34 }} />}
      title="Reports Archive"
      description="Generated executive briefs, consolidated branch exports, and Telegram dispatches will populate here in the Branch & Report phase."
      action={
        <MuiButton component={Link} to={ROUTES.DASHBOARD} variant="outlined">
          Back to Dashboard
        </MuiButton>
      }
    />
  </Container>
);

export default Reports;
