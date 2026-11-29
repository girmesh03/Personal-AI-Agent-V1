/**
 * @module components/profile/ProfileTelegramTab
 * @description Telegram Bot connector panel built onto shared `MuiIntegrationCard` with V0
 * setup requirements guidance, radio format selection cards, `/getMe` token test ping,
 * boolean toggle, and confirm disconnect (Protocols 27, 66, 71, 78).
 */

import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormLabel from '@mui/material/FormLabel';
import Grid from '@mui/material/Grid';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import SaveIcon from '@mui/icons-material/Save';
import SendIcon from '@mui/icons-material/Send';
import SignalCellularAltIcon from '@mui/icons-material/SignalCellularAlt';
import InfoCallout from '../reusable/InfoCallout.jsx';
import MuiButton from '../reusable/MuiButton.jsx';
import MuiIntegrationCard from '../reusable/MuiIntegrationCard.jsx';
import MuiTextField from '../reusable/MuiTextField.jsx';
import {
  useConnectTelegramMutation,
  useDisconnectTelegramMutation,
  useGetTelegramStatusQuery,
  useToggleTelegramMutation,
  useVerifyTelegramBotTokenMutation,
} from '../../redux/features/userSlice.js';
import { TELEGRAM_CONSTANTS, TELEGRAM_FORMATS } from '../../utils/constants.js';

/**
 * Telegram operational broadcast channels configuration tab.
 *
 * @component ProfileTelegramTab
 * @param {object} props
 * @param {Record<string, any>|null} props.user - Active user profile document.
 * @returns {JSX.Element} Telegram connector card.
 */
export const ProfileTelegramTab = ({ user }) => {
  const { data: statusRes } = useGetTelegramStatusQuery();
  const [verifyBotToken, { isLoading: isVerifying }] = useVerifyTelegramBotTokenMutation();
  const [connectTelegram, { isLoading: isConnecting }] = useConnectTelegramMutation();
  const [toggleTelegram, { isLoading: isToggling }] = useToggleTelegramMutation();
  const [disconnectTelegram, { isLoading: isDisconnecting }] = useDisconnectTelegramMutation();

  const tg = statusRes?.integration || user?.integrations?.telegram || {};
  const isConnected = Boolean(tg.connected);
  const isEnabled = tg.enabled !== false;

  const {
    register,
    control,
    handleSubmit,
    getValues,
    reset,
    formState: { errors },
  } = useForm({
    mode: 'onBlur',
    defaultValues: {
      botToken: '',
      managementChatId: tg.managementChatId || '',
      maintenanceChatId: tg.maintenanceChatId || '',
      generalChatId: tg.generalChatId || '',
      defaultFormat: tg.defaultFormat || TELEGRAM_FORMATS.TEXT,
    },
  });

  useEffect(() => {
    reset({
      botToken: '',
      managementChatId: tg.managementChatId || '',
      maintenanceChatId: tg.maintenanceChatId || '',
      generalChatId: tg.generalChatId || '',
      defaultFormat: tg.defaultFormat || TELEGRAM_FORMATS.TEXT,
    });
  }, [tg.managementChatId, tg.maintenanceChatId, tg.generalChatId, tg.defaultFormat, reset]);

  const handleTestPing = async () => {
    const token = getValues('botToken')?.trim();
    if (!token || !TELEGRAM_CONSTANTS.BOT_TOKEN_REGEX.test(token)) {
      toast.error('Please enter a valid Telegram Bot Token (e.g. 123456789:ABC...) before testing.');
      return;
    }

    try {
      const result = await verifyBotToken({ botToken: token }).unwrap();
      toast.success(
        result?.details?.botUsername
          ? `Telegram bot verified: @${result.details.botUsername}`
          : 'Telegram bot token verified.'
      );
    } catch (err) {
      toast.error(err?.data?.message || 'Telegram bot verification failed.');
    }
  };

  const handleSubmitConnect = async (values) => {
    const trimmedToken = values.botToken?.trim();
    if (!isConnected && !trimmedToken) {
      toast.error('Bot token is required for initial Telegram connection.');
      return;
    }

    try {
      const payload = {
        ...(trimmedToken ? { botToken: trimmedToken } : {}),
        managementChatId: values.managementChatId.trim(),
        maintenanceChatId: values.maintenanceChatId.trim(),
        generalChatId: values.generalChatId.trim(),
        defaultFormat: values.defaultFormat,
      };

      const result = await connectTelegram(payload).unwrap();
      reset({
        botToken: '',
        managementChatId: result.integration?.managementChatId || '',
        maintenanceChatId: result.integration?.maintenanceChatId || '',
        generalChatId: result.integration?.generalChatId || '',
        defaultFormat: result.integration?.defaultFormat || TELEGRAM_FORMATS.TEXT,
      });
      toast.success(result.message || 'Telegram operational channels connected.');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to save Telegram configuration.');
    }
  };

  const handleToggleEnabled = async (nextEnabled) => {
    try {
      const result = await toggleTelegram(nextEnabled).unwrap();
      toast.success(result.enabled ? 'Telegram integration enabled.' : 'Telegram integration paused.');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to update Telegram toggle.');
    }
  };

  const handleDisconnect = async () => {
    try {
      await disconnectTelegram().unwrap();
      reset({
        botToken: '',
        managementChatId: '',
        maintenanceChatId: '',
        generalChatId: '',
        defaultFormat: TELEGRAM_FORMATS.TEXT,
      });
      toast.success('Telegram integration disconnected.');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to disconnect Telegram.');
    }
  };

  return (
    <Box component="form" noValidate onSubmit={handleSubmit(handleSubmitConnect)}>
      <MuiIntegrationCard
        icon={<SendIcon fontSize="small" sx={{ fontSize: 22 }} />}
        title="Telegram Operational Broadcast Channels"
        subtitle="Connect your encrypted Telegram Bot to dispatch human-approved summaries and alerts"
        connected={isConnected}
        enabled={isEnabled}
        badgeLabel={tg.botUsername ? `@${tg.botUsername}` : null}
        onToggle={handleToggleEnabled}
        isToggling={isToggling}
        onDisconnect={handleDisconnect}
        isDisconnecting={isDisconnecting}
        disconnectTitle="Disconnect Telegram Bot"
        disconnectMessage="Disconnecting Telegram removes your encrypted bot token and saved channel IDs."
        actions={
          <Stack
            direction={{ xs: 'column-reverse', sm: 'row' }}
            spacing={1.5}
            sx={{ width: '100%', alignItems: 'center', justifyContent: 'space-between' }}
          >
            <MuiButton
              variant="outlined"
              color="inherit"
              disabled={isVerifying || isConnecting}
              onClick={handleTestPing}
              startIcon={
                isVerifying ? (
                  <CircularProgress size={14} color="inherit" />
                ) : (
                  <SignalCellularAltIcon fontSize="small" />
                )
              }
              sx={{ width: { xs: '100%', sm: 'auto' }, color: 'text.secondary' }}
            >
              {isVerifying ? 'Pinging Bot...' : 'Test Bot Token'}
            </MuiButton>

            <MuiButton
              type="submit"
              variant="contained"
              color="primary"
              disabled={isConnecting || isVerifying}
              startIcon={
                isConnecting ? (
                  <CircularProgress size={14} color="inherit" />
                ) : (
                  <SaveIcon fontSize="small" />
                )
              }
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              {isConnecting
                ? 'Connecting...'
                : isConnected
                  ? 'Update Telegram Settings'
                  : 'Connect Telegram'}
            </MuiButton>
          </Stack>
        }
      >
        <Grid container spacing={{ xs: 1.75, sm: 2.5 }}>
          <Grid size={12}>
            <FormControl fullWidth error={Boolean(errors.botToken)}>
              <FormLabel sx={{ mb: 0.5, fontSize: '0.8125rem', fontWeight: 500 }}>
                Telegram Bot API Token
              </FormLabel>
              <MuiTextField
                isPassword
                autoComplete="off"
                placeholder={
                  isConnected
                    ? '•••••••••••••••••••• (Leave blank to retain current token)'
                    : 'e.g. 7123456789:AAHk1_example_token_abcdef12345'
                }
                error={Boolean(errors.botToken)}
                helperText={
                  errors.botToken?.message || "Generated via Telegram's @BotFather. Encrypted with AES-256-GCM on the server."
                }
                {...register('botToken', {
                  validate: (value) => {
                    const trimmed = value?.trim();
                    if (!trimmed) {
                      return isConnected ? true : 'Telegram bot token is required.';
                    }
                    return (
                      TELEGRAM_CONSTANTS.BOT_TOKEN_REGEX.test(trimmed) ||
                      'Invalid Telegram bot token format.'
                    );
                  },
                })}
              />
            </FormControl>
          </Grid>

          {[
            {
              name: 'managementChatId',
              label: 'Management Channel ID',
              placeholder: 'e.g., -1001234567890',
              helper: 'Executive & area leadership channel',
            },
            {
              name: 'maintenanceChatId',
              label: 'Maintenance Channel ID',
              placeholder: 'e.g., -1002345678901',
              helper: 'Facilities & equipment dispatch',
            },
            {
              name: 'generalChatId',
              label: 'General Channel ID',
              placeholder: 'e.g., -1003456789012',
              helper: 'All-hands or branch operations chat',
            },
          ].map((fieldSpec) => (
            <Grid key={fieldSpec.name} size={{ xs: 12, sm: 4 }}>
              <FormControl fullWidth error={Boolean(errors[fieldSpec.name])}>
                <FormLabel sx={{ mb: 0.5, fontSize: '0.8125rem', fontWeight: 500 }}>
                  {fieldSpec.label}
                </FormLabel>
                <MuiTextField
                  placeholder={fieldSpec.placeholder}
                  error={Boolean(errors[fieldSpec.name])}
                  helperText={errors[fieldSpec.name]?.message || fieldSpec.helper}
                  {...register(fieldSpec.name, {
                    validate: (value) => {
                      const trimmed = value?.trim();
                      return (
                        !trimmed ||
                        TELEGRAM_CONSTANTS.CHANNEL_ID_REGEX.test(trimmed) ||
                        'Enter @handle, -100... supergroup ID, or 5-20 digits.'
                      );
                    },
                  })}
                />
              </FormControl>
            </Grid>
          ))}

          <Grid size={12}>
            <InfoCallout severity="info" title="Telegram Channel Setup Requirements:">
              <Box component="ul" sx={{ m: 0, pl: 2, '& li': { mb: 0.25 } }}>
                <li>
                  <strong>Administrator Rights:</strong> Add your bot to each channel as an Administrator
                  with Post Messages permission.
                </li>
                <li>
                  <strong>Channel Chat ID:</strong> Numeric supergroup IDs of 9+ digits automatically
                  normalize with the <code>-100</code> prefix, or enter a public handle (e.g.,{' '}
                  <code>@channel</code>). Leave blank to clear a channel.
                </li>
              </Box>
            </InfoCallout>
          </Grid>

          <Grid size={12}>
            <Typography variant="subtitle2" color="text.primary" sx={{ fontWeight: 600, mb: 0.5 }}>
              Default Broadcast Format
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
              Choose how approved summaries and reports are rendered when dispatched to Telegram channels.
            </Typography>

            <Controller
              name="defaultFormat"
              control={control}
              render={({ field }) => (
                <RadioGroup
                  {...field}
                  sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    gap: { xs: 1.25, sm: 2 },
                  }}
                >
                  {[
                    {
                      value: TELEGRAM_FORMATS.TEXT,
                      title: 'Plain Text Markdown',
                      desc: 'Clean Markdown text summaries with bold sections and fast mobile readability.',
                    },
                    {
                      value: TELEGRAM_FORMATS.IMAGE,
                      title: 'High-Resolution Image Card',
                      desc: 'Visual branded graphic card preserving typography and status badges cleanly.',
                    },
                  ].map((opt) => (
                    <Card
                      key={opt.value}
                      variant="outlined"
                      onClick={() => field.onChange(opt.value)}
                      sx={{
                        p: 1.5,
                        flex: 1,
                        cursor: 'pointer',
                        borderColor: field.value === opt.value ? 'primary.main' : 'divider',
                        bgcolor: field.value === opt.value ? 'action.selected' : undefined,
                      }}
                    >
                      <CardContent>
                        <FormControlLabel
                          value={opt.value}
                          control={<Radio size="small" />}
                          label={
                            <Box>
                              <Typography variant="body2" color="text.primary" sx={{ fontWeight: 600 }}>
                                {opt.title}
                              </Typography>
                              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                                {opt.desc}
                              </Typography>
                            </Box>
                          }
                          sx={{ m: 0, width: '100%', alignItems: 'flex-start' }}
                        />
                      </CardContent>
                    </Card>
                  ))}
                </RadioGroup>
              )}
            />
          </Grid>
        </Grid>
      </MuiIntegrationCard>
    </Box>
  );
};

export default ProfileTelegramTab;
