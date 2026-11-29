/**
 * @module pages/ReportEdit
 * @description Phase 2 protected workspace placeholder for report editing rendered cleanly via `MuiEmptyState`.
 */

import { Link, useParams } from 'react-router';
import Container from '@mui/material/Container';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import MuiButton from '../components/reusable/MuiButton.jsx';
import MuiEmptyState from '../components/reusable/MuiEmptyState.jsx';
import { ROUTES } from '../utils/constants.js';

/**
 * Protected Report editor placeholder page consuming `:reportId` route parameter cleanly.
 *
 * @component ReportEdit
 * @returns {JSX.Element} Report editor empty state canvas.
 */
export const ReportEdit = () => {
  const { reportId } = useParams();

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
        icon={<EditOutlinedIcon sx={{ fontSize: 34 }} />}
        title={`Edit Report · ${reportId || 'Draft'}`}
        description="Interactive report drafting and template refinement will be enabled in the Branch & Report phase."
        action={
          <MuiButton component={Link} to={ROUTES.REPORTS} variant="outlined">
            Back to Reports
          </MuiButton>
        }
      />
    </Container>
  );
};

export default ReportEdit;
