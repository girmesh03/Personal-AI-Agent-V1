/**
 * @module components/profile/ProfileDirectivesTab
 * @description User Behavioral Directives & Report Templates tab matching V0 UI ergonomics
 * (Negative Vocabulary chips, Phrase Mappings table, inline-editable `userInstructions` with stable IDs,
 * clear input adornments, and zero-lag template editors) while strictly enforcing Protocol 37 & 65
 * (`userInstructions` canonical key and universal user terminology).
 */

import { useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import BlockIcon from '@mui/icons-material/Block';
import CheckIcon from '@mui/icons-material/Check';
import ClearIcon from '@mui/icons-material/Clear';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import RuleIcon from '@mui/icons-material/Rule';
import SaveIcon from '@mui/icons-material/Save';
import SpellcheckIcon from '@mui/icons-material/Spellcheck';
import MuiButton from '../reusable/MuiButton.jsx';
import MuiTextField from '../reusable/MuiTextField.jsx';
import ProfileReportTemplatesSection from './ProfileReportTemplatesSection.jsx';
import {
  useUpdateAgentConfigMutation,
  useUpdateDirectivesMutation,
} from '../../redux/features/userSlice.js';
import { DIRECTIVES_CONSTANTS } from '../../utils/constants.js';

const toPlainMappings = (raw) => {
  if (!raw) return {};
  if (raw instanceof Map) return Object.fromEntries(raw);
  return typeof raw === 'object' ? { ...raw } : {};
};

const createRuleId = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `rule-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const inlineClearButtonSx = {
  display: 'none',
  width: 28,
  height: 28,
  p: 0.5,
  border: 'none',
  bgcolor: 'transparent',
  color: 'text.secondary',
  '&:hover': { bgcolor: 'action.hover', color: 'text.primary' },
};

const compactIconActionSx = {
  width: 28,
  height: 28,
  p: 0.5,
  border: 'none',
  bgcolor: 'transparent',
  '&:hover': { bgcolor: 'action.hover' },
};

const toRuleItems = (instructions) =>
  Array.isArray(instructions)
    ? instructions.filter(Boolean).map((text) => ({ id: createRuleId(), text }))
    : [];

const clearRefInput = (inputRef, clearBtnRef) => {
  if (inputRef.current) {
    inputRef.current.value = '';
    inputRef.current.focus();
  }
  if (clearBtnRef.current) {
    clearBtnRef.current.style.display = 'none';
  }
};

const syncClearBtnVisibility = (event, clearBtnRef) => {
  if (clearBtnRef.current) {
    clearBtnRef.current.style.display = event.target.value ? 'inline-flex' : 'none';
  }
};

/**
 * Keyed inner directives form avoiding effect-driven state resets cleanly.
 *
 * @component DirectivesEditorForm
 */
const DirectivesEditorForm = ({ initialDirectives, initialTemplates }) => {
  const [updateDirectives, { isLoading: isSavingDirectives }] = useUpdateDirectivesMutation();
  const [updateAgentConfig, { isLoading: isSavingTemplates }] = useUpdateAgentConfigMutation();

  const [negativeVocabulary, setNegativeVocabulary] = useState(() =>
    Array.isArray(initialDirectives?.negativeVocabulary) ? [...initialDirectives.negativeVocabulary] : []
  );
  const [phraseMappings, setPhraseMappings] = useState(() =>
    toPlainMappings(initialDirectives?.phraseMappings)
  );
  const [instructionItems, setInstructionItems] = useState(() =>
    toRuleItems(initialDirectives?.userInstructions)
  );
  const [editingRuleId, setEditingRuleId] = useState(null);
  const [defaultSingle, setDefaultSingle] = useState(() => initialTemplates?.singleBranch || '');
  const [defaultMulti, setDefaultMulti] = useState(() => initialTemplates?.multiBranch || '');
  const [templateResetKey, setTemplateResetKey] = useState(0);

  const newWordRef = useRef(null);
  const clearWordBtnRef = useRef(null);
  const mappingKeyRef = useRef(null);
  const clearMappingKeyBtnRef = useRef(null);
  const mappingValRef = useRef(null);
  const clearMappingValBtnRef = useRef(null);
  const newInstructionRef = useRef(null);
  const clearInstructionBtnRef = useRef(null);
  const editRuleInputRef = useRef(null);
  const singleTemplateRef = useRef(null);
  const multiTemplateRef = useRef(null);

  const isSaving = isSavingDirectives || isSavingTemplates;
  const mappingEntries = Object.entries(phraseMappings);

  const handleAddNegativeWord = () => {
    const word = newWordRef.current?.value?.trim();
    if (!word) return;
    if (negativeVocabulary.length >= DIRECTIVES_CONSTANTS.MAX_NEGATIVE_WORDS) {
      toast.warning(`Maximum ${DIRECTIVES_CONSTANTS.MAX_NEGATIVE_WORDS} forbidden terms reached.`);
      return;
    }
    if (negativeVocabulary.includes(word)) {
      toast.info(`"${word}" is already in your negative vocabulary.`);
      return;
    }
    setNegativeVocabulary((prev) => [...prev, word]);
    clearRefInput(newWordRef, clearWordBtnRef);
  };

  const handleRemoveNegativeWord = (target) => {
    setNegativeVocabulary((prev) => prev.filter((item) => item !== target));
  };

  const handleAddPhraseMapping = () => {
    const key = mappingKeyRef.current?.value?.trim();
    const val = mappingValRef.current?.value?.trim();
    if (!key || !val) {
      toast.error('Both shorthand key and expanded replacement are required.');
      return;
    }
    if (
      !(key in phraseMappings) &&
      Object.keys(phraseMappings).length >= DIRECTIVES_CONSTANTS.MAX_PHRASE_MAPPINGS
    ) {
      toast.warning(`Maximum ${DIRECTIVES_CONSTANTS.MAX_PHRASE_MAPPINGS} phrase mappings allowed.`);
      return;
    }
    setPhraseMappings((prev) => ({ ...prev, [key]: val }));
    if (mappingKeyRef.current) mappingKeyRef.current.value = '';
    if (mappingValRef.current) mappingValRef.current.value = '';
    if (clearMappingKeyBtnRef.current) clearMappingKeyBtnRef.current.style.display = 'none';
    if (clearMappingValBtnRef.current) clearMappingValBtnRef.current.style.display = 'none';
    mappingKeyRef.current?.focus();
  };

  const handleRemovePhraseMapping = (targetKey) => {
    setPhraseMappings((prev) => {
      const next = { ...prev };
      delete next[targetKey];
      return next;
    });
  };

  const handleAddInstruction = () => {
    const text = newInstructionRef.current?.value?.trim();
    if (!text) return;
    if (instructionItems.length >= DIRECTIVES_CONSTANTS.MAX_USER_INSTRUCTIONS) {
      toast.warning(`Maximum ${DIRECTIVES_CONSTANTS.MAX_USER_INSTRUCTIONS} user instructions allowed.`);
      return;
    }
    setInstructionItems((prev) => [...prev, { id: createRuleId(), text }]);
    clearRefInput(newInstructionRef, clearInstructionBtnRef);
  };

  const handleStartEditInstruction = (id) => {
    setEditingRuleId(id);
  };

  const handleSaveEditInstruction = (id) => {
    const updated = editRuleInputRef.current?.value?.trim();
    if (!updated) {
      toast.error('Instruction rule cannot be empty.');
      return;
    }
    setInstructionItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, text: updated } : item))
    );
    setEditingRuleId(null);
  };

  const handleCancelEditInstruction = () => {
    setEditingRuleId(null);
  };

  const handleRemoveInstruction = (id) => {
    if (editingRuleId === id) setEditingRuleId(null);
    setInstructionItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleResetTemplates = () => {
    if (singleTemplateRef.current) singleTemplateRef.current.value = '';
    if (multiTemplateRef.current) multiTemplateRef.current.value = '';
    setDefaultSingle('');
    setDefaultMulti('');
    setTemplateResetKey((k) => k + 1);
    toast.info('Report templates reset locally. Click Save Directives & Templates to persist.');
  };

  const handleSaveAll = async () => {
    const userInstructions = instructionItems.map((item) => item.text);
    const singleBranch = singleTemplateRef.current?.value?.trim() || null;
    const multiBranch = multiTemplateRef.current?.value?.trim() || null;

    const results = await Promise.allSettled([
      updateDirectives({
        negativeVocabulary,
        phraseMappings,
        userInstructions,
      }).unwrap(),
      updateAgentConfig({
        reportTemplates: { singleBranch, multiBranch },
      }).unwrap(),
    ]);

    const failures = results.filter((r) => r.status === 'rejected');
    if (failures.length === 0) {
      toast.success('User directives and report templates saved.');
    } else if (failures.length === 1) {
      const msg = failures[0].reason?.data?.message || 'One configuration section failed to save.';
      toast.warning(`Partial save completed; ${msg}`);
    } else {
      const msg = failures[0].reason?.data?.message || 'Failed to save user directives.';
      toast.error(msg);
    }
  };

  return (
    <Card variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
      <CardContent>
        <Typography
          variant="h6"
          color="text.primary"
          sx={{ fontSize: { xs: '0.95rem', sm: '1.05rem' }, fontWeight: 600, mb: 0.5 }}
        >
          User Directives &amp; Report Templates
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ fontSize: { xs: '0.8rem', sm: '0.875rem' }, mb: { xs: 2, sm: 3 } }}
        >
          Configure negative vocabulary, shorthand expansions, standing rules, and report structure defaults followed by your Personal AI Agent.
        </Typography>

        <Stack spacing={{ xs: 2.5, sm: 3.5 }}>
          <Box>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', mb: 0.5 }}>
              <BlockIcon fontSize="small" color="error" sx={{ pt: 0.125, flexShrink: 0 }} />
              <Typography variant="subtitle2" color="text.primary" sx={{ fontWeight: 600 }}>
                Negative Vocabulary (Forbidden Words)
              </Typography>
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
              Terms strictly excluded from generated inspection reports and assistant replies.
            </Typography>

            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 1,
                p: 1.5,
                mb: 1.5,
                maxHeight: 180,
                overflowY: 'auto',
                borderRadius: 1.5,
                bgcolor: (theme) => alpha(theme.palette.text.primary, 0.03),
                border: 1,
                borderColor: 'divider',
              }}
            >
              {negativeVocabulary.length === 0 ? (
                <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                  No forbidden words registered. Type a word below and click Add Word.
                </Typography>
              ) : (
                negativeVocabulary.map((word) => (
                  <Chip
                    key={word}
                    size="small"
                    color="error"
                    variant="outlined"
                    label={word}
                    onDelete={() => handleRemoveNegativeWord(word)}
                    sx={{
                      height: 'auto',
                      minHeight: 24,
                      maxHeight: 'none',
                      '& .MuiChip-label': { whiteSpace: 'normal', wordBreak: 'break-word' },
                    }}
                  />
                ))
              )}
            </Box>

            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <MuiTextField
                ref={newWordRef}
                placeholder="Type forbidden word (e.g. basically, maybe)..."
                onInput={(e) => syncClearBtnVisibility(e, clearWordBtnRef)}
                slotProps={{ htmlInput: { maxLength: DIRECTIVES_CONSTANTS.MAX_ITEM_LENGTH } }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddNegativeWord();
                  }
                }}
                endAdornment={
                  <InputAdornment position="end">
                    <IconButton
                      ref={clearWordBtnRef}
                      size="small"
                      edge="end"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => clearRefInput(newWordRef, clearWordBtnRef)}
                      aria-label="Clear blocked word input"
                      sx={inlineClearButtonSx}
                    >
                      <ClearIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                }
              />
              <MuiButton
                variant="outlined"
                color="primary"
                startIcon={<AddIcon fontSize="small" />}
                onClick={handleAddNegativeWord}
                sx={{ display: { xs: 'none', sm: 'inline-flex' }, whiteSpace: 'nowrap', flexShrink: 0 }}
              >
                Add Word
              </MuiButton>
              <Tooltip title="Add blocked word">
                <IconButton
                  size="small"
                  color="primary"
                  onClick={handleAddNegativeWord}
                  aria-label="Add blocked word"
                  sx={{ display: { xs: 'inline-flex', sm: 'none' }, flexShrink: 0 }}
                >
                  <AddIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Stack>
          </Box>

          <Divider />

          <Box>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', mb: 0.5 }}>
              <SpellcheckIcon fontSize="small" color="primary" sx={{ pt: 0.125, flexShrink: 0 }} />
              <Typography variant="subtitle2" color="text.primary" sx={{ fontWeight: 600 }}>
                Phrase Mappings &amp; Shorthand Expansion
              </Typography>
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
              Map informal shorthand or abbreviations automatically into authoritative terminology.
            </Typography>

            {mappingEntries.length > 0 ? (
              <TableContainer
                component={Paper}
                variant="outlined"
                sx={{ maxHeight: 240, overflowY: 'auto', mb: 1.5, borderRadius: 1.5, borderColor: 'divider' }}
              >
                <Table size="small" stickyHeader aria-label="Phrase mappings table">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600, fontSize: '0.75rem', bgcolor: 'action.hover' }}>
                        Shorthand Input
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600, fontSize: '0.75rem', bgcolor: 'action.hover' }}>
                        Expanded Replacement
                      </TableCell>
                      <TableCell align="right" sx={{ width: 64, bgcolor: 'action.hover' }} />
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {mappingEntries.map(([key, val]) => (
                      <TableRow key={key} hover>
                        <TableCell sx={{ fontSize: '0.82rem', fontWeight: 600 }}>{key}</TableCell>
                        <TableCell sx={{ fontSize: '0.82rem' }}>{val}</TableCell>
                        <TableCell align="right">
                          <Tooltip title={`Remove ${key}`}>
                            <IconButton
                              size="small"
                              color="error"
                              aria-label={`Remove mapping ${key}`}
                              onClick={() => handleRemovePhraseMapping(key)}
                              sx={compactIconActionSx}
                            >
                              <DeleteOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Box
                sx={{
                  p: 1.5,
                  mb: 1.5,
                  borderRadius: 1.5,
                  bgcolor: (theme) => alpha(theme.palette.text.primary, 0.03),
                  border: 1,
                  borderColor: 'divider',
                  textAlign: 'center',
                }}
              >
                <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                  No phrase mappings defined yet. Add a shorthand key and replacement below.
                </Typography>
              </Box>
            )}

            <Grid container spacing={1} sx={{ alignItems: 'center' }}>
              <Grid size={{ xs: 12, sm: 4 }}>
                <MuiTextField
                  ref={mappingKeyRef}
                  placeholder="Shorthand key (e.g., KPI)"
                  onInput={(e) => syncClearBtnVisibility(e, clearMappingKeyBtnRef)}
                  slotProps={{ htmlInput: { maxLength: DIRECTIVES_CONSTANTS.MAX_MAPPING_KEY_LENGTH } }}
                  endAdornment={
                    <InputAdornment position="end">
                      <IconButton
                        ref={clearMappingKeyBtnRef}
                        size="small"
                        edge="end"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => clearRefInput(mappingKeyRef, clearMappingKeyBtnRef)}
                        aria-label="Clear shorthand key"
                        sx={inlineClearButtonSx}
                      >
                        <ClearIcon fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  }
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 5 }}>
                <MuiTextField
                  ref={mappingValRef}
                  placeholder="Expanded replacement"
                  onInput={(e) => syncClearBtnVisibility(e, clearMappingValBtnRef)}
                  slotProps={{ htmlInput: { maxLength: DIRECTIVES_CONSTANTS.MAX_ITEM_LENGTH } }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddPhraseMapping();
                    }
                  }}
                  endAdornment={
                    <InputAdornment position="end">
                      <IconButton
                        ref={clearMappingValBtnRef}
                        size="small"
                        edge="end"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => clearRefInput(mappingValRef, clearMappingValBtnRef)}
                        aria-label="Clear expanded replacement"
                        sx={inlineClearButtonSx}
                      >
                        <ClearIcon fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  }
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 3 }}>
                <MuiButton
                  fullWidth
                  variant="outlined"
                  startIcon={<AddIcon fontSize="small" />}
                  onClick={handleAddPhraseMapping}
                >
                  Add Mapping
                </MuiButton>
              </Grid>
            </Grid>
          </Box>

          <Divider />

          <Box>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', mb: 0.5 }}>
              <RuleIcon fontSize="small" color="primary" sx={{ pt: 0.125, flexShrink: 0 }} />
              <Typography variant="subtitle2" color="text.primary" sx={{ fontWeight: 600 }}>
                Persistent User Instructions &amp; Standing Rules
              </Typography>
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
              Discrete standing rules dynamically observed across all conversations and generated reports.
            </Typography>

            {instructionItems.length > 0 ? (
              <Stack spacing={1} sx={{ maxHeight: 280, overflowY: 'auto', mb: 1.5, pr: 0.5 }}>
                {instructionItems.map((rule) => {
                  const isEditing = editingRuleId === rule.id;
                  return (
                    <Paper
                      key={rule.id}
                      variant="outlined"
                      sx={{
                        p: isEditing ? 1 : 1.25,
                        borderRadius: 1.5,
                        borderColor: isEditing ? 'primary.main' : 'divider',
                        bgcolor: isEditing
                          ? 'action.selected'
                          : (theme) => alpha(theme.palette.text.primary, 0.02),
                      }}
                    >
                      {isEditing ? (
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                          <MuiTextField
                            ref={editRuleInputRef}
                            defaultValue={rule.text}
                            autoFocus
                            aria-label="Edit user instruction"
                            slotProps={{ htmlInput: { maxLength: DIRECTIVES_CONSTANTS.MAX_ITEM_LENGTH } }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSaveEditInstruction(rule.id);
                              } else if (e.key === 'Escape') {
                                handleCancelEditInstruction();
                              }
                            }}
                          />
                          <Tooltip title="Save rule edit">
                            <IconButton
                              size="small"
                              color="primary"
                              aria-label="Save instruction edit"
                              onClick={() => handleSaveEditInstruction(rule.id)}
                              sx={compactIconActionSx}
                            >
                              <CheckIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Cancel">
                            <IconButton
                              size="small"
                              aria-label="Cancel instruction edit"
                              onClick={handleCancelEditInstruction}
                              sx={{ ...compactIconActionSx, color: 'text.secondary' }}
                            >
                              <CloseOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      ) : (
                        <Stack
                          direction="row"
                          spacing={1}
                          sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}
                        >
                          <Typography
                            variant="body2"
                            color="text.primary"
                            sx={{ fontSize: '0.85rem', minWidth: 0, flexGrow: 1, wordBreak: 'break-word', pt: 0.25 }}
                          >
                            &bull; {rule.text}
                          </Typography>
                          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'flex-start', flexShrink: 0 }}>
                            <Tooltip title="Edit rule">
                              <IconButton
                                size="small"
                                aria-label="Edit instruction"
                                onClick={() => handleStartEditInstruction(rule.id)}
                                sx={{ ...compactIconActionSx, color: 'text.secondary' }}
                              >
                                <EditOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete rule">
                              <IconButton
                                size="small"
                                color="error"
                                aria-label="Delete instruction"
                                onClick={() => handleRemoveInstruction(rule.id)}
                                sx={compactIconActionSx}
                              >
                                <DeleteOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </Stack>
                      )}
                    </Paper>
                  );
                })}
              </Stack>
            ) : (
              <Box
                sx={{
                  p: 1.5,
                  mb: 1.5,
                  borderRadius: 1.5,
                  bgcolor: (theme) => alpha(theme.palette.text.primary, 0.03),
                  border: 1,
                  borderColor: 'divider',
                  textAlign: 'center',
                }}
              >
                <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                  No user instructions registered yet.
                </Typography>
              </Box>
            )}

            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <MuiTextField
                ref={newInstructionRef}
                placeholder="Type persistent rule (e.g., Always highlight critical blockers first)..."
                onInput={(e) => syncClearBtnVisibility(e, clearInstructionBtnRef)}
                slotProps={{ htmlInput: { maxLength: DIRECTIVES_CONSTANTS.MAX_ITEM_LENGTH } }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddInstruction();
                  }
                }}
                endAdornment={
                  <InputAdornment position="end">
                    <IconButton
                      ref={clearInstructionBtnRef}
                      size="small"
                      edge="end"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => clearRefInput(newInstructionRef, clearInstructionBtnRef)}
                      aria-label="Clear instruction input"
                      sx={inlineClearButtonSx}
                    >
                      <ClearIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                }
              />
              <MuiButton
                variant="outlined"
                color="primary"
                startIcon={<AddIcon fontSize="small" />}
                onClick={handleAddInstruction}
                sx={{ display: { xs: 'none', sm: 'inline-flex' }, whiteSpace: 'nowrap', flexShrink: 0 }}
              >
                Add Rule
              </MuiButton>
              <Tooltip title="Add standing instruction">
                <IconButton
                  size="small"
                  color="primary"
                  onClick={handleAddInstruction}
                  aria-label="Add standing instruction"
                  sx={{ display: { xs: 'inline-flex', sm: 'none' }, flexShrink: 0 }}
                >
                  <AddIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Stack>
          </Box>

          <Divider />

          <ProfileReportTemplatesSection
            singleTemplateRef={singleTemplateRef}
            multiTemplateRef={multiTemplateRef}
            defaultSingle={defaultSingle}
            defaultMulti={defaultMulti}
            onReset={handleResetTemplates}
            resetKey={templateResetKey}
          />

          <Stack direction="row" sx={{ justifyContent: 'flex-end', pt: 0.5 }}>
            <MuiButton
              variant="contained"
              color="primary"
              disabled={isSaving}
              onClick={handleSaveAll}
              startIcon={
                isSaving ? <CircularProgress size={14} color="inherit" /> : <SaveIcon fontSize="small" />
              }
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              {isSaving ? 'Saving Directives...' : 'Save Directives & Templates'}
            </MuiButton>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
};

/**
 * Directives & Report Templates tab wrapper synchronizing initial server payloads via key cleanly.
 *
 * @component ProfileDirectivesTab
 * @param {object} props
 * @param {Record<string, any>|null} props.user - Active user profile document.
 * @returns {JSX.Element} Keyed Directives editor form.
 */
export const ProfileDirectivesTab = ({ user }) => {
  const initialDirectives = user?.settings?.directives || {};
  const initialTemplates = user?.settings?.reportTemplates || {};
  const syncKey = JSON.stringify({
    directives: initialDirectives,
    templates: initialTemplates,
  });

  return (
    <DirectivesEditorForm
      key={syncKey}
      initialDirectives={initialDirectives}
      initialTemplates={initialTemplates}
    />
  );
};

export default ProfileDirectivesTab;
