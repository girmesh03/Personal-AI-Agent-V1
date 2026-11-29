/**
 * @module pages/BranchDetail
 * @description Phase 2 protected workspace placeholder for single branch details rendered cleanly via `MuiEmptyState`.
 */

import { Link, useParams } from 'react-router';
import Container from '@mui/material/Container';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import MuiButton from '../components/reusable/MuiButton.jsx';
import MuiEmptyState from '../components/reusable/MuiEmptyState.jsx';
import { ROUTES } from '../utils/constants.js';

/**
 * Protected Branch detail placeholder page consuming `:branchId` route parameter cleanly.
 *
 * @component BranchDetail
 * @returns {JSX.Element} Branch detail empty state canvas.
 */
export const BranchDetail = () => {
  const { branchId } = useParams();

  return (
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
        title={`Branch Dossier · ${branchId || 'Overview'}`}
        description="Detailed branch history, structured inspection metrics, and contextual knowledge will appear here in the Branch & Report phase."
        action={
          <MuiButton component={Link} to={ROUTES.BRANCHES} variant="outlined">
            Back to Branches
          </MuiButton>
        }
      />
    </Container>
  );
};

export default BranchDetail;
