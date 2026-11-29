/**
 * @module components/reusable/MuiButton
 * @description Standardized Material UI button wrapper strictly enforcing `size="small"` consistency,
 * forwarded refs for React Router Links/Tooltips, and explicit `displayName` (Protocols 4, 29, 71).
 */

import { forwardRef } from 'react';
import Button from '@mui/material/Button';

/**
 * Standardized compact button component defaulting strictly to `size="small"`.
 *
 * @component MuiButton
 * @param {import('@mui/material/Button').ButtonProps} props - Material UI Button props.
 * @param {import('react').Ref<HTMLButtonElement>} ref - Forwarded ref.
 * @returns {JSX.Element} Material UI Button.
 */
export const MuiButton = forwardRef(({ size = 'small', type, sx = {}, ...rest }, ref) => (
  <Button
    ref={ref}
    size={size}
    type={type ?? (rest.component || rest.to || rest.href ? undefined : 'button')}
    sx={{
      textTransform: 'none',
      fontWeight: 600,
      ...sx,
    }}
    {...rest}
  />
));

MuiButton.displayName = 'MuiButton';

export default MuiButton;
