/**
 * @module pages/ReportDetail
 * @description Phase 2 protected workspace placeholder for single report viewer rendered cleanly via `MuiEmptyState`.
 */

import { Link, useParams } from 'react-router';
import Container from '@mui/material/Container';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import MuiButton from '../components/reusable/MuiButton.jsx';
import MuiEmptyState from '../components/reusable/MuiEmptyState.jsx';
import { ROUTES } from '../utils/constants.js';

/**
 * Protected Report dossier placeholder page consuming `:reportId` route parameter cleanly.
 *
 * @component ReportDetail
 * @returns {JSX.Element} Report detail empty state canvas.
 */
export const ReportDetail = () => {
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
        icon={<DescriptionOutlinedIcon sx={{ fontSize: 34 }} />}
        title={`Report View · ${reportId || 'Dossier'}`}
        description="Formatted Markdown report inspection, Drive export, and Telegram distribution actions will populate here in the Branch & Report phase."
        action={
          <MuiButton component={Link} to={ROUTES.REPORTS} variant="outlined">
            Back to Reports
          </MuiButton>
        }
      />
    </Container>
  );
};

export default ReportDetail;
