/**
 * @module components/reusable/InfoCallout
 * @description Theme-token compliant informational/warning/error callout banner avoiding `feedback.js`
 * orange `MuiAlert` overrides while enforcing `alignItems: 'flex-start'` icon alignment (Protocols 7, 15, 71).
 */

import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';

const CALLOUT_ICONS = Object.freeze({
  info: InfoOutlinedIcon,
  warning: WarningAmberOutlinedIcon,
  error: ErrorOutlineOutlinedIcon,
  success: CheckCircleOutlinedIcon,
});

const CALLOUT_TONES = Object.freeze({
  info: 'info',
  warning: 'warning',
  error: 'error',
  success: 'success',
});

/**
 * Lightweight inline status callout panel driven purely by Material UI theme tokens.
 *
 * @component InfoCallout
 * @param {object} props
 * @param {'info' | 'warning' | 'error' | 'success'} [props.severity='info'] - Palette severity tone.
 * @param {string} [props.title] - Optional callout heading text.
 * @param {import('react').ReactNode} [props.icon] - Optional custom leading icon element.
 * @param {import('react').ReactNode} [props.action] - Optional trailing action control.
 * @param {import('react').ReactNode} props.children - Callout message body.
 * @param {object} [props.sx] - Additional MUI system styles.
 * @returns {JSX.Element} Styled theme-compliant callout container.
 */
export const InfoCallout = ({
  severity = 'info',
  title,
  icon,
  action,
  children,
  sx = {},
}) => {
  const tone = CALLOUT_TONES[severity] || 'info';
  const IconComponent = CALLOUT_ICONS[tone] || InfoOutlinedIcon;

  return (
    <Box
      role={tone === 'error' ? 'alert' : 'note'}
      sx={{
        px: 1.5,
        py: 1.25,
        borderRadius: 1,
        border: 1,
        borderColor: (theme) => alpha(theme.palette[tone].main, 0.3),
        bgcolor: (theme) => alpha(theme.palette[tone].main, 0.08),
        ...sx,
      }}
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.25}
        sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}
      >
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'flex-start', flex: 1, minWidth: 0 }}>
          <Box
            component="span"
            aria-hidden="true"
            sx={{
              display: 'inline-flex',
              alignItems: 'flex-start',
              color: `${tone}.main`,
              pt: 0.25,
              flexShrink: 0,
            }}
          >
            {icon || <IconComponent fontSize="small" />}
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            {title ? (
              <Typography variant="subtitle2" color="text.primary" sx={{ fontWeight: 600, mb: 0.25 }}>
                {title}
              </Typography>
            ) : null}
            <Typography variant="caption" color="text.secondary" component="div" sx={{ lineHeight: 1.5 }}>
              {children}
            </Typography>
          </Box>
        </Stack>
        {action ? <Box sx={{ flexShrink: 0, alignSelf: { xs: 'flex-end', sm: 'flex-start' } }}>{action}</Box> : null}
      </Stack>
    </Box>
  );
};

export default InfoCallout;
