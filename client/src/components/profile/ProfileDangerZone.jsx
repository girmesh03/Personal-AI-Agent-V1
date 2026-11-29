/**
 * @module components/profile/ProfileDangerZone
 * @description High-impact workspace controls: resetting AI agent/directives defaults (`userInstructions: []`)
 * and executing Three-Tier Permanent Account Deletion via `MuiConfirmDialog` (Protocols 7, 37, 42, 65, 71).
 */

import { useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'react-toastify';
import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import FormLabel from '@mui/material/FormLabel';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import DeleteForeverOutlinedIcon from '@mui/icons-material/DeleteForeverOutlined';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import MuiButton from '../reusable/MuiButton.jsx';
import MuiConfirmDialog from '../reusable/MuiConfirmDialog.jsx';
import MuiTextField from '../reusable/MuiTextField.jsx';
import {
  useDeleteAccountMutation,
  useUpdateAgentConfigMutation,
  useUpdateDirectivesMutation,
} from '../../redux/features/userSlice.js';
import {
  ACCOUNT_DELETION_CONFIRMATION,
  CHAT_CONSTANTS,
  ROUTES,
  TTS_CONSTANTS,
} from '../../utils/constants.js';

/**
 * Danger Zone card providing default config restoration and permanent Three-Tier account deletion.
 *
 * @component ProfileDangerZone
 * @param {object} props
 * @param {Record<string, any>|null} props.user - Active user profile document.
 * @returns {JSX.Element} Danger Zone panel.
 */
export const ProfileDangerZone = ({ user }) => {
  const navigate = useNavigate();
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [confirmationText, setConfirmationText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');

  const [updateAgentConfig, { isLoading: isResettingConfig }] = useUpdateAgentConfigMutation();
  const [updateDirectives, { isLoading: isResettingDirectives }] = useUpdateDirectivesMutation();
  const [deleteAccount, { isLoading: isDeletingAccount }] = useDeleteAccountMutation();

  const isResetting = isResettingConfig || isResettingDirectives;
  const requiresPassword = user?.isPasswordSet !== false;
  const isDeleteConfirmReady =
    confirmationText.trim() === ACCOUNT_DELETION_CONFIRMATION &&
    (!requiresPassword || Boolean(deletePassword));

  const handleOpenResetDialog = () => setIsResetDialogOpen(true);
  const handleCloseResetDialog = () => {
    if (!isResetting) setIsResetDialogOpen(false);
  };

  const handleConfirmResetDefaults = async () => {
    try {
      await Promise.all([
        updateAgentConfig({
          persona: CHAT_CONSTANTS.DEFAULT_PERSONA,
          defaultProvider: CHAT_CONSTANTS.DEFAULT_PROVIDER,
          defaultModel: CHAT_CONSTANTS.DEFAULT_MODEL,
          defaultTemperature: CHAT_CONSTANTS.DEFAULT_TEMPERATURE,
          defaultThinkingBudget: CHAT_CONSTANTS.DEFAULT_THINKING_BUDGET,
          defaultLanguage: CHAT_CONSTANTS.DEFAULT_LANGUAGE,
          sttEngine: CHAT_CONSTANTS.DEFAULT_STT_ENGINE,
          tts: {
            amharicVoice: TTS_CONSTANTS.DEFAULT_AMHARIC_VOICE,
            englishVoice: TTS_CONSTANTS.DEFAULT_ENGLISH_VOICE,
            speed: TTS_CONSTANTS.DEFAULT_SPEED,
            autoPlay: false,
          },
          reportTemplates: {
            singleBranch: null,
            multiBranch: null,
          },
        }).unwrap(),
        updateDirectives({
          negativeVocabulary: [],
          phraseMappings: {},
          userInstructions: [],
        }).unwrap(),
      ]);

      setIsResetDialogOpen(false);
      toast.success('AI agent settings and user directives reset to factory defaults.');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to restore factory defaults.');
    }
  };

  const handleOpenDeleteDialog = () => {
    setConfirmationText('');
    setDeletePassword('');
    setIsDeleteDialogOpen(true);
  };

  const handleCloseDeleteDialog = () => {
    if (!isDeletingAccount) {
      setIsDeleteDialogOpen(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    if (!isDeleteConfirmReady) return;
    try {
      const payload = {
        confirmation: ACCOUNT_DELETION_CONFIRMATION,
      };
      if (requiresPassword) {
        payload.password = deletePassword;
      }

      await deleteAccount(payload).unwrap();
      setIsDeleteDialogOpen(false);
      toast.success('Your account and all personal records have been permanently deleted.');
      navigate(ROUTES.LANDING, { replace: true });
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to permanently delete account.');
    }
  };

  return (
    <Card
      variant="outlined"
      sx={{
        p: { xs: 2, sm: 3 },
        borderColor: 'error.main',
        bgcolor: (theme) => alpha(theme.palette.error.main, 0.03),
      }}
    >
      <CardContent>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', mb: 0.5 }}>
          <WarningAmberIcon color="error" fontSize="small" sx={{ pt: 0.125, flexShrink: 0 }} />
          <Typography variant="subtitle1" color="error.main" sx={{ fontWeight: 700 }}>
            Danger Zone
          </Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
          Irreversible preference restoration and permanent account termination controls.
        </Typography>

        <Stack spacing={2.25}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{
              justifyContent: 'space-between',
              alignItems: { xs: 'flex-start', sm: 'center' },
            }}
          >
            <Box sx={{ minWidth: 0, flexGrow: 1 }}>
              <Typography variant="body2" color="text.primary" sx={{ fontWeight: 600 }}>
                Reset AI &amp; Directives Preferences
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                Restores model defaults, TTS preferences, templates, negative words, mappings, and standing rules.
              </Typography>
            </Box>
            <MuiButton
              variant="outlined"
              color="warning"
              startIcon={<RestartAltIcon fontSize="small" />}
              onClick={handleOpenResetDialog}
              sx={{ width: { xs: '100%', sm: 'auto' }, flexShrink: 0 }}
            >
              Reset Defaults
            </MuiButton>
          </Stack>

          <Divider />

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{
              justifyContent: 'space-between',
              alignItems: { xs: 'flex-start', sm: 'center' },
            }}
          >
            <Box sx={{ minWidth: 0, flexGrow: 1 }}>
              <Typography variant="body2" color="error.main" sx={{ fontWeight: 600 }}>
                Permanently Delete Account
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                Executes full cloud storage cleanup, purges your database record and encrypted BYOK keys, and signs you out.
              </Typography>
            </Box>
            <MuiButton
              variant="contained"
              color="error"
              startIcon={<DeleteForeverOutlinedIcon fontSize="small" />}
              onClick={handleOpenDeleteDialog}
              sx={{ width: { xs: '100%', sm: 'auto' }, flexShrink: 0 }}
            >
              Delete Account
            </MuiButton>
          </Stack>
        </Stack>

        <MuiConfirmDialog
          open={isResetDialogOpen}
          onClose={handleCloseResetDialog}
          onConfirm={handleConfirmResetDefaults}
          title="Reset AI & Directives Defaults"
          message="This will clear custom templates, user directives, and reset your agent provider, model, and speech preferences to platform defaults. Your BYOK keys and cloud connectors will remain intact."
          confirmText="Reset Defaults"
          confirmColor="warning"
          loading={isResetting}
        />

        <MuiConfirmDialog
          open={isDeleteDialogOpen}
          onClose={handleCloseDeleteDialog}
          onConfirm={handleConfirmDeleteAccount}
          title="Permanently Delete Account"
          confirmText="Delete Account Permanently"
          confirmColor="error"
          loading={isDeletingAccount}
          confirmDisabled={!isDeleteConfirmReady}
          message={
            <Stack spacing={2}>
              <Typography variant="body2" color="text.secondary">
                This action cannot be undone. Type <strong>{ACCOUNT_DELETION_CONFIRMATION}</strong> below
                to permanently erase your Operon profile, encrypted API keys, connector links, and avatar.
              </Typography>
              <FormControl fullWidth>
                <FormLabel sx={{ mb: 0.5, fontSize: '0.8125rem', fontWeight: 500 }}>
                  Type {ACCOUNT_DELETION_CONFIRMATION} to confirm
                </FormLabel>
                <MuiTextField
                  value={confirmationText}
                  onChange={(e) => setConfirmationText(e.target.value)}
                  placeholder={ACCOUNT_DELETION_CONFIRMATION}
                />
              </FormControl>
              {requiresPassword ? (
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: '0.8125rem', fontWeight: 500 }}>
                    Current Account Password
                  </FormLabel>
                  <MuiTextField
                    placeholder="Enter your password"
                    isPassword
                    autoComplete="current-password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                  />
                </FormControl>
              ) : null}
            </Stack>
          }
        />
      </CardContent>
    </Card>
  );
};

export default ProfileDangerZone;
