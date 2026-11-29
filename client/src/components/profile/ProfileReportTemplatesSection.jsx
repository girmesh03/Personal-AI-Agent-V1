/**
 * @module components/profile/ProfileReportTemplatesSection
 * @description Memoized report template configuration section exposing uncontrolled refs
 * paired with zero-lag native DOM character counters and `Reset Defaults` action (Protocols 13, 27, 29, 71).
 */

import { memo, useRef } from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import MuiButton from '../reusable/MuiButton.jsx';
import MuiTextField from '../reusable/MuiTextField.jsx';
import { REPORT_CONSTANTS } from '../../utils/constants.js';

/**
 * Uncontrolled custom Markdown structure templates for single-target and multi-target reports.
 *
 * @component ProfileReportTemplatesSection
 * @param {object} props
 * @param {import('react').RefObject<HTMLInputElement|HTMLTextAreaElement|null>} props.singleTemplateRef - Ref to single-target template textarea.
 * @param {import('react').RefObject<HTMLInputElement|HTMLTextAreaElement|null>} props.multiTemplateRef - Ref to multi-target template textarea.
 * @param {string} [props.defaultSingle=''] - Saved initial single-target template.
 * @param {string} [props.defaultMulti=''] - Saved initial multi-target template.
 * @param {() => void} [props.onReset] - Callback resetting both template inputs locally.
 * @param {number} [props.resetKey=0] - Key remounting uncontrolled inputs cleanly upon reset.
 * @returns {JSX.Element} Rendered report templates configuration section.
 */
export const ProfileReportTemplatesSection = memo(
  ({
    singleTemplateRef,
    multiTemplateRef,
    defaultSingle = '',
    defaultMulti = '',
    onReset,
    resetKey = 0,
  }) => {
    const singleCountRef = useRef(null);
    const multiCountRef = useRef(null);

    const handleSingleInput = (event) => {
      if (singleCountRef.current) {
        singleCountRef.current.textContent = `${event.target.value.length}`;
      }
    };

    const handleMultiInput = (event) => {
      if (multiCountRef.current) {
        multiCountRef.current.textContent = `${event.target.value.length}`;
      }
    };

    return (
      <Box key={resetKey}>
        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: 'flex-start', justifyContent: 'space-between', mb: 0.5 }}
        >
          <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
            <DescriptionOutlinedIcon fontSize="small" color="primary" sx={{ pt: 0.125, flexShrink: 0 }} />
            <Typography variant="subtitle2" color="text.primary" sx={{ fontWeight: 600 }}>
              Report Templates (Structure Defaults)
            </Typography>
          </Stack>
          {onReset ? (
            <MuiButton
              variant="text"
              color="inherit"
              startIcon={<RestartAltIcon fontSize="small" />}
              onClick={onReset}
              sx={{ color: 'text.secondary' }}
            >
              Reset Defaults
            </MuiButton>
          ) : null}
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
          Optional Markdown report layouts applied when synthesizing records (up to{' '}
          {REPORT_CONSTANTS.TEMPLATE_MAX_LENGTH.toLocaleString()} characters each). Leave blank for system defaults.
        </Typography>

        <Grid container spacing={{ xs: 2, sm: 2.5 }}>
          <Grid size={12}>
            <Typography variant="caption" color="text.primary" sx={{ display: 'block', fontWeight: 600, mb: 0.5 }}>
              Single-Branch / Single-Target Report Template
            </Typography>
            <MuiTextField
              ref={singleTemplateRef}
              multiline
              rows={4}
              defaultValue={defaultSingle || ''}
              onChange={handleSingleInput}
              placeholder="# Executive Summary&#10;- Key Findings&#10;- Recommended Next Steps"
              helperText={
                <Box component="span">
                  <Box component="span" ref={singleCountRef}>
                    {(defaultSingle || '').length}
                  </Box>
                  {` / ${REPORT_CONSTANTS.TEMPLATE_MAX_LENGTH.toLocaleString()} characters`}
                </Box>
              }
              slotProps={{
                htmlInput: { maxLength: REPORT_CONSTANTS.TEMPLATE_MAX_LENGTH },
              }}
            />
          </Grid>

          <Grid size={12}>
            <Typography variant="caption" color="text.primary" sx={{ display: 'block', fontWeight: 600, mb: 0.5 }}>
              Multi-Branch Consolidated Report Template
            </Typography>
            <MuiTextField
              ref={multiTemplateRef}
              multiline
              rows={4}
              defaultValue={defaultMulti || ''}
              onChange={handleMultiInput}
              placeholder="# Comparative Digest&#10;| Entity | Status | Priority Notes |"
              helperText={
                <Box component="span">
                  <Box component="span" ref={multiCountRef}>
                    {(defaultMulti || '').length}
                  </Box>
                  {` / ${REPORT_CONSTANTS.TEMPLATE_MAX_LENGTH.toLocaleString()} characters`}
                </Box>
              }
              slotProps={{
                htmlInput: { maxLength: REPORT_CONSTANTS.TEMPLATE_MAX_LENGTH },
              }}
            />
          </Grid>
        </Grid>
      </Box>
    );
  }
);

ProfileReportTemplatesSection.displayName = 'ProfileReportTemplatesSection';

export default ProfileReportTemplatesSection;
