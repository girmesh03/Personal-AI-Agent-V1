/**
 * @module components/landing/LandingArchitectureShowcase
 * @description Architectural showcase section highlighting BYOK Cloud Media, Google Workspace,
 * Telegram Dispatch, and HttpOnly cookie/envelope-encrypted security (Protocols 7, 22, 43, 61).
 */

import { memo } from 'react';
import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import CloudQueueIcon from '@mui/icons-material/CloudQueue';
import SecurityOutlinedIcon from '@mui/icons-material/SecurityOutlined';
import SendIcon from '@mui/icons-material/Send';

const INTEGRATION_ITEMS = Object.freeze([
  {
    id: 'cloud_storage',
    title: 'Google Drive & Cloudinary BYOK',
    tag: 'Cloud Ownership',
    description:
      'Signed direct-to-Cloudinary media handling alongside Google Drive OAuth sync keeps every asset under your personal cloud workspace.',
    icon: <CloudQueueIcon fontSize="small" color="primary" sx={{ fontSize: 24 }} />,
  },
  {
    id: 'telegram_broadcast',
    title: 'Telegram Dispatch',
    tag: 'Instant Distribution',
    description:
      'Deliver approved summaries and alerts directly to designated management, maintenance, and general Telegram channels.',
    icon: <SendIcon fontSize="small" color="info" sx={{ fontSize: 24 }} />,
  },
  {
    id: 'security_privacy',
    title: 'Cookie-First & Envelope Encrypted',
    tag: 'Single-User Isolation',
    description:
      'HttpOnly rotating session cookies paired with AES-256-GCM at-rest encryption protect all API keys, OAuth tokens, and user directives.',
    icon: <SecurityOutlinedIcon fontSize="small" color="success" sx={{ fontSize: 24 }} />,
  },
]);

/**
 * Connected reliability & security architecture highlight card.
 *
 * @component LandingArchitectureShowcase
 * @returns {JSX.Element} Platform security & integration highlight section.
 */
export const LandingArchitectureShowcase = memo(() => (
  <Box component="section" sx={{ mb: { xs: 7, md: 9 } }}>
    <Paper
      variant="outlined"
      sx={{
        borderRadius: 2.5,
        p: { xs: 3, sm: 5 },
        bgcolor: 'background.paper',
        borderColor: 'divider',
      }}
    >
      <Box sx={{ textAlign: 'center', mb: 5 }}>
        <Typography
          variant="caption"
          sx={{
            color: 'primary.main',
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
          }}
        >
          Enterprise Foundation
        </Typography>
        <Typography variant="h4" sx={{ fontWeight: 800, mt: 0.5, color: 'text.primary' }}>
          Connected, Reliable, and Secure
        </Typography>
      </Box>

      <Grid container spacing={4}>
        {INTEGRATION_ITEMS.map((item) => (
          <Grid size={{ xs: 12, md: 4 }} key={item.id}>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
              <Box
                sx={{
                  p: 1.25,
                  borderRadius: 1.5,
                  bgcolor: (theme) => alpha(theme.palette.text.primary, 0.04),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {item.icon}
              </Box>
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.25, color: 'text.primary' }}>
                  {item.title}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ color: 'primary.main', fontWeight: 700, display: 'block', mb: 0.75 }}
                >
                  {item.tag}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.6 }}>
                  {item.description}
                </Typography>
              </Box>
            </Box>
          </Grid>
        ))}
      </Grid>
    </Paper>
  </Box>
));

LandingArchitectureShowcase.displayName = 'LandingArchitectureShowcase';

export default LandingArchitectureShowcase;
