/**
 * @module components/profile/ProfileAgentConfigTab
 * @description Unified AI Agent & BYOK Credentials configuration panel matching V0 card layout and
 * visual clarity while enforcing multi-provider grouping, dynamic temperature/thinking bounds,
 * optimistic rollback, and consolidated BYOK key updates (Protocols 28, 63, 69, 70, 72, 76, 78).
 */

import { memo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormLabel from '@mui/material/FormLabel';
import Grid from '@mui/material/Grid';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Slider from '@mui/material/Slider';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import BoltIcon from '@mui/icons-material/Bolt';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import MicOutlinedIcon from '@mui/icons-material/MicOutlined';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PsychologyIcon from '@mui/icons-material/Psychology';
import SaveIcon from '@mui/icons-material/Save';
import ScienceIcon from '@mui/icons-material/Science';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import TranslateIcon from '@mui/icons-material/Translate';
import TuneIcon from '@mui/icons-material/Tune';
import VolumeUpOutlinedIcon from '@mui/icons-material/VolumeUpOutlined';
import InfoCallout from '../reusable/InfoCallout.jsx';
import MuiButton from '../reusable/MuiButton.jsx';
import MuiStatusChip from '../reusable/MuiStatusChip.jsx';
import MuiTextField from '../reusable/MuiTextField.jsx';
import { useUpdateAgentConfigMutation } from '../../redux/features/userSlice.js';
import {
  AI_MODEL_CONFIG,
  AI_MODELS,
  AI_PROVIDER_CONFIG,
  AI_PROVIDERS,
  CHAT_CONSTANTS,
  MODEL_PROVIDER_MAP,
  STT_ENGINES,
  SUPPORTED_AI_PROVIDERS,
  SUPPORTED_STT_ENGINES,
  TTS_CONSTANTS,
  TTS_FALLBACK_VOICES,
} from '../../utils/constants.js';

const MODEL_META = Object.freeze({
  [AI_MODELS[AI_PROVIDERS.GOOGLE].DEFAULT]: {
    badge: 'Default · Fast',
    description: 'Ultra-low latency for daily checklists, fast summarization, and responsive workflows.',
    icon: BoltIcon,
    iconColor: 'warning.main',
  },
  [AI_MODELS[AI_PROVIDERS.GOOGLE].PRO]: {
    badge: 'Pro · Deep Reasoning',
    description: 'High-capability reasoning model for complex analysis, synthesis, and multi-source briefs.',
    icon: PsychologyIcon,
    iconColor: 'primary.main',
  },
  [AI_MODELS[AI_PROVIDERS.GOOGLE].FALLBACK]: {
    badge: 'Alternative · Preview',
    description: 'Preview foundation model supporting multimodal tool calls and quota failover.',
    icon: ScienceIcon,
    iconColor: 'info.main',
  },
  [AI_MODELS[AI_PROVIDERS.ADDIS].DEFAULT]: {
    badge: 'Regional · Amharic Native',
    description: 'Native Amharic Fidel foundation model tuned for Ethiopian institutional terminology.',
    icon: TranslateIcon,
    iconColor: 'success.main',
  },
});

const BUDGET_PRESETS = Object.freeze([
  { label: 'Off', val: 0 },
  { label: 'Balanced (2K)', val: 2048 },
  { label: 'Deep (8K)', val: 8192 },
  { label: 'Max (24K)', val: 24576 },
]);

const THINKING_MARKS = Object.freeze([
  { value: 0, label: '0' },
  { value: 2048, label: '2K' },
  { value: 8192, label: '8K' },
  { value: 16384, label: '16K' },
  { value: 24576, label: '24K' },
]);

const LANGUAGE_OPTIONS = Object.freeze([
  {
    id: 'auto',
    title: 'Auto (Contextual)',
    subtitle: 'Adaptive bilingual detection',
    description: 'Detects and responds naturally in Amharic or English based on your prompt context.',
  },
  {
    id: 'am',
    title: 'Amharic Primary (አማርኛ)',
    subtitle: 'Strict Amharic response preference',
    description: 'Prioritizes Fidel script and formal Ethiopian Amharic terminology across replies.',
  },
  {
    id: 'en',
    title: 'English Primary',
    subtitle: 'Global English communication',
    description: 'Uses standard concise English across conversational responses and structured exports.',
  },
]);

const STT_META = Object.freeze({
  [STT_ENGINES.ADDIS_AI]: {
    name: 'Addis AI',
    badge: 'Recommended · Native Amharic',
    badgeColor: 'primary',
    description: 'Specialized speech recognition tuned for native conversational and technical Amharic.',
  },
  [STT_ENGINES.GEMINI_FLASH]: {
    name: 'Gemini 3.8 Flash',
    badge: 'Multimodal Audio',
    badgeColor: 'secondary',
    description: 'Multimodal audio understanding preserving acoustic nuance across long recordings.',
  },
  [STT_ENGINES.GEMINI_FLASH_LITE]: {
    name: 'Gemini 3.1 Flash Lite',
    badge: 'Low Latency',
    badgeColor: 'info',
    description: 'Fast cloud transcription optimized for quick voice memos and commands.',
  },
});

const getSelectableCardSx = (selected) => ({
  p: 1.75,
  height: '100%',
  cursor: 'pointer',
  borderColor: selected ? 'primary.main' : 'divider',
  bgcolor: selected ? (theme) => alpha(theme.palette.primary.main, 0.06) : undefined,
  transition: 'border-color 0.15s ease, background-color 0.15s ease',
  '&:hover': {
    borderColor: selected ? 'primary.main' : 'text.secondary',
    bgcolor: selected
      ? (theme) => alpha(theme.palette.primary.main, 0.08)
      : 'action.hover',
  },
  '&:focus-visible': {
    outline: '2px solid',
    outlineColor: 'primary.main',
    outlineOffset: 2,
  },
});

const handleCardKeyDown = (event, onActivate) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    onActivate();
  }
};

/**
 * Uncontrolled operational persona field maintaining 0ms typing latency (Protocol 13).
 *
 * @component PersonaInputField
 */
const PersonaInputField = memo(({ personaRef, initialPersona, resetKey }) => {
  const countRef = useRef(null);

  const handleChange = (event) => {
    if (countRef.current) {
      countRef.current.textContent = `${event.target.value.length}`;
    }
  };

  return (
    <Box key={resetKey}>
      <MuiTextField
        ref={personaRef}
        multiline
        rows={4}
        defaultValue={initialPersona}
        onChange={handleChange}
        placeholder="Enter custom agent instructions or operational persona..."
        helperText={
          <Box component="span">
            <Box component="span" ref={countRef}>
              {(initialPersona || '').length}
            </Box>
            {` / ${CHAT_CONSTANTS.PERSONA_MAX_LENGTH.toLocaleString()} characters · Defines how your Personal AI Agent reasons and responds.`}
          </Box>
        }
        slotProps={{ htmlInput: { maxLength: CHAT_CONSTANTS.PERSONA_MAX_LENGTH } }}
      />
    </Box>
  );
});

PersonaInputField.displayName = 'PersonaInputField';

/**
 * Encrypted BYOK API key management section consolidated under `PATCH /users/agent-config` (Protocol 70).
 *
 * @component ApiCredentialsSection
 */
const ApiCredentialsSection = memo(({ apiKeys, onSaveKeys, onClearKey, isSaving }) => {
  const geminiRef = useRef(null);
  const addisRef = useRef(null);

  const handleSaveApiKeys = async () => {
    const geminiApiKey = geminiRef.current?.value?.trim();
    const addisApiKey = addisRef.current?.value?.trim();
    if (!geminiApiKey && !addisApiKey) {
      toast.info('Enter a provider API key before saving.');
      return;
    }

    const ok = await onSaveKeys({
      ...(geminiApiKey ? { geminiApiKey } : {}),
      ...(addisApiKey ? { addisApiKey } : {}),
    });

    if (ok) {
      if (geminiRef.current) geminiRef.current.value = '';
      if (addisRef.current) addisRef.current.value = '';
    }
  };

  return (
    <Box sx={{ pt: 1 }}>
      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'flex-start', mb: 0.5 }}>
        <KeyOutlinedIcon fontSize="small" color="primary" sx={{ pt: 0.125, flexShrink: 0 }} />
        <Typography variant="subtitle2" color="text.primary" sx={{ fontWeight: 600 }}>
          Bring Your Own Key (BYOK) Provider Credentials
        </Typography>
      </Stack>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
        Keys are envelope-encrypted with AES-256-GCM at rest inside your profile and used exclusively for your workspace.
      </Typography>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Stack
            direction="row"
            sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.75 }}
          >
            <Typography variant="caption" color="text.primary" sx={{ fontWeight: 600 }}>
              Google Gemini API Key
            </Typography>
            <MuiStatusChip
              status={apiKeys?.hasGeminiKey ? 'connected' : 'disconnected'}
              label={apiKeys?.hasGeminiKey ? 'Configured' : 'Not Set'}
            />
          </Stack>
          <MuiTextField
            ref={geminiRef}
            isPassword
            autoComplete="off"
            placeholder={apiKeys?.hasGeminiKey ? '•••••••••••••••••••• (Enter new key to rotate)' : 'AIzaSy...'}
            helperText={
              <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap' }}>
                <span>Get your free key at</span>
                <Link
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.25 }}
                >
                  Google AI Studio <OpenInNewIcon sx={{ fontSize: 12 }} />
                </Link>
              </Box>
            }
          />
          {apiKeys?.hasGeminiKey ? (
            <Box sx={{ mt: 0.5 }}>
              <MuiButton
                variant="text"
                color="error"
                disabled={isSaving}
                onClick={() => onClearKey('geminiApiKey')}
              >
                Remove Saved Gemini Key
              </MuiButton>
            </Box>
          ) : null}
        </Grid>

        <Grid size={{ xs: 12, sm: 6 }}>
          <Stack
            direction="row"
            sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.75 }}
          >
            <Typography variant="caption" color="text.primary" sx={{ fontWeight: 600 }}>
              Addis AI API Key
            </Typography>
            <MuiStatusChip
              status={apiKeys?.hasAddisKey ? 'connected' : 'disconnected'}
              label={apiKeys?.hasAddisKey ? 'Configured' : 'Not Set'}
            />
          </Stack>
          <MuiTextField
            ref={addisRef}
            isPassword
            autoComplete="off"
            placeholder={apiKeys?.hasAddisKey ? '•••••••••••••••••••• (Enter new key to rotate)' : 'addis_live_...'}
            helperText={
              <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap' }}>
                <span>Required for Addis 1 &amp; Addis Voices at</span>
                <Link
                  href="https://addisassistant.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.25 }}
                >
                  Addis AI Portal <OpenInNewIcon sx={{ fontSize: 12 }} />
                </Link>
              </Box>
            }
          />
          {apiKeys?.hasAddisKey ? (
            <Box sx={{ mt: 0.5 }}>
              <MuiButton
                variant="text"
                color="error"
                disabled={isSaving}
                onClick={() => onClearKey('addisApiKey')}
              >
                Remove Saved Addis Key
              </MuiButton>
            </Box>
          ) : null}
        </Grid>

        <Grid size={12}>
          <Stack direction="row" sx={{ justifyContent: 'flex-start' }}>
            <MuiButton
              type="button"
              variant="outlined"
              disabled={isSaving}
              onClick={handleSaveApiKeys}
              startIcon={
                isSaving ? <CircularProgress size={14} color="inherit" /> : <SaveIcon fontSize="small" />
              }
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              {isSaving ? 'Saving Keys...' : 'Save API Credentials'}
            </MuiButton>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
});

ApiCredentialsSection.displayName = 'ApiCredentialsSection';

/**
 * Keyed inner editor syncing initial preferences cleanly without `useEffect` cascading setState.
 *
 * @component AgentConfigEditorForm
 */
const AgentConfigEditorForm = ({ user }) => {
  const personaRef = useRef(null);
  const [updateAgentConfig, { isLoading: isUpdating }] = useUpdateAgentConfigMutation();

  const agentCfg = user?.settings?.agentConfig;
  const ttsCfg = user?.settings?.tts;
  const apiKeys = user?.settings?.apiKeys;

  const initialModel = agentCfg?.defaultModel || CHAT_CONSTANTS.DEFAULT_MODEL;
  const initialProvider =
    agentCfg?.defaultProvider || MODEL_PROVIDER_MAP[initialModel] || CHAT_CONSTANTS.DEFAULT_PROVIDER;

  const [defaultProvider, setDefaultProvider] = useState(initialProvider);
  const [defaultModel, setDefaultModel] = useState(initialModel);
  const [defaultTemperature, setDefaultTemperature] = useState(
    agentCfg?.defaultTemperature ?? CHAT_CONSTANTS.DEFAULT_TEMPERATURE
  );
  const [thinkingBudget, setThinkingBudget] = useState(
    agentCfg?.defaultThinkingBudget ?? CHAT_CONSTANTS.DEFAULT_THINKING_BUDGET
  );
  const [defaultLanguage, setDefaultLanguage] = useState(
    agentCfg?.defaultLanguage || CHAT_CONSTANTS.DEFAULT_LANGUAGE
  );
  const [sttEngine, setSttEngine] = useState(
    user?.settings?.sttEngine || CHAT_CONSTANTS.DEFAULT_STT_ENGINE
  );
  const [amharicVoice, setAmharicVoice] = useState(
    ttsCfg?.amharicVoice || TTS_CONSTANTS.DEFAULT_AMHARIC_VOICE
  );
  const [englishVoice, setEnglishVoice] = useState(
    ttsCfg?.englishVoice || TTS_CONSTANTS.DEFAULT_ENGLISH_VOICE
  );
  const [ttsSpeed, setTtsSpeed] = useState(ttsCfg?.speed ?? TTS_CONSTANTS.DEFAULT_SPEED);
  const [autoPlayTts, setAutoPlayTts] = useState(Boolean(ttsCfg?.autoPlay));
  const [personaResetCount, setPersonaResetCount] = useState(0);

  const providerConfig = AI_PROVIDER_CONFIG[defaultProvider] || AI_PROVIDER_CONFIG[AI_PROVIDERS.GOOGLE];
  const supportsThinking = Boolean(providerConfig.capabilities?.thinking);
  const tempBounds = providerConfig.temperature;

  const handleSelectModel = (modelId) => {
    const provider = MODEL_PROVIDER_MAP[modelId] || CHAT_CONSTANTS.DEFAULT_PROVIDER;
    const providerSpec = AI_PROVIDER_CONFIG[provider];
    const modelSpec = AI_MODEL_CONFIG[modelId];
    setDefaultProvider(provider);
    setDefaultModel(modelId);
    setDefaultTemperature((prev) =>
      Math.min(providerSpec.temperature.max, Math.max(providerSpec.temperature.min, prev))
    );
    setThinkingBudget(providerSpec.capabilities.thinking ? modelSpec?.thinkingBudget?.default ?? 0 : 0);
  };

  const handleTemperatureChange = (_event, val) => {
    if (typeof val === 'number') setDefaultTemperature(val);
  };

  const handleThinkingBudgetChange = (_event, val) => {
    if (typeof val === 'number' && supportsThinking) setThinkingBudget(val);
  };

  const handleSelectLanguage = (id) => setDefaultLanguage(id);
  const handleSelectSttEngine = (id) => setSttEngine(id);

  const handleTtsFieldChange = (field, value) => {
    if (field === 'amharicVoice') setAmharicVoice(value);
    else if (field === 'englishVoice') setEnglishVoice(value);
    else if (field === 'speed' && typeof value === 'number') setTtsSpeed(value);
    else if (field === 'autoPlay') setAutoPlayTts(Boolean(value));
  };

  const handleSaveAgentConfig = async (event) => {
    event.preventDefault();
    const snapshot = {
      defaultProvider,
      defaultModel,
      defaultTemperature,
      thinkingBudget,
      defaultLanguage,
      sttEngine,
      amharicVoice,
      englishVoice,
      ttsSpeed,
      autoPlayTts,
    };

    try {
      const rawPersona = personaRef.current?.value?.trim() || '';
      const personaWasReset = !rawPersona;
      const personaText = personaWasReset ? CHAT_CONSTANTS.DEFAULT_PERSONA : rawPersona;
      const result = await updateAgentConfig({
        persona: personaText,
        defaultProvider,
        defaultModel,
        defaultTemperature,
        defaultThinkingBudget: supportsThinking ? thinkingBudget : 0,
        defaultLanguage,
        sttEngine,
        tts: { amharicVoice, englishVoice, speed: ttsSpeed, autoPlay: autoPlayTts },
      }).unwrap();
      if (personaWasReset) {
        setPersonaResetCount((c) => c + 1);
        toast.info('Blank persona reset to default operational persona and saved.');
      } else {
        toast.success(result.message || 'AI Agent configurations saved successfully.');
      }
    } catch (err) {
      setDefaultProvider(snapshot.defaultProvider);
      setDefaultModel(snapshot.defaultModel);
      setDefaultTemperature(snapshot.defaultTemperature);
      setThinkingBudget(snapshot.thinkingBudget);
      setDefaultLanguage(snapshot.defaultLanguage);
      setSttEngine(snapshot.sttEngine);
      setAmharicVoice(snapshot.amharicVoice);
      setEnglishVoice(snapshot.englishVoice);
      setTtsSpeed(snapshot.ttsSpeed);
      setAutoPlayTts(snapshot.autoPlayTts);
      toast.error(err?.data?.message || 'Failed to update agent configuration.');
    }
  };

  const handleSaveApiKeys = async (keysPayload) => {
    try {
      const result = await updateAgentConfig({ apiKeys: keysPayload }).unwrap();
      toast.success(result.message || 'API credentials saved.');
      return true;
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to save API credentials.');
      return false;
    }
  };

  const handleClearApiKey = async (keyName) => {
    try {
      await updateAgentConfig({ apiKeys: { [keyName]: null } }).unwrap();
      toast.success('Saved API credential removed.');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to clear API credential.');
    }
  };

  return (
    <Card variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
      <CardContent>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', mb: 0.5 }}>
          <SmartToyOutlinedIcon color="primary" fontSize="small" sx={{ pt: 0.125, flexShrink: 0 }} />
          <Typography
            variant="h6"
            color="text.primary"
            sx={{ fontSize: { xs: '0.95rem', sm: '1.05rem' }, fontWeight: 600 }}
          >
            AI Agent &amp; Inference Governance
          </Typography>
        </Stack>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ fontSize: { xs: '0.8rem', sm: '0.875rem' }, mb: { xs: 2, sm: 2.5 } }}
        >
          Configure default foundation model, sampling temperature, deliberation token budget, speech preferences, and personal BYOK keys.
        </Typography>

        <Box component="form" noValidate onSubmit={handleSaveAgentConfig}>
          <Stack spacing={{ xs: 2.5, sm: 3 }}>
            <Box>
              <Typography variant="subtitle2" color="text.primary" sx={{ fontWeight: 600, mb: 0.75 }}>
                Autonomous Agent Persona &amp; Behavioral Guidelines
              </Typography>
              <PersonaInputField
                personaRef={personaRef}
                initialPersona={agentCfg?.persona || CHAT_CONSTANTS.DEFAULT_PERSONA}
                resetKey={`${agentCfg?.persona || 'default'}-${personaResetCount}`}
              />
            </Box>

            <Box>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'flex-start', mb: 0.5 }}>
                <PsychologyIcon fontSize="small" color="primary" sx={{ pt: 0.125, flexShrink: 0 }} />
                <Typography variant="subtitle2" color="text.primary" sx={{ fontWeight: 600 }}>
                  Default Foundation Provider &amp; Model
                </Typography>
              </Stack>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                Select the default model used for new interactive chats and tool workflows. Capabilities update automatically per provider.
              </Typography>

              <Stack spacing={2.25}>
                {SUPPORTED_AI_PROVIDERS.map((providerId) => {
                  const providerSpec = AI_PROVIDER_CONFIG[providerId];
                  const hasKey = Boolean(apiKeys?.[providerSpec.byokFlag]);
                  const modelList = AI_MODELS[providerId]?.MODELS || [];

                  return (
                    <Box key={providerId}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1 }}>
                        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                          {providerSpec.label}
                        </Typography>
                        <MuiStatusChip
                          status={hasKey ? 'connected' : 'disconnected'}
                          label={hasKey ? 'Key Configured' : 'Key Missing'}
                        />
                      </Stack>

                      <Grid container spacing={1.5}>
                        {modelList.map((modelId) => {
                          const modelSpec = AI_MODEL_CONFIG[modelId];
                          const meta = MODEL_META[modelId] || {};
                          const Icon = meta.icon || SmartToyOutlinedIcon;
                          const isSelected = defaultModel === modelId;

                          return (
                            <Grid key={modelId} size={{ xs: 12, sm: 4 }}>
                              <Card
                                variant="outlined"
                                role="button"
                                tabIndex={0}
                                aria-pressed={isSelected}
                                onClick={() => handleSelectModel(modelId)}
                                onKeyDown={(e) => handleCardKeyDown(e, () => handleSelectModel(modelId))}
                                sx={getSelectableCardSx(isSelected)}
                              >
                                <CardContent
                                  sx={{
                                    height: '100%',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between',
                                    gap: 1.25,
                                  }}
                                >
                                  <Box>
                                    <Stack
                                      direction="row"
                                      spacing={1}
                                      sx={{ alignItems: 'flex-start', justifyContent: 'space-between', mb: 0.75 }}
                                    >
                                      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'flex-start', minWidth: 0 }}>
                                        <Icon fontSize="small" sx={{ color: meta.iconColor || 'primary.main', flexShrink: 0, pt: 0.125 }} />
                                        <Typography
                                          variant="body2"
                                          color="text.primary"
                                          noWrap
                                          sx={{ fontWeight: 600 }}
                                        >
                                          {modelSpec?.label || modelId}
                                        </Typography>
                                      </Stack>
                                      {isSelected ? (
                                        <CheckCircleIcon color="primary" fontSize="small" sx={{ flexShrink: 0 }} />
                                      ) : null}
                                    </Stack>

                                    <Typography
                                      variant="caption"
                                      color="text.secondary"
                                      sx={{ display: 'block', lineHeight: 1.45 }}
                                    >
                                      {meta.description}
                                    </Typography>
                                  </Box>

                                  <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
                                    <Chip
                                      size="small"
                                      color={isSelected ? 'primary' : undefined}
                                      variant={isSelected ? 'filled' : 'outlined'}
                                      label={meta.badge || modelSpec?.tier || 'Standard'}
                                      sx={{ height: 'auto', minHeight: 22, maxHeight: 'none' }}
                                    />
                                  </Stack>
                                </CardContent>
                              </Card>
                            </Grid>
                          );
                        })}
                      </Grid>
                    </Box>
                  );
                })}
              </Stack>
            </Box>

            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 5 }}>
                <Card
                  variant="outlined"
                  sx={{
                    p: { xs: 1.75, sm: 2.25 },
                    height: '100%',
                    bgcolor: (theme) => alpha(theme.palette.text.primary, 0.02),
                  }}
                >
                  <CardContent>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', mb: 0.75 }}>
                      <TuneIcon color="primary" fontSize="small" sx={{ pt: 0.125, flexShrink: 0 }} />
                      <Typography variant="subtitle2" color="text.primary" sx={{ fontWeight: 600 }}>
                        Sampling Temperature ({defaultTemperature.toFixed(1)})
                      </Typography>
                    </Stack>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                      {providerConfig.label} supports {tempBounds.min.toFixed(1)} (deterministic) to{' '}
                      {tempBounds.max.toFixed(1)} (creative).
                    </Typography>
                    <Box sx={{ px: 1 }}>
                      <Slider
                        size="small"
                        value={defaultTemperature}
                        min={tempBounds.min}
                        max={tempBounds.max}
                        step={tempBounds.step}
                        valueLabelDisplay="auto"
                        aria-label="Sampling temperature"
                        onChange={handleTemperatureChange}
                      />
                    </Box>
                  </CardContent>
                </Card>
              </Grid>

              <Grid size={{ xs: 12, md: 7 }}>
                <Card
                  variant="outlined"
                  sx={{
                    p: { xs: 1.75, sm: 2.25 },
                    height: '100%',
                    bgcolor: (theme) => alpha(theme.palette.text.primary, 0.02),
                  }}
                >
                  <CardContent>
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      spacing={1.25}
                      sx={{
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        mb: 1.25,
                      }}
                    >
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                        <PsychologyIcon
                          fontSize="small"
                          color={supportsThinking ? 'primary' : 'disabled'}
                          sx={{ pt: 0.125, flexShrink: 0 }}
                        />
                        <Box>
                          <Typography variant="subtitle2" color="text.primary" sx={{ fontWeight: 600 }}>
                            Reasoning Token Budget ({supportsThinking ? thinkingBudget.toLocaleString() : 0})
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                            Allocates deliberation tokens before streaming begins
                          </Typography>
                        </Box>
                      </Stack>

                      {supportsThinking ? (
                        <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
                          {BUDGET_PRESETS.map((preset) => {
                            const selected = thinkingBudget === preset.val;
                            return (
                              <Chip
                                key={preset.val}
                                size="small"
                                label={preset.label}
                                color={selected ? 'primary' : undefined}
                                variant={selected ? 'filled' : 'outlined'}
                                onClick={() => setThinkingBudget(preset.val)}
                                sx={{ height: 'auto', minHeight: 22, maxHeight: 'none' }}
                              />
                            );
                          })}
                        </Stack>
                      ) : null}
                    </Stack>

                    {!supportsThinking ? (
                      <InfoCallout severity="info">
                        {providerConfig.label} generates responses directly without a thinking budget (coerced to 0).
                      </InfoCallout>
                    ) : (
                      <>
                        <Box sx={{ px: 1.5 }}>
                          <Slider
                            size="small"
                            value={thinkingBudget}
                            min={providerConfig.thinkingBudget.min}
                            max={providerConfig.thinkingBudget.max}
                            step={providerConfig.thinkingBudget.step}
                            marks={THINKING_MARKS}
                            valueLabelDisplay="auto"
                            aria-label="Thinking token budget"
                            onChange={handleThinkingBudgetChange}
                          />
                        </Box>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{
                            display: 'block',
                            mt: 1,
                            p: 1,
                            borderRadius: 1,
                            bgcolor: 'action.hover',
                          }}
                        >
                          {thinkingBudget === 0
                            ? 'Instant Mode: Zero thinking tokens allocated for lowest-latency replies.'
                            : thinkingBudget <= 2048
                              ? 'Balanced Deliberation: Fast responses with light step-by-step reasoning.'
                              : thinkingBudget <= 8192
                                ? 'Deep Deliberation: Multi-step reasoning for analytical cross-referencing.'
                                : 'Maximum Deliberation: Extended reasoning budget for complex synthesis.'}
                        </Typography>
                      </>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            </Grid>

            <Box>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'flex-start', mb: 0.5 }}>
                <TranslateIcon fontSize="small" color="primary" sx={{ pt: 0.125, flexShrink: 0 }} />
                <Typography variant="subtitle2" color="text.primary" sx={{ fontWeight: 600 }}>
                  Default Interaction Language
                </Typography>
              </Stack>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                Select language preference applied across conversational replies and structured summaries.
              </Typography>

              <Grid container spacing={1.5}>
                {LANGUAGE_OPTIONS.map((lang) => {
                  const isSelected = defaultLanguage === lang.id;
                  return (
                    <Grid key={lang.id} size={{ xs: 12, sm: 4 }}>
                      <Card
                        variant="outlined"
                        role="button"
                        tabIndex={0}
                        aria-pressed={isSelected}
                        onClick={() => handleSelectLanguage(lang.id)}
                        onKeyDown={(e) => handleCardKeyDown(e, () => handleSelectLanguage(lang.id))}
                        sx={getSelectableCardSx(isSelected)}
                      >
                        <CardContent>
                          <Stack
                            direction="row"
                            sx={{ alignItems: 'flex-start', justifyContent: 'space-between', mb: 0.5 }}
                          >
                            <Typography variant="body2" color="text.primary" sx={{ fontWeight: 600 }}>
                              {lang.title}
                            </Typography>
                            {isSelected ? <CheckCircleIcon color="primary" fontSize="small" sx={{ flexShrink: 0 }} /> : null}
                          </Stack>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: 'block', fontWeight: 500, mb: 0.5 }}
                          >
                            {lang.subtitle}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                            {lang.description}
                          </Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                  );
                })}
              </Grid>
            </Box>

            <Box>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'flex-start', mb: 0.5 }}>
                <MicOutlinedIcon fontSize="small" color="primary" sx={{ pt: 0.125, flexShrink: 0 }} />
                <Typography variant="subtitle2" color="text.primary" sx={{ fontWeight: 600 }}>
                  Speech-to-Text (STT) Voice Transcriber
                </Typography>
              </Stack>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                Engine utilized when transcribing recorded voice messages and audio files.
              </Typography>

              <Grid container spacing={1.5}>
                {SUPPORTED_STT_ENGINES.map((engineId) => {
                  const meta = STT_META[engineId] || { name: engineId, description: '' };
                  const isSelected = sttEngine === engineId;
                  return (
                    <Grid key={engineId} size={{ xs: 12, sm: 4 }}>
                      <Card
                        variant="outlined"
                        role="button"
                        tabIndex={0}
                        aria-pressed={isSelected}
                        onClick={() => handleSelectSttEngine(engineId)}
                        onKeyDown={(e) => handleCardKeyDown(e, () => handleSelectSttEngine(engineId))}
                        sx={getSelectableCardSx(isSelected)}
                      >
                        <CardContent>
                          <Stack
                            direction="row"
                            sx={{ alignItems: 'flex-start', justifyContent: 'space-between', mb: 0.5 }}
                          >
                            <Typography variant="body2" color="text.primary" sx={{ fontWeight: 600 }}>
                              {meta.name}
                            </Typography>
                            {isSelected ? <CheckCircleIcon color="primary" fontSize="small" sx={{ flexShrink: 0 }} /> : null}
                          </Stack>
                          {meta.badge ? (
                            <Box sx={{ mb: 0.75 }}>
                              <Chip
                                size="small"
                                label={meta.badge}
                                color={meta.badgeColor || 'primary'}
                                variant={isSelected ? 'filled' : 'outlined'}
                                sx={{ height: 'auto', minHeight: 22, maxHeight: 'none' }}
                              />
                            </Box>
                          ) : null}
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                            {meta.description}
                          </Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                  );
                })}
              </Grid>
            </Box>

            <Box sx={{ pt: 1.5, borderTop: 1, borderColor: 'divider' }}>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'flex-start', mb: 0.5 }}>
                <VolumeUpOutlinedIcon fontSize="small" color="primary" sx={{ pt: 0.125, flexShrink: 0 }} />
                <Typography variant="subtitle2" color="text.primary" sx={{ fontWeight: 600 }}>
                  Read Out Loud (Text-to-Speech) Preferences · Addis AI
                </Typography>
              </Stack>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                Choose preferred Amharic and English preset voices, narration speed, and automatic response playback.
              </Typography>

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth size="small">
                    <FormLabel sx={{ mb: 0.5, fontSize: '0.8125rem', fontWeight: 500 }}>
                      Preferred Amharic Voice
                    </FormLabel>
                    <Select
                      size="small"
                      value={amharicVoice}
                      onChange={(e) => handleTtsFieldChange('amharicVoice', e.target.value)}
                    >
                      {TTS_FALLBACK_VOICES.amharic.map((voice) => (
                        <MenuItem key={voice.id} value={voice.id}>
                          {voice.label}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth size="small">
                    <FormLabel sx={{ mb: 0.5, fontSize: '0.8125rem', fontWeight: 500 }}>
                      Preferred English Voice
                    </FormLabel>
                    <Select
                      size="small"
                      value={englishVoice}
                      onChange={(e) => handleTtsFieldChange('englishVoice', e.target.value)}
                    >
                      {TTS_FALLBACK_VOICES.english.map((voice) => (
                        <MenuItem key={voice.id} value={voice.id}>
                          {voice.label}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Box sx={{ px: 0.5 }}>
                    <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="caption" color="text.primary" sx={{ fontWeight: 600 }}>
                        Narration Speed
                      </Typography>
                      <Typography variant="caption" color="primary" sx={{ fontWeight: 600 }}>
                        {ttsSpeed.toFixed(2)}x
                      </Typography>
                    </Stack>
                    <Slider
                      size="small"
                      value={ttsSpeed}
                      min={TTS_CONSTANTS.MIN_SPEED}
                      max={TTS_CONSTANTS.MAX_SPEED}
                      step={0.05}
                      valueLabelDisplay="auto"
                      valueLabelFormat={(val) => `${val}x`}
                      aria-label="TTS narration speed"
                      onChange={(_e, val) => handleTtsFieldChange('speed', val)}
                    />
                  </Box>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }} sx={{ display: 'flex', alignItems: 'center' }}>
                  <FormControlLabel
                    control={
                      <Switch
                        size="small"
                        color="primary"
                        checked={autoPlayTts}
                        onChange={(e) => handleTtsFieldChange('autoPlay', e.target.checked)}
                      />
                    }
                    label={
                      <Typography variant="body2" color="text.primary">
                        Auto-read out loud new agent responses
                      </Typography>
                    }
                  />
                </Grid>
              </Grid>
            </Box>

            <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
              <MuiButton
                type="submit"
                variant="contained"
                color="primary"
                disabled={isUpdating}
                startIcon={
                  isUpdating ? (
                    <CircularProgress size={14} color="inherit" />
                  ) : (
                    <SaveIcon fontSize="small" />
                  )
                }
                sx={{ width: { xs: '100%', sm: 'auto' } }}
              >
                {isUpdating ? 'Saving Configuration...' : 'Save Agent Configuration'}
              </MuiButton>
            </Stack>

            <Divider />

            <ApiCredentialsSection
              apiKeys={apiKeys}
              onSaveKeys={handleSaveApiKeys}
              onClearKey={handleClearApiKey}
              isSaving={isUpdating}
            />
          </Stack>
        </Box>
      </CardContent>
    </Card>
  );
};

/**
 * Unified AI agent provider, model, sampling, speech, and BYOK credential settings panel.
 *
 * @component ProfileAgentConfigTab
 * @param {object} props
 * @param {Record<string, any>|null} props.user - Active user profile document.
 * @returns {JSX.Element} Keyed agent configuration form.
 */
export const ProfileAgentConfigTab = ({ user }) => {
  const configSyncKey = JSON.stringify({
    agentConfig: user?.settings?.agentConfig,
    tts: user?.settings?.tts,
    sttEngine: user?.settings?.sttEngine,
  });

  return <AgentConfigEditorForm key={configSyncKey} user={user} />;
};

export default ProfileAgentConfigTab;
