/**
 * @module components/reusable/MuiEmptyState
 * @description Standardized dashed empty-state surface aligned to V0 presentation and MUI v9 system tokens
 * (Protocols 7, 29, 44, 71).
 */

import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';

/**
 * Centered visual empty-state surface accepting icon, title, canonical `description`, and CTA `action`.
 *
 * @component MuiEmptyState
 * @param {object} props
 * @param {import('react').ReactNode} [props.icon] - Representative Material UI icon displayed inside the circular badge.
 * @param {import('react').ReactNode} props.title - Concise heading for the empty state or placeholder view.
 * @param {import('react').ReactNode} [props.description] - Clear explanatory text describing upcoming or empty data.
 * @param {import('react').ReactNode} [props.action] - Optional call-to-action button or control slot.
 * @param {object} [props.sx={}] - Optional container style overrides.
 * @returns {JSX.Element} Dashed outlined empty-state paper container.
 */
export const MuiEmptyState = ({ icon, title, description, action, sx = {} }) => (
  <Paper
    elevation={0}
    sx={{
      width: '100%',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      textAlign: 'center',
      p: { xs: 3, sm: 5 },
      borderRadius: 2,
      border: '1px dashed',
      borderColor: 'divider',
      bgcolor: 'background.paper',
      ...sx,
    }}
  >
    {icon ? (
      <Box
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 72,
          height: 72,
          borderRadius: '50%',
          bgcolor: (theme) => alpha(theme.palette.primary.main, 0.08),
          color: 'primary.main',
          mb: 2,
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>
    ) : null}

    {title ? (
      <Typography variant="h6" color="text.primary" sx={{ fontWeight: 700, mb: 1 }}>
        {title}
      </Typography>
    ) : null}

    {description ? (
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ maxWidth: 460, mb: action ? 3 : 0, lineHeight: 1.6 }}
      >
        {description}
      </Typography>
    ) : null}

    {action ? <Box sx={{ mt: description ? 0 : 2 }}>{action}</Box> : null}
  </Paper>
);

export default MuiEmptyState;
