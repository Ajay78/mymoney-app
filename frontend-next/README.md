# My Money Next — frontend

This directory is the separate React + TypeScript + Vite frontend for the My Money modernisation programme. It is intentionally independent of the legacy root application and targets the isolated `staging-next` development workflow.

## Current delivered scope

- Responsive Dashboard visual milestone using clearly labelled synthetic fixtures.
- Reusable semantic design tokens, light/dark themes and UI primitives.
- Main navigation shell: Home, Activity, Accounts and More, including contextual module navigation.
- Mock-only Transactions & Accounts workspace with typed ledger rules, account and transaction workflows, Activity search/filters, account details, Cash Wallet adjustments and non-mutating reconciliation comparisons.
- Versioned browser-local storage for the synthetic FM-01E workspace and atomic audit capture. The storage key is `mymoney-next:fm01e:workspace:v1`.
- Read-only audit history, readable field changes, expandable snapshots, pagination and Summary/Detailed CSV exports.
- TypeScript, ESLint, Vitest and Testing Library checks.

The current workspace is still **synthetic-only**. Browser-local persistence is origin-scoped, unencrypted and unsynchronised; it is not a production persistence, backup or cross-device sync solution. Do not enter private or real financial data in the public preview.

## Run locally

From this directory:

```sh
npm ci
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
```

A committed `package-lock.json` is provided. Use `npm ci` for reproducible dependency installation.

## Safety and integration boundaries

- No production financial data, production API, production Worker/D1, OAuth or Google Drive backup is connected.
- The frontend's synthetic workspace is persisted only in browser localStorage on its own origin. It does not share data with the legacy application or other preview origins.
- No production migration, cutover or connection to the legacy app is authorised.
- The current Pages project `mymoney-next-staging` builds this directory for Preview deployments; production deployments are disabled. Treat preview URLs as public because Cloudflare Access is not configured.
- Worker Preview remains a separate unresolved infrastructure concern. A successful Pages Preview does not prove Worker Preview or backend isolation.
- Do not connect this app to any backend until staging isolation and the relevant API contracts have been independently verified and separately approved.
- Never copy files from the legacy app into this directory without a focused review of data, security and service-worker implications.

The latest successful Preview URL changes with each commit. Use the newest successful deployment for the exact branch/commit from the `mymoney-next-staging` project; do not rely on an older preview URL as evidence for a later commit.

## Design system catalogue

Open a successful Pages Preview and append `?showcase=design-system` to inspect the semantic light/dark tokens, reusable buttons, cards, badges, fields, navigation, dialog and feedback states. Remove the query string to return to the normal Dashboard. See [FM-01C design system documentation](../docs/FM-01C_DESIGN_SYSTEM.md).

## Project documentation

- [Current staging operations](../docs/CURRENT_STAGING_OPERATIONS.md)
- [FM-01 PR history and documentation audit](../docs/FM-01_PR_HISTORY_AUDIT.md)
- [Transactions & Accounts scope and parity](../docs/FM-01E_TRANSACTIONS_ACCOUNTS.md)
- [Browser persistence and audit design](../docs/FM-01E_STORAGE_AUDIT_DESIGN.md)
- [Frontend modernisation plan](../docs/FRONTEND_MODERNIZATION_PLAN.md)


## Financial domain design

- [FM-01E Financial Domain & Ledger Foundation](../docs/FM-01E_FINANCIAL_DOMAIN_LEDGER_DESIGN.md) — proposed source-record ownership, balance-effect projections, atomic mutations and implementation gates. Planning only; not implementation authorisation.


## Financial domain architecture decision

DEC-048 approves canonical business/source records as the sole persisted source of truth. Account, Cash Wallet and Lending Pool postings/balances are deterministic derived projections; any future cache must be disposable and rebuildable, never independently authoritative or editable. This is an architecture decision only. It does not authorise implementation, schema/data migration, real financial data, backend/Cloudflare integration or production cutover. See `docs/DECISION_LOG.md` and `docs/FM-01E_FINANCIAL_DOMAIN_LEDGER_DESIGN.md`.
## Money representation constraint

DEC-049 approves integer minor units (paise for INR) inside the financial-domain layer, with explicit decimal-safe adapters for existing rupee-number records and interfaces. Existing persisted data is not to be rewritten by this decision. Preserve legacy calculation and rounding behaviour; implementation and any schema/data migration remain separately gated. See docs/DECISION_LOG.md and docs/FM-01E_FINANCIAL_DOMAIN_LEDGER_DESIGN.md.
## Ordinary transaction balance behaviour

Revised DEC-050 requires a date-effective insufficient-balance warning and explicit confirmation before an ordinary Expense, Investment contribution or Transfer makes an account balance negative. Future-dated transactions use projected balances including previously recorded future income, expenses and transfer legs. Historical corrections remain possible with confirmation. Lending Pool over-lending/over-withdrawal safeguards remain strict. This is an approved product rule; implementation and tests remain pending in a later FM-01E integration slice.


## D1 compatibility audit

See [FM-01E D1 Schema, References, Import/Export and Date Audit](../docs/FM-01E_D1_SCHEMA_IMPORT_DATE_AUDIT.md) for the legacy Account/Transaction field map, linked metadata requirements, account-deletion reference registry, backup/import/export contracts, date-only/timezone rules and numeric compatibility findings. The current Next interfaces and workspace envelope are a partial synthetic staging model, not a complete legacy schema or importer. Preserve linked and unknown fields through future adapters and typed edits. D1 source discovery is closed following PR #162 (merge commit 49839e7f9a58627fc91c9125429f294e58818571). The user authorised the initial D2 money/date utility slice under DEC-051. See docs/FM-01E_D2_MONEY_DATE_UTILITIES.md. This does not authorise UI integration, account postings, schema/storage changes, real-data migration or production work.


## FM-01H Investments & Wealth — discovery/design

See [FM-01H Investments & Wealth Audit & Design](../docs/FM-01H_INVESTMENTS_WEALTH_AUDIT_DESIGN.md). This is a source-level discovery and design brief only; it does not authorise runtime implementation, backend integration, real financial data or production cutover.


## Passkey client foundation — source-only

The browser WebAuthn adapter, same-origin API client, API contract tests and standalone passkey panel live in `src/auth/`. The panel is not mounted in the main app, and the frontend remains synthetic/browser-local. Relative `/auth/*` paths are an API contract only; no Pages-to-Worker routing is connected. The current Worker entry point remains HTTP 503. See [FM-01K Phase 2 passkey client and route gate](../docs/FM-01K_PHASE2_PASSKEY_CLIENT_AND_ROUTE_GATE.md).

Do not enter real financial data or provision a passkey in the public preview. Physical iPhone authentication acceptance, staging privacy/isolation review and a separately approved staging enablement are required before integration.


## Same-origin API proxy — source-only

Pages Functions now reserve the same-origin routes `/auth/*` and `/api/workspaces/*`. They forward only through a future Service Binding named `MY_MONEY_API`, only when the Pages Function environment is explicitly marked staging and the request origin matches the exact configured stable HTTPS origin. Missing bindings/configuration, preview-origin mismatches and upstream errors fail closed. There is no public Worker URL or production fallback.

The binding and its environment variables are not configured in Cloudflare. The Worker entry point remains HTTP 503, and its auth/workspace route modules remain disconnected. See [FM-01K Phase 2 passkey client and route gate](../docs/FM-01K_PHASE2_PASSKEY_CLIENT_AND_ROUTE_GATE.md). Exact code head `79b0db0b11475166196663dfa27cc6b40e8481bd` passed frontend workflow `52105364870` and Worker workflow `52105364781`.


## Protected workspace API client — source-only

The auth folder includes a typed workspace snapshot/mutation client. Snapshot reads use same-origin relative paths and no-store caching. Mutations include the CSRF cookie token, expected workspace revision, changes and idempotency key, with client-side request validation. This client is not connected to the browser-local store or app modules; live API routes remain disabled. Exact code head `ee354d8dc0d1cb684a010abe3402d7ca5054dacf` passed frontend workflow `52105915257` and Worker workflow `52105915218`.


## Live staging topology note

Read-only Cloudflare inspection on 27 December 2026 found the staging Worker still has workers.dev disabled and no incoming Pages Service Binding reported. The Pages project recognizes Functions, but no Pages environment variables were configured and no binding was reported on the Worker. Production deployments are disabled; preview deployments are enabled for all branches. Treat previews as public/synthetic-only until protection is evidenced. No Cloudflare configuration was changed.
