# My Money — Personal Finance App

 > **My Money Next:** [Frontend Modernisation Programme](docs/FRONTEND_MODERNIZATION_PLAN.md) describes the approved parallel frontend/PWA modernisation direction. The mock-only React/TypeScript/Vite foundation is deployed to the separate Cloudflare Pages Preview project for frontend testing only. Use [Current Staging Operations](docs/CURRENT_STAGING_OPERATIONS.md) for the latest verified testing URL, automatic preview workflow, resource inventory and safety boundaries. Backend integration and production changes remain gated.

> **Contributor / AI-agent start here:** Read [AGENTS.md](AGENTS.md) first, then follow Section 0 of the [Frontend Modernisation Plan](docs/FRONTEND_MODERNIZATION_PLAN.md). It explains the mandatory read order, verified current state, approval boundaries and the exact next permitted step. Do not rely on chat history.
>
> **Product preservation rule (DEC-036):** My Money Next is the same product with a better experience, not a reduced rewrite. Current `main` is the functional reference. Preserve existing features and financial behaviour while upgrading UI/UX; classify and document every intentional change or deferral. See Section 14 of the modernisation plan and the mandatory PR template.
>
> **Staging isolation design:** [FM-02 — My Money Next Staging Isolation Remediation Design](docs/FM-02_STAGING_ISOLATION_DESIGN.md) records the approved target architecture. The new frontend foundation is mock-only; backend integration and deployment remain gated on verified isolation and separate approval.
>
> **Project documentation:** [AI Assistant Development Workflow & Project Progress](docs/AI_ASSISTANT_DEVELOPMENT_WORKFLOW.md) records the current production assistant scope, next milestone, safety boundaries and overall project handover. [Product Roadmap](docs/PRODUCT_ROADMAP.md) defines direction and priorities; [Feature Register](docs/FEATURE_REGISTER.md) tracks agreed scope and completion; [Enhancement Backlog](docs/ENHANCEMENT_BACKLOG.md) preserves future ideas; [Decision Log](docs/DECISION_LOG.md) records important product decisions; [Cloudflare Infrastructure Audit](docs/CLOUDFLARE_INFRASTRUCTURE_AUDIT.md) preserves the infrastructure snapshot and isolation risks; [Legacy Documentation Consistency Audit](docs/LEGACY_DOCUMENTATION_CONSISTENCY_AUDIT.md) records the latest cross-document review and unresolved status questions. [FM-01K Workspace Sync Implementation](docs/FM-01K_WORKSPACE_SYNC_IMPLEMENTATION.md) records the approved staging-only backend integration, implementation boundaries and remaining release gates. Contributors and AI coding agents must read [AGENTS.md](AGENTS.md) before making changes. Use the [pull request template](.github/PULL_REQUEST_TEMPLATE.md) for every PR.


A responsive personal finance tracker designed for iPhone Safari and desktop browsers.

## Included
- Dashboard with monthly income, expenses, investment contributions and surplus.
- Net worth = bank/cash account balances + asset values − liabilities.
- Purpose-based accounts (emergency, insurance, home-loan prepayment, daily spending, investments, general savings, other).
- Manual income, expense, investment and transfer entry.
- Transfers debit one account and credit another; they are not income or expenses.
- Assets: mutual funds, stocks, EPF/PPF, gold, property and other.
- Liabilities: home loan, personal/vehicle loans, credit-card dues and other.
- JSON backup export and restore.
- Responsive layout, installable PWA manifest and offline service worker.

## Legacy V1 application (reference only)

The instructions below describe the original static V1 application. They do not describe the current My Money Next frontend or its storage/sync behaviour. Use the Next-specific notes below when working with `frontend-next/`.

## Run locally — legacy V1
Open `index.html` in a modern browser. Some PWA installation/offline features require HTTPS hosting.

## Put it on your iPhone (no Mac required)
1. Create a private GitHub repository and upload `index.html`, `manifest.webmanifest`, and `sw.js`.
2. In repository Settings → Pages, publish the main branch (root folder).
3. Open the published HTTPS URL in Safari on your iPhone.
4. Tap Share → Add to Home Screen → Add.
5. Launch My Money from the Home Screen.

Alternative: host the folder on any static HTTPS hosting provider. Do not publish financial data or backups in the repository; only publish the app source files.

## Data and privacy
- Version 1 stores records in browser localStorage on the device/browser where you enter them.
- There is no account login, bank connection, server database, iCloud sync or automatic cross-device sync.
- Clearing Safari website data can erase records. Use Settings → Export regularly and keep the JSON backup somewhere private.
- Import replaces the current records after confirmation.
- This is a personal tracking tool, not accounting or investment advice.

## Important calculation conventions
- Opening balances represent account balances at your chosen start date. Avoid also entering transactions before that date that are already reflected in those balances.
- Investment contributions reduce cash and are recorded as investment transactions; record the current portfolio value separately under Assets. This avoids counting contributions as a net-worth increase.
- Update asset current values and liability outstanding balances manually.
- Credit card dues belong under liabilities, not as positive accounts.


## Google Drive automatic backup — legacy V1 only
- In Google Cloud Console, enable **Google Drive API** for the same project as the OAuth Web client.
- Under Google Auth Platform → Audience, add your Google account as a test user if the app is in Testing.
- Under the Web OAuth client, add `https://ajay78.github.io` to **Authorised JavaScript origins**. This app uses the Google popup token flow, so no redirect URI is required.
- Deploy the updated files to the same GitHub Pages site, then open My Money → Settings → Connect.
- The app backs up changes automatically after a short delay to a private Google Drive `appDataFolder` file. It does not make the backup public or put a client secret in the code.
- On another device, connect the same Google account. If a cloud backup exists, choose Restore to bring it to that device, or Cancel to upload that device's local data instead.
- Google access tokens are temporary. If the app asks you to reconnect, tap Connect again. Your local data continues to work while disconnected.


## My Money Next — current backup and sync behaviour

For `frontend-next/`, do not apply the legacy V1 localStorage or Google Drive instructions above:

- Automatic recovery checkpoints are stored in browser-local IndexedDB on that device and browser. They are not a remote backup.
- **Export local data** downloads a portable JSON file. Settings records the time the browser initiated the download on that device; it cannot prove the file was successfully retained or copied elsewhere.
- Restoring a JSON file replaces the current workspace only after validation and explicit confirmation.
- Workspace sync is a separate authenticated staging/production capability; it is not the same as local recovery or JSON export. Do not describe either local timestamp as a cloud-backup timestamp.
- Google Drive backup is a legacy V1 capability and is not connected to the current Next backup flow.

See [Current Staging Operations](docs/CURRENT_STAGING_OPERATIONS.md) and [FM-01K Workspace Sync Implementation](docs/FM-01K_WORKSPACE_SYNC_IMPLEMENTATION.md) for environment-specific sync status and release gates.

> **Legacy feature parity inventory:** Before implementing or accepting a My Money Next module, consult [Legacy Feature Parity Audit — 24 December 2026](docs/LEGACY_FEATURE_PARITY_AUDIT_2026-12-24.md); [Zero-Cost My Money AI Assistant Roadmap](docs/MY_MONEY_AI_ASSISTANT_ROADMAP.md) records a deferred future initiative and its migration-readiness gates. It records the legacy capabilities, current Next gaps, financial invariants, linked-record effects, backup/recovery requirements and required regression sequence. This is a source-level inventory, not proof of runtime parity.
