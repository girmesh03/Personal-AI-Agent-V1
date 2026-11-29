/**
 * @module components/landing/LandingFooter
 * @description Clean bottom-aligned footer displaying V1 Operon platform copyright and operational indicator.
 */

import { memo } from 'react';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { APP_NAME } from '../../utils/constants.js';

/**
 * Footer landmark rendered at the bottom of the Landing view.
 *
 * @component LandingFooter
 * @returns {JSX.Element} Landing page footer.
 */
export const LandingFooter = memo(() => (
  <Box component="footer" sx={{ mt: 'auto', pt: 4, pb: 3 }}>
    <Divider sx={{ mb: 3 }} />
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      sx={{
        alignItems: 'center',
        justifyContent: 'space-between',
        textAlign: { xs: 'center', sm: 'left' },
      }}
    >
      <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500 }}>
        &copy; {new Date().getFullYear()} {APP_NAME} · Personal AI Agent. All rights reserved.
      </Typography>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {APP_NAME} Platform v1.0
        </Typography>
        <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'success.main' }} />
        <Typography variant="caption" sx={{ color: 'success.main', fontWeight: 600 }}>
          Systems Operational
        </Typography>
      </Box>
    </Stack>
  </Box>
));

LandingFooter.displayName = 'LandingFooter';

export default LandingFooter;
