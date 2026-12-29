# FM-01K — Authenticated workspace sync implementation

**Status:** Source implementation merged to `staging-next`; the dedicated staging Worker is deployed. Staging schema migration and end-to-end acceptance remain pending. No production cutover approved.  
**Date:** 27 December 2026  
**Repository:** `Ajay78/mymoney-app`  
**Scope:** My Money Next staging only.

## 1. Approved environment boundary

The user approved a dedicated staging-only integration path. The production app, production Worker, production D1, OAuth/Google Drive backup and legacy service worker remain untouched.

- Pages project: `mymoney-next-staging`
- Stable staging origin: `https://staging-next.mymoney-next-staging.pages.dev`
- Dedicated Worker: `mymoney-next-staging-api`
- Dedicated D1: `mymoney-staging-db` (`44c9f8e1-6f03-4bf4-a022-3d43d001a5e3`)
- Staging passkey RP ID: `staging-next.mymoney-next-staging.pages.dev`
- Staging owner/workspace are provisioned. The one-time bootstrap was consumed and one passkey credential/session was verified in D1.
- Pages previews are public because Cloudflare Access was deliberately not enabled. Use synthetic data only. Never put personal financial data in a preview URL or test workspace.

Staging and production retain separate origins, RP IDs, credentials, owner identities and databases. Temporary branch preview URLs are not passkey origins.

## 2. Delivered source slices

| PR | Scope | Current state |
|---|---|---|
| #278 | Protected workspace snapshot/mutation routes, atomic multi-record D1 coordinator, passkey service and recovery foundation | Merged to `staging-next` |
| #279 | Worker dispatcher, stable staging origin/RP configuration, Pages-to-Worker binding contract and Secure Access panel | Merged to `staging-next`; staging Worker deployment and owner enrolment completed |
| #280 | Frontend snapshot/collection/settings adapter, revision-aware diff and atomic mutation builder | Merged 27 Dec 2026 — `0d0f7165b537afb72d59f7d7af95b12db86d7c38` |
| #281 | Authenticated current-workspace discovery endpoint and client | Merged 27 Dec 2026 — `a304cab27cbc1237f01a4b83a10fdb131a0a63fc` |
| #282 | Atomic guarded workspace settings persistence, D1 migration 0007, audit/idempotency integration and tests | Merged 27 Dec 2026 — `ea68ff4a9faa97101a9d81da1ce9559cae40730f` |
| #283 | Runtime hydration, local-first remote writes, encrypted offline queue, retries, three-way merge, explicit conflict resolution and Settings status panel | Merged 27 Dec 2026 — `37c7e2f13363ad64d12ce24bf0be1df9f724dff5` |

The dependency chain was merged in order #280 → #281 → #282 → #283 using merge commits, preserving shared commit ancestry. GitHub reported each merge successful; all four PRs are now closed as merged.

## 3. Runtime behaviour implemented in PR #283

1. On the stable staging origin, the app checks the passkey session before allowing financial writes.
2. If authenticated, it discovers the owner workspace and reads a no-store server snapshot.
3. The complete remote snapshot is validated against the frontend workspace schema before hydration.
4. Before replacing the existing local snapshot, the app writes a separate local archive, downloadable from the Settings sync panel. If the archive cannot be written, hydration fails closed and the active local workspace remains in place.
5. Once connected, normal local commits are saved on-device and queued for remote persistence.
6. Record changes and supported workspace settings are sent in one bounded atomic mutation (maximum 100 combined effects), with workspace revision, per-record revision, idempotency key, cross-collection validation, financial one-effect validation and append-only server audit.
7. Offline queue payloads are encrypted in IndexedDB with AES-GCM using a non-extractable browser-held key. Queue writes are serialized; online events retry.
8. A three-way merge carries forward disjoint server/device changes. Same-record conflicts pause writes and preserve both versions. Settings provides explicit “Use server version” and “Keep device version” choices for conflicting records.
9. The isolated test workspace and Vitest environment bypass cloud sync. Sign-out returns the app to local-only mode.

The existing local workspace itself remains in the current browser storage model; this queue encryption does not claim to encrypt all local application data.

## 4. Supported workspace settings

The atomic settings path covers:
- `brokerCashAccountIds`
- `lendingPoolOpeningBalance`

Settings changes share the record mutation's idempotency key, workspace revision advance, audit and D1 transaction. Defaults are not unnecessarily written; stale expected values are rejected.

## 5. Validation evidence and remaining gates

- Exact-head CI passed for every PR before merge. PR #280: frontend run `52117418726`; PR #281: frontend `52112323614` and Worker `52112323665`; PR #282: frontend `52116077165` and Worker `52116077073`; PR #283 head `20357c60936b2ae96d74bde91664a21a28e36145`: frontend `52118694457` and Worker `52118694604`. Coverage includes TypeScript, ESLint, full unit tests, production build, Worker safety/D1 migration tests and staging dry-run bundles.

- D1 migrations 0001–0006 are applied. Migration 0007 (atomic settings guards) is source-controlled and covered by local SQLite tests, but has **not** yet been applied to the live staging D1.
- Live browser verification of the deployed Pages → Worker → D1 API path remains outstanding. D1 credential/session rows alone do not prove the browser ceremony or sync path.
- User iPhone acceptance of the new sync runtime is outstanding.
- Server audit events are written atomically, but a dedicated audit-history read/reconciliation endpoint is not yet connected to the frontend audit view.
- PWA service-worker/offline shell work remains separate; the encrypted mutation queue is not a substitute for full PWA offline support.
- Legacy-to-Next mapping, pre-import export, atomic import, reconciliation, rollback rehearsal and any personal financial data migration remain unimplemented and unapproved.

## 6. Release safety

The source PRs are merged. The dedicated staging Worker was automatically deployed after merge: active deployment `2c4572af-3da2-474a-b563-60b785f43ddf`, 100% on version `ba658f7e-abc7-4504-a070-900c39165480` (version 5). Its version metadata confirms the stable staging origin/RP ID and dedicated staging D1 binding. The live staging D1 was checked after merge and still reports migrations 0001–0006 only; migration 0007 is **not applied**. Post-merge Pages verification caught a duplicate `SyncCollection` type import in the combined branch; it was removed in commit `891b3ef23b46da6f0a821c7d40286eb75ad71fdd`. Cloudflare Pages Preview deployment `c1f392d5-cdb3-4a3a-9da6-bfe9d2885a6a` then passed build and deploy for that exact source commit and updated the stable alias. Next: explicitly approve/apply migration 0007 to the dedicated staging D1, verify the stable-origin Pages → Worker → D1 browser path, then complete iPhone sync acceptance.

No real financial records have been imported or synced. No production or legacy resource has been modified. PR merge commits affect only `staging-next`. Production cutover requires a separate explicit approval after migration, backup, reconciliation, recovery and rollback acceptance.


## FM-01K reconciliation checkpoint — 27 December 2026

- PR #285 recovery-rotation and sync-conflict coverage is merged to `staging-next` (squash `4034f7cae500f1b06cdf5442e8b9a09e07cd06bc`).
- PR #292 financial projection and ambiguous-import recovery foundations are merged (squash `9bcc15f8485cd29fe60a5d410503277bcab3edb8`). The recovery classifier now keeps a missing idempotency lookup ambiguous; exact-head frontend and Worker CI passed.
- Original PR #284 diverged from current staging and was superseded by reconciled PR #293. PR #293 carries the atomic passkey enrolment/recovery implementation and synthetic rollback/rotation tests onto the latest staging head; it remains subject to exact-head Worker verification before merge.
- Legacy import remains disabled. No real financial data, production resources, or legacy resources have been changed. No importer, automatic retry, compensation, or live idempotency route has been activated.


## 29 December 2026 — conflict resolution and Settings status addendum

- PR #347 is merged to `main` at `5e98818e166c56bae22afc6909a10bc2ee4b20bd`. Its exact-head frontend verification passed (run 52445785663); the production Pages workflow for the merge commit completed successfully (run 52446246079). This is deployment-workflow evidence, not proof that all device/server conflict scenarios have passed user acceptance.
- The reported granular conflict-resolution crash was caused by treating a full workspace snapshot as a collection map. The fix passes normalized collection arrays and a dedicated workspace-settings row into the choice application logic.
- PR #348 is a separate Settings presentation cleanup. It retains local IndexedDB recovery and local JSON export/restore, removes one-time legacy import controls from normal Settings, and conditionally hides an empty legacy recovery panel. Its export timestamp is local to the current browser/device and records download initiation only; it is not cloud-backup evidence.
- Google Drive backup is not connected to the current Next flow. Local recovery, portable JSON export, and authenticated workspace sync must remain clearly distinguished in UI and documentation.
- Remaining acceptance must include local-versus-server conflict choice persistence, retry behaviour, and server read-back after the chosen resolution. Do not mark sync fully accepted solely because the crash fix deployed.


## Current sync and documentation status — 29 December 2026

PR #346's granular conflict-resolution implementation and PR #347's runtime correction are merged to `main`; PR #348's Settings cleanup and backup wording are also merged at `910be90f073b9edd752fcd7a4a3c622a6642169b`. The production Pages workflow for the PR #348 merge completed successfully (run `52447587376`). Do not treat a successful build/deployment as proof of all runtime conflict-choice persistence, retry and server read-back scenarios.

The user has instructed that sync development be paused because it is nearly complete and currently working as expected. No additional sync feature work, protocol changes, or cleanup/refactoring should be undertaken. Reopen only for a confirmed defect or data-safety issue. Preserve the current implementation as the working baseline. This pause does not erase the distinction between deployment evidence and any remaining real-device acceptance evidence.

During the 29 December documentation comparison, `main` had 81 Markdown files and `staging-next` had 80. The only missing Markdown path on staging-next was this design companion, `docs/WORKSPACE_CONFLICT_RECONCILIATION_DESIGN.md`. Bring it across through the controlled main-to-staging-next reconciliation; do not blindly merge diverged branch histories.
