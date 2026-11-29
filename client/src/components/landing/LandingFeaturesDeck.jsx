/**
 * @module components/landing/LandingFeaturesDeck
 * @description Three-pillar capability showcase using CSS-variable safe `alpha()` theme tokens,
 * accurate HITL approval descriptions (Protocol 46), and canonical user nomenclature (Protocol 65).
 */

import { memo } from 'react';
import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import MicNoneOutlinedIcon from '@mui/icons-material/MicNoneOutlined';
import PsychologyOutlinedIcon from '@mui/icons-material/PsychologyOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';

const CAPABILITY_PILLARS = Object.freeze([
  {
    id: 'executive_partner',
    title: 'Multi-Provider AI Partner',
    subtitle: 'Strategic Intelligence',
    description:
      'Switch dynamically between Google Gemini reasoning models and Addis AI with persistent thread memory and tailored user behavioral directives.',
    icon: <PsychologyOutlinedIcon fontSize="small" sx={{ fontSize: 26 }} />,
    paletteKey: 'primary',
  },
  {
    id: 'conversational_canvas',
    title: 'Bilingual Voice & Multimodal Canvas',
    subtitle: 'Speech & Document Grounding',
    description:
      'Converse fluently in Amharic Fidel and English with configurable speech-to-text, Addis Voices 2 audio synthesis, and cloud media context.',
    icon: <MicNoneOutlinedIcon fontSize="small" sx={{ fontSize: 26 }} />,
    paletteKey: 'info',
  },
  {
    id: 'operational_suite',
    title: 'Operational Control & Channels',
    subtitle: 'Human-Approved Automation',
    description:
      'Manage structured branch insights, formatted operational dossiers, and human-in-the-loop approved exports to Cloudinary, Drive, and Telegram.',
    icon: <StorefrontOutlinedIcon fontSize="small" sx={{ fontSize: 26 }} />,
    paletteKey: 'success',
  },
]);

/**
 * 3-Column capability pillars deck.
 *
 * @component LandingFeaturesDeck
 * @returns {JSX.Element} Core capability cards section.
 */
export const LandingFeaturesDeck = memo(() => (
  <Box component="section" sx={{ mb: { xs: 7, md: 10 } }}>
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
        Core Capabilities
      </Typography>
      <Typography variant="h4" sx={{ fontWeight: 800, mt: 0.5, color: 'text.primary' }}>
        Designed for Operational Excellence
      </Typography>
    </Box>

    <Grid container spacing={3}>
      {CAPABILITY_PILLARS.map((pillar) => (
        <Grid size={{ xs: 12, md: 4 }} key={pillar.id}>
          <Card
            variant="outlined"
            sx={{
              p: { xs: 2.5, sm: 3.5 },
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              transition: 'transform 0.2s ease-in-out, border-color 0.2s ease-in-out, box-shadow 0.2s ease-in-out',
              '&:hover': {
                borderColor: `${pillar.paletteKey}.main`,
                transform: 'translateY(-3px)',
                boxShadow: (theme) => theme.shadows[1],
              },
            }}
          >
            <CardContent sx={{ flexGrow: 1 }}>
              <Box
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  p: 1.5,
                  borderRadius: 1.5,
                  bgcolor: (theme) =>
                    alpha(theme.palette[pillar.paletteKey]?.main || theme.palette.primary.main, 0.1),
                  color: `${pillar.paletteKey}.main`,
                  mb: 2.5,
                }}
              >
                {pillar.icon}
              </Box>

              <Typography
                variant="caption"
                sx={{
                  color: 'text.secondary',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  display: 'block',
                  mb: 0.5,
                }}
              >
                {pillar.subtitle}
              </Typography>

              <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5, color: 'text.primary' }}>
                {pillar.title}
              </Typography>

              <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.65 }}>
                {pillar.description}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  </Box>
));

LandingFeaturesDeck.displayName = 'LandingFeaturesDeck';

export default LandingFeaturesDeck;
