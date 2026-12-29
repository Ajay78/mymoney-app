# Current My Money Next staging operations

**Initial operations baseline:** 23 December 2026  
**Latest staging integration checkpoint:** 27 December 2026  
**Repository:** `Ajay78/mymoney-app`  
**Purpose:** The current operational source of truth for testing My Money Next changes. This document supersedes earlier planning-stage statements in older notes that said the new Pages project was disconnected or had not deployed. Historical audit observations remain historical; do not rewrite them as if they were never true.

**Current-state override — 27 December 2026:** PRs #278–#283 are merged to `staging-next`; PRs #280–#283 were merged in dependency order with merge commits. The dedicated Worker is live on deployment `2c4572af-3da2-474a-b563-60b785f43ddf`, version `ba658f7e-abc7-4504-a070-900c39165480`, bound to the dedicated staging D1 and exact stable staging origin. D1 migration history still ends at 0006; migration 0007 is not applied. The duplicate `SyncCollection` import was removed in commit `891b3ef23b46da6f0a821c7d40286eb75ad71fdd`. Pages Preview deployment `c1f392d5-cdb3-4a3a-9da6-bfe9d2885a6a` (`https://c1f392d5.mymoney-next-staging.pages.dev`) completed both build and deploy successfully for that exact commit and updated the stable alias. Later docs-only commits have queued further previews; this successful code-bearing preview remains the verified build evidence. The earlier preview build failures were caused by the duplicate import. No real financial data has been imported or synced. Production and legacy remain untouched. This current-state override takes precedence over older baseline instructions below where they conflict.

## 1. The one place to test frontend changes

Use the Cloudflare Pages project **`mymoney-next-staging`**:

- Project dashboard: https://dash.cloudflare.com/99a5015199b9e6194a79f1e160d4017f/pages/view/mymoney-next-staging
- Previously verified FM-01C Preview: `https://30a17cd2.mymoney-next-staging.pages.dev` (deployment `30a17cd2-3b17-488c-8465-86ab910481fa`, commit `c9a0468d65a00b38bc151401907e159ca380d60e`). This is historical evidence, not proof of the current PR head's deployment.
- User-tested FM-01C showcase URL: `https://fm01c-design-system-foundati.mymoney-next-staging.pages.dev/?showcase=design-system`.
- The stable user-tested URL was confirmed as an alias of Preview deployment `87a94108-d654-4ab6-a970-e3acebf6bc32`, sourced from commit `1cdc7c98bd28de2d297c02dce49d17e1f5c3fe5f`; its `deploy` stage succeeded. This deployment contains the same application code as the already user-tested showcase; the intervening change was documentation-only.
- Branch: `fm01c/design-system-foundation-2026-12-23`.
- Design-system catalogue: append `?showcase=design-system` to the newest successful Preview URL.

The short hash in a Pages preview hostname identifies a particular deployment. A later commit can produce a different preview URL. Always use the newest successful Preview deployment shown in this project; do not assume an older URL contains later changes.

The Pages project is configured with:
- Git repository: `Ajay78/mymoney-app`
- Production branch setting: `main`
- Root directory: `frontend-next`
- Build command: `npm run build`
- Output directory: `dist`
- Compatibility date: `2026-12-23`
- Preview deployments: enabled for branches
- Production deployments: disabled
- Preview branch setting: `all` (all branches).
- Build-watch paths: include `*`, exclude none (all repository commits/paths can trigger a Preview build).
- PR comments: disabled on this project; ignore comments/URLs emitted by the separate legacy `mymoney-staging` project.
- Pages Functions: not used by the current frontend build.

**Important:** Although `main` is configured as the production branch identifier, production deployments are explicitly disabled for this Pages project. Do not enable them as part of ordinary testing.

## 2. Automatic frontend preview workflow

1. Create or update a feature branch; do not develop the new frontend on `main`.
2. Push/commit the change to GitHub.
3. Cloudflare Pages automatically builds a Preview deployment from that branch.
4. Wait until the deployment's final `deploy` stage says `success`.
5. Open the newest successful preview URL from the `mymoney-next-staging` deployment list and test it.
6. Fix issues on the same feature branch; each new commit may produce a new preview URL.
7. Record the tested commit and URL in the PR/checklist.
8. Merge only after the user explicitly approves that specific PR.

Pages previews are for frontend review. A Pages deployment succeeding does not prove that a Worker Preview build succeeded or that an API/database integration is safe.

## 3. Mock-data and privacy boundary

The current `frontend-next/` foundation is a standalone React/TypeScript/Vite mock-only frontend. Keep it mock-only:

- No real financial data, production API, production Worker, production D1, production OAuth credentials, or Google Drive backup.
- No secrets or real user records in preview environments.
- Cloudflare Access is not enabled. Treat preview URLs as public.
- Do not use a preview URL for private financial information or as a production app.
- Do not connect frontend mock repositories to a live backend until staging isolation has been independently verified and the user has separately approved integration.

## 4. Cloudflare resources and isolation

| Resource | Identity | Verified role |
|---|---|---|
| Existing production frontend | `https://ajay78.github.io/mymoney-app` | Current production app; unchanged |
| Production Worker | `mymoney-app` / `mymoney-app.aixenon7.workers.dev` | Existing backend; unchanged |
| Production D1 | `mymoney-db` / `cb2338d7-94ed-4934-8e63-f23972adc1a3` | Production database; must never be used for staging |
| Existing Pages project | `mymoney-staging` / `mymoney-staging.pages.dev` | Legacy staging project; leave untouched |
| New Pages project | `mymoney-next-staging` / `a93fd758-4f95-40fc-9c73-c434d3bcc259` | Frontend preview/testing |
| New staging Worker | `mymoney-next-staging-api` | Separate Worker placeholder; no app API integration |
| New staging D1 | `mymoney-staging-db` / `44c9f8e1-6f03-4bf4-a022-3d43d001a5e3` | Dedicated staging database |

The staging D1 was provisioned separately and was initially empty. The staging Worker was created as a fail-closed HTTP 503 placeholder and bound to the staging D1 only. Its `workers.dev` and preview subdomains were disabled at provisioning. No production records or credentials were copied.

The new Pages project is a separate static frontend deployment. It currently has no Pages Functions and no environment variables. The frontend preview does not require the Worker Preview build to be operational.

## 5. Worker Preview status — separate from Pages

A separate automatic Cloudflare Worker Preview Builds trigger exists:

- Name: `My Money automatic Worker previews`
- Trigger UUID: `19d3c99e-4277-4879-aaea-3d5cc06fc720`
- Worker script identity: `187996e0e209475c903dd87716501608`
- Deploy command: `npx wrangler preview`
- Branch include: `*`
- Branch exclude: `main`
- Path include: `*`
- Path exclude: none
- Build token label: `mymoney-preview-build-token`

The trigger fired for commit `22809e8fecce9b6ef9edb6372b75a664270683ca`, but the resulting Worker build `59d4b14b-1556-4334-bc01-746a5a99142f` ended with `build_outcome: fail`. The logs reported that the build token belonged to a user who had left the organisation and was no longer valid/manageable. Although a replacement token label/UUID was attached to the trigger, the subsequent build still failed with the same token ownership error. Treat Worker Preview as **not working / unresolved** until a successful build is independently verified.

The production Worker Build trigger remains scoped to `main` and uses `npx wrangler deploy`. Do not change it to troubleshoot Preview.

The proposed Worker Preview configuration in `wrangler.jsonc` was PR #134, which is now **closed without merge**. Its changes are not part of the baseline and must not be assumed present. Worker Preview remains unresolved until a successful build is independently verified; no binding change from #134 is delivered.

## 6. Recent relevant pull requests

The following is a verified historical status snapshot, not a list of pending merge requests.

| PR | Purpose | Base | Verified state |
|---|---|---|---|
| #152 | Historical FM-01 PR and documentation reconciliation | `staging-next` | Merged; documentation-only; merge commit `8d59dd7cb914ed200746953b727b36107949db57` |
| #151 | FM-01E audit history and CSV export | `staging-next` | Merged; user reported Preview passed; matching merged staging deployment succeeded |
| #138 | FM-01C design-system foundation | `staging-next` | Merged; merge commit `97be3c4c01b9243e556be1d88aa6bb0a1964f8be`; iPhone input-zoom and dialog/popup checks passed; desktop and 320px checks remain unconfirmed |
| #134 | Worker Preview D1 isolation configuration | `staging-next` | Closed unmerged; proposed configuration not delivered; Worker Preview remains unresolved |
| #131 | Staging provisioning/preflight documentation | `main` | Closed unmerged; not part of the current baseline |

Do not reopen or reuse a closed-unmerged branch without a fresh review and explicit user direction. Any future PR still requires explicit approval before merge.

## 7. Current next step and approval boundaries

The user has clarified that the Cloudflare Pages preview is the only URL needed for current frontend change testing. Therefore:

- Continue frontend changes on feature branches and test them using the newest successful `mymoney-next-staging` Pages Preview. The build-watch include filter is `*`. Historical automatic Preview success for head `c9a0468d65a00b38bc151401907e159ca380d60e` does not prove the current PR head is deployed; check the current deployment's source commit before acceptance or merge.
- Do not spend more time troubleshooting Worker Preview unless backend/API testing becomes necessary.
- Keep the UI mock-only; no backend/API connection or real data.
- Do not change Cloudflare Access, production triggers, production Pages, production Worker, production D1, OAuth, Google Drive backup, DNS, or production deployment settings. The only recent Pages setting change was the staging-only `mymoney-next-staging` build-watch include filter `*` to fulfil the requested all-commit Preview workflow; do not broaden this exception.
- Do not merge PRs, enable Pages production deployments, or cut over the production app without separate explicit approval.

## 8. Verification checklist for each change

- [ ] Correct feature branch and PR target (`staging-next`).
- [ ] Newest Pages Preview belongs to the expected branch and commit.
- [ ] Final Pages `deploy` stage is `success`.
- [ ] UI reviewed on iPhone Safari; test Home Screen shortcut only when applicable.
- [ ] No production API calls, secrets, real financial data or persistent writes.
- [ ] Automated checks pass and are linked in the PR.
- [ ] PR documentation updated before merge approval.
- [ ] User explicitly approves merge of the specific PR.


## 9. FM-01C user acceptance update — 23 December 2026

The user confirmed the following iPhone checks on the design-system showcase:
- Text-field focus no longer zooms and leaves the page enlarged. The shared `.ds-input` font-size fix is 16px; pinch-to-zoom remains enabled.
- Dialog/popup usability check passed.

Still unconfirmed:
- Desktop viewport review.
- 320px narrow viewport review.
- Separate Home Screen shortcut acceptance for the current showcase build.

Historical validation for PR #138: application-code head `c942f4fd9d4fdc681e93f8d091e498e90b64cc6e` passed the `Frontend Next verification` GitHub Actions check; PR #138 subsequently merged as `97be3c4c01b9243e556be1d88aa6bb0a1964f8be`. The later documentation-only Preview reference `8e4c268ff860f603711fd78b06b73383bcfe48a3` was queued at the time and is not current deployment evidence. For current work, verify the exact PR head and deployment afresh.


## 10. User-facing staging acceptance checks

For every deployed frontend feature preview presented to the user, provide a **short manual test checklist**, normally 3–5 concise bullets. The checklist should:

- Cover only the key visible behaviours changed by that feature, using plain, direct language.
- Be brief and outcome-focused; do not provide lengthy step-by-step scripts, technical implementation details, or exhaustive regression cases.
- Include mobile/iPhone layout or interaction checks when the change affects responsive UI.
- Link the checklist to the exact successful staging Preview for the PR head; never ask the user to test an older or unverified deployment.
- Ask the user to report **Passed** or describe the issue. Treat acceptance as applying to the reviewed deployed feature only.

Keep comprehensive automated tests and developer-side regression verification in CI/PR work. They are separate from the user's concise manual acceptance checklist. Do not reduce automated coverage merely to keep the user-facing checklist short.


## FM-01J consolidated implementation — 27 December 2026

PR #260 is the single draft implementation PR for FM-01J, targeting `staging-next`. It is not merged. The branch is `feat/fm01j-platform-data-safety-bulk`.

The implementation adds read-only cross-module Data Health findings, legacy payment/recurring reminders, auditable review decisions, and current-schema local JSON export/restore with validation and explicit replacement. The PR remains in progress; exact-head automated checks and Pages deployment have not yet been verified.

The staging Preview remains synthetic-only. Do not enter personal financial data. Google Drive/OAuth, Worker/D1/API integration, legacy-format conversion and production resources remain untouched.


## FM-01J validation update — 27 December 2026

- Frontend Next verification passed on application commit `a6ef3718420300044ed27bcb0e92ab83d63d38ca`, workflow run #1165: TypeScript, ESLint, **43 test files / 413 tests**, and production build all passed.
- Dedicated Cloudflare Pages project `mymoney-next-staging` preview deployment `2584a76c-4ec3-4f6e-91ab-9585f482fef6` succeeded for the same application commit: https://2584a76c.mymoney-next-staging.pages.dev
- iPhone Safari / Home Screen acceptance remains pending. PR #260 is open and unmerged; explicit merge approval is still required.
- A separate legacy Worker Builds check ran `npx wrangler preview` and failed because the existing Wrangler configuration has no `previews` block for its D1 binding. No Worker code/configuration was changed and no Worker deployment occurred. Do not add D1 preview configuration as part of this frontend-only PR; retain this as a separate infrastructure task.
- No production `main`, Pages, Worker, D1, API, OAuth, Google Drive or real financial data was changed.


## FM-01J merge closeout — 27 December 2026

PR #260 was accepted on iPhone and squash-merged to `staging-next` as `8b7ee5db49237b93274aece5f8c9bfedfd71436a`. The latest corrected FM-01J Pages preview was `https://52226e3e.mymoney-next-staging.pages.dev`; its exact code commit passed the Pages build/deploy stages. The preceding full GitHub Actions verification passed on commit `b4e85321d7b76d909cb1a968238caea96f3b5dbd` (TypeScript, ESLint, unit tests and production build). A separate Actions run for the final record-count refinement was not exposed. Do not overstate this as an exact-head full CI pass.

## FM-01K audit kickoff — 27 December 2026

The canonical next workstream is Integration & Release. The new audit `FM-01K_INTEGRATION_RELEASE_READINESS_AUDIT.md` records live Pages, Access, Worker and D1 observations. The Next Pages project keeps production deployments disabled and preview deployments enabled; Access is not enabled, so previews are public and synthetic-only. The staging Worker remains HTTP 503 and staging D1 has zero tables. Frontend entrypoint review did not find a manifest link or service-worker registration; PWA/offline readiness is unverified. Backend integration, migration, cutover and production deployment remain separately gated and unauthorised.


## FM-01K Stage 1/2 follow-up — 27 December 2026

- User decision: keep `mymoney-next-staging` previews public and synthetic-only; do not enable Cloudflare Access or change Cloudflare settings.
- `staging-next` remains at `8b7ee5db49237b93274aece5f8c9bfedfd71436a`; its Next Pages deployment succeeded at `https://95fe25d2.mymoney-next-staging.pages.dev`. The latest PR #261 docs preview also deployed successfully at `https://35165e45.mymoney-next-staging.pages.dev`.
- Fresh full frontend GitHub Actions verification on the merged SHA is still pending; workflow-dispatch was not available through the connected GitHub actions in this session.
- Separate production Worker `mymoney-app` Workers Builds trigger failed because `npx wrangler preview` requires preview D1 configuration. Root `wrangler.jsonc` describes production resources. Do not copy a preview binding into this shared config or alter Worker triggers until a separate staging-only config and resource boundary are designed.
- Legacy recovery principle: preserve the original legacy app and all data sources untouched; make and verify a separate complete copy before any redesign or conversion. Public previews must never receive real financial data or personal backup files.


## 10. FM-01K staging integration update — 27 December 2026

The dedicated Next staging integration has begun, with the following verified state:

- Pages project `mymoney-next-staging` Preview configuration now has the `MY_MONEY_API` service binding targeting only `mymoney-next-staging-api`.
- Preview-only variables are `MY_MONEY_API_ENV=staging` and `MY_MONEY_API_ORIGIN=https://staging-next.mymoney-next-staging.pages.dev`. Production deployment configuration remains unchanged and production deployments remain disabled.
- Pages Preview redeployment `20c14793-701e-4bd6-a6e5-363c00c87dfd` for `staging-next` commit `1476a82ea8dc0eef6d52b2fc0d77adaed05f0b0c` completed successfully on 27 December.
- The dedicated staging D1 `mymoney-staging-db` now has migrations 0001–0006 recorded in `d1_migrations`. Migrations 0002–0006 were applied only after verifying 0001 was already present. The resulting auth, rate-limit, workspace revision and mutation-guard tables were verified. No owner, credential, session, workspace, or personal financial records were provisioned.
- PR #279 (`fm01k-staging-runtime-integration`) wires the passkey and workspace handlers into the dedicated Worker and adds a deployable staging bundle artifact. The PR remains open and unmerged pending exact-head verification.
- Until PR #279's Worker bundle is deployed, the live Worker remains the original fail-closed 503 placeholder. The Pages service binding is configured but does not yet enable authentication or financial-data access.
- No bootstrap secret, owner passkey, real financial data, legacy import, OAuth, Google Drive, production resource, or production cutover has been configured.

Do not treat a successful Pages deployment or the presence of D1 schema tables as proof that the live API is ready. The Worker deployment, origin/rate-limit runtime checks, owner bootstrap, iPhone passkey enrolment, workspace initialization and remote persistence acceptance are separate gates.


## 11. Passkey settings UI integration — 27 December 2026

- Added `frontend-next/src/SecureAccessPanel.tsx` and mounted it in Settings.
- The panel supports passkey session status, sign-in, first-owner enrolment using the one-time staging bootstrap secret, recovery-code based re-enrolment, sign-out, and display of the newly rotated recovery code.
- The panel explicitly reports when the API is unavailable and states that local data remains on-device and remote sync is not active. It does not gate the local financial app or imply that local data has been synchronized.
- The component uses the existing passkey client/API modules; no secret or recovery code is persisted by the app.
- Exact-head frontend CI for `016a38d58951547e03b4aba75e5cca04be93a266` passed TypeScript typecheck, ESLint, unit tests and production build. Exact-head Worker CI also passed.
- The verified Worker bundle artifact is available from successful Worker CI run `52108039793`, SHA-256 `2cae3f5702779738de7bafe5bbfd862f461ef178e4bd62af2eef9d5e3e7a2efc`.
- The artifact has been retrieved for inspection but has not been deployed. The connected Cloudflare API action cannot consume the local downloaded archive as a multipart file, and no alternative deployment credential/path was configured. Therefore the live staging Worker remains the previous fail-closed placeholder.
- The passkey UI is present in the PR preview source but cannot complete authentication until the dedicated Worker is deployed and a staging-only bootstrap secret and owner record are provisioned.
- The frontend workspace still uses its local storage model. Remote snapshot hydration, atomic persistence, offline queue/reconciliation and legacy import remain separate unfinished work. Do not import personal financial data.


## 12. FM-01K authenticated staging sync update — 27 December 2026

This section supersedes the earlier status statements that the dedicated Worker was still a 503 placeholder and that passkey/workspace integration was unauthorised. The user separately approved the staging-only integration path; production and legacy remain protected.

### Verified staging infrastructure and owner enrolment

- Dedicated Pages project: `mymoney-next-staging`; stable origin: `https://staging-next.mymoney-next-staging.pages.dev`.
- Preview Service Binding `MY_MONEY_API` targets only `mymoney-next-staging-api`; Preview-only variables identify the staging environment and exact stable origin. Production deployments remain disabled.
- Dedicated Worker `mymoney-next-staging-api` was deployed successfully by the staging-only GitHub Actions workflow (successful run `52110687866`). Its Wrangler config binds only to dedicated D1 `mymoney-staging-db`.
- D1 migrations 0001–0006 are applied and recorded. The database has a single staging owner/workspace, one enrolled passkey credential and one verified session row. The one-time owner bootstrap was consumed. No personal financial records were imported.
- The staging passkey enrolment was completed on iPhone using Face ID and the resulting credential/session state was verified in D1. This verifies provisioning state, not the complete live browser API/sync path.

### Current source PR sequence

| PR | Scope | State |
|---|---|---|
| #280 | Frontend workspace snapshot/collection/settings adapter and revision-aware diff | Merged — `0d0f7165b537afb72d59f7d7af95b12db86d7c38` |
| #281 | Authenticated current-workspace discovery | Merged — `a304cab27cbc1237f01a4b83a10fdb131a0a63fc` |
| #282 | Atomic workspace settings D1 migration and mutation support | Merged — `ea68ff4a9faa97101a9d81da1ce9559cae40730f` |
| #283 | Authenticated hydration, local-to-remote atomic writes, encrypted offline queue and conflict resolution | Merged — `37c7e2f13363ad64d12ce24bf0be1df9f724dff5` |

Merge order completed: #280 → #281 → #282 → #283. Exact merge commits and CI evidence are recorded in `docs/FM-01K_WORKSPACE_SYNC_IMPLEMENTATION.md`.

### Current verification and remaining gates

- PR #283 exact head `20357c60936b2ae96d74bde91664a21a28e36145` passed frontend workflow run `52118694457` and Worker workflow run `52118694604` (TypeScript, ESLint, unit tests, production build, Worker safety, D1 migration tests and staging dry-run bundles).
- Post-merge Pages deployment `c1f392d5-cdb3-4a3a-9da6-bfe9d2885a6a` passed build and deploy after the duplicate-import fix. The failed earlier post-merge previews did not deploy.
- Migration `0007_atomic_workspace_settings.sql` is source-controlled and covered by SQLite tests, but has not yet been applied to staging D1.
- Live browser verification of the stable Pages → Worker → D1 path is outstanding. Do not treat the D1 credential/session row as proof of the live ceremony or sync endpoint.
- iPhone acceptance of the new remote sync runtime remains outstanding.
- No legacy import, personal financial data sync, OAuth/Drive, production deployment or production/legacy resource change has occurred.

### Safety and operating rules

- Keep public Pages previews synthetic-only. Cloudflare Access remains deliberately disabled; do not enter personal financial data in branch previews.
- Use only the dedicated Next Worker and D1 configuration. Never use root/shared legacy Wrangler configuration for Next staging.
- Apply migration 0007 only to the dedicated staging D1, then deploy only the dedicated staging Worker, and verify the stable-origin browser path before iPhone sync acceptance.
- Preserve the local archive created before remote hydration. If archival or validation fails, hydration must fail closed.
- A successful CI run or D1 row check is not live end-to-end acceptance. Production cutover and real-data migration require separate explicit approval.


## 13. FM-01K source merge and post-merge staging state — 27 December 2026

This section supersedes the earlier pending/open status in Sections 11–12. The authenticated workspace sync source chain is now merged to `staging-next`.

| PR | Scope | Merge commit |
|---|---|---|
| #280 | Workspace snapshot adapter and revision-aware mutation builder | `0d0f7165b537afb72d59f7d7af95b12db86d7c38` |
| #281 | Authenticated current-workspace discovery | `a304cab27cbc1237f01a4b83a10fdb131a0a63fc` |
| #282 | Atomic workspace settings and migration 0007 source | `ea68ff4a9faa97101a9d81da1ce9559cae40730f` |
| #283 | Authenticated hydration, atomic remote writes, encrypted offline queue and explicit conflict resolution | `37c7e2f13363ad64d12ce24bf0be1df9f724dff5` |

All four PRs were merged successfully on 27 December 2026 in dependency order, using merge commits to preserve shared commit ancestry. GitHub reported all PRs closed/merged. No merge conflict remained at the point each PR was merged. Exact-head CI was green before merge: #280 frontend `52117418726`; #281 frontend `52112323614` and Worker `52112323665`; #282 frontend `52116077165` and Worker `52116077073`; #283 frontend `52118694457` and Worker `52118694604`.

### Current live D1 state and release gates

- A read-only query of the dedicated staging D1 after the merges confirmed only migrations 0001–0006 are recorded. Migration 0007 is **not applied**.
- The dedicated Worker was automatically deployed after the #283 merge. Cloudflare's active deployment is `2c4572af-3da2-474a-b563-60b785f43ddf`, serving 100% on Worker version `ba658f7e-abc7-4504-a070-900c39165480` (version 5, created 27 Dec 2026 14:39:20Z). The version metadata confirms the exact stable staging origin/RP ID and only the dedicated staging D1 binding. This is a Worker deployment verification, not proof of end-to-end browser authentication/sync.
- Next staging gate: explicitly apply migration 0007 to `mymoney-staging-db` only, verify migration history and schema, then deploy the dedicated `mymoney-next-staging-api` Worker and verify the stable Pages → Worker → D1 path.
- After the live path passes, perform the concise iPhone sync acceptance checks. No legacy import or personal financial-data migration is included in this source merge.
- The local pre-hydration archive remains downloadable from Settings. Do not delete local records or import them automatically.
- Public branch previews remain synthetic-only. Production `main`, production Pages/Worker/D1, OAuth/Drive and legacy services remain untouched. Production cutover requires separate explicit approval.




## 14. Current verified state after PR #286 — 27 December 2026

This section supersedes contradictory older status statements in Sections 11–13.

### Source and staging
- `staging-next` currently points to `09dd30badf9d8dd9d86b042b7008d584ce2ad979` (PR #286 merge). PR #286 adds authenticated, bounded, read-only server audit history. Worker safety/D1 tests and frontend typecheck/lint/unit/build all passed before merge.
- Migration `0007_atomic_workspace_settings.sql` **has been applied to the dedicated staging D1**. A D1 time-travel bookmark was captured before schema changes. The latest verification found seven migrations and 10 triggers. This is staging-only.
- The user completed iPhone staging acceptance: passkey sign-in, workspace sync, write and refresh persistence, offline expense queue and retry, edit and delete persistence, sign-out, fresh passkey login, app restart and private Safari sign-in. The synthetic test expense was deleted and its absence after refresh was verified.
- Simultaneous multi-session conflict acceptance was not completed; the user asked to proceed without further manual testing. Automated conflict coverage is in PR #285 and does not substitute for that manual scenario.
- No real financial records were imported. The legacy app, frozen legacy branch, legacy backup and Google Drive remain untouched.

### Open work
- PR #285 (`fm01k-recovery-conflict-hardening`) remains an open draft; exact-head Worker and frontend CI passed. Do not treat it as merged.
- PR #287 (`fm01k-migration-safety`) adds local-only migration manifest and rollback primitives. Its import guard remains permanently false in this milestone; no source file upload, remote import or D1 write is included.
- Public Pages previews remain synthetic-only. Never select the personal legacy backup in a public preview or include its values in GitHub, fixtures, logs or test output.
- A verified local checkpoint protects only the local workspace. Any future remote import requires one atomic D1 transaction, a separate atomic remote compensation/rollback design, revision guards, audit and full post-commit reconciliation.

### Isolation
- Use only `mymoney-next-staging`, `mymoney-next-staging-api` and `mymoney-staging-db` for staging work.
- Production `main`, production Pages/Worker/D1, legacy app, OAuth/Drive and credentials are outside scope and remain unchanged. Production cutover and real-data import require separate explicit approval.

## FM-01K atomic import preflight reconciliation — 27 December 2026

PR #287 is merged. The atomic import preflight changes are carried on reconciled draft PR #290, built on the updated staging base to avoid documentation conflicts. This is read-only code and documentation only; import remains disabled, no personal financial data has been imported, and no D1 mutation is involved. See [atomic import protocol](FM-01K_ATOMIC_IMPORT_PROTOCOL.md).

## FM-01K read-back reconciliation — updated staging base — 27 December 2026

PR #287 is merged (612718d14f7b511b6242249134035e9427a9ae18); reconciled PR #290 is merged (a1b5fc1f60c5742fba0f316a0123cdcba0cbf2a0). Reconciled draft PR #291 carries read-only post-commit comparison logic and synthetic tests. It does not enable import or write to D1. The remote financial projection adapter remains unimplemented, so this is not import acceptance. Production and legacy remain untouched.

## FM-01K financial projection and recovery update — 27 December 2026

Current `staging-next` baseline before this batch is `c1a5acc4989402fc7579164d84bcac58c640d257`. The new implementation branch adds snapshot-based financial projection through canonical domain adapters/postings and a pure ambiguous import recovery state machine. It is synthetic-only and performs no network calls or D1 writes. Import remains disabled. Do not treat the recovery classifier as an implemented server idempotency lookup or as a rollback mechanism.

The open implementation batch adds a read-only idempotency lookup helper and protected route module, but does not wire that module to the live Worker entry point or deploy it. A lookup miss is a point-in-time `not_found_now` result only; the original mutation may still commit afterward. Do not activate or deploy this route until exact-head Worker tests pass and a separate review approves the wiring.


## FM-01K reconciliation checkpoint — 27 December 2026

- PR #285 recovery-rotation and sync-conflict coverage is merged to `staging-next` (squash `4034f7cae500f1b06cdf5442e8b9a09e07cd06bc`).
- PR #292 financial projection and ambiguous-import recovery foundations are merged (squash `9bcc15f8485cd29fe60a5d410503277bcab3edb8`). The recovery classifier now keeps a missing idempotency lookup ambiguous; exact-head frontend and Worker CI passed.
- Original PR #284 diverged from current staging and was superseded by reconciled PR #293. PR #293 carries the atomic passkey enrolment/recovery implementation and synthetic rollback/rotation tests onto the latest staging head; it remains subject to exact-head Worker verification before merge.
- Legacy import remains disabled. No real financial data, production resources, or legacy resources have been changed. No importer, automatic retry, compensation, or live idempotency route has been activated.


## Current sync/conflict follow-up — 29 December 2026

This dated note supplements the historical checkpoints above; it does not rewrite earlier evidence.

- PR #347, **Fix granular conflict resolution runtime error**, is merged to `main` at merge commit `5e98818e166c56bae22afc6909a10bc2ee4b20bd`. Exact-head Frontend Next verification passed for source commit `ba9b08a9b8420caab22f2b037a55750909bc5efe` (Actions run 52445785663). The production Pages deployment workflow for the merge commit completed successfully (run 52446246079). This confirms the workflow result, not a full user-device sync acceptance test.
- The fix normalizes collection arrays before granular Device/Server conflict choices are applied, avoiding the reported non-iterable spread runtime error. It does not itself prove that local/server choice persistence, retry, or cross-device read-back is correct; retain those as runtime acceptance checks.
- PR #348 is the Settings cleanup/export timestamp change, currently open against `main` while verification and documentation reconciliation proceed. It hides one-time legacy migration controls from normal Settings, retains local recovery and JSON export/restore, and hides the recovery inspector only when no journal or error needs attention.
- Next local recovery is browser-local IndexedDB. The Last local file export value is a device-local timestamp for when the browser initiated a JSON download; neither is a cloud-backup timestamp. The Next app's Google Drive backup is not connected.
- Do not infer real-data migration completion, cross-device sync acceptance, or a production cutover from these PRs. Preserve the user's existing backup and records. Production data, Worker/D1 and Cloudflare configuration are outside PR #348's scope.


## Documentation reconciliation and current release checkpoint — 29 December 2026

This addendum supersedes earlier statements in this file that PR #348 is open or that earlier December checkpoints describe current branch state. PR #346, #347 and #348 are all merged to `main`; PR #348's merge commit is `910be90f073b9edd752fcd7a4a3c622a6642169b`. The production Pages workflow for that commit completed successfully (workflow run `52447587376`). This verifies the production frontend workflow only; it does not independently prove every local/server conflict-choice persistence, retry or read-back scenario on the user's device.

At audit time, `main` contained 81 Markdown files and `staging-next` contained 80. The only Markdown path present on main and missing from staging-next was `docs/WORKSPACE_CONFLICT_RECONCILIATION_DESIGN.md`. The branches have diverged; do not use a blind branch merge to copy documentation. Bring the latest main documentation into staging-next using the established controlled workflow, preserve staging-only changes, and verify the resulting tree.

**Sync development is paused by user direction (29 December).** Do not start additional sync features, protocol changes, or refactors. Only a confirmed defect or data-safety issue justifies reopening work. Treat current working behaviour as the baseline. Keep any remaining runtime acceptance observations separate from source-merge and deployment evidence.

Legacy V1 documentation is retained as historical/reference material. It is not part of the current Next application operating guide and should not be deleted merely to make the production repository appear Next-only. The production Next Pages build deploys `frontend-next/dist`; repository documentation is maintained for developers and historical traceability, not served as the Next application UI.
