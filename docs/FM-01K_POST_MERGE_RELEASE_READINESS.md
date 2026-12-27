# FM-01K — Post-merge release-readiness checkpoint

**Date:** 27 December 2026  
**Base:** `staging-next` at `41c61f6a813e590fefcaced3fb575a6e5dabeb33` (PR #270 squash merge)  
**Scope:** Read-only post-merge audit. This document does not authorise deployment, Worker/D1 changes, real-data handling, import, rollback execution or production release.

## 1. Current verified state

- PR #270 is merged to `staging-next`; its exact reviewed head passed TypeScript, ESLint, 448 tests across 44 files and production build.
- The PR preview deployment for exact head `7274d80b3b6825063a5c132ff155dff546e5780a` completed successfully. User confirmed iPhone review passed before merge.
- Legacy migration candidate remains dry-run only. `canImport` remains false.
- No production `main`, legacy app/service, Worker, D1, OAuth, Drive or personal financial backup was changed as part of PR #270.

## 2. Browser regression gate — blocked, not passed

A read-only browser regression was attempted against the exact PR preview:

`https://79e74d4e.mymoney-next-staging.pages.dev`

The installed Website QA skill requires the `website-qa` skill identifier to be passed to its browser runner. The connected runner's published input schema rejects that identifier as unsupported. The run therefore did not start; no browser journey or rendered-layout observation was obtained.

**Status:** Blocked by tool integration mismatch. This is not a product failure and not a successful browser test. No substitute Fetch-only/static check is represented as visual or functional QA.

Required follow-up when the runner supports the required skill:
- Read-only signed-out landing/dashboard load.
- Top-level navigation and return-to-dashboard paths.
- Visible layout checks for clipping, overlap, broken labels, blank sections and excessive scrolling.
- Record actual viewport/device coverage. Do not infer iPhone coverage from desktop.

No test records were created.

## 3. Worker/D1 isolation — source-level finding

Read-only source inspection of `staging-next` found:

- Repository-root `wrangler.jsonc` identifies the legacy Worker `mymoney-app` and binds its `DB` binding to the existing production D1 database.
- There is no separate repository-root staging Wrangler configuration in the inspected root inventory.
- The legacy Worker source calls `ensureSchema(env.DB)` before route dispatch. A seemingly harmless request can therefore attempt D1 schema writes; do not probe this Worker as part of a read-only staging test.
- The legacy Worker source contains OAuth/session and Google Drive backup routes. It is not the Next frontend's staging API placeholder.
- Existing release-readiness documentation identifies a separate `mymoney-next-staging-api` Worker and dedicated staging D1 as distinct resources, with the API currently fail-closed and the staging D1 previously observed empty. This does not make the legacy Worker safe to deploy.

**Status:** Not ready for Worker build/deploy. Do not run Wrangler preview/deploy against the shared root config, do not edit its production binding, and do not add guessed D1 identifiers or preview bindings.

Safe design required before any backend implementation:
1. Inventory live Worker names, routes, bindings and D1 IDs read-only.
2. Create an explicitly separate staging Wrangler config referencing only a verified staging Worker and verified staging D1.
3. Add automated guardrails that fail if the staging config contains production resource identifiers or production routes.
4. Review secrets, OAuth redirect URIs, CORS origins, authentication, rate limits, logs and retention separately.
5. Prove the staging Worker cannot access production D1 or Drive credentials before any deployment or schema operation.

No Worker, D1, secret, route or Cloudflare configuration was changed in this checkpoint.

## 4. Next frontend PWA/offline inventory

The Next frontend remains a Vite app:
- `frontend-next/index.html` does not link a web app manifest.
- `frontend-next/src/main.tsx` does not register a service worker.
- `frontend-next/vite.config.ts` has the React plugin only; no PWA plugin is configured.
- `frontend-next/public` contains bank-logo assets only in the inspected tree; no Next-specific manifest or service worker is present.
- Root `manifest.webmanifest` and `sw.js` belong to the preserved legacy app and must not be reused or moved into the Next app without a separately reviewed cache and scope design.

**Status:** Next PWA/offline support is not implemented. The iPhone Home Screen shortcut experience is not evidence of offline capability.

Before implementation, define:
- Whether the goal is installability only, offline app-shell launch, or offline financial-data access (these have materially different data-safety risks).
- Cache allowlist and explicit exclusions for financial API responses, backup files, OAuth/session content and user data.
- Versioned cache invalidation, update prompt/activation behavior and rollback strategy.
- iOS Safari/Home Screen limitations and a real-device test matrix.
- Offline read/write semantics; no queued financial writes should be introduced implicitly.

No PWA files, service worker, cache rules or build plugins were added.

## 5. Rollback and recovery rehearsal

**Status:** Not performed.

A safe rehearsal must use a separate synthetic environment and must not use the user's personal backup, production browser storage, production Worker/D1 or Google Drive. It should verify:
- A known-good release artifact and its checksum.
- A pre-change synthetic snapshot.
- Reversible deployment/configuration rollback steps.
- Data-schema compatibility and recovery from a failed migration candidate.
- A documented stop condition and post-rollback smoke test.

The existing local recovery feature is same-device recovery; it is not a verified disaster-recovery or production rollback plan.

## 6. Gate summary and sequence

| Gate | Status | Boundary |
|---|---|---|
| FM-01K field-level migration audit | Merged; exact-head CI and iPhone review passed | Import remains disabled |
| Browser visual/functional regression | Blocked by browser tool schema mismatch | No browser pass claimed |
| Worker/D1 staging isolation | Not ready; shared legacy config points at production resources | No Wrangler preview/deploy or D1 mutation |
| Next PWA/offline | Not implemented; scope needs decision | No cache/service-worker changes |
| Rollback/recovery rehearsal | Not performed | Synthetic environment only |
| Production release/cutover | Not authorised | No production action |

Recommended next sequence:
1. Restore a supported browser QA runner and complete the read-only browser regression.
2. Complete the Worker/D1 isolation design and verify live resource identities without deploying.
3. Agree the PWA/offline target and data-cache boundaries before implementation.
4. Design and rehearse rollback using synthetic data only.
5. Keep migration import disabled until a separately reviewed atomic import, pre-import export and rollback design exists.

**Guardrails:** `staging-next` only; public previews remain synthetic-data-only; preserve the frozen legacy app and its data; no personal backup upload; no Worker/D1/Drive/OAuth mutation; no production merge or release.


## 7. Backend transfer audit — 27 December 2026

**Scope:** Read-only source and live Cloudflare architecture review of the legacy authentication/backup Worker and the Next staging API. No endpoint was invoked, no D1 SQL was run, and no secret value or personal Drive data was read.

### 7.1 Legacy Worker capability inventory

The repository-root `src/index.js` is a Cloudflare Worker, not a complete financial-record CRUD backend. Its observed routes are:

- `/oauth/start` and `/oauth/callback`: Google OAuth authorization-code flow with OpenID/email and Google Drive appData scope.
- `/session/exchange`, `/session/status`, `/session/revoke`: short-lived handoff exchange and hashed bearer-session storage.
- `/backup/inspect`: read-only inspection of matching Drive appData backup files and their collection counts.
- `/backup` GET/PUT: read or write the legacy `MyMoneyBackup.json` file.
- `/health` and `/db-check`: service/database diagnostics.

The Worker stores OAuth state, encrypted Google refresh credentials, one-time handoffs and hashed sessions in D1 tables named `oauth_states`, `google_credentials`, `oauth_handoffs` and `sessions`. Refresh-token encryption depends on `APP_ENCRYPTION_KEY`; OAuth token exchange depends on Google client credentials. The Worker does not expose the Next app's financial workspace as a set of D1 CRUD endpoints.

The Worker currently hard-codes the legacy GitHub Pages origin, OAuth callback URL and post-auth redirect URL. Its CORS allowlist is also the legacy origin. These values must become explicit environment-specific configuration before the same capability can serve Next. OAuth redirect URI registration must be updated deliberately; it must not be guessed or changed in production during staging work.

The Drive backup identity is the legacy `MyMoneyBackup.json` file in Google Drive `appDataFolder`. Reusing the OAuth connection does not mean Next should overwrite that legacy file. Next needs a distinct backup identity/namespace and its own validated versioned snapshot format.

### 7.2 Next frontend and staging backend inventory

- Next's current frontend remains synthetic/browser-local. It has no live financial API integration and no Google OAuth or Google Drive provider.
- `frontend-next/src/backup/backup-manager.ts` implements IndexedDB same-device recovery only. The provider interface is an extension point, not a remote Drive implementation.
- The current Next backup design explicitly defers remote backup and OAuth handoff until migration acceptance.
- Live Cloudflare architecture inspection on 27 December confirms `mymoney-next-staging-api` is a separate Worker bound to the dedicated `mymoney-staging-db` (ID `44c9f8e1-6f03-4bf4-a022-3d43d001a5e3`). Its workers.dev endpoint is disabled. The integration-readiness audit records its deployed source as a fail-closed HTTP 503 placeholder and the staging D1 as having zero tables.
- Live architecture inspection confirms the legacy `mymoney-app` Worker remains bound to production D1 `mymoney-db` (ID `cb2338d7-94ed-4934-8e63-f23972adc1a3`). Do not use it for staging requests or Wrangler preview/deploy.

### 7.3 Important architecture clarification

The existing legacy Worker is an authentication/session and Google Drive backup service. It is **not** the current canonical database API for all financial records. The legacy financial workspace is backed up as a JSON snapshot; the inspected Worker D1 schema is used for OAuth/session metadata. Therefore, “point Next at legacy D1” would not by itself migrate the user's accounts, transactions, investments, loans or lending history into a live D1 financial schema.

The safe target is to transfer/adapt the proven OAuth and Drive integration into a Next-owned Worker, then separately design the Next financial data API and D1 schema. Do not put D1 credentials or Google secrets in the browser frontend.

### 7.4 Reuse vs adaptation decision

| Capability | Decision | Required work |
|---|---|---|
| OAuth authorization flow | Reuse the proven flow, adapt configuration | Environment-based callback/redirect/origin, state validation, scope review, staging-specific client and production cutover plan |
| Session handoff | Reuse concepts, review implementation | Secure cookie or token handling, origin binding, expiry/revocation, CSRF/CORS review, rate limits and tests |
| Refresh-token encryption | Reuse cryptographic pattern, not secret values | Independent staging key; documented production key custody/rotation and recovery |
| D1 auth tables | Recreate through reviewed migrations in isolated staging D1 | Explicit schema migrations; no legacy Worker auto-DDL on request |
| Google Drive API helpers | Reuse/adapt | Separate Next backup filename/namespace, pagination, size limits, checksum and immutable snapshot handling |
| Legacy backup inspect/restore | Preserve as legacy recovery capability | Do not point Next restore at or overwrite the legacy file; implement validated Next snapshot preview/restore |
| Financial records in D1 | New design required | Define canonical schema, transactional write API, constraints, idempotency and migration/reconciliation plan |
| Legacy Worker | Keep unchanged during transition | Retire only after Next auth/backup and production cutover are accepted |

### 7.5 Required implementation sequence

1. Approve a Next backend contract and environment model; keep this audit read-only until the design is reviewed.
2. Create a separate Worker source/config for Next that cannot import the root production Wrangler config. Add automated checks rejecting production D1 IDs, production Worker names and production origins in staging configuration.
3. Implement and test auth/session modules with mocked Google responses first. Do not copy production OAuth secrets or refresh tokens into staging.
4. Add reviewed D1 migrations for auth/session tables to the isolated staging D1. Avoid schema creation as an implicit side effect of every request.
5. Implement a Next-specific Drive provider behind the existing backup provider contract, with a separate snapshot identity, format version, checksum, size limit, read-back and restore preview. Use mocked Drive tests before any real Google account connection.
6. Separately design the financial-record D1 schema/API. Reconcile it against the accepted legacy-to-Next field map; do not assume the four auth tables are the financial database.
7. Complete synthetic end-to-end tests for sign-in/session lifecycle, API authorization, backup upload/list/read, checksum rejection, restore validation, expired/revoked credentials and provider failure.
8. Only after staging acceptance, seek separate explicit approval for production OAuth configuration, production Worker/D1 changes and Google Drive activation.
9. Keep the legacy Worker, OAuth setup, D1 data and Drive backup untouched through an agreed observation period. Disconnect/retire legacy only after verified cutover and recovery.

### 7.6 Current decision and gates

**Audit conclusion:** The backend capabilities are reusable, but not directly plug-and-play. OAuth redirect/origin configuration is legacy-specific; Next has no operational backend; the Next staging Worker is a placeholder; and the legacy Worker is still production-connected. The legacy D1 binding is not a ready-made Next financial-record database.

**No implementation or production change was made by this audit.** No OAuth callback, CORS rule, secret, Worker, D1 binding, database schema, Drive file, Pages setting or deployment was changed. The migration/import gate remains closed, and the legacy app remains connected and untouched.


### 7.7 Staging privacy and branch-control verification — 27 December 2026

A further read-only check was performed against the Cloudflare account and GitHub repository:

- Cloudflare Access API returned `access.api.error.not_enabled`; Access is not enabled for the account. No Access application or policy could be enumerated. Treat the Pages preview hostname and aliases as public.
- The live `mymoney-next-staging` Pages project still has `production_branch: main`, with both Preview and Production `fail_open: true`. This is Pages deployment configuration, not an Access policy. It must not be described as authentication or privacy protection.
- The dedicated `mymoney-staging-db` still reports zero tables. No database mutation was attempted.
- The GitHub branch-protection API returned HTTP 403 `Resource not accessible by integration`. Branch protection status therefore remains unverified; this is a connector permission limitation, not evidence that protection is enabled or disabled.
- No Pages setting, Access setting, GitHub branch rule, Worker, D1 database, secret, deployment or production resource was changed.

**Gate result:** staging privacy and enforced branch controls are not accepted. Keep previews synthetic-data-only. Before any backend integration or private-data handling, Access must be enabled and configured for the exact staging hostnames with an owner-approved identity policy, and branch controls must be verified through an authorized read path. If identity details or an administrator permission are required, request only that specific input/approval; do not ask the user to perform unrelated manual setup.
