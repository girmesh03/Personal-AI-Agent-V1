```text
Personal-AI-Agent-V1/
├── .agents/
├── backend/
│   ├── scripts/
│   │   ├── killPort.js
│   │   └── verifyCodebase.js
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js
│   │   │   ├── env.js
│   │   │   └── logger.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── integrationController.js
│   │   │   └── userController.js
│   │   ├── errors/
│   │   │   └── CustomError.js
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js
│   │   │   ├── errorHandler.js
│   │   │   ├── notFoundHandler.js
│   │   │   └── validate.js
│   │   ├── models/
│   │   │   └── User.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── index.js
│   │   │   ├── integrationRoutes.js
│   │   │   └── userRoutes.js
│   │   ├── services/
│   │   │   ├── authService.js
│   │   │   ├── googleDriveService.js
│   │   │   ├── storageService.js
│   │   │   ├── telegramService.js
│   │   │   └── userService.js
│   │   ├── utils/
│   │   │   ├── constants.js
│   │   │   ├── crypto.js
│   │   │   └── token.js
│   │   ├── validations/
│   │   │   ├── authValidation.js
│   │   │   ├── integrationValidation.js
│   │   │   └── userValidation.js
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   ├── http/
│   │   │   ├── phase1-foundation.http
│   │   │   └── phase2-auth-user.http
│   │   └── integration/
│   │       ├── phase1-foundation.test.js
│   │       └── phase2-auth-user.test.js
│   └── package.json
├── client/
│   ├── public/
│   │   ├── favicon.ico
│   │   ├── favicon.svg
│   │   └── icons.svg
│   ├── scripts/
│   │   ├── cleanDist.js
│   │   └── killPort.js
│   ├── src/
│   │   ├── assets/
│   │   │   ├── hero.png
│   │   │   ├── notFound_404.svg
│   │   │   ├── react.svg
│   │   │   └── vite.svg
│   │   ├── components/
│   │   │   ├── common/
│   │   │   │   ├── GlobalErrorFallback.jsx
│   │   │   │   └── RootHydrateFallback.jsx
│   │   │   ├── landing/
│   │   │   │   ├── LandingArchitectureShowcase.jsx
│   │   │   │   ├── LandingFeaturesDeck.jsx
│   │   │   │   ├── LandingFooter.jsx
│   │   │   │   └── LandingHero.jsx
│   │   │   ├── profile/
│   │   │   │   ├── CloudIntegrationsTab.jsx
│   │   │   │   ├── CloudinaryIntegrationCard.jsx
│   │   │   │   ├── GoogleDriveIntegrationCard.jsx
│   │   │   │   ├── ProfileAccountTab.jsx
│   │   │   │   ├── ProfileAgentConfigTab.jsx
│   │   │   │   ├── ProfileDangerZone.jsx
│   │   │   │   ├── ProfileDirectivesTab.jsx
│   │   │   │   ├── ProfileHeaderHero.jsx
│   │   │   │   ├── ProfileReportTemplatesSection.jsx
│   │   │   │   ├── ProfileSecurityTab.jsx
│   │   │   │   └── ProfileTelegramTab.jsx
│   │   │   └── reusable/
│   │   │       ├── ErrorBoundary.jsx
│   │   │       ├── InfoCallout.jsx
│   │   │       ├── LoadingSpinner.jsx
│   │   │       ├── MuiAppbar.jsx
│   │   │       ├── MuiAvatarMenu.jsx
│   │   │       ├── MuiButton.jsx
│   │   │       ├── MuiConfirmDialog.jsx
│   │   │       ├── MuiDialog.jsx
│   │   │       ├── MuiEmptyState.jsx
│   │   │       ├── MuiGoogleSsoButton.jsx
│   │   │       ├── MuiIntegrationCard.jsx
│   │   │       ├── MuiStatusChip.jsx
│   │   │       └── MuiTextField.jsx
│   │   ├── layouts/
│   │   │   ├── Logo.jsx
│   │   │   ├── MuiSidebar.jsx
│   │   │   ├── ProtectedLayout.jsx
│   │   │   ├── PublicLayout.jsx
│   │   │   └── ThemeToggle.jsx
│   │   ├── pages/
│   │   │   ├── BranchDetail.jsx
│   │   │   ├── Branches.jsx
│   │   │   ├── Chat.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Landing.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── NotFound.jsx
│   │   │   ├── Profile.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── ReportDetail.jsx
│   │   │   ├── ReportEdit.jsx
│   │   │   └── Reports.jsx
│   │   ├── redux/
│   │   │   ├── app/
│   │   │   │   └── store.js
│   │   │   └── features/
│   │   │       ├── apiSlice.js
│   │   │       ├── authSlice.js
│   │   │       └── userSlice.js
│   │   ├── routes/
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── PublicRoute.jsx
│   │   ├── theme/
│   │   │   ├── customizations/
│   │   │   │   ├── charts.js
│   │   │   │   ├── dataDisplay.js
│   │   │   │   ├── dataGrid.js
│   │   │   │   ├── datePickers.js
│   │   │   │   ├── feedback.js
│   │   │   │   ├── index.js
│   │   │   │   ├── inputs.js
│   │   │   │   ├── navigation.js
│   │   │   │   └── surfaces.js
│   │   │   ├── AppTheme.jsx
│   │   │   ├── themePrimitives.js
│   │   │   └── useThemeMode.js
│   │   ├── utils/
│   │   │   ├── avatarUtils.js
│   │   │   ├── constants.js
│   │   │   └── imageOptimizer.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── router.jsx
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── docs/
│   ├── Backend-Personal-AI-Agent-V0-Codebase.md
│   ├── Client-Personal-AI-Agent-V0-Codebase.md
│   ├── directory-structure.md
│   ├── Governing-rules.md
│   └── V1-Phase2-Auth-User-Remediation-Prompt.md
├── .gitignore
├── AGENTS.md
├── findings.md
├── MASTER_PROMPT.md
├── package-lock.json
├── package.json
├── progress.md
├── README.md
├── skills-lock.json
└── task_plan.md
```
