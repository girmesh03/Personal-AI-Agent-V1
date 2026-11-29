/**
 * @module components/reusable/MuiStatusChip
 * @description Compact status badge mapping semantic domain states cleanly to MUI v9 theme colors
 * without passing deprecated `color="default"` props (Protocols 4, 6, 7, 29, 71).
 */

import { memo } from 'react';
import { alpha } from '@mui/material/styles';
import Chip from '@mui/material/Chip';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';

const STATUS_CONFIGS = Object.freeze({
  active: { label: 'Active', color: 'success', icon: CheckCircleOutlinedIcon },
  connected: { label: 'Connected', color: 'success', icon: CheckCircleOutlinedIcon },
  completed: { label: 'Completed', color: 'success', icon: CheckCircleOutlinedIcon },
  clean: { label: 'Clean', color: 'success', icon: CheckCircleOutlinedIcon },
  enabled: { label: 'Enabled', color: 'success', icon: CheckCircleOutlinedIcon },
  in_progress: { label: 'In Progress', color: 'info', icon: null },
  reported: { label: 'Reported', color: 'warning', icon: WarningAmberIcon },
  no_issue: { label: 'No Issues', color: 'success', icon: CheckCircleOutlinedIcon },
  archived: { label: 'Archived', neutral: true, icon: null },
  disconnected: { label: 'Disconnected', neutral: true, icon: null },
  disabled: { label: 'Paused', neutral: true, icon: null },
});

/**
 * Memoized compact (`size="small"`) status indicator Chip.
 *
 * @component MuiStatusChip
 * @param {object} props
 * @param {string} [props.status] - Semantic state key (`active`, `connected`, `disconnected`, `disabled`, etc.).
 * @param {string} [props.label] - Optional explicit badge label override.
 * @param {'small' | 'medium'} [props.size='small'] - MUI Chip size.
 * @param {'outlined' | 'filled'} [props.variant='outlined'] - MUI Chip variant.
 * @param {import('react').ReactElement} [props.icon] - Optional custom icon override.
 * @param {object} [props.sx] - Additional MUI style overrides.
 * @returns {JSX.Element} Material UI status chip.
 */
export const MuiStatusChip = memo(
  ({ status, label, size = 'small', variant = 'outlined', icon, sx = {} }) => {
    const key = String(status || '').toLowerCase();
    const config = STATUS_CONFIGS[key] || { label: label || status || 'Unknown', neutral: true, icon: null };
    const IconComponent = config.icon;
    const chipIcon = icon || (IconComponent ? <IconComponent fontSize="small" /> : undefined);

    return (
      <Chip
        size={size}
        variant={variant}
        color={config.neutral ? undefined : config.color}
        icon={chipIcon}
        label={label || config.label}
        sx={[
          config.neutral
            ? {
                color: 'text.secondary',
                borderColor: 'divider',
                bgcolor: (theme) => alpha(theme.palette.text.primary, 0.04),
              }
            : {},
          sx,
        ]}
      />
    );
  }
);

MuiStatusChip.displayName = 'MuiStatusChip';

export default MuiStatusChip;
