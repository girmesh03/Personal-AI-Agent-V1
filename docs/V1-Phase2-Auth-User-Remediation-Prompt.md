# MASTER REMEDIATION PROMPT: PHASE 2 COMPLETION, TEST PARITY & UI POLISH (OPERON V1)

```text
========================================================================================
TARGET REPOSITORY: Personal AI Agent (Operon) V1 (Branch: phase-2-auth-user)
DELIVERABLE TYPE : Copy-Paste Operational Prompt for Target Implementation Agent
AUTHORITY BASIS  : AGENTS.md, MASTER_PROMPT.md, docs/Governing-rules.md (Rules 1-78),
                   docs/directory-structure.md, V0 Docs (Backend & Client),
                   phase-2-auth-user-plan.md, and Live Workspace Inspection
========================================================================================
```

---

## 1. Mission, Identity & Non-Negotiable Operating Gate

You are the **Lead Implementation Architect and Autonomous Software Engineer** for the **Personal AI Agent (Operon) V1** platform on branch `phase-2-auth-user`.

Phase 2 was partially implemented against `c:\Users\girma\.gemini\antigravity\brain\5ecde85e-4a0a-4c8a-ac4e-f713ed8758c8\phase-2-auth-user-plan.md`, leaving:
1. Unimplemented plan commitments (e.g., `uploadBufferToDrive`, `413` integration assertion, `DRIVE_SCOPES` & `normalizeTelegramChatId` regressions),
2. Critical runtime & security bugs (e.g., `PublicRoute` blocking authenticated users from Landing `/`, `ProfileReportTemplatesSection` Reset Defaults immediately resurrecting old saved templates, `baseQueryWithReauth` firing spurious `/auth/refresh` + replaying mutations on `401 INVALID_CREDENTIALS`, missing Telegram channel format/clear validation, silent `default: break;` controller fallthroughs, unverified Google SSO test branches),
3. Severe Material UI v9 UI, Layout & Theme-Usage Defects:
   - Missing `useNavigation()` loading fallback for `<Outlet />` AND replaced `height: '100dvh', '@supports not (height: 100dvh)': { height: '100vh' }` with `height: '100%'` in **BOTH** `ProtectedLayout.jsx` and `PublicLayout.jsx`,
   - Flawed `MuiSidebar.jsx` UI (duplicate permanent + temporary Drawers in DOM, hardcoded `bgcolor: 'background.paper'` overriding `navigation.js:169-174` `MuiDrawer` surface, skipping `dataDisplay.js` `<List>`/`<ListItem>`/`<ListItemText>` tokens, boxy toggle `<IconButton>`, inconsistent rail/icon padding),
   - Wrong `MuiAvatarMenu` sidebar `transformOrigin` (`collapsed ? 'left' : 'right'` opens **leftward** over the expanded sidebar instead of unconditionally **to the right** into the workspace!),
   - Flawed `ProfileHeaderHero.jsx` header breadcrumbs (right-pushed `Workspace > Profile & Settings` + unwanted desktop & mobile `Back` buttons — **remove Back button completely** and place left-aligned `<Breadcrumbs>` cleanly),
   - ALL Profile tabs & `Profile.jsx` UI fighting `client/src/theme/*` instead of passing proper MUI props cleanly (`<Card variant="outlined">` wiped with `p: 0` + `<CardContent sx={{ p: ... }}>` crashing `surfaces.js:102` bottom padding to `0px`, custom `alpha(...)` boxes re-implementing callouts/alerts, 30 lines of `<Tabs>` overrides crashing `navigation.js:192-235`, cramped floating `InputLabel` + `startAdornment`, `<Chip size="small">` `maxHeight: 20` clipping, AND icons vertically centered `alignItems: 'center'` instead of **`flex-start`**!),
   - ARIA `aria-controls` ID mismatch & bfcache stuck Google SSO spinner on Back navigation,
4. Incomplete validation/JSDoc/Protocol compliance (`ZodTypeAny` & compatibility aliases violating Protocols 44 & 77, missing `@route`/`@access`/`@throws`/`@param`/`@returns`/`@typedef` contracts violating Protocols 36 & 71, stale `77` vs `78` protocol references),
5. Broken & incomplete `.http` and integration tests (`backend/tests/http/phase1-foundation.http` & `phase2-auth-user.http` completely wrong due to JetBrains `> {% client.test(...) %}` blocks inside VS Code REST Client files, malformed JSON/headers, broken Bearer test in cookie jar, missing 23-endpoint lifecycle coverage; `phase2-auth-user.test.js` omitting many endpoints and negative/SSRF/OAuth cases), and
6. Stale, inaccurate tracking files (`task_plan.md`, `progress.md`, `findings.md`, `docs/directory-structure.md`), plus live browser verification belonging strictly to the **Product Owner** (NOT AI-executed).

### Mandatory Operating Rules
- **Phase-Gated Workflow (`AGENTS.md` & `MASTER_PROMPT.md`):**
  1. Re-read `backend/*`, `client/*`, `docs/*`, `AGENTS.md`, `MASTER_PROMPT.md`, `task_plan.md`, `progress.md`, `findings.md`, and `c:\Users\girma\.gemini\antigravity\brain\5ecde85e-4a0a-4c8a-ac4e-f713ed8758c8\phase-2-auth-user-plan.md` before modifying any file.
  2. Author a clean, surgical Phase 2 Remediation Plan artifact in your session artifact directory and wait at the Product Owner Review Gate before writing code (or execute atomically once approved).
  3. **NEVER** modify anything inside `client/src/theme/*` (`git diff 4367649b -- client/src/theme` must remain empty). **Use `client/src/theme/*` natively by passing proper MUI component props** (`<Card variant="outlined">`, bare `<CardContent>`, `<Tabs>` / `<Tab iconPosition="start">`, `<FormLabel>`, `<List>`/`<ListItem>`/`<ListItemButton>`/`<ListItemText>`, `<Chip size="small">`, typography variants, theme palette tokens) instead of writing massive inline custom `sx` overrides!
  4. **NEVER** execute live browser testing yourself (`browser` subagent / Chrome DevTools / Puppeteer UI runs). Run CLI/headless verification (`verify`, `node --test`, `lint`, `build`) ONLY, stop at the HALT gate, and hand a structured **Manual Live Browser Test Checklist** to the Product Owner.
  5. **NEVER** introduce speculative bloat, `@langchain/google-genai`, Multer, `/uploads` static routes, compatibility aliases (`Protocol 44`), or plaintext token responses (`Protocol 61`).
  6. **NEVER** execute `git commit`, `git add`, or push without explicit Product Owner authorization (**Protocols 25 & 59**).
  7. Consult relevant `.agents/*` skills (`systematic-debugging`, `test-driven-development`, `verification-before-completion`, `brainstorming`, `writing-plans`) before acting (**Protocol 57**).

---

## 2. Systemic Architectural & UI Defect Root Causes (Understand Before Editing)

Fix these root patterns consistently across every affected file listed in Section 3:

1. **Theme-Misuse Clash #1 — `MuiCard` & `MuiCardContent` Padding Override (`client/src/theme/customizations/surfaces.js:65-119`):**
   - `surfaces.js` ALREADY defines `MuiCard` (`padding: 16`, `gap: 16`, `borderRadius`, `border: 1px solid divider`, `boxShadow: 'none'`, crisp `variant="outlined"` backgrounds `hsl(0, 0%, 100%)` light / `alpha(gray[900], 0.4)` dark) and sets `MuiCardContent` / `MuiCardHeader` / `MuiCardActions` (`padding: 0`, `'&:last-child': { paddingBottom: 0 }`).
   - **Why V1 Broke:** V1 explicitly wiped `MuiCard` with massive inline `sx={{ p: 0, borderRadius: 2, bgcolor: 'background.paper', borderColor: 'divider', boxShadow: 'none' }}` and put `sx={{ p: { xs: 2, sm: 3 } }}` onto `<CardContent>`, losing CSS specificity to `surfaces.js:102` (`&:last-child`) and leaving `paddingBottom: 0px` across cards!
   - **Theme-Native Rule:** Strip redundant `<Card variant="outlined">` `p: 0` / `borderRadius` / `boxShadow` boilerplate and DO NOT fight `<CardContent>` with inline `p` overrides! Let `<Card variant="outlined">` + bare `<CardContent>` use `surfaces.js` cleanly (or adjust padding on `<Card>` directly if slightly roomier spacing is needed), eliminating `0px` bottom collapse and verbose card `sx` clutter simultaneously!

2. **Theme Clash #2 — `MuiIconButton size="small"` Shaded Square Box (`client/src/theme/customizations/inputs.js:256-314`):**
   - `inputs.js` styles every `MuiIconButton size="small"` with `width: '2.25rem'`, `height: '2.25rem'`, `borderRadius: shape.borderRadius`, `backgroundColor: alpha(gray[50], 0.3)` (and `alpha(gray[800], 0.3)` + `borderColor: gray[700]` in dark mode), while `MuiOutlinedInput size="small"` is ALSO `2.25rem` tall (`inputs.js:475-476`).
   - **Rule:** Keep inline adornment / circular avatar / sidebar chevron toggle `<IconButton>`s compact & borderless (`sx={{ p: 0.5, border: 'none', bgcolor: 'transparent', '&:hover': { bgcolor: 'action.hover' } }}` + `onMouseDown={(e) => e.preventDefault()}` inside `<InputAdornment position="end">` so toggling passwords or clearing fields never fires premature `onBlur` validation; and `borderRadius: '50%'` on circular avatar triggers).

3. **Theme Clash #3 — `MuiChip size="small"` Height Clipping (`client/src/theme/customizations/dataDisplay.js:184-194`):**
   - `dataDisplay.js` sets `maxHeight: 20` on `MuiChip size="small"`. Multi-word/wrapped labels (`GoogleDriveIntegrationCard` OAuth scopes, `ProfileHeaderHero` `user.position`, badges) clip tightly.
   - **Rule:** Pass standard `<Chip size="small" variant="outlined" />` / `<MuiStatusChip />` cleanly by default, adding compact wrap props (`height: 'auto', minHeight: 22, maxHeight: 'none', '& .MuiChip-label': { whiteSpace: 'normal', wordBreak: 'break-word' }`) ONLY where wrapping text requires it rather than bloating every chip with boilerplate.

4. **Theme-Misuse Clash #4 — `MuiTabs` & `MuiTab` on `Profile.jsx` (`client/src/theme/customizations/navigation.js:192-235`):**
   - `navigation.js` ALREADY styles `MuiTabs` (`minHeight: 'fit-content'`, indicator) and `MuiTab` (`padding: '6px 8px'`, `marginBottom: '8px'`, `minWidth: 'fit-content'`, `minHeight: 'fit-content'`, `textTransform: 'none'`, hover pill & selected text color).
   - **Why V1 Broke:** V1 piled ~30 lines of custom `sx` onto `<Tabs>` (`minHeight: { xs: 40, sm: 48 }`, `& .MuiTab-root` overriding `py`, `px`, `mb: 0`), smashing the tab label flush against the bottom indicator and fighting `navigation.js`!
   - **Theme-Native Rule:** Remove those 30 lines of overriding `MuiTab-root` `sx` on `<Tabs>` cleanly; use standard MUI props (`variant="scrollable"`, `scrollButtons="auto"`, `allowScrollButtonsMobile`) and `<Tab icon={...} iconPosition="start" />` so `navigation.js` drives styling natively (with minimal primary indicator/selected color polish and clean `flex-start` alignment).

5. **Theme Clash #5 — `MuiButton size="small"` Fixed Height, Form Labels & Default Submit Type (`client/src/theme/customizations/inputs.js:37-55, 420-543`):**
   - `inputs.js` locks `MuiButton size="small"` to `height: '2.25rem'`. Keep custom `sx` off standard buttons unless needed (`minHeight: 36, height: 'auto'` ONLY if label can wrap on `320px`). In `MuiButton.jsx`, default native `type` (`type ?? (rest.component || rest.to || rest.href ? undefined : 'button')`) so in-form action buttons never accidentally submit outer forms!
   - `inputs.js:420-543` styles `MuiOutlinedInput` (`height: '2.25rem'`, `padding: '8px 12px'`) and `MuiFormLabel` (`typography.caption`, `marginBottom: 8`). Pair external `<FormLabel>` (or clean `MuiTextField` `label` without colliding `startAdornment` + unshrunk floating label!) consistently across Profile forms instead of mixing floating-label+adornment with ad-hoc `<Typography>` captions.

6. **Profile Page Universal `flex-start` Icon Alignment & Streamlined Theme-Driven UI:**
   - **Icons MUST be `flex-start`:** Across `ProfileHeaderHero`, `MuiIntegrationCard`, and EVERY Profile tab (`Account`, `Security`, `Danger Zone`, `AI Agent Config`, `Directives & Templates`, `Cloud Workspace`, `Telegram Channels`), every section header, card header, info/warning callout, checklist row, model/STT card row, and tab header row MUST align icons with **`alignItems: 'flex-start'`** (never vertically centered against multi-line text) and **`justifyContent: 'flex-start'`**!
   - **Streamlined UI via Proper Theme Props (Zero Massive Custom Styles):** Preserve 100% of existing business logic/functionality while removing duplicated 12-line `alpha(...)` callout `<Stack>` blocks (consolidate into one small reusable `<InfoCallout>` or semantic alert note, keeping `feedback.js:13-29` amber `MuiAlert` behavior in mind), redundant `fontSize` overrides on every `h6`/`Typography`, and inconsistent card/section styling.

7. **Layout Navigation Transitions & `100dvh` Viewport Lock (`ProtectedLayout.jsx` & `PublicLayout.jsx`):**
   - Both layouts dropped V0's `useNavigation()` `<LoadingSpinner />` loading fallback for `<Outlet />` AND replaced `height: '100dvh', '@supports not (height: 100dvh)': { height: '100vh' }` (`width: '100vw', maxWidth: '100%', overflow: 'hidden'`) with `height: '100%'`. Restore both identically!

8. **Sidebar UI Geometry & Right-Opening Avatar Popover (`MuiSidebar.jsx` & `MuiAvatarMenu.jsx`):**
   - `MuiSidebar.jsx` mounts duplicate temporary + permanent Drawers simultaneously, overrides `navigation.js` `MuiDrawer` paper (`background.default`) with `background.paper`, skips `dataDisplay.js` (`<List>`/`<ListItem>`/`<ListItemIcon>`/`<ListItemText>`) using bloated inline `<ListItemButton>` `sx`, misaligns header vs nav icon horizontal rails, and leaves boxed `inputs.js` chrome on the chevron toggle.
   - `MuiAvatarMenu.jsx:209-211` uses `transformOrigin={{ vertical: 'bottom', horizontal: collapsed ? 'left' : 'right' }}`, causing the expanded sidebar menu (`collapsed === false`) to open **leftward** back across the sidebar rather than unconditionally **to the right** (`horizontal: 'left'`).

9. **Completely Broken `.http` Dialect & Scenario Logic (`backend/tests/http/*.http`):**
   - Both `phase1-foundation.http` and `phase2-auth-user.http` embed JetBrains IntelliJ `> {% client.test(...) %}` blocks inside files marked for VS Code REST Client (`humao.rest-client`), violating pure `.http` formatting alongside broken scenario state/ordering (e.g., Scenario 8 claiming `Bearer` rejection without sending `Authorization: Bearer` or clearing session cookies). Rewrite strictly in clean **VS Code REST Client (`humao.rest-client`)** syntax (`###` separators, `#` expected assertions, sequential cookie-jar flow), leaving automated JS assertions strictly in `tests/integration/*.test.js` (`Protocol 68`).

10. **Cross-Layer Contract, Auth, & Routing Defects:**
    - **Unreachable Landing Page (`/`):** `router.jsx` currently wraps `PublicLayout` (including `{ index: true, Landing }`) inside `PublicRoute`, locking signed-in users out of `/` and turning `PublicLayout`'s authenticated `Dashboard` + `Sign Out` controls into unreachable dead code.
    - **Spurious Refresh Loop on Wrong Current/Account Password:** `apiSlice.js` `baseQueryWithReauth` triggers `/auth/refresh` + replays the mutation on ANY `401`, including `401 INVALID_CREDENTIALS` from `PATCH /users/password` and `DELETE /users/account`! Exclude `errorCode === 'INVALID_CREDENTIALS'` from silent refresh retries!
    - **Broken Report Template Reset:** `ProfileDirectivesTab.jsx` increments `templateResetKey` after clearing `.value = ''`, causing `ProfileReportTemplatesSection.jsx` to remount with stale `initialTemplates` props instead of staying blank (`''`)!
    - **Incomplete Integration Endpoints, Drive Helper & Scopes:** Restore `uploadBufferToDrive` in `googleDriveService.js`, restore `documents` & `spreadsheets` scopes in `DRIVE_SCOPES`, restore `-100` normalization on `-<9+digits>` in `telegramService.js`, allow clearing/validating Telegram channel IDs in `integrationValidation.js` & `ProfileTelegramTab.jsx`, and remove unsafe `default: break;` fallthroughs in `integrationController.js`.

---

## 3. Exhaustive File-by-File Remediation & Verification Instructions

> **Accountability Mandate:** Every file created or modified since baseline commit `4367649b` is listed below. Execute every fix/audit item for each file; do not skip any file or leave any item half-implemented.

---

### 3.1. Governance, Plan & Tracking Documentation (7 Files)

1. **`docs/Governing-rules.md`** *(Modified in Phase 2)*
   - Verify Protocol `1–78` numbering and wording remain intact (especially Protocols `24, 25, 36, 44, 60, 61, 66, 68, 70, 71, 72, 77, 78`). Keep clean; no regressions.

2. **`docs/directory-structure.md`** *(Created/Modified in Phase 2)*
   - **Fix:** Update `client/public/` tree (`lines 56-59`) to reflect the exact files on disk (`favicon.ico`, `favicon.svg`, `icons.svg`) and ensure every path across `backend/`, `client/`, `docs/`, and root matches the final verified workspace tree 100% (or remove unused `favicon.ico` if unreferenced — preferred: keep `favicon.ico` for browser fallback and list all 3 files in `directory-structure.md`).

3. **`AGENTS.md`** *(Modified in commit `451a9a4`)*
   - **Fix:** Update stale `"77 Governing Protocols"` / `"Rules 1-77"` references (`lines 25, 35, 37, 208, 278`) to **`78 Governing Protocols`** / **`Rules 1-78`**, and add a concise bullet covering **Protocol 78** (Direct Flat Response & Error Envelopes — zero client `normalizeResult` wrappers) in §3.7 alongside Protocol 77.

4. **`MASTER_PROMPT.md`** *(Modified in commit `451a9a4`)*
   - **Fix:** Update stale `"77"` protocol references (`lines 41, 188, 216, 257, 281, 292, 386`) to **`78`**, and add `3.28. Nested Data/Error Wrappers & Client Normalization Shims (Protocol 78)` in Section 3 matching §3.22–3.27 style cleanly.

5. **`task_plan.md`** *(Modified in Phase 2)*
   - **Fix:**
     - Line `7`: change `77 Governing Protocols` -> `78 Governing Protocols`.
     - Line `15` & `47`: never claim `(Completed & Verified)` prematurely; update Phase 2 checklist accurately to include the Remediation, Full 23-Endpoint Test & `.http` Parity, UI Theme/Component Polish, CLI Verification, and **Product Owner Live Browser Verification Gate** (NOT AI-run browser tests), setting `Status: awaiting_manual_browser_verification` until live browser sign-off completes.
     - Line `90`: change `branch phase-1-baseline` -> `branch phase-2-auth-user`.

6. **`progress.md`** *(Modified in Phase 2)*
   - **Fix:**
     - Reconcile top `5-Question Reboot Check` (`lines 75-84` sit above Session `2026-11-28` and falsely say `Where am I? Phase 1... on phase-1-baseline` while mixing Phase 2 edits on `line 83`!) and update stale Phase 1 vs Phase 2 records cleanly.
     - Do not rewrite immutable history inaccurately; append a new session/ledger entry documenting all Phase 2 Remediation fixes, **exact fresh CLI command outputs** (`npm run verify`, `npm run lint --workspace=client`, `npm run test:all --workspace=backend` with real test count, `0` skipped/failed), and note cleanly that live interactive browser testing is delegated to the Product Owner Checklist (never fabricating AI browser E2E evidence!). Also fix misleading note on `line 103` (`audit.mjs`) — do NOT cite temporary scratch scripts unless verifiable in real workspace checks!

7. **`findings.md`** *(Modified in Phase 2)*
   - **Fix:**
     - Line `22`: update `77` -> `78` Governing Protocols.
     - Update Phase 2 section (`lines 96-106`) to document the newly resolved findings: (a) native component prop alignment with `surfaces.js`/`inputs.js`/`dataDisplay.js`/`navigation.js`/`feedback.js` (`<Card variant="outlined">` + bare `<CardContent>`, `<Tabs>`/`<Tab iconPosition="start">`, `<FormLabel>`, `flex-start` icon alignment) without editing `theme/*`, (b) `ProtectedLayout` / `PublicLayout` `useNavigation()` loading fallback + `100dvh` viewport lock, (c) `MuiSidebar` UI & right-opening `MuiAvatarMenu` `transformOrigin`, (d) `ProfileHeaderHero` left-aligned breadcrumbs (without Back button), (e) pure VS Code REST Client (`.http`) rewrite, (f) `apiSlice.js` excluding `401 INVALID_CREDENTIALS` from reauth loops, (g) `router.jsx` Landing route visibility for signed-in users, (h) `googleDriveService.js` `uploadBufferToDrive` + `DRIVE_SCOPES` parity, (i) `telegramService.js` `-<9+digits>` normalization, and (j) `ProfileDirectivesTab` uncontrolled template reset fix.

---

### 3.2. Backend Core, Utilities, Errors, Models, Middleware & App (`backend/*` — 12 Files)

8. **`backend/package.json`** *(Modified in Phase 2)*
   - Audit scripts (`start`, `dev`, `verify`, `test`, `test:phase1`, `test:phase2`, `test:all`). Ensure zero dependency drift (`Protocol 19`) and verify `npm test`, `npm run test:phase1`, `npm run test:phase2`, `npm run test:all`, `npm run verify` all exit `0`.

9. **`backend/src/config/env.js`** *(Modified in Phase 2)*
   - Verify `envSchema` JSDoc declarations (`@type {import('zod').ZodObject<any>}`, `@typedef {import('zod').infer<typeof envSchema>} EnvConfig` per `Protocol 71`), confirm `validateEnv` production `ENCRYPTION_KEY` warning (`Protocol 64`), and ensure zero `.env` fallback leak into interactive user runtime (`Protocol 72`).

10. **`backend/src/utils/constants.js`** *(Modified in Phase 2)*
    - **Fix 1 — Restore Drive Scopes (`GOOGLE_OAUTH_CONSTANTS.DRIVE_SCOPES`, `lines 469-472`):** Add `'https://www.googleapis.com/auth/documents'` and `'https://www.googleapis.com/auth/spreadsheets'` alongside `drive.file` and `userinfo.email` so backend OAuth matches `GoogleDriveIntegrationCard.jsx:226-228` and V0 truthfully.
    - **Fix 2 — Shared Telegram Channel Validation Regex (`TELEGRAM_CONSTANTS`, `lines 114-118`):** Add `CHANNEL_ID_REGEX: /^(@[A-Za-z0-9_]{5,}|-?\d{5,20})$/` in 1-to-1 parity with `client/src/utils/constants.js` (`Protocols 8, 27`).
    - **Fix 3 — JSDoc Types (`Protocol 71`):** Add explicit `@type` declarations on `AVATAR_CONSTANTS`, `INTEGRATION_SERVICES`, `TELEGRAM_CONSTANTS`, `DIRECTIVES_CONSTANTS`, `AI_MODELS`, `AI_PROVIDER_CONFIG`, `AI_MODEL_CONFIG`, `TTS_CONSTANTS`, `CHAT_CONSTANTS`, `EXTERNAL_TIMEOUTS_MS`, `AUTH_RATE_LIMIT`, `GOOGLE_OAUTH_CONSTANTS`, `CLOUDINARY_API_CONSTANTS`.

11. **`backend/src/utils/crypto.js`** *(Modified in Phase 2)*
    - Audit `encryptSecret` and `decryptSecret` (`AES-256-GCM`, `MASTER_KEY`). Add explicit `@constant` JSDoc types on `ALGORITHM`, `IV_LENGTH`, `SALT`, `MASTER_KEY` and clarify malformed ciphertext return contract (`Protocol 71`).

12. **`backend/src/utils/token.js`** *(Modified in Phase 2)*
    - **Audit & Align Cookie `sameSite` (`lines 138, 151`):** Note `sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax'` vs **Protocols 17 & 61** (`SameSite=Lax/Strict`). Confirm explicitly with Product Owner or set `'lax'` (or document `'none'` only if cross-origin frontend/backend deployment requires it — align JSDoc and `.test.js` assertions cleanly).
    - Ensure complete JSDoc (`@throws`, `@constant` types per `Protocol 71`) across `generateAccessToken`, `generateRefreshToken`, `verifyAccessToken`, `verifyRefreshToken`, `signOAuthStateToken`, `verifyOAuthStateToken`, `setAuthCookies`, `clearAuthCookies`.

13. **`backend/src/errors/CustomError.js`** *(Modified in Phase 2)*
    - Verify `errors` property alignment (`Protocol 78`) across all 12 classes (`CustomError` + 11 subclasses). Ensure `@property` / `@throws` / constructor JSDoc completeness (`Protocol 71`).

14. **`backend/src/models/User.js`** *(Modified in Phase 2)*
    - **Fix 1 — Missing `position` MaxLength (`lines 164-168`):** Import `POSITION_MAX_LENGTH` from `../utils/constants.js` and add `maxlength: [POSITION_MAX_LENGTH, \`Position cannot exceed ${POSITION_MAX_LENGTH} characters.\`]` matching `userValidation.js:57`.
    - **Fix 2 — JSDoc Completeness (`Protocol 71`):** Expand `@typedef IUser` (`lines 60-73`) to include `authProvider`, `isPasswordSet`, `settings.tts`, `settings.reportTemplates`, `settings.apiKeys`, and `integrations` (`cloudinary`, `googleDrive`, `telegram`). Add standard `@function` JSDoc contracts on `pre('validate')` and both `pre('save')` hooks.
    - Verify `transformUserOutput` (`lines 84-123`) covers `toJSON` and `toObject`, strips all secret fields, converts `phraseMappings` `Map` -> plain object, and exposes `hasGeminiKey`/`hasAddisKey` booleans.

15. **`backend/src/middleware/authMiddleware.js`** *(Modified in Phase 2)*
    - **Fix Stale JSDoc (`line 3`):** Update `@description` from `"verifying JWT Bearer access tokens"` to `"verifying JWT access tokens strictly from HttpOnly cookies (Protocol 61)"`. Verify `protect` reads `req.cookies?.accessToken` only (`Protocol 61`) and attaches `req.user` (`Protocol 21`).

16. **`backend/src/middleware/errorHandler.js`** *(Modified in Phase 2)*
    - **Harden `400 MALFORMED_JSON` Check (`line 37`):** Handle `err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === HTTP_STATUS.BAD_REQUEST && 'body' in err)` cleanly. Verify `res.headersSent` guard (`line 30`, `Protocol 74`), `413`, `415`, Mongoose `11000`/`ValidationError`/`CastError`, JWT errors, and flat `Protocol 78` `{ success: false, message, errorCode, errors }` JSON output (`errors ?? null`, zero `data` or `details`).

17. **`backend/src/middleware/validate.js`** *(Created in Phase 2)*
    - **Fix 1 (`line 33`, `Protocol 77`):** Replace deprecated `@param {import('zod').ZodTypeAny}` with `@param {import('zod').ZodType}`.
    - **Fix 2 (`line 65`, `Protocol 44`):** Remove legacy alias `export const validate = validateRequest;` — retain strictly canonical `validateRequest` (`export const validateRequest` + `export default validateRequest`).
    - Verify `req.validated = { body, params, query }` writes safely without touching Express 5 `req.query` getters (`Protocols 60, 77`).

18. **`backend/src/app.js`** *(Modified in Phase 2)*
    - **Fix Duplicate Comment Numbering (`lines 148, 158, 168, 171, 174`):** Renumber pipeline comments sequentially `1.` through `13.` (`// 9. HTTP request logger`, `// 10. Health check`, etc.).
    - Verify `shouldCompress` SSE filter (`Protocol 74`), `rejectUnsupportedContentType` (`415`), `express.json({ limit: '10mb' })` (`413`), and in-place `sanitizeMongoRequest` (`Protocol 77`).

19. **`backend/src/routes/index.js`** *(Modified in Phase 2)*
    - Add `@type {import('express').Router}` on `router` (`line 12`, `Protocol 71`) and document mount points (`/auth`, `/users/integrations`, `/users`, `/ping`).

---

### 3.3. Backend Validations, Services, Controllers & Domain Routes (`backend/*` — 14 Files)

20. **`backend/src/validations/authValidation.js`** *(Created in Phase 2)*
    - Audit `.strict()` across all 4 schemas (`registerSchema`, `loginSchema`, `googleSsoInitSchema`, `googleSsoCallbackSchema`), `ZodObject<any>` typing, `@typedef` exports (`RegisterInput`, `LoginInput`, `GoogleSsoInitQuery`, `GoogleSsoCallbackQuery`), and RFC 9207 query keys (`iss`, `error_uri`, etc.).

21. **`backend/src/validations/userValidation.js`** *(Created in Phase 2)*
    - **Fix Missing `defaultThinkingBudget` Bounds Check (`updateAgentConfigSchema`, `lines 201-239`):** Implement the plan commitment (`phase-2-auth-user-plan.md` §5.2 item 3): inside `.superRefine`, when `typeof data.defaultThinkingBudget === 'number'` and `effectiveProvider && AI_PROVIDER_CONFIG[effectiveProvider]?.capabilities?.thinking`, verify `defaultThinkingBudget` satisfies `AI_PROVIDER_CONFIG[effectiveProvider].thinkingBudget` (`min..max`) cleanly (while keeping `userService` & `User.js` coercion to `0` when `capabilities.thinking === false`, e.g. `addis-1`, matching Phase 2 integration test expectations). Also verify JSDoc `@route` & `@typedef` contracts (`Protocol 39, 71`).

22. **`backend/src/validations/integrationValidation.js`** *(Created in Phase 2)*
    - **Fix 1 (`lines 50, 102`, `Protocol 77`):** Replace `@type {Record<string, import('zod').ZodTypeAny>}` with `@type {Record<string, import('zod').ZodType>}`.
    - **Fix 2 — Telegram Channel Clearing & Validation (`lines 111-113`):** Currently `z.string().trim().max(100).optional()` rejects `null` (`422`) and accepts malformed non-empty junk! Replace with a shared helper/schema allowing clearing (`''` or `null`) OR valid `TELEGRAM_CONSTANTS.CHANNEL_ID_REGEX` up to 100 chars:
      `z.union([z.literal(''), z.string().trim().regex(TELEGRAM_CONSTANTS.CHANNEL_ID_REGEX, 'Channel ID must be a @username or numeric chat ID.').max(100), z.null()]).optional()` across `managementChatId`, `maintenanceChatId`, and `generalChatId`.
    - **Fix 3 (`Protocol 71`):** Add explicit `@typedef` exports (`ServiceParam`, `VerifyIntegrationInput`, `ConnectIntegrationInput`) alongside `ToggleIntegrationInput`, `GoogleDriveConnectQuery`, and `GoogleDriveCallbackQuery`.
    - **Align `PATCH /google-drive/connect` Status Code:** Plan §4.3 row 21 listed `400 GOOGLE_DRIVE_OAUTH_REQUIRED`, while `connectIntegrationSchema` rejects it at validation time with `422 VALIDATION_ERROR`. Keep Zod `.superRefine` `422` (enforcing `Protocol 40`) AND add defensive `BadRequestError('...', 'GOOGLE_DRIVE_OAUTH_REQUIRED')` inside `integrationController.connectIntegration`, ensuring tests and docs reflect the exact live status cleanly.

23. **`backend/src/services/storageService.js`** *(Created in Phase 2)*
    - Audit all 13 exported helpers (`resolveUserCloudinaryCreds`, `tryResolveUserCloudinaryCreds`, `signCloudinaryParams`, `generateSignedUploadParams`, `verifyCloudinaryAssetUrl`, `verifyCloudinaryCredentials`, `getCloudinaryStatus`, `connectCloudinary`, `toggleCloudinaryIntegration`, `disconnectCloudinary`, `uploadBuffer`, `destroyFile`, `batchDestroyFiles`).
    - Ensure every exported function includes `@throws` JSDoc tags (`Protocol 71`) and `verifyCloudinaryCredentials` / `uploadBuffer` enforce `AbortSignal.timeout(EXTERNAL_TIMEOUTS_MS.CLOUDINARY)`.

24. **`backend/src/services/googleDriveService.js`** *(Created in Phase 2)*
    - **Fix 1 — Implement Plan-Specified `uploadBufferToDrive` (`phase-2-auth-user-plan.md` §5.2 item 6):** Implement `ensureRootFolder(userId, accessToken)` and `uploadBufferToDrive(userId, { buffer, fileName, mimeType, folderId })` using native `fetch` against Google Drive REST v3 multipart upload API + `AbortSignal.timeout(EXTERNAL_TIMEOUTS_MS.GOOGLE_DRIVE)`, returning `{ fileId, fileName, mimeType, webViewLink }` cleanly via `getAuthorizedToken(userId)` and `getDriveStorageUrl(fileId)`. Export in both named and default exports.
    - **Fix 2 — Export `tryRevokeDriveToken(userId)` (best-effort helper):** Extract best-effort Google OAuth token revocation (`oauth2.googleapis.com/revoke`) cleanly so `disconnectDriveIntegration` AND `deleteUserAccount` (`userService.js`) can both call it without duplicating fetch logic!
    - **Fix 3 — JSDoc (`line 114`):** Add `iss?: string` to `handleDriveCallback` JSDoc `@param`, plus complete `@throws` across all functions (`Protocol 71`).

25. **`backend/src/services/telegramService.js`** *(Created in Phase 2)*
    - **Fix `normalizeTelegramChatId` (`line 71`):** Restore missing V0 normalization (`/^-\d{9,}$/` missing `-100` prefix):
      - `@channel` -> keep `@channel`
      - positive `9+` digits -> `-100<digits>`
      - negative `9+` digits not starting with `-100` (`/^-\d{9,}$/`) -> `-100<digitsWithoutMinus>`
      - Update `connectTelegram` JSDoc (`line 178`) for nullable channel IDs & add `@throws` across all exports.

26. **`backend/src/services/authService.js`** *(Created in Phase 2)*
    - **Fix JSDoc (`line 231`):** Add `iss?: string` to `completeGoogleSsoCallback` `@param`, plus `@throws` on `deriveNamesFromEmail` / `completeGoogleSsoCallback` (`Protocol 71`).
    - Verify `deriveNamesFromEmail` (`Protocol 38`), `registerLocalUser` (`{ email, password }` + transactional check + SSO conflict hint), `loginLocalUser` (`SSO_PASSWORD_NOT_SET`), `refreshUserSession`, `initiateGoogleSso`, and `completeGoogleSsoCallback` (`verified_email === true` + `iss === 'https://accounts.google.com'` + `local` -> `both` linking).

27. **`backend/src/services/userService.js`** *(Created in Phase 2)*
    - **Fix 1 — Three-Tier Purge Completeness (`deleteUserAccount`, `lines 400-431`):** If user has `integrations.googleDrive.connected`, invoke best-effort Drive token revocation (`revokeDriveTokenSafely` / `tryRevokeDriveToken`) alongside Cloudinary avatar cleanup (`tryResolveUserCloudinaryCreds` + `destroyFile`) during Tier 1 account deletion.
    - **Fix 2 — JSDoc Contracts (`Protocol 71`):** Import JSDoc input types cleanly and document `@throws` on every exported function (`getUserProfile`, `updateUserProfile`, `createAvatarUploadSignature`, `updateUserAvatar`, `removeUserAvatar`, `updateUserPassword`, `getUserAgentConfig`, `updateUserAgentConfig`, `updateUserDirectives`, `deleteUserAccount`).

28. **`backend/src/controllers/authController.js`** *(Created in Phase 2)*
    - **Fix JSDoc (`Protocols 36, 71`):** Add complete standardized JSDoc (`@route`, `@access`, `@param`, `@returns`, `@throws`) on all 6 handlers (`register`, `login`, `logout`, `refreshToken`, `googleSso`, `googleSsoCallback`). Verify zero direct `req.body`/`req.query` reads (`Protocol 60`) and zero token exposure in JSON (`Protocol 61`).

29. **`backend/src/controllers/userController.js`** *(Created in Phase 2)*
    - **Fix JSDoc (`Protocols 36, 71`):** Currently all 10 handlers (`getProfile`, `updateProfile`, `createAvatarSignature`, `updateAvatar`, `removeAvatar`, `updatePassword`, `getAgentConfig`, `updateAgentConfig`, `updateDirectives`, `deleteAccount`) only have a summary + `@function`! Add complete `@route`, `@access`, `@param`, `@returns`, and `@throws` annotations to every single handler.

30. **`backend/src/controllers/integrationController.js`** *(Created in Phase 2)*
    - **Fix 1 — Unsafe `default: break;` (`lines 50, 80, 109, 141, 173`):** Replace all five silent `default: break;` statements (which leave response variables `undefined`) with explicit `throw new BadRequestError(...)` (including explicit `'GOOGLE_DRIVE_OAUTH_REQUIRED'` in `connectIntegration` when `service === INTEGRATION_SERVICES.GOOGLE_DRIVE`, and `'UNSUPPORTED_INTEGRATION_SERVICE'` otherwise).
    - **Fix 2 — JSDoc (`Protocols 36, 71`):** Add full `@route`, `@access`, `@param`, `@returns`, and `@throws` JSDoc annotations on all 7 exported handlers (`getIntegrationStatus`, `verifyIntegration`, `connectIntegration`, `toggleIntegration`, `disconnectIntegration`, `initiateGoogleDriveConnect`, `handleGoogleDriveCallback`).

31. **`backend/src/routes/authRoutes.js`** *(Created in Phase 2)*
    - Verify `@type {import('express').Router}`, full endpoint JSDoc (`add Protocol 78` onto `googleSsoCallback` cleanly if helpful), rate limiters, and `validateRequest` bindings.

32. **`backend/src/routes/userRoutes.js`** *(Created in Phase 2)*
    - Verify `router.use(protect)`, all 10 routes (`Protocol 70` `/agent-config` consolidation), and `Protocol 71` JSDoc.

33. **`backend/src/routes/integrationRoutes.js`** *(Created in Phase 2)*
    - Verify public `/google-drive/callback` ordering before `router.use(protect)`, `/google-drive/connect` protection, and all 5 uniform `:service/*` lifecycle routes (`Protocol 66, 71`).

---

### 3.4. Backend Dual-Modality Test Suites (`backend/tests/*` — 4 Active + 1 Deleted)

34. **`backend/tests/phase1-foundation.http`** *(Deleted in Phase 2)*
    - Confirm legacy path remains removed (`Protocol 68`).

35. **`backend/tests/http/phase1-foundation.http`** *(Relocated & Updated in Phase 2 — Currently Broken REST Dialect)*
    - **Diagnosis:** File header advertises VS Code REST Client (`Open this file in VS Code and click "Send Request"`), yet every scenario (`lines 16-27, 34-44, 51-63, 70-78, 85-92`) contains JetBrains/IntelliJ `> {% client.test(...) %}` blocks that **VS Code REST Client (`humao.rest-client`) does not execute and chokes/mis-parses on** (per `Protocol 68`, automated programmatic assertions belong exclusively in `tests/integration/*.test.js`).
    - **Rewrite Cleanly as Pure VS Code REST Client (`humao.rest-client`) Syntax:**
      - Remove ALL `> {% client.test(...) %}` blocks and end every request block cleanly with `###` (using `# @name <reqName>` and `# Expected: ...` comments above each request for interactive verification).
      - Preserve scenarios `1–5` (`health`, `ping`, unmatched 404, purged `/api/health`, purged `/uploads/*`) AND add `6. 400 MALFORMED_JSON` and `7. 415 UNSUPPORTED_MEDIA_TYPE` (`text/plain` body on JSON route -> `415`) mirroring `phase1-foundation.test.js` cleanly with valid `Protocol 62 & 78` formatting.

36. **`backend/tests/http/phase2-auth-user.http`** *(Created in Phase 2 — Completely Broken & Incomplete)*
    - **Diagnosis (Why Current `.http` Fails):**
      1) Flooded with JetBrains/IntelliJ `> {% client.test(...) %}` blocks inside a VS Code REST Client file (`Protocol 68` violation — JS assertions belong in `phase2-auth-user.test.js`, NOT `.http`).
      2) Every valid JSON body ends with non-HTTP script noise without clean `###` separation, risking request parse errors alongside Scenario 1's deliberate malformed JSON (`line 19`).
      3) **Broken Scenario Logic:** Scenario 8 (`lines 137-147`) claims to test `"Reject Authorization: Bearer Fallback (Cookie-Only Protocol 61)"` while sending **no `Authorization: Bearer` header** and sending the logged-in cookie! Scenario 15 rotates the password to `{{updatedPassword}}` without testing re-login.
      4) Omits major Phase 2 endpoints (`POST /auth/logout`, `GET /users/agent-config`, `PATCH /users/avatar`, `DELETE /users/avatar`, full `/users/integrations/:service/*` verify/connect/toggle/disconnect across `cloudinary`, `google-drive`, `telegram`, plus purged legacy `/auth/google*` & `/users/telegram/connect` `404` checks).
    - **Complete VS Code REST Client (`humao.rest-client`) Rewrite & Full 23-Endpoint Parity:**
      - Remove **ALL** `> {% client.test(...) %}` blocks; document expected status and flat `Protocol 78` fields cleanly via `# Expected: ...` comments above each `###` request section, with trailing blank line + next `###` separator on every request (and valid JSON on every valid-body request per `Protocol 62`).
      - Respect VS Code REST Client's sequential cookie jar (`@host`, `@baseUrl`, `@testEmail`, `@testPassword`, `@updatedPassword`) cleanly:
        - Early unauthenticated / negative checks **before** login (or right after logout when cookie jar is cleared):
          - `400 MALFORMED_JSON` (`{ "email": "broken@example.com"},` clearly annotated `# Expected: HTTP 400 MALFORMED_JSON`), `415 UNSUPPORTED_MEDIA_TYPE`,
          - `POST /auth/register` unknown-field `422`, weak-password `422`, valid `201`, duplicate `409 EMAIL_ALREADY_EXISTS`,
          - **`Authorization: Bearer` rejection check BEFORE login (empty cookie jar) or after logout**: send `GET {{baseUrl}}/users/profile` with `Authorization: Bearer fake.jwt.token` -> `# Expected: 401 NO_ACCESS_TOKEN` (proving `Protocol 61` cookie-only enforcement genuinely!).
        - `POST /auth/login` (`200`, HttpOnly cookies set, zero tokens in JSON) -> `POST /auth/refresh` (`200`) -> `GET /auth/google/sso?json=true` (`200` or `503`) -> `GET /auth/google/sso/callback` negative state/access-denied checks.
        - `POST /auth/logout` (`200`) + post-logout `GET /users/profile` (`401`) + fresh `POST /auth/login` (`200`) to re-establish session cookies.
        - `GET /users/profile` (`200`) -> `PATCH /users/profile` (`200` + `422` invalid body).
        - `POST /users/avatar/signature` (`403 CLOUDINARY_NOT_CONFIGURED`) -> `PATCH /users/avatar` (`403 CLOUDINARY_NOT_CONFIGURED`) -> `DELETE /users/avatar` (`200` with `user.avatar === null`).
        - Purged legacy `/users/api-keys` & `/users/telegram/connect` & `/api/v1/auth/google*` `404` checks (`Protocols 34, 44, 70`).
        - **`GET /users/agent-config`** (`200` returning all 6 slices with zero exposed secrets) -> `PATCH /users/agent-config` (`200` Addis coercion + encrypted BYOK flags + `422` mismatched provider/model or out-of-range temperature).
        - `PATCH /users/directives` (`200` valid `userInstructions` & `phraseMappings`, plus `422` rejecting `customInstructions` per `Protocol 37`).
        - Full **`/users/integrations/:service/*`** coverage (`cloudinary`, `google-drive`, `telegram`, plus `unknown` -> `422`): `GET .../status`, `POST .../verify` (`422` & `400`), `PATCH .../connect` (`422` negative / valid payload), `PATCH .../toggle` (`400 INTEGRATION_NOT_CONNECTED` + `422` non-boolean), `POST .../disconnect` (`200`).
        - `PATCH /users/password` wrong `currentPassword` (`401 INVALID_CREDENTIALS`), mismatch (`422`), valid rotation (`200`), + **`POST /auth/login` with `{{updatedPassword}}`** before final Scenario teardown.
        - Final **Three-Tier Account Deletion (`DELETE /users/account` -> `200`)** + post-delete `GET /users/profile` (`401 NO_ACCESS_TOKEN`) guaranteeing clean zero-leak teardown (`Protocol 42, 68`).

37. **`backend/tests/integration/phase1-foundation.test.js`** *(Created in Phase 2)*
    - **Enhance:** Add automated `413 PAYLOAD_TOO_LARGE` assertion (>10MB JSON payload -> `413` flat `PAYLOAD_TOO_LARGE` envelope), fulfilling `phase-2-auth-user-plan.md` §5.2 item 17.

38. **`backend/tests/integration/phase2-auth-user.test.js`** *(Created in Phase 2 — Currently Only 3 Tests)*
    - **Fix OAuth Token Mock (`line 122`):** Inspect `init?.body` `code` in `https://oauth2.googleapis.com/token` stub so `code=unverified_code` returns `access_token: 'mock_unverified_token'`, making the `unverified.sso@operon-test.local` `verified_email: false` branch actually testable!
    - **Add Mock for Google Drive endpoints** (`https://www.googleapis.com/drive/v3/about`, Drive upload if testing `uploadBufferToDrive`, plus `https://oauth2.googleapis.com/revoke` assertion flag) cleanly inside `before()` loopback/host interceptor.
    - **Expand Test Coverage Across Every Untested Vertical Slice & Edge Case (`before`/`after` `*@operon-test.local` `try/finally` cleanup preserved):**
      1. `POST /auth/refresh` (200 cookie rotation + `401 NO_REFRESH_TOKEN` + `401 INVALID_REFRESH_TOKEN`) & `POST /auth/logout` (`200` + cookie purge + `401`).
      2. `GET /auth/google/sso` (`?json=true`, `302` redirect, open-redirect `returnUrl=//evil.com` -> `/dashboard`) & `GET /auth/google/sso/callback` (`error=access_denied`, tampered `state`, spoofed `iss`, **unverified Google email `verified_email: false` -> `/login?error=UNVERIFIED_GOOGLE_EMAIL`**, passwordless new Google account `isPasswordSet: false` -> local login `401 SSO_PASSWORD_NOT_SET` -> **`PATCH /users/password` without `currentPassword` upgrading `google` -> `both` & `isPasswordSet: true`**, AND **existing `local` account linking to `both`** on verified SSO!).
      3. `PATCH /users/profile` (firstName, lastName, position, email update, `position > 100` `422`, empty payload `422`, **`409 EMAIL_ALREADY_EXISTS`** collision across two test users).
      4. `DELETE /users/avatar` (`200` destroys `avatarPublicId` via Cloudinary stub and sets `avatar: null`, `avatarPublicId: null`).
      5. `PATCH /users/password` (valid rotation + wrong `currentPassword` `401 INVALID_CREDENTIALS` + missing `currentPassword` `400 CURRENT_PASSWORD_REQUIRED` + confirmation mismatch `422` + re-login with new password).
      6. `GET /users/agent-config` (`200` full 6-slice snapshot with zero exposed secrets) & `PATCH /users/agent-config` (`422` provider/model mismatch, `422` out-of-range Google temp & thinking budget, BYOK partial preservation on omitted key).
      7. **Cloudinary full lifecycle:** `GET /status` (`200`), `POST /verify` (`200` valid + `422` missing), `POST /disconnect` (`200` scrubs DB secret & sets `connected: false`).
      8. **Google Drive FULL lifecycle (`0` tests currently!):** `GET /google-drive/connect` (`?json=true` + returnUrl sanitization), `GET /google-drive/callback` (success -> `?google_auth=connected` + encrypted tokens persisted in DB, invalid `state`/`iss`/`error`), `GET /google-drive/status` (zero tokens exposed!), `POST /google-drive/verify` (`200` including expired-token silent refresh + `encryptSecret` re-encryption verification!), `PATCH /google-drive/toggle` (`false` -> `true`), `POST /google-drive/disconnect` (`revoke` called + DB tokens cleared), and `PATCH /google-drive/connect` rejection (`422`), plus direct verification of `uploadBufferToDrive`.
      9. **Telegram full lifecycle:** `GET /status`, `normalizeTelegramChatId` for positive `>=9` digits, **negative `>=9` digits missing `-100`** (`-123456789` -> `-100123456789`), `@handle`, **clearing channel IDs via `''` and `null`**, rejecting malformed channel ID `422`, `PATCH /toggle` when disconnected -> `400 INTEGRATION_NOT_CONNECTED`, `POST /disconnect` (`200`).
      10. **Account Deletion negative cases & Legacy 404 checks:** Wrong confirmation `422`, missing password `400 PASSWORD_REQUIRED`, wrong password `401 INVALID_CREDENTIALS`, passwordless Google account deletes without password, and confirm `/users/api-keys`, `/auth/google`, `/auth/google/status`, `/auth/google/toggle`, `/users/telegram/connect` all return `404`!

---

### 3.5. Frontend Package, Assets, Utilities & Redux (`client/*` — 9 Files)

39. **`client/package.json`** *(Modified in Phase 2)*
    - **Fix Build Hygiene (`line 9`):** Keep `"build": "vite build"`, and update `"verify": "vite build && node scripts/cleanDist.js"` so running `npm run verify` validates the full production Vite bundle and leaves the working tree clean of `client/dist/` using existing `client/scripts/cleanDist.js`!

40. **`client/public/favicon.ico`** *(Created/Untracked in Phase 2)*
    - Verify browser `/favicon.ico` works cleanly alongside `favicon.svg` & `icons.svg` and list it accurately in `docs/directory-structure.md`.

41. **`client/src/utils/constants.js`** *(Modified in Phase 2)*
    - **Fix 1 (`Protocol 8, 27`):** Add `CHANNEL_ID_REGEX: /^(@[A-Za-z0-9_]{5,}|-?\d{5,20})$/` inside `TELEGRAM_CONSTANTS` in 1-to-1 parity with `backend/src/utils/constants.js`.
    - **Fix 2 (`Protocol 71`):** Ensure explicit `@type` JSDoc annotations on client constants (`AVATAR_CONSTANTS`, `INTEGRATION_SERVICES`, `TELEGRAM_CONSTANTS`, `DIRECTIVES_CONSTANTS`, `AI_MODELS`, `AI_PROVIDER_CONFIG`, `AI_MODEL_CONFIG`, `TTS_CONSTANTS`, `CHAT_CONSTANTS`, `ROUTES`, `AUTH_STATUSES`, `PROFILE_TABS`, `TTS_FALLBACK_VOICES`, `SSO_ERROR_MESSAGES`).

42. **`client/src/utils/avatarUtils.js`** *(Created in Phase 2)*
    - **Enhance (`Code Quality`):** Export shared `getInitials(user)` here alongside `getAvatarUrl(avatar)` and reuse it in BOTH `MuiAvatarMenu.jsx` and `ProfileHeaderHero.jsx` instead of duplicating initials derivation! Keep default export clean `{ getAvatarUrl, getInitials }`.

43. **`client/src/utils/imageOptimizer.js`** *(Created in Phase 2)*
    - **Harden (`lines 48-49`):** Guard `if (!image.naturalWidth || !image.naturalHeight) throw new Error('Selected image has invalid dimensions.');` before computing `minSide`/`targetSize`, and add `@throws` tag on `loadImageSource` (`Protocol 71`).

44. **`client/src/redux/features/apiSlice.js`** *(Created in Phase 2)*
    - **Fix 1 — Critical Reauth Loop Bug (`line 127`):** `baseQueryWithReauth` currently intercepts `401 INVALID_CREDENTIALS` returned by `PATCH /users/password` (wrong `currentPassword`) and `DELETE /users/account` (wrong `password`), triggering a spurious `POST /auth/refresh` and replaying the mutation! Fix:
      ```js
      if (
        result.error?.status === HTTP_STATUS.UNAUTHENTICATED &&
        result.error?.data?.errorCode !== 'INVALID_CREDENTIALS' &&
        !shouldSkipReauth(args)
      ) {
      ```
    - **Fix 2 — Dead JSDoc Param (`line 85`, `Protocol 30/71`):** Remove stale `getState?: Function` from `executeWithReauth`'s `@param` JSDoc since the implementation takes `{ dispatch, baseUrl }`.

45. **`client/src/redux/features/authSlice.js`** *(Created in Phase 2)*
    - **Fix 1 (`lines 60-64, 92`, `Protocols 30, 44`):** Remove dead unused `updateUserProfile` reducer and export.
    - **Fix 2 (`Protocol 71`):** Add `@typedef` / `@type` JSDoc contracts for `AuthState` and slice actions/selectors.

46. **`client/src/redux/features/userSlice.js`** *(Created in Phase 2)*
    - **Fix 1 (`line 292`, `Protocol 44`):** Purge compatibility alias `export const userSlice = userApiSlice;` — export canonical `userApiSlice`, hooks, and `default userApiSlice` exclusively!
    - **Fix 2 (`lines 143-147`):** Remove redundant `dispatch(logout())` inside `deleteAccount` `onQueryStarted` if already handled cleanly by `authSlice`'s `CLEAR_SESSION_ENDPOINTS` extraReducer (or keep ONLY `apiSlice.util.resetApiState()` inside `await queryFulfilled` cleanly documented) so `auth/logout` doesn't double-fire! Add `@constant` / `@type` JSDoc (`Protocol 71`).

47. **`client/src/redux/app/store.js`** *(Created in Phase 2)*
    - Audit `createPersistStorage` (Vite-ESM safe `window.localStorage` per `Protocol 77`) and add `@type` JSDoc on `authPersistConfig` and `rootReducer` (`Protocol 71`).

---

### 3.6. Frontend Entry, Routing, Guards, Layouts & Common (`client/*` — 12 Files)

48. **`client/src/main.jsx`** *(Modified in Phase 2)*
    - Verify clean entry bootstrap (`@fontsource/inter`, `@fontsource/noto-sans-ethiopic`, `PersistGate`, `AppTheme`, `LocalizationProvider`, `ErrorBoundary`, `ToastContainer`, `RouterProvider`). Ensure `@module` JSDoc completeness (`Protocol 71`).

49. **`client/src/App.jsx`** *(Modified in Phase 2)*
    - Verify `useSearchParams` `?auth=sso` toast + cleanup (`Protocol 73`) and update JSDoc return type consistency (`{import('react').ReactElement}`, `Protocol 71`).

50. **`client/src/router.jsx`** *(Created in Phase 2)*
    - **Fix Critical Routing / Dead UI Bug (`lines 40-61`):** Move `<PublicLayout>` out from underneath `<PublicRoute>` so:
      - `{ index: true, lazy: lazyPage(() => import('./pages/Landing.jsx')) }` mounts directly under `PublicLayout` (accessible to both guests AND authenticated users, unblocking `PublicLayout`'s authenticated `Dashboard` & `Sign Out` controls!).
      - `{ Component: PublicRoute, children: [{ path: 'login', ... }, { path: 'register', ... }] }` nests inside `PublicLayout`, continuing to redirect signed-in users away from `/login` and `/register`.

51. **`client/src/routes/ProtectedRoute.jsx`** *(Created in Phase 2)*
    - Audit SSO hydration race (`isSsoAuth = searchParams.get('auth') === 'sso'`, `skip: !isAuthenticated && !isSsoAuth`, loading spinner guard). Standardize JSDoc (`Protocol 71`).

52. **`client/src/routes/PublicRoute.jsx`** *(Created in Phase 2)*
    - **Fix JSDoc (`line 13`):** Update comment from `(/, /login, /register)` to `(/login, /register)` to match fixed `router.jsx` cleanly (`Protocol 71`).

53. **`client/src/layouts/Logo.jsx`** *(Created in Phase 2)*
    - Audit pure theme-token emblem and typography (`noWrap`, `Protocol 7, 29, 71`). Clean.

54. **`client/src/layouts/ThemeToggle.jsx`** *(Created in Phase 2)*
    - Audit `<IconButton size="small">` dark/light contrast with `inputs.js`; add `borderColor: 'divider', '&:hover': { borderColor: 'text.secondary' }` polish if dark-mode border differs from `divider`, and standardize JSDoc return type (`Protocol 71`).

55. **`client/src/layouts/MuiSidebar.jsx`** *(Created in Phase 2 — Sidebar UI & DOM Defects)*
    - **Fix 1 — Duplicate DOM Drawers & Hidden `MuiAvatarMenu` (`lines 217-262`, `Protocols 14, 15`):** Replace simultaneous CSS-hidden mounting of BOTH `<Drawer variant="temporary">` and `<Drawer variant="permanent">` with breakpoint-conditional mounting (`!isDesktop ? <Drawer variant="temporary" ... /> : <Drawer variant="permanent" ... />` without `keepMounted` cluttering inactive modal buttons inside the DOM!). This eliminates duplicate sidebar `MuiAvatarMenu` nodes and background focusable/hidden aria violations cleanly.
    - **Fix 2 — Theme-Native `<Drawer>` & Navigation `<List>` / `<ListItem>` UI (`lines 68-208, 224-258` vs `client/src/theme/customizations/navigation.js:169-174`, `dataDisplay.js`, `inputs.js`):**
      - Let `<Drawer>` inherit `navigation.js`'s `MuiDrawer.paper` surface (`backgroundColor: background.default`) cleanly instead of fighting it with hardcoded `bgcolor: 'background.paper'` on both the paper slot and inner wrapper (keep `borderRight: 1, borderColor: 'divider'`).
      - Fix top header chevron toggle `<IconButton size="small">` (`lines 70-93`): remove `inputs.js`'s heavy bordered square frame by giving header toggle buttons clean borderless transparent rest state (`border: 'none', bgcolor: 'transparent', '&:hover': { bgcolor: 'action.hover' }`), and align expanded header horizontal padding (`px: isMini ? 1 : 2`) cleanly with navigation icon & footer rails.
      - Replace ad-hoc `<List dense disablePadding>` + bloated 20-line `<ListItemButton>` `sx` + raw `<Typography sx={{ ml: 0.75 }}>` (`lines 131-196`) with theme-aligned `<List>` / `<ListItem disablePadding>` / `<ListItemButton>` / `<ListItemIcon>` / `<ListItemText>` leveraging `dataDisplay.js` defaults, `flex-start` horizontal alignment (`justifyContent: isMini ? 'center' : 'flex-start'`), compact clean spacing (`px: 1.5, gap: 1.25`, icon `minWidth: 0`), and `[aria-current="page"]` active state in both light & dark modes (zero `selected` prop per `Protocol 6`).

56. **`client/src/layouts/ProtectedLayout.jsx`** *(Created in Phase 2 — Missing Navigation Spinner & `100dvh` Lock)*
    - **Fix 1 — Restore `useNavigation()` Outlet Loading UI (`lines 8, 107-118`, matching V0 `AppShell.jsx:1845, 1949-1953`):** Import `useNavigation` from `'react-router'` and `LoadingSpinner` from `'../components/reusable/LoadingSpinner.jsx'`. Read `const navigation = useNavigation();` and wrap `<Outlet />` inside `<Box component="main">` cleanly:
      `{navigation.state === 'loading' ? <LoadingSpinner message="Navigating..." height="100%" /> : <Outlet />}`.
    - **Fix 2 — Restore `100dvh` / `100vh` Fallback Viewport Lock (`lines 61-69`, matching V0 `AppShell.jsx:1888-1896`):** Replace `height: '100%', width: '100%'` on the root shell `<Box>` with:
      ```jsx
      height: '100dvh',
      '@supports not (height: 100dvh)': {
        height: '100vh',
      },
      width: '100vw',
      maxWidth: '100%',
      overflow: 'hidden',
      ```
      and ensure the main content column & `<Box component="main">` use `flex: '1 1 0%', minHeight: 0` cleanly.
    - **Audit:** Keep `readInitialSidebarMode`, `handleToggleSidebarMode`, `handleMobileDrawerToggle`, `MuiAppbar variant="protected"`, `ThemeToggle`, `MuiAvatarMenu variant="appbar"`, and standardize JSDoc (`Protocol 71`).

57. **`client/src/layouts/PublicLayout.jsx`** *(Created in Phase 2 — Missing Navigation Spinner & `100dvh` Lock)*
    - **Fix 1 — Restore `useNavigation()` Outlet Loading UI (`lines 7, 151-162`, matching V0 `PublicLayout.jsx:2641, 2739-2743`):** Import `useNavigation` from `'react-router'` and `LoadingSpinner` from `'../components/reusable/LoadingSpinner.jsx'`. Read `const navigation = useNavigation();` and wrap `{children ?? <Outlet />}` inside `<Box component="main">` cleanly:
      `{navigation.state === 'loading' ? <LoadingSpinner message="Loading..." height="100%" /> : (children ?? <Outlet />)}`.
    - **Fix 2 — Restore `100dvh` / `100vh` Fallback Viewport Lock (`lines 44-52`, matching V0 `PublicLayout.jsx:2707-2714`):** Replace `height: '100%', width: '100%'` on the root `<Box>` with:
      ```jsx
      height: '100dvh',
      '@supports not (height: 100dvh)': {
        height: '100vh',
      },
      width: '100vw',
      maxWidth: '100%',
      overflow: 'hidden',
      ```
    - **Verify Unblocked Authenticated Header (`lines 55-101`):** With `router.jsx` fixed, signed-in visitors visiting `/` now render `Dashboard` + `Sign Out` controls cleanly! Keep `Logo` on `PublicLayout` navigating cleanly to `ROUTES.LANDING` (since `Dashboard` button sits directly in the right action bar when signed in), and verify mobile icon buttons (`display: { xs: 'inline-flex', sm: 'none' }`, `Protocol 10`) have clean borders/spacing under `inputs.js`.

58. **`client/src/components/common/GlobalErrorFallback.jsx`** *(Created in Phase 2)*
    - Audit `@mui/icons-material/ErrorOutlineOutlined` import, `alpha(theme.palette.error.main, 0.12)` token safety (`Protocol 7`), and JSDoc (`Protocol 71`). Clean.

59. **`client/src/components/common/RootHydrateFallback.jsx`** *(Created in Phase 2)*
    - Audit full-viewport `<LoadingSpinner height="100dvh" ... />` and JSDoc (`Protocol 71`). Clean.

---

### 3.7. Frontend Reusable Component Library (`client/src/components/reusable/*` — 12 Files)

60. **`client/src/components/reusable/ErrorBoundary.jsx`** *(Created in Phase 2)*
    - Audit `@mui/icons-material/ErrorOutlined`, theme-token Paper card, zero PropTypes (`Protocol 29`), and add missing `@returns` JSDoc on `render()` (`Protocol 71`).

61. **`client/src/components/reusable/LoadingSpinner.jsx`** *(Created in Phase 2)*
    - Audit `role="status"` / `aria-live="polite"`; ensure `SPINNER_SIZES` and `size` contract respect `Protocol 4` (`default: 'small'` for inline loaders, or document semantic viewport loader sizes cleanly).

62. **`client/src/components/reusable/MuiAppbar.jsx`** *(Created in Phase 2)*
    - Audit sticky top bar (`APPBAR_MIN_HEIGHT = 64`), `data-variant`, and JSDoc (`Protocol 71`). Clean.

63. **`client/src/components/reusable/MuiAvatarMenu.jsx`** *(Created in Phase 2)*
    - **Fix 1 — ARIA Controls ID Mismatch (`lines 98, 135, 199`, `Protocol 15`):** Replace mismatched `'operon-avatar-menu'` / `'operon-sidebar-avatar-menu'` strings with `const menuId = useId();` wired to BOTH trigger `aria-controls={open ? menuId : undefined}` AND `<Menu id={menuId} ... />`!
    - **Fix 2 — Sidebar Menu `transformOrigin` Opening to the Right (`lines 203-220`):** Currently `transformOrigin` sets `{ vertical: 'bottom', horizontal: collapsed ? 'left' : 'right' }`. When the left sidebar is expanded (`collapsed === false`), `horizontal: 'right'` causes the menu to open **leftward** back over the sidebar trigger instead of outward into the main canvas!
      - Set **`anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}`** (or `{ vertical: 'top', horizontal: 'right' }`) and **`transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}`** unconditionally when `variant === 'sidebar'` (`collapsed` must NEVER flip `horizontal` to `'right'`!), with clean offset (`ml: 0.75, mt: 0`) so the sidebar account menu ALWAYS opens cleanly **to the right** of the sidebar!
    - **Fix 3 — Theme Square-Box Clash Around Circular Avatar (`lines 94-117`):** Override `inputs.js` square shaded/bordered `MuiIconButton` cleanly on the avatar trigger:
      `sx={{ p: 0, width: 34, height: 34, border: 'none', bgcolor: 'transparent', borderRadius: '50%', '&:hover': { bgcolor: 'action.hover', borderColor: 'transparent' } }}`.
    - **Fix 4 — Reuse `getInitials` (`line 34`):** Import `getInitials` from `../../utils/avatarUtils.js` (`Code Quality`).
    - Ensure explicit `displayName = 'MuiAvatarMenu'` and full JSDoc (`Protocol 71`).

64. **`client/src/components/reusable/MuiButton.jsx`** *(Created in Phase 2)*
    - **Fix Default Button Type (`lines 18-29`):** Destructure `type` and apply `type={type ?? (rest.component || rest.to || rest.href ? undefined : 'button')}` so non-submit `<MuiButton>` actions inside `<form>` elements can never accidentally submit enclosing forms. Retain `size = 'small'`, `forwardRef`, and `displayName = 'MuiButton'`.

65. **`client/src/components/reusable/MuiConfirmDialog.jsx`** *(Created in Phase 2)*
    - Audit `onClose`, `confirmDisabled`, `loading`, native focus restoration (zero `disableEnforceFocus`/`disableRestoreFocus`, `Protocol 15, 76`), and dark-mode contrast on Cancel `<MuiButton variant="outlined" color="inherit">`.

66. **`client/src/components/reusable/MuiDialog.jsx`** *(Created in Phase 2)*
    - **Fix 1 — JSDoc (`lines 19-23`, `Protocol 71`):** Add full `@param` and `@returns` JSDoc annotations.
    - **Fix 2 — Header Close `<IconButton>` (`line 88`):** Keep header close button clean (`border: 'none', bgcolor: 'transparent'`) or harmonious with header background. Verify safe `slotProps.paper.sx` array merge and mobile full-screen breakpoint (`Protocol 9`).

67. **`client/src/components/reusable/MuiEmptyState.jsx`** *(Created in Phase 2)*
    - Audit canonical `description` prop (`Protocol 44`), dashed Paper styling, theme tokens (`Protocol 7`), and JSDoc (`Protocol 71`). Clean.

68. **`client/src/components/reusable/MuiGoogleSsoButton.jsx`** *(Created in Phase 2)*
    - **Fix Button Height Compatibility (`lines 56, 62`):** Because `inputs.js` fixes `MuiButton size="small"` height to `'2.25rem'`, add `minHeight: 36, height: 'auto'` alongside `py: 0.85` so label text never clips if wrapping occurs on narrow viewports. Verify `type = 'button'` + `displayName = 'MuiGoogleSsoButton'`.

69. **`client/src/components/reusable/MuiIntegrationCard.jsx`** *(Created in Phase 2)*
    - **Fix 1 — Use Theme `MuiCard` / `MuiCardContent` Directly (`lines 80-90`, `surfaces.js:65-119`):** Drop `p: 0, borderRadius: 2, bgcolor: 'background.paper', boxShadow: 'none'` from `<Card variant="outlined">` AND drop `p: { xs: 2, sm: 3 }` from `<CardContent>` (letting `<Card variant="outlined">` hold padding cleanly — optionally `p: { xs: 2, sm: 3 }` on `<Card>` itself with bare `<CardContent>`, eliminating `surfaces.js:102` bottom-padding collapse and verbose custom `sx`!).
    - **Fix 2 — Icon Alignment `flex-start` (`line 99`):** Change `<Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 0 }}>` to **`alignItems: 'flex-start'`** (`line 96` already uses `alignItems: 'flex-start'` on `xs`, align header cleanly on all viewports) so the integration icon aligns to the top-start of Title + Status Chips + Subtitle rather than floating vertically!
    - **Fix 3 — Clipped Badge `<Chip>` (`line 138`):** Keep compact wrap styling (`maxWidth: '100%', height: 'auto', minHeight: 22, maxHeight: 'none', '& .MuiChip-label': { whiteSpace: 'normal', wordBreak: 'break-all' }`) ONLY for multi-word/long cloud names where `dataDisplay.js:186` `maxHeight: 20` would clip.

70. **`client/src/components/reusable/MuiStatusChip.jsx`** *(Created in Phase 2)*
    - **Fix 1 — JSDoc (`lines 27-31`, `Protocol 71`):** Add `@param` and `@returns` annotations.
    - **Fix 2 — Chip Height / Icon Alignment (`lines 40-56`):** Add `height: 'auto', minHeight: 22, maxHeight: 'none', py: 0.25, '& .MuiChip-icon': { fontSize: 14 }` so icons (`CheckCircleOutlinedIcon`, `WarningAmberIcon`) align symmetrically without clipping under `dataDisplay.js:186`.

71. **`client/src/components/reusable/MuiTextField.jsx`** *(Created in Phase 2)*
    - **Fix 1 — Square Box Adornment Clash (`lines 69, 82`):** Style internal password-toggle & clear `<IconButton size="small" edge="end">` cleanly (`sx={{ width: 28, height: 28, p: 0.5, border: 'none', bgcolor: 'transparent', '&:hover': { bgcolor: 'action.hover' } }}`) so `inputs.js` doesn't render a shaded square tile inside the `2.25rem` text input!
    - **Fix 2 — Missing `onMouseDown={(e) => e.preventDefault()}` (`lines 69-85`):** Add `onMouseDown={(e) => e.preventDefault()}` on both `IconButton`s (matching V0) so clicking the eye/clear button keeps input focus cleanly without triggering premature `onBlur` validation errors!
    - **Fix 3 — Password Inference (`line 48`):** Use `const effectiveIsPassword = isPassword || type === 'password';` (matching V0 `MuiTextField.jsx:33454`).
    - **Fix 4 — JSDoc (`lines 16-20`, `Protocol 71`):** Add complete `@param` and `@returns` JSDoc annotations cleanly (verify `type`, `isPassword`, `startAdornment`, `endAdornment`, `onClear`, `slotProps`, `size`, `fullWidth`, `variant`).
    - **Fix 5 — Floating Label + `startAdornment` Overlap Check (`MuiAccountTab` / `ProfileSecurityTab` / `Login` / `Register`):** Because `inputs.js:420-476` sets fixed `height: '2.25rem'` (`36px`) and `padding: '8px 12px'` on `MuiOutlinedInput`, avoid pairing floating `<InputLabel>` + `startAdornment` inside cramped `MuiTextField` instances where labels overlap icons — prefer external `<FormLabel>` (`inputs.js:524-533`) above `<MuiTextField>` cleanly in Profile forms (or ensure clean label shrink / non-overlapping layout where floating labels are kept!).

---

### 3.8. Frontend Landing Components (`client/src/components/landing/*` — 4 Files)

72. **`client/src/components/landing/LandingHero.jsx`** *(Created in Phase 2)*
    - **Fix Button Height (`lines 86, 96`):** Pair `py: 1` with `minHeight: 36, height: 'auto'` cleanly over `inputs.js` fixed `height: '2.25rem'`. Add `@returns` JSDoc (`Protocol 71`). Verify `<Chip>` (`line 33`) height (`maxHeight: 28`) and center alignment in light & dark mode.

73. **`client/src/components/landing/LandingFeaturesDeck.jsx`** *(Created in Phase 2)*
    - **Fix Card Spacing via Theme `surfaces.js` (`line 92`):** Let `<Card variant="outlined">` + bare `<CardContent>` inherit `surfaces.js` directly (drop conflicting `<Card sx={{ p: 0 }}>` / custom `<CardContent>` padding overrides so bottom padding never collapses to `0px`). Add `@returns` JSDoc (`Protocol 71`).

74. **`client/src/components/landing/LandingArchitectureShowcase.jsx`** *(Created in Phase 2)*
    - Add `@returns` JSDoc (`Protocol 71`). Verify responsive 3-column Grid layout and Paper padding (`p: { xs: 3, sm: 5 }`).

75. **`client/src/components/landing/LandingFooter.jsx`** *(Created in Phase 2)*
    - Add `@returns` JSDoc (`Protocol 71`). Verify `mt: 'auto'` footer alignment.

---

### 3.9. Frontend Profile & Integration Components (`client/src/components/profile/*` — 11 Files)

> **Cross-Tab UI Streamlining & Theme Alignment Mandate (Applies to ALL `#76–#86`):**
> 1. **Icons MUST be `flex-start`:** Every card header, section header, callout/notice box, checklist row, model/STT card row, and danger-zone header across ALL Profile tabs MUST align icons cleanly at the start (`alignItems: 'flex-start'`, `justifyContent: 'flex-start'`).
> 2. **Use `client/src/theme/*` Natively via Proper Component Props (Zero Massive Custom `sx`):** Keep 100% of existing business logic/functionality intact, strip repetitive card `sx` (`p: 0, borderRadius: 2, bgcolor: 'background.paper', borderColor: 'divider', boxShadow: 'none'`), strip custom `<CardContent sx={{ p: ... }}>` overrides fighting `surfaces.js:102`, drop manual responsive `fontSize` overrides in favor of theme `Typography` variants (`subtitle1`, `subtitle2`, `body2`, `caption`), consolidate repeated 12-line `alpha(...)` info-box `<Stack>` blocks into one clean shared helper/callout pattern (`alignItems: 'flex-start'`), and standardize form fields with `<FormControl fullWidth>` + `<FormLabel>` (styled natively by `inputs.js:524-533`) paired cleanly with `<MuiTextField>` instead of cramped floating labels + `startAdornment` or ad-hoc `<Typography>` captions!

76. **`client/src/components/profile/ProfileHeaderHero.jsx`** *(Created in Phase 2 — Breadcrumb & Back-Button Fix)*
    - **Fix 1 — REMOVE Back Button Completely (`lines 71-77, 161-190`):** Delete BOTH the desktop `<MuiButton startIcon={<ArrowBackIcon />}>Back</MuiButton>` and the mobile `<IconButton><ArrowBackIcon /></IconButton>`, delete `handleBack`, and remove unused `ArrowBackIcon` / `MuiButton` imports (keep `useNavigate` only for redirecting to `?tab=cloud-integrations` when Cloudinary is not configured).
    - **Fix 2 — Fix Header `<Breadcrumbs>` (`lines 156-221`):** Remove the awkward right-pushed `justifyContent: 'space-between'` row and render `<Breadcrumbs separator={<NavigateNextIcon fontSize="small" />} aria-label="Breadcrumb navigation">` cleanly **left-aligned (`justifyContent: 'flex-start'`, `mb: 1.5`)**:
      - `<MuiLink component={Link} to={ROUTES.DASHBOARD} variant="body2" color="text.secondary" underline="hover">Dashboard</MuiLink>` -> `Profile & Settings` -> optional `activeTabLabel` prop (`Typography variant="body2" color="text.primary" sx={{ fontWeight: 600 }}`, passed from `Profile.jsx`)!
    - **Fix 3 — Theme `surfaces.js` Card & `flex-start` Layout (`lines 223-238`):** Pass `<Card variant="outlined">` + bare `<CardContent>` directly (eliminating `p: 0` + collapsed bottom padding), and set the outer avatar + identity row to `alignItems: 'flex-start'`!
    - **Fix 4 — Shared `getInitials` & Borderless Avatar Action (`lines 68, 341-349`):** Import `getInitials(user)` from `../../utils/avatarUtils.js` (`Code Quality`), keep `<IconButton size="small" color="error">` borderless/transparent at rest, and keep wrapped `<Chip size="small" />` unclipped (`height: 'auto', minHeight: 22, maxHeight: 'none'` for `user.position` when wrapping).

77. **`client/src/components/profile/ProfileAccountTab.jsx`** *(Created in Phase 2)*
    - **Fix 1 — Theme-Native Card, Leading `flex-start` Header & `FormLabel` Inputs (`lines 89-205`):** Pass `<Card variant="outlined">` + bare `<CardContent>` (`surfaces.js`), add a consistent `flex-start` icon + title/subtitle header (`<PersonOutlinedIcon fontSize="small" color="primary" />`) matching the rest of the Profile tabs, and pair `<FormControl fullWidth>` + `<FormLabel>` with clean `<MuiTextField>` inputs (removing cramped floating `label` + `startAdornment` overlaps while keeping icons cleanly placed or in section headers).
    - **Fix 2 — Preserve Validation Parity:** Keep `firstName`/`lastName`/`email`/`position` `maxLength` bounds & RHF rules mirroring `userValidation.js` (`USER_NAME_LENGTH`, `EMAIL_REGEX`, `POSITION_MAX_LENGTH`).

78. **`client/src/components/profile/ProfileSecurityTab.jsx`** *(Created in Phase 2)*
    - **Fix 1 — Theme-Native Card, Leading `flex-start` Header & `FormLabel` Inputs (`lines 78-174`):** Pass `<Card variant="outlined">` + bare `<CardContent>`, add clean `flex-start` `<LockOutlinedIcon fontSize="small" color="primary" />` card header row, replace repetitive custom inline info banner `sx` with the shared `flex-start` info callout helper, and standardize `<FormControl fullWidth>` + `<FormLabel>` + `<MuiTextField isPassword>` cleanly!
    - **Fix 2 — Dynamic Password Mismatch Re-Validation (`lines 158-188`):** Subscribe `onChange` or pass `deps: ['confirmPassword']` inside `register('newPassword', ...)` so changing `newPassword` immediately refreshes any mismatch error on `confirmPassword` cleanly!

79. **`client/src/components/profile/ProfileDangerZone.jsx`** *(Created in Phase 2)*
    - **Fix 1 — Theme-Native Card & `flex-start` Icon (`lines 133-152`):** Use `<Card variant="outlined">` + bare `<CardContent>` (`borderColor: 'error.main'` minimal accent) without overriding `CardContent` padding, and align the `<WarningAmberIcon color="error" fontSize="small" />` header & action rows cleanly with **`alignItems: 'flex-start'`**.
    - **Fix 2 — Partial Reset Tolerance (`lines 65-99`):** Replace `Promise.all` inside `handleConfirmResetDefaults` with `Promise.allSettled` reporting all-succeeded / partial-warning / total-failure identically to `ProfileDirectivesTab.jsx`.

80. **`client/src/components/profile/ProfileAgentConfigTab.jsx`** *(Created in Phase 2)*
    - **Fix 1 — Theme-Native Cards Across Outer & All 6 Inner Cards (`lines 506-916`):** Strip `<Card sx={{ p: 0, ... }}>` + `<CardContent sx={{ p: ... }}>` overrides across outer + model/temperature/thinking/language/STT cards! Use `<Card variant="outlined">` + bare `<CardContent>` cleanly (`surfaces.js` owns padding, border, radius, light/dark surface — passing ONLY clean selected border/highlight props on selectable cards!). Zero collapsed `0px` bottom padding anywhere!
    - **Fix 2 — Streamline UI & Enforce `flex-start` Icons (`lines 241, 517, 549, 606, 670, 718, 753, 810, 863, 920`):** Set ALL section title rows, selectable model card headers, Reasoning Token Budget header (with multi-line subtitle!), temperature header, TTS header, BYOK header, and no-thinking info callout (`alignItems: 'flex-start'`) to top/start alignment; standardize `<FormControl>` / `<FormLabel>` for persona & BYOK fields, and keep `<Chip size="small" />` unclipped (`height: 'auto', minHeight: 22, maxHeight: 'none'`) where multi-word badges wrap.
    - **Fix 3 — Empty Persona Feedback (`line 457`):** If the user empties the persona field and submits, explicitly reset/normalize cleanly to `CHAT_CONSTANTS.DEFAULT_PERSONA` (with brief toast or visible update) rather than silently keeping a stale custom persona unexpectedly, OR warn cleanly if blank.
    - **Fix 4 — Explicit Button Type & Complete JSDoc (`lines 172, 211, 286, 332, 367`):** Pass `type="button"` explicitly on `Remove Saved Gemini Key` / `Remove Saved Addis Key` (`Protected` by `MuiButton` fix too) and add missing `@param` and `@returns` JSDoc tags on `PersonaInputField`, `ApiCredentialsSection`, and `AgentConfigEditorForm` (`Protocol 71`).

81. **`client/src/components/profile/ProfileDirectivesTab.jsx`** *(Created in Phase 2)*
    - **Fix 1 — CRITICAL BROKEN `Reset Defaults` (`lines 204-209, 675-682`):** Currently `handleResetTemplates` sets `.value = ''` then increments `templateResetKey`, which remounts `<ProfileReportTemplatesSection>` with the old non-empty `defaultSingle={initialTemplates?.singleBranch || ''}` & `defaultMulti` props — IMMEDIATELY restoring the saved templates instead of clearing them!
      **Fix cleanly:** Hold `[defaultSingle, setDefaultSingle]` and `[defaultMulti, setDefaultMulti]` in `DirectivesEditorForm` initialized from `initialTemplates` (which already remounts cleanly when `syncKey` changes on user save/fetch!), and inside `handleResetTemplates` set BOTH `setDefaultSingle('')` and `setDefaultMulti('')` + `setTemplateResetKey((k) => k + 1)` so remounted uncontrolled inputs AND DOM character counters cleanly initialize to `''` and `0`!
    - **Fix 2 — Theme-Native Card & `flex-start` Section Icons (`lines 240-264, 268, 365, 500, 565`):** Use `<Card variant="outlined">` + bare `<CardContent>` (`surfaces.js`) cleanly with leading card/section icons (`BlockIcon`, `SpellcheckIcon`, `RuleIcon`) and instruction rows aligned **`alignItems: 'flex-start'`**, plus shared `<FormLabel>` input styling!
    - **Fix 3 — Clunky Clear Adornment `<IconButton>`s (`lines 325-336, 441-452, 469-480, 636-647`):** Add `onMouseDown={(e) => e.preventDefault()}` and `sx={{ display: 'none', width: 28, height: 28, p: 0.5, border: 'none', bgcolor: 'transparent', '&:hover': { bgcolor: 'action.hover' } }}` to all 4 clear `<IconButton>`s (`clearWordBtnRef`, `clearMappingKeyBtnRef`, `clearMappingValBtnRef`, `clearInstructionBtnRef`), eliminating `inputs.js` square boxes inside text fields! Also style table Delete / inline Edit / Save / Cancel `<IconButton>`s (`lines 400, 545, 555, 579, 589`) cleanly without clashing row height bloat (`border: 'none', bgcolor: 'transparent'`).
    - **Fix 4 — Negative Word `<Chip>` Clipping (`line 300`):** Override `height: 'auto', minHeight: 24, maxHeight: 'none', py: 0.25` ONLY as needed so long negative words don't clip vertically under `dataDisplay.js:186`.
    - **Fix 5 — Replace Module Mutable Counter & Add JSDoc (`lines 56-60, 83-87`):** Replace `let ruleSeq = 0` module state cleanly with pure per-component `useId()` + local index/counter or `crypto.randomUUID()`, and add `@param` / `@returns` on `DirectivesEditorForm` (`Protocol 71`).

82. **`client/src/components/profile/ProfileReportTemplatesSection.jsx`** *(Created in Phase 2)*
    - Streamline section header (`alignItems: 'flex-start'` on `<DescriptionOutlinedIcon />`) and template `<FormLabel>`s cleanly. Works in tandem with fixed `ProfileDirectivesTab.jsx` (`defaultSingle` / `defaultMulti` reset to `''`). Verify `helperText` count initializes cleanly from `(defaultSingle || '').length` and `(defaultMulti || '').length` when `resetKey` changes.

83. **`client/src/components/profile/CloudIntegrationsTab.jsx`** *(Created in Phase 2)*
    - Audit `?google_auth=` toast handling & React Router `setSearchParams(nextParams, { replace: true })` preserving `?tab=cloud-integrations` (`Protocol 73`), with consistent section spacing (`Stack spacing={2.5}`). Clean.

84. **`client/src/components/profile/CloudinaryIntegrationCard.jsx`** *(Created in Phase 2)*
    - **Enhance (`Protocol 8` & UI Streamlining):** Add `maxLength` validation bounds (`100` for `cloudName` & `apiKey`, `200` for `apiSecret`) matching `integrationValidation.js:62-64, 122-124`. Use consistent `<FormLabel>` + `<MuiTextField>` layout and replace duplicated inline info box `sx` with the streamlined `flex-start` callout pattern. Benefits automatically from `MuiIntegrationCard` & `MuiTextField` fixes.

85. **`client/src/components/profile/GoogleDriveIntegrationCard.jsx`** *(Created in Phase 2)*
    - **Fix 1 — `flex-start` Icons Across Notices & Checklist (`lines 250, 286`):** Set `alignItems: 'flex-start'` on both the server-unconfigured warning row (`line 253`) and "What you get when connected" checklist icon rows (`line 286`), and consolidate notice callouts cleanly without 12-line inline `sx`.
    - **Fix 2 — OAuth Scope `<Chip>` Wrapping (`lines 225-230`):** Add compact responsive wrapping styling (`sx={{ maxWidth: '100%', height: 'auto', minHeight: 22, maxHeight: 'none', '& .MuiChip-label': { whiteSpace: 'normal', wordBreak: 'break-word' } }}`) over `dataDisplay.js:186` `maxHeight: 20`. Now 100% consistent with restored backend `DRIVE_SCOPES` (`drive.file`, `documents`, `spreadsheets`, `userinfo.email`).

86. **`client/src/components/profile/ProfileTelegramTab.jsx`** *(Created in Phase 2)*
    - **Fix 1 — Theme-Native Radio Cards, `flex-start` Icons & `<FormLabel>` Inputs (`lines 222-379`):** Pass `<Card variant="outlined">` + bare `<CardContent>` on both broadcast format selection cards (`Plain Text Markdown`, `High-Resolution Image Card`) so bottom padding never collapses and massive `p: 0` / custom `p` boilerplate disappears; standardize `<FormLabel>` above channel/token inputs; align setup requirement notice icons (`alignItems: 'flex-start'`) via the streamlined callout pattern.
    - **Fix 2 — Telegram Channel ID Format Validation & Error Binding (`lines 252-283`):** Import `TELEGRAM_CONSTANTS.CHANNEL_ID_REGEX` (`client/src/utils/constants.js`), validate non-empty `managementChatId`, `maintenanceChatId`, and `generalChatId` against `CHANNEL_ID_REGEX`, bind `error={Boolean(errors.*)}` and `helperText={errors.*?.message || '...'}`, and ensure clearing a field (`""`) clears the stored channel ID cleanly once `integrationValidation.js` is fixed (`Protocols 8, 27`).
    - **Fix 3 — Explicit `type="button"` on Test Bot Token button (`line 180`):** Prevent any accidental form submission alongside `MuiButton` default fix.

---

### 3.10. Frontend Pages (`client/src/pages/*` — 12 Files)

87. **`client/src/pages/Landing.jsx`** *(Created in Phase 2)*
    - Once `router.jsx` allows authenticated users onto `/`, verify `Landing.jsx` renders cleanly for both guests (`Log in` / `Sign up` + hero CTAs) and signed-in users (`Dashboard` + `Sign Out` in `PublicLayout`).

88. **`client/src/pages/Login.jsx`** *(Created in Phase 2)*
    - **Fix 1 — Theme-Native Card Spacing (`line 145`):** Use `<Card variant="outlined">` + bare `<CardContent>` (matching `surfaces.js` cleanly instead of `p: 0` + overridden `<CardContent>` bottom collapse).
    - **Fix 2 — JSX Indentation (`lines 169-232`):** Fix mis-aligned `<Box component="form" ...>` & Register link wrapper inside `<CardContent>`.
    - **Fix 3 — Stuck Google SSO Spinner on Back Navigation:** Add a `useEffect` listening for `pageshow` / `focus` resetting `setIsGoogleLoading(false)` (matching `GoogleDriveIntegrationCard.jsx:63-71`) so pressing browser Back from Google OAuth re-enables controls immediately.

89. **`client/src/pages/Register.jsx`** *(Created in Phase 2)*
    - **Fix 1 — Theme-Native Card Spacing (`line 121`):** Use `<Card variant="outlined">` + bare `<CardContent>` matching `surfaces.js` cleanly.
    - **Fix 2 — JSX Indentation (`lines 145-223`):** Fix mis-aligned `<Box component="form" ...>` & Login link wrapper inside `<CardContent>`.
    - **Fix 3 — Stuck Google SSO Spinner on Back Navigation:** Add matching `pageshow` / `focus` reset for `setIsGoogleLoading(false)`.
    - Verify `{ email, password }` strict 2-field payload (`Protocol 32`) & toast-only errors (`Protocol 33`).

90. **`client/src/pages/Profile.jsx`** *(Created in Phase 2 — Tabs UI & Theme Usage Fix)*
    - **Fix 1 — Remove Overriding `<Tabs>` / `<Tab>` Custom `sx` (`lines 102-151`, `navigation.js:192-235`):** Strip the ~30 lines of custom `sx` overriding `minHeight`, `py`, `px`, `mb: 0`, and `fontSize` on `& .MuiTab-root`! Let `<Tabs value={activeTab} onChange={handleTabChange} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile aria-label="Profile and Governance Tabs">` and `<Tab icon={tab.icon} iconPosition="start" label={tab.label} />` inherit `navigation.js` natively (keeping minimal `primary.main` indicator/selected polish and ensuring icon + label align cleanly `flex-start` without smashing `MuiTab` bottom margin against the indicator!).
    - **Fix 2 — Breadcrumb Context Sync:** Pass `activeTabLabel={TAB_ITEMS[activeTab]?.label}` to `<ProfileHeaderHero user={user} activeTabLabel={...} />` so left-aligned hero breadcrumbs accurately reflect `Dashboard > Profile & Settings > <Active Tab>`.
    - **Fix 3:** Keep `TAB_INDEX_MAP` / `TAB_NAME_MAP` / `TAB_ITEMS` module-private so `eslint-plugin-react-refresh` emits `0` warnings.

91. **`client/src/pages/NotFound.jsx`** *(Created in Phase 2)*
    - **Fix `Go Back` Fallback (`lines 34-36`):** Guard `handleGoBack` using `if (window.history.state && window.history.state.idx > 0) navigate(-1); else navigate(destinationRoute, { replace: true });` so opening an invalid URL directly in a fresh browser tab doesn't fail silently on `Go Back`.

92. **`client/src/pages/Dashboard.jsx`** *(Created in Phase 2)*
93. **`client/src/pages/Chat.jsx`** *(Created in Phase 2)*
94. **`client/src/pages/Branches.jsx`** *(Created in Phase 2)*
95. **`client/src/pages/BranchDetail.jsx`** *(Created in Phase 2)*
96. **`client/src/pages/Reports.jsx`** *(Created in Phase 2)*
97. **`client/src/pages/ReportDetail.jsx`** *(Created in Phase 2)*
98. **`client/src/pages/ReportEdit.jsx`** *(Created in Phase 2)*
    - For all **7 `MuiEmptyState` placeholder pages** (`Dashboard`, `Chat`, `Branches`, `BranchDetail`, `Reports`, `ReportDetail`, `ReportEdit`):
      - Audit responsive Container spacing (`py: { xs: 2, sm: 4, md: 5 }`), zero DOM prop warnings, clean `MuiButton` (`size="small"`), and standard JSDoc (`Protocol 71`). Ensure icon prop sizing (`sx={{ fontSize: 34 }}`) centers cleanly inside `MuiEmptyState`'s `72x72` circular badge across both light and dark modes.

---

## 4. Mandatory Post-Remediation Verification Gate (Zero Assumptions)

After completing EVERY fix in Section 3, execute ONLY the CLI/headless checks below from a fresh run and report ONLY observed outputs (live interactive browser testing belongs strictly to the Product Owner!):

1. **Backend Syntax & Env Verification (`npm run verify --workspace=backend`):**
   - Must check all backend JS files (`0` syntax errors) and pass `validateEnv`.
2. **Backend Full Automated Integration Suite (`npm run test:all --workspace=backend`):**
   - Runs BOTH `phase1-foundation.test.js` and expanded `phase2-auth-user.test.js` via `node --test` against live MongoDB Atlas (`0` failed, `0` skipped).
   - Confirm zero residual `*@operon-test.local` documents remain in MongoDB post-run (`Protocol 68`).
3. **Interactive VS Code REST Client Audit (`backend/tests/http/phase1-foundation.http` & `phase2-auth-user.http`):**
   - Verify pure VS Code REST Client (`humao.rest-client`) syntax (ZERO JetBrains `> {% client.test(...) %}` blocks), clean `###` delimiters, valid JSON (`Protocol 62`), accurate sequential cookie-jar flow (`Authorization: Bearer` tested while cookie-jar empty), and full 23-endpoint + legacy-404 coverage (`Protocol 24`).
4. **Client Static Linting (`npm run lint --workspace=client`):**
   - Must exit `0` with `0` errors and `0` warnings (`eslint .`).
5. **Root Full Verify & Clean Dist Hygiene (`npm run verify`):**
   - Must compile backend + Vite production bundle (`0` errors) and run `node scripts/cleanDist.js` leaving `client/dist/` removed cleanly.
6. **Product Owner Live Browser Verification Checklist (DO NOT Run Browser Subagent / DevTools Yourself):**
   - Present the Product Owner with a concise manual browser test checklist to verify locally via `npm run dev` (Light & Dark Modes + Desktop & Mobile `375px`):
     - **Public & Protected Layouts (`ProtectedLayout` & `PublicLayout`):** `100dvh` (`100vh` fallback) viewport fit with zero double scrollbars and `useNavigation()` loading fallback during route transitions; Landing `/` accessible when BOTH signed out AND signed in (`Dashboard` + `Sign Out` controls).
     - **Sidebar (`MuiSidebar`) & Avatar Menu (`MuiAvatarMenu`):** Expand/collapse header chevron + clean `<List>` theme contrast + single responsive drawer; sidebar avatar menu opens cleanly **to the right** into the main canvas in BOTH expanded and collapsed modes (`transformOrigin.horizontal = 'left'`).
     - **Auth Pages (`/login`, `/register`):** Theme-native card padding, borderless password toggle keeping input focus on click, Back navigation clearing SSO spinner.
     - **Profile Page (`/profile`) & ALL 6 Tabs:** Left-aligned `<Breadcrumbs>` with **no Back button** (`Dashboard > Profile & Settings > <Active Tab>`); theme-native `<Tabs>`/`<Tab iconPosition="start">`; ALL icons aligned `flex-start`; Account (`FormLabel` inputs), Security (wrong current password triggers toast without `/auth/refresh`, live password mismatch validation), Danger Zone (`flex-start` + `Promise.allSettled`), AI Agent Config (symmetrical theme cards, unclipped badges, Addis `thinkingBudget: 0` lock, non-submitting BYOK buttons), Directives & Templates (`Reset Defaults` stays empty, borderless clear buttons), Cloud Workspace (Cloudinary + Drive scope chip wrapping & `flex-start` checklist), and Telegram Channels (radio cards, regex validation & channel clear, non-submitting `Test Bot Token`).
7. **Update Tracking Files (`task_plan.md`, `findings.md`, `progress.md`, `docs/directory-structure.md`):**
   - Synchronize accurately using observed post-remediation CLI/test results ONLY (leaving live browser sign-off pending Product Owner confirmation).
8. **Zero-Commit Gate (`Protocol 25` & `Protocol 59`):**
   - **STOP** cleanly and present your verified CLI evidence summary + Product Owner Manual Browser Checklist. **DO NOT** run `git add`, `git commit`, or `git push`.
