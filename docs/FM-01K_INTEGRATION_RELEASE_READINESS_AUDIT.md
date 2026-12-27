# FM-01K — Integration & Release Readiness Audit

**Audit date:** 27 December 2026  
**Target:** `staging-next`  
**Previous accepted workstream:** FM-01J, PR #260, squash merge `8b7ee5db49237b93274aece5f8c9bfedfd71436a`  
**Scope:** Read-only release-readiness assessment of the current Next frontend, staging resources and documented operating controls.  
**Release status:** Not ready for production cutover. No production or infrastructure changes are authorised by this audit.

## 1. Executive assessment

FM-01J is now merged and accepted on staging. The application has a substantial set of canonical frontend workspaces, local audit history and current-schema JSON export/restore. However, the current environment is still a public, synthetic-data-only frontend preview with no operational backend integration. This is appropriate for continued staging review, but it is not evidence of production readiness.

**Recommendation:** Keep FM-01K in audit/planning. Do not start production cutover, real-data migration, OAuth/Drive activation, Worker/D1 integration, DNS changes, service-worker scope changes or Pages production enablement. First close the release gates below with explicit decisions and evidence.

## 2. Verified current state

### Frontend and deployment
- Repository: `Ajay78/mymoney-app`; integration target is `staging-next`.
- Dedicated Pages project: `mymoney-next-staging`, project ID `a93fd758-4f95-40fc-9c73-c434d3bcc259`.
- Live Pages configuration: repository source `Ajay78/mymoney-app`; root `frontend-next`; build `npm run build`; output `dist`; preview deployments enabled for all branches; path include `*`; no environment variables; Pages Functions not used.
- Live configuration reports `production_deployments_enabled: false`. Keep this disabled.
- The exact `staging-next` FM-01J commit `8b7ee5db49237b93274aece5f8c9bfedfd71436a` has a successful `mymoney-next-staging` Pages preview deployment (`95fe25d2`) and a successful legacy `mymoney-staging` Pages deployment (`15da5317`). The latest docs-branch preview for PR #261 also completed successfully (`35165e45`). These confirm frontend Pages build/deploy only, not the full GitHub Actions verification suite.
- The frontend entrypoint is React/TypeScript/Vite. `main.tsx` mounts the app and showcase routes; the reviewed entrypoint has no service-worker registration. `frontend-next/index.html` has no manifest link. `package.json` has no PWA plugin. Treat install/offline behaviour as unverified and not an accepted release capability.
- The frontend remains browser-local and mock/synthetic. The current app has no approved live API integration.

### Cloudflare Access and preview privacy
- The user has confirmed the decision: keep preview access public for now; do not enable Cloudflare Access or change its settings.
- The Pages project therefore remains publicly reachable; preview URLs and aliases must be treated as public.
- Synthetic-only data is mandatory. Never enter personal financial data or use personal backup files in these previews.
- The separate legacy Pages project `mymoney-staging` is not the Next staging project. Existing documentation records that its production deployment configuration is broader; it must not be changed as part of this audit.

### Worker and D1
- The deployed `mymoney-next-staging-api` Worker source returns HTTP 503 with the message that the staging API is not initialized. It is a fail-closed placeholder, not an operational app backend.
- The dedicated staging D1 database is `mymoney-staging-db`, UUID `44c9f8e1-6f03-4bf4-a022-3d43d001a5e3`; live account listing reports zero tables.
- The production Worker and production D1 are separate named resources. No application integration was attempted and no resources were changed.
- A fresh Cloudflare Workers Builds run on the same staging commit failed for the separate `mymoney-app` Worker build trigger. Its logs show the trigger is scoped to the docs branch, uses `npx wrangler preview`, has no build command, and fails because the repository-root `wrangler.jsonc` lacks a `previews` D1 configuration block. The root config currently describes the production Worker/D1 target; blindly accepting Wrangler's suggested preview config or copying its database ID would be unsafe. No trigger, Worker, config, binding or database was changed. This is a separate production-Worker build integration fault, not a failure of the Next Pages deployment.

### Data portability and recovery
- FM-01J adds versioned local JSON export and validated restore for the current Next workspace schema, with record-count preview and explicit whole-workspace replacement.
- It does not provide legacy-format migration, Google Drive/OAuth backup, automatic cloud backup, cross-device restore, or verified disaster recovery.
- Restore must remain limited to synthetic staging data until field mapping, isolation, encryption/retention and rollback are separately approved and tested.

### GitHub governance
- PR #260 is merged to `staging-next`; no open feature PR was returned by the current open-PR search apart from the now-closed #260 stale result.
- Branch protection / required-review enforcement has not been independently verified in this audit. Do not claim that merge protections are enforced.
- The `staging-next` branch is not protected (GitHub branch endpoint reports `protected: false`). No protection rules were changed.
- The frontend verification workflow is active and defines `workflow_dispatch`, but the connected GitHub tool surface available during this audit exposes no workflow-dispatch action. No fresh full-suite run could therefore be started on the merged staging SHA from this session. Its defined checks remain typecheck, lint, unit tests and production build.
- Every feature still requires exact-head CI, a successful isolated Pages deployment, iPhone acceptance and explicit user merge approval.

## 3. Release-readiness gate matrix

| Gate | Current evidence | Status |
|---|---|---|
| Frontend module integration | FM-01E–FM-01J workspaces are present on staging; cross-module regression still needs one consolidated run | In progress |
| Production/staging isolation | Separate Pages project, Worker and D1 identities; Pages production deployment disabled; public preview | Partial pass; privacy caveat |
| Access control | User decision: keep public synthetic-only previews; no Access changes | Decision confirmed; privacy boundary remains |
| Backend integration | Staging Worker returns 503; staging D1 has zero tables; no frontend API client | Not started / intentionally blocked |
| Backup/recovery | Current-schema local JSON export/restore only | Partial; not disaster recovery |
| Legacy data migration | No field-mapped legacy importer or migration rehearsal | Not started |
| PWA/offline compatibility | No manifest link or service-worker registration in reviewed entrypoint | Not verified |
| Browser/device compatibility | Individual iPhone staging acceptance exists; consolidated cross-module device matrix is absent | Partial |
| Accessibility | Per-feature checks exist; consolidated keyboard/screen-reader/contrast audit is absent | Partial |
| Automated verification | Per-PR checks exist; no fresh full-suite run on merged staging SHA; Pages deployments succeeded | Pending |
| Worker build integration | `mymoney-app` Workers Builds trigger fails because `wrangler preview` lacks preview D1 config; root config targets production | Blocked; requires safe separation design |
| Rollback/recovery | No production cutover plan, backup restore rehearsal or rollback rehearsal approved | Not started |
| Production release approval | No release/cutover approval | Not authorised |

## 4. Required FM-01K work sequence

1. **Staging baseline and full regression:** verify exact staging commit and deployment; run typecheck, lint, all tests and production build; test cross-module source links, one-event-one-effect, audit traceability, totals, theme, navigation and responsive layouts with synthetic data.
2. **Isolation and access:** decision is confirmed—retain public previews with synthetic/test data only. Do not enable Cloudflare Access or change Pages settings.
3. **Compatibility and PWA decision:** inspect desired install/offline scope, service-worker caching/update rules, URL/base-path handling, iOS Home Screen behaviour and browser support. No service worker should be added without an explicit cache/data-safety design.
4. **Legacy preservation and backup design:** use a legacy-first copy strategy. Preserve the original legacy application and its data sources unchanged; make a separate complete recoverable copy (source code plus each actual data store/export) and verify it before any redesign or conversion. UI/navigation may be redesigned independently. Identify whether legacy records live in browser storage, remote services, Google Drive or other locations. No import, conversion, overwrite or deletion until the copy is verified and a field-by-field reconciliation plan is approved. Google Drive/OAuth remains separately gated.
5. **Backend isolation design:** if the user later approves backend work, prove the staging Worker can only bind to staging D1 and cannot reach production resources; define auth/secrets, CORS, rate limits, logs, data retention and failure behaviour before implementation.
6. **Release and rollback plan:** define versioned release artifact, pre-release backup, smoke checks, rollback trigger, rollback owner/process, data compatibility and post-release verification. Production deployment remains a separate approval.

## 5. Explicit non-goals and protected boundaries

This audit does not authorise:
- Enabling Cloudflare Access or changing any Cloudflare settings.
- Worker/D1/API implementation, production bindings, secrets, OAuth or Google Drive.
- Legacy JSON conversion, real-data import, data migration or cutover.
- Enabling Pages production deployments, changing DNS/domains, service-worker scope or production GitHub Pages.
- Merging to production `main`, changing production data or deploying a production release.

Continue using synthetic data only. Keep `mymoney-next-staging` production deployments disabled.

## 6. Confirmed decisions and remaining decisions

Confirmed by the user:
1. Keep staging previews public for now; synthetic/test data only; do not enable Cloudflare Access.
2. Preserve the legacy app and data first by making a complete separate copy. Keep the original untouched. UI/navigation can be redefined and redesigned independently.

Still open for later agreement:
1. Whether PWA/offline capability is a required release gate or the target remains online browser/Home Screen shortcut use.
2. When and how Worker/D1/backend integration and Google Drive/OAuth should be separately authorised.
3. The exact legacy data-source inventory, copy verification method and reconciliation acceptance criteria before any conversion or import.

These open items do not block safe read-only baseline and isolation checks. They do block implementation that could affect legacy data or production services.

## 7. Evidence sources

- Live Cloudflare Pages project configuration for `mymoney-next-staging`, read 27 December 2026.
- Live Cloudflare Access API response: Access not enabled, read 27 December 2026.
- Live deployed source of `mymoney-next-staging-api`: HTTP 503 fail-closed placeholder, read 27 December 2026.
- Live D1 database listing: dedicated `mymoney-staging-db` reports zero tables, read 27 December 2026.
- `docs/CURRENT_STAGING_OPERATIONS.md` (historical operating facts; revalidation caveats retained).
- `docs/FM-03_STAGING_ISOLATION_AUDIT.md` (23 December 2026 isolation audit; stale items are not silently promoted to current evidence).
- `docs/FM-01J_PLATFORM_DATA_SAFETY_AUDIT.md` and PR #260 (FM-01J scope and local portability boundary).
- `frontend-next/package.json`, `frontend-next/index.html`, `frontend-next/src/main.tsx`, `frontend-next/vite.config.ts` (current frontend entry/build structure).

**Status:** Audit drafted on a documentation-only branch for review. No implementation, configuration change, release, merge or production action is included.


## 8. Stage 1 and Stage 2 follow-up evidence — 27 December 2026

### Stage 1 — exact baseline and CI status
- Confirmed `staging-next` remains at `8b7ee5db49237b93274aece5f8c9bfedfd71436a`.
- Cloudflare Pages preview deployment for that exact commit succeeded at `https://95fe25d2.mymoney-next-staging.pages.dev`. The separate legacy Pages project deployment also succeeded; it is not the Next staging environment.
- The current staging SHA has three Cloudflare check runs: both Pages deployments succeeded; `Workers Builds: mymoney-app` failed. No GitHub Actions `push` workflow run exists for the SHA.
- The frontend verification workflow is configured for pull requests and manual dispatch. The available connected GitHub actions did not expose a dispatch operation, so typecheck/lint/unit/build have not been freshly rerun against the merged staging SHA in this session. Do not mark this gate passed.
- Source inventory confirms module-level test files exist for transactions/store, lending, planning, payments, investments, data health, reports, goals and other core areas. Presence of tests is not evidence that the current complete suite passes.

### Worker build failure — safe diagnosis
- The failed build is a separate Cloudflare Workers Builds trigger for `mymoney-app`, not the `mymoney-next-staging-api` staging placeholder and not the Pages build.
- The trigger runs on `docs/fm01k-integration-release-readiness` and executes `npx wrangler preview` from repository root. Its logs fail because Wrangler requires a `previews` D1 configuration block.
- The repository-root `wrangler.jsonc` declares the production Worker name and production D1 binding. The error output's suggested preview binding must not be copied into that shared config without first establishing a separately isolated staging configuration. No resource was changed.
- The staging API Worker architecture read confirms its only D1 resource binding is `DB` → `mymoney-staging-db`; its `workers.dev` route is disabled. The D1 database currently has zero tables. This confirms the intended staging resource link, not operational API readiness.

### Stage 2 — decision and live verification
- User decision confirmed: keep previews public and synthetic-only; no Cloudflare Access change.
- Live Pages project configuration still reports `production_deployments_enabled: false`.
- No Cloudflare settings, Worker code, D1 schema/data, production bindings, OAuth or Drive configuration was changed.


### Stage 1 verification addendum — 27 December 2026
- Rechecked the exact merged baseline: `staging-next` remains `8b7ee5db49237b93274aece5f8c9bfedfd71436a`.
- The exact staging baseline has a successful Next Pages preview at `https://95fe25d2.mymoney-next-staging.pages.dev`. The latest PR #261 documentation-branch preview also completed all Pages stages successfully at `https://6666bc1b.mymoney-next-staging.pages.dev` (commit `34811051ece28fa9497285571fb78a3436bfb3c3`). That PR is documentation-only relative to its `staging-next` base, so the preview validates the same frontend source tree.
- Pages runs `npm run build`, which executes `tsc -b && vite build`; the latest docs preview reports successful queue, initialization, clone, build and deploy stages. This is evidence for TypeScript compilation and production bundling, not for ESLint or Vitest.
- A fresh GitHub Actions run is still unavailable: the workflow is configured for `pull_request` changes under `frontend-next/**` (or workflow-file changes) and `workflow_dispatch`. PR #261 changes documentation only, so it does not trigger that PR workflow; the connected GitHub tools expose no dispatch operation. No test/lint run is claimed.
- Repository tree inventory contains 43 frontend test files covering app/navigation, dashboard, design system, domain calculations/references, transactions, lending, planning, payments, investments, audit history, Data Health and reports. This is coverage inventory only; execution results remain unverified.
- The separate `mymoney-app` Workers Builds trigger on the docs branch is still failed/not deployed. It is not the Next Pages deployment and is excluded from the frontend Stage 1 build result; its safe configuration repair remains a separate gated infrastructure task.
- **Stage 1 status: partially verified, not complete.** TypeScript/production build and staging Pages deployment are verified. ESLint, full Vitest suite, and consolidated cross-module browser/device regression remain outstanding. Do not close Stage 1 until those checks have actual passing evidence.


## 9. Stage 1 administrative closeout — 27 December 2026

**Status: Closed with verification exceptions.** This is an administrative workstream closeout, not a claim that every check passed.
- Verified: exact staging baseline, successful Pages deployment, TypeScript compilation and production bundling.
- Not independently verified on the merged baseline: ESLint and the complete Vitest suite.
- Still outstanding: consolidated cross-module browser/device regression.
- These exceptions remain visible follow-up items and must not be represented as passed.

## 10. Stage 4 — legacy source and data-store inventory (read-only)

### Frozen source copy
- Confirmed branch: `legacy-preserved-2026-12-23`.
- Current branch commit observed during this inventory: `ea9620092badf283cd3a29e5adaa54ef827ba202`.
- The branch contains the legacy `index.html`, `manifest.webmanifest`, `sw.js`, `src/index.js`, `wrangler.jsonc`, bank logos and project documentation.
- This is a source-code preservation point only. It does not include the user's browser localStorage contents or private Google Drive appData files.

### Financial-record primary store
- Legacy app source defines production browser key `mymoney_v1_data`; the app loads and saves its complete `db` object to browser `localStorage`.
- The current record object includes accounts, transactions, assets, liabilities, budgets, goals, investments, recurring templates/occurrences, payment commitments, lending loans, reconciliations, cash adjustments/reviews, duplicate reviews, Data Health decisions and audit history.
- The app also stores a revocable device backup session under `mymoney_backup_session_v1` and a last-successful-backup display timestamp under `mymoney_drive_last_successful_backup_v1`. These are connection/status metadata, not financial records.
- On the legacy staging hostname or explicit test mode, a separate test key is used and Google Drive is disabled. Do not confuse test data with production records.

### Google Drive backup
- Legacy app source calls the existing Worker at `https://mymoney-app.aixenon7.workers.dev`.
- Financial backup file name: `MyMoneyBackup.json`, stored in the private Google Drive `appDataFolder`.
- Worker endpoints support backup read/write and a read-only inspection path that lists and validates available backup files. The Worker selects the newest matching file for ordinary restore/write flows; therefore a complete preservation exercise must inventory and retain all available backup versions, not assume the newest is the only useful copy.
- No Google Drive file was opened, downloaded, restored, overwritten or deleted during this source inventory. The user's private backup content remains uninspected.

### Worker and D1 role
- The frozen legacy Worker code uses D1 tables for OAuth state, encrypted Google refresh credentials, short-lived OAuth handoffs and device sessions.
- The inspected Worker code does not store transaction/account/asset/lending records in D1; the financial payload is the JSON file in Drive and the browser localStorage copy.
- The legacy `wrangler.jsonc` names the production Worker `mymoney-app` and binds D1 database `mymoney-db`. No Worker, D1, OAuth or Drive resource was changed or queried for personal financial rows in this stage.

### Preservation matrix and current status

| Source | What it contains | Current status | Required preservation action |
|---|---|---|---|
| Frozen Git branch | Legacy app source/config/docs | Branch and commit verified | Keep branch immutable; retain commit SHA |
| Safari/browser localStorage | Primary financial `db` object | Key and schema shape identified; actual device data not accessed | User-controlled export from the original app/browser; preserve original Safari website data |
| Google Drive appDataFolder | JSON financial backup(s) | File naming/location and read-only inspection logic identified; actual files not inspected | Read-only inventory of every backup, then retain separate untouched copies |
| Cloudflare Worker | OAuth/backup API | Source and endpoints inspected; no changes | Preserve existing Worker and its configuration |
| Production D1 | OAuth/session metadata | Schema in source inspected; no financial record tables in Worker schema | Preserve unchanged; no migration needed for financial rows based on inspected code |

### Safe next sequence
1. Keep the frozen legacy branch and production app/services unchanged.
2. Obtain an offline JSON export from the original app on the original device/browser without clearing site data or restoring an older backup.
3. Separately inspect all Google Drive backup versions in read-only mode; compare timestamps, payload validity and record counts. Do not restore or upload during inspection.
4. Store copies outside the public repository and public staging preview. Preserve the original export and every cloud backup file unchanged; compute checksums and record file sizes/timestamps.
5. Reconcile browser export against each cloud backup by collection counts and stable record IDs, then investigate missing/extra/changed records. Counts alone do not prove record identity.
6. Only after the copies are verified, define field mapping and a dry-run import into isolated synthetic/derived staging data. Never put the user's actual financial backup into the public preview.

### Stage 4 status
**Source inventory: completed. Complete data copy and verification: pending.** The code-level map is established, but no personal localStorage or Google Drive financial payload has been copied or inspected. No real-data migration, conversion, restore, overwrite, deletion, Worker/D1 change or production action has occurred.


## 11. Stage 4 — migration candidate and local dry-run UI update (27 December 2026)

The open PR #267 now includes a pure deterministic converter and a Settings dry-run interface. The UI reads a user-selected JSON file locally in browser memory, displays source counts and diagnostic issues, and does not upload, persist, checkpoint, restore or import the file. Public staging remains synthetic-only; personal financial backups must not be selected in the public preview. The candidate's `canImport` remains false. Exact-head CI and Pages deployment for commit `348a023d0eea15fd3e2d6645a719e4fe076d7110` are pending. Full one-effect reconciliation and exhaustive fixtures remain incomplete; no production or legacy service has changed.

### FM-01K — repayment ownership integrity gate (27 December 2026)

Tightened linked repayment validation: a transaction's `lendingLoanId` and `lendingRepaymentId` must identify a repayment nested under that exact loan, not merely a repayment with a matching ID somewhere in the backup. Repayment IDs are also checked for uniqueness across loans. Added a synthetic wrong-parent regression fixture. This is a fail-closed migration diagnostic; no financial records are changed. Exact-head CI and Pages deployment are pending. Import remains disabled; production and legacy services remain untouched.


### FM-01K historical review integrity follow-up (27 December 2026)
- Duplicate-review pair keys are parsed only in explicitly supported two-ID forms and both transaction IDs must exist in the same source backup; opaque, malformed, self-pairs and dangling pairs block the candidate.
- Data Health review targets are checked against the corresponding migrated collection. Null targets remain valid; malformed, unsupported collection aliases and dangling record IDs block the candidate rather than being silently retained.
- Added synthetic regression tests for dangling duplicate pairs, dangling Data Health targets, and valid historical references.
- Candidate remains non-importable (`canImport: false`). No upload, workspace write, import, cloud connection, legacy service or production resource is touched.
- Exact-head CI and updated Pages deployment are pending.
