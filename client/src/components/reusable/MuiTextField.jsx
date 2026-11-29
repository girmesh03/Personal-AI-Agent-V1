/**
 * @module components/reusable/MuiTextField
 * @description Memoized forwarded-ref text input strictly defaulting to `size="small"`,
 * supporting password visibility toggles, clearable fields, and canonical `startAdornment` / `endAdornment`
 * via MUI v9 `slotProps` without legacy aliases or PropTypes (Protocols 4, 6, 15, 29, 44, 71).
 */

import { forwardRef, isValidElement, memo, useState } from 'react';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import ClearIcon from '@mui/icons-material/Clear';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';

const inlineAdornmentButtonSx = {
  width: 28,
  height: 28,
  p: 0.5,
  border: 'none',
  bgcolor: 'transparent',
  color: 'text.secondary',
  '&:hover': {
    bgcolor: 'action.hover',
    color: 'text.primary',
  },
};

/**
 * Standardized compact Material UI TextField wrapper supporting passwords and clear buttons.
 *
 * @component MuiTextField
 * @param {import('@mui/material/TextField').TextFieldProps & {
 *   isPassword?: boolean,
 *   startAdornment?: import('react').ReactNode,
 *   endAdornment?: import('react').ReactNode,
 *   onClear?: () => void
 * }} props - Material UI TextField and adornment extension props.
 * @param {import('react').Ref<HTMLInputElement>} ref - Forwarded input ref.
 * @returns {JSX.Element} Material UI TextField element.
 */
export const MuiTextField = memo(
  forwardRef(
    (
      {
        type = 'text',
        isPassword = false,
        startAdornment,
        endAdornment,
        onClear,
        slotProps = {},
        size = 'small',
        fullWidth = true,
        variant = 'outlined',
        ...rest
      },
      ref
    ) => {
      const [showPassword, setShowPassword] = useState(false);

      const handleTogglePasswordVisibility = () => {
        setShowPassword((prev) => !prev);
      };

      const handleClearInput = () => {
        onClear?.();
      };

      const effectiveIsPassword = isPassword || type === 'password';
      const resolvedType = effectiveIsPassword ? (showPassword ? 'text' : 'password') : type;

      const wrappedStartAdornment = startAdornment ? (
        isValidElement(startAdornment) && startAdornment.type === InputAdornment ? (
          startAdornment
        ) : (
          <InputAdornment position="start">{startAdornment}</InputAdornment>
        )
      ) : undefined;

      let resolvedEndAdornment = endAdornment ? (
        isValidElement(endAdornment) && endAdornment.type === InputAdornment ? (
          endAdornment
        ) : (
          <InputAdornment position="end">{endAdornment}</InputAdornment>
        )
      ) : undefined;

      if (effectiveIsPassword) {
        resolvedEndAdornment = (
          <InputAdornment position="end">
            <IconButton
              size="small"
              onClick={handleTogglePasswordVisibility}
              onMouseDown={(event) => event.preventDefault()}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              edge="end"
              sx={inlineAdornmentButtonSx}
            >
              {showPassword ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
            </IconButton>
          </InputAdornment>
        );
      } else if (onClear && rest.value) {
        resolvedEndAdornment = (
          <InputAdornment position="end">
            <IconButton
              size="small"
              onClick={handleClearInput}
              onMouseDown={(event) => event.preventDefault()}
              aria-label="Clear input"
              edge="end"
              sx={inlineAdornmentButtonSx}
            >
              <ClearIcon fontSize="small" />
            </IconButton>
          </InputAdornment>
        );
      }

      const { input: callerInputSlot, ...otherSlotProps } = slotProps || {};

      return (
        <TextField
          inputRef={ref}
          type={resolvedType}
          size={size}
          fullWidth={fullWidth}
          variant={variant}
          slotProps={{
            ...otherSlotProps,
            input: {
              ...callerInputSlot,
              startAdornment: callerInputSlot?.startAdornment ?? wrappedStartAdornment,
              endAdornment: callerInputSlot?.endAdornment ?? resolvedEndAdornment,
            },
          }}
          {...rest}
        />
      );
    }
  )
);

MuiTextField.displayName = 'MuiTextField';

export default MuiTextField;
