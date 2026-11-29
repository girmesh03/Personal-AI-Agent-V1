# Task Plan: Personal AI Agent (Operon) V1 Platform Re-engineering

Use this file as the durable roadmap for the task. Create it before complex work and keep it current as phases change. Subsequent phases will be appended as they start without overriding existing historical records.

## Goal

Systematically re-engineer the functional capabilities of historical V0 into a production-grade, clean-slate Express 5 / React 19 / LangGraph V1 platform adhering strictly to all 78 Governing Protocols.

## Next Step

Await Product Owner pointer to Phase 3 target V0 files or domain scope on `main`.

## Current Phase

Phase 2: Auth, User, Profile & Frontend Foundation (Complete & Merged into `main`)

## Phases

### Phase 1: Foundational Architecture & Security Core

- [x] Analyze 13 Phase 1 core backend files from V0 baseline
- [x] Design clean-slate Express 5 setup, Mongoose 9 replica set connector, Winston PII logger, Zod 4 env validation
- [x] Implement AES-256-GCM envelope encryption utility (`crypto.js`) for BYOK and connector credentials
- [x] Implement dual-token JWT and secure cookie helpers (`token.js`) with dynamic durations
- [x] Implement Mongoose 9 User model (`User.js`) with Cloudinary/Drive/Telegram integrations and Protocol 37 directives
- [x] Implement Express 5 middleware pipeline (`authMiddleware.js`, `notFoundHandler.js`, `errorHandler.js`) without unused Multer handlers
- [x] Configure canonical `/api/v1` router and health endpoints; purge legacy aliases and static `/uploads`
- [x] Centralize shared multi-provider constants (`constants.js` 1-to-1 parity between backend and client) covering `HTTP_STATUS` (`NETWORK: 0`, `VALIDATION: 422`), `AI_PROVIDERS`, namespaced `AI_MODELS`, `AI_PROVIDER_CONFIG`, `AI_MODEL_CONFIG`, provider-aware `CHAT_CONSTANTS`, Addis Voices 2 `TTS_CONSTANTS`, `REPORT_CONSTANTS`, `AUTH_PROVIDERS`, and `TELEGRAM_FORMATS`, while keeping `BCRYPT_SALT_ROUNDS` / `JWT_EXPIRY` / `COOKIE_MAX_AGE` backend-only
- [x] Update `User.js` to consume centralized constants, persist `defaultProvider` and `defaultTemperature` on `settings.agentConfig`, and enforce provider-model capability invariants via `pre('validate')`
- [x] Install client state packages (`react-redux`, `redux-persist`, `@reduxjs/toolkit`)
- [x] Document current codebase tree in `docs/directory-structure.md`
- [x] Align `backend/tests/phase1-foundation.http` assertions with exact live server JSON envelopes
- [x] Re-verify post-edit checks (`verify`, client `lint`, live REST scenarios, and client dev boot)
- **Status:** complete

### Phase 2: Auth, User, Profile, Integrations & Frontend Foundation

- [x] Synchronize clean-slate directory map (`docs/directory-structure.md`) and ratify flat envelope rule (`Protocol 78` in `docs/Governing-rules.md`) on branch `phase-2-auth-user`
- [x] Upgrade Express 5 core (`env.js`, `crypto.js`, `token.js`, `CustomError.js`, `User.js`, `authMiddleware.js`, `errorHandler.js`, `app.js`, `constants.js`, `package.json`) with cookie-only auth, AES-256-GCM key derivation, body-parser guards (`400/413/415`), and in-place Mongo sanitization
- [x] Implement Zod 4 `.strict()` validation middleware (`validate.js` -> `req.validated`) and auth/user/integration validators (including RFC 9207 `iss` support on Google OAuth callbacks)
- [x] Implement native-fetch cloud services (`storageService.js`, `googleDriveService.js`, `telegramService.js`), `authService.js`, `userService.js`, controllers, and RESTful routes (`/auth`, `/users`, `/users/integrations/:service/*`)
- [x] Relocate/update `tests/http/phase1-foundation.http` and author `tests/http/phase2-auth-user.http` plus automated `node:test` suites (`tests/integration/phase1-foundation.test.js`, `tests/integration/phase2-auth-user.test.js`) with `*@operon-test.local` teardown hygiene
- [x] Implement client Redux Toolkit store (`redux/app/store.js`, `redux/features/{apiSlice,authSlice,userSlice}.js`) with single-flight cookie refresh mutex, zero response normalization (`Protocol 78`), and synchronous `extraReducers` session hydration
- [x] Implement router, guards, public/protected layouts (`ProtectedLayout`, `PublicLayout`, `MuiSidebar`, `Logo`, `ThemeToggle`), 12 reusable Material UI v9 components (incl. shared `MuiIntegrationCard`), Landing showcase, Auth views, 6-tab Profile workspace (`Option A Direct-to-Cloudinary`, unified BYOK `agent-config`, canonical `userInstructions`, Three-Tier account deletion), and 7 `MuiEmptyState` placeholder pages
- [x] Fix Google SSO callback `iss` 422, synchronous SSO hydration redirect race, MUI v9 `Stack`/`Grid`/`Typography` DOM-prop warnings, React 19 `eslint-plugin-react-hooks` checks, and modal focus restoration props
- [x] Execute Phase 2 Remediation: complete `uploadBufferToDrive` / `ensureRootFolder` / `DRIVE_SCOPES`, restore `-100` negative Telegram normalization + clear validation, consolidate explicit `integrationController` errors & `ZodType`/JSDoc contracts, rewrite `.http` suites in pure VS Code REST Client syntax + expand 10-test `node:test` integration parity, fix `baseQueryWithReauth` `INVALID_CREDENTIALS`, unblock Landing `/`, restore `100dvh` + `useNavigation()` fallback, refactor `MuiSidebar` to single theme-native Drawer + `<List>`/`<ListItemText>`, fix `MuiAvatarMenu` right-opening `transformOrigin` + `useId()`, strip overriding `MuiCard`/`<Tabs>` CSS fights cleanly using `client/src/theme/*` natively + `<FormLabel>` + `<InfoCallout>` + `flex-start` icon alignment, remove `ProfileHeaderHero` Back button, fix `ProfileDirectivesTab` Reset Defaults & `ProfileAgentConfigTab` blank persona reset, and sync `78`-protocol docs
- [x] Verify backend syntax (`npm run verify --workspace=backend`), automated integration tests (`npm run test:all --workspace=backend`), client lint (`npm run lint --workspace=client`), and root production verify (`npm run verify` with `client/dist/` cleaned)
- **Status:** complete

*(Next phases will be appended here as designated by the Product Owner without overriding).*

## Key Questions

1. **How should Google Gemini and regional models be configured in LangChain?**  
   *Answer:* Use clean Protocol 28 identifiers (`gemini-3.1-flash-lite`, `gemini-3.8-flash`, `gemini-3-flash-preview`, `addis-1`) without speculative proxy URLs, and never reference `@langchain/google-genai`.
2. **How should user media assets be persisted?**  
   *Answer:* Cloudinary is the exclusive cloud storage backend for user avatars and attachments; zero local application server `/uploads` filesystem access is permitted.
3. **What constants belong in `constants.js` at Phase 1?**  
   *Answer:* Shared cross-layer contracts (`HTTP_STATUS` including `NETWORK: 0` and `VALIDATION: 422`, `EMAIL_REGEX`, `USER_NAME_LENGTH`, `PASSWORD_MIN_LENGTH`, `AUTH_PROVIDERS`, `SUPPORTED_AUTH_PROVIDERS`, `AI_PROVIDERS`, `SUPPORTED_AI_PROVIDERS`, `AI_MODELS`, `SUPPORTED_AI_MODELS`, `MODEL_PROVIDER_MAP`, `AI_MODEL_LABELS`, `AI_PROVIDER_CONFIG`, `AI_MODEL_CONFIG`, `STT_ENGINES`, `SUPPORTED_STT_ENGINES`, `STT_ENGINE_LABELS`, `TTS_CONSTANTS`, `CHAT_CONSTANTS`, `REPORT_CONSTANTS`, `TELEGRAM_FORMATS`, `SUPPORTED_TELEGRAM_FORMATS`) belong in `backend/src/utils/constants.js` and `client/src/utils/constants.js` in strict 1-to-1 parity. Backend-only security mechanics (`BCRYPT_SALT_ROUNDS` in `User.js`, `JWT_EXPIRY` and `COOKIE_MAX_AGE` in `token.js`) remain server-only.

## Decisions Made

| Decision | Rationale |
| :--- | :--- |
| Embedded Mongoose transforms directly in `User.js` | User explicitly instructed that `schemaOptions.js` was not requested; embedding transforms isolates User schema concerns cleanly. |
| Replaced Morgan with native Express logger streaming to Winston | Morgan was not installed in `backend/package.json`; native middleware provides zero extra dependencies and streams directly to Winston's PII-sanitized logger. |
| Dynamic JWT and cookie lifespans via `parseDurationToMs` | Avoids hardcoding static millisecond literals; respects environment configuration in `backend/.env`. |
| Envelope encryption at rest for BYOK and connector credentials | Enforces Protocol 22: API keys and secrets stored as AES-256-GCM ciphertexts with `select: false`. |
| 1-to-1 constants parity with client | Enforces Protocol 8 & 27: prevents contract drift between server and client while keeping both free of unused bloat. |

## Errors Encountered

| Error | Attempt | Resolution |
| :--- | :--- | :--- |
| `ERR_MODULE_NOT_FOUND` on `morgan` in `app.js` | 1 | Replaced `morgan` import with lightweight native Express logging middleware streaming to Winston `logStream`. |
| PowerShell `&&` syntax failure in terminal commands | 1 | Replaced `&&` statement separators with PowerShell `;` syntax. |
| Flat single-provider constants & missing `User.js` imports | 2 | Refactored `constants.js` (1-to-1 backend/client parity) with provider-namespaced `AI_MODELS`, `AI_PROVIDER_CONFIG`, `AI_MODEL_CONFIG`, provider-aware `CHAT_CONSTANTS`, Addis Voices 2 `TTS_CONSTANTS`, and shared validation bounds; updated `User.js` with `defaultProvider`, `defaultTemperature`, and `pre('validate')` guard. |

## Pending Investigations (Resolved for Phase 1; Runtime Wiring in Agent Phase)

### 1. Re-evaluation of `AI_MODELS` & `CHAT_CONSTANTS`
- **Flagged Date:** 2026-11-19
- **Status:** RESOLVED AT CONSTANTS & SCHEMA LEVEL (`AI_PROVIDER_CONFIG` / `AI_MODEL_CONFIG` / `User.js` pre-validate) — pending LangChain runtime adapter wiring in Phase 5.
- **Resolution Notes:**
  1. Never reference `@langchain/google-genai`; use `@langchain/google` for Google Gemini and native/OpenAI-compatible `AI_PROVIDER_CONFIG.addis` transport metadata for Addis AI (`addis-1`).
  2. Separated provider-level capabilities strictly required by LangChain `@langchain/google` (`ChatGoogle`) and `@langchain/openai` (`ChatOpenAI`) (`maxRetries`, `baseURL` on Addis, `thinking`, `vision`, `thinkingBudget`, `temperature`, `failoverChain`) and per-model defaults (`AI_MODEL_CONFIG`) cleanly inside `constants.js`.
  3. Added `defaultProvider` and `defaultTemperature` to `User.settings.agentConfig` with `pre('validate')` consistency checks.

## Notes

- Phase 1 and Phase 2 deliverables are verified and merged cleanly into `main` under explicit Product Owner authorization (Protocols 25 & 59).
- Subsequent phases will be appended sequentially to this file as they are initiated.
