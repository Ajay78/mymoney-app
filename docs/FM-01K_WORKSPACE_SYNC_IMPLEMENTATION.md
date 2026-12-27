# FM-01K — Authenticated workspace sync implementation

**Status:** Implementation in review; no merge or production cutover approved.  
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
| #280 | Frontend snapshot/collection/settings adapter, revision-aware diff and atomic mutation builder | Open, draft, unmerged |
| #281 | Authenticated current-workspace discovery endpoint and client | Open, draft, unmerged |
| #282 | Atomic guarded workspace settings persistence, D1 migration 0007, audit/idempotency integration and tests | Open, draft, unmerged |
| #283 | Runtime hydration, local-first remote writes, encrypted offline queue, retries, three-way merge, explicit conflict resolution and Settings status panel | Open, draft, unmerged |

Merge order is #280 → #281 → #282 → #283. Each PR still requires its own explicit merge approval.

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

- PR #280 exact head `3e312a61f06abea8b54a484d85390ec62a0670dd` passed frontend workflow run `52117418726` (TypeScript, ESLint, unit tests and production build). PR #281 exact head `4f4d361d7faadbc8bfbf4130b3684c55db7d7a3d` passed frontend workflow run `52112323614` and Worker workflow run `52112323665`. PR #282 exact head `6c83ad978616a2284f77c8a1fa6ba82f9e0145dc` passed frontend workflow run `52116077165` and Worker workflow run `52116077073`.
- PR #280 exact head `3e312a61f06abea8b54a484d85390ec62a0670dd` passed frontend workflow run `52117418726`. PR #281 exact head `4f4d361d7faadbc8bfbf4130b3684c55db7d7a3d` passed frontend workflow run `52112323614` and Worker workflow run `52112323665`. PR #282 exact head `6c83ad978616a2284f77c8a1fa6ba82f9e0145dc` passed frontend workflow run `52116077165` and Worker workflow run `52116077073`. PR #283 exact branch head `6b4f8ff886d44db8bd3dd5926a3e6e734f8fef0a` (documentation follow-ups over application code head `d606c9016300de2e4ee33c00038e00b476271cd1`) passed frontend workflow run `52117793354` and Worker workflow run `52117793324`. TypeScript, ESLint, the complete unit suite, production build, Worker safety/D1 migration tests and both staging dry-run bundles passed.

- D1 migrations 0001–0006 are applied. Migration 0007 (atomic settings guards) is source-controlled and covered by local SQLite tests, but has **not** yet been applied to the live staging D1.
- Live browser verification of the deployed Pages → Worker → D1 API path remains outstanding. D1 credential/session rows alone do not prove the browser ceremony or sync path.
- User iPhone acceptance of the new sync runtime is outstanding.
- Server audit events are written atomically, but a dedicated audit-history read/reconciliation endpoint is not yet connected to the frontend audit view.
- PWA service-worker/offline shell work remains separate; the encrypted mutation queue is not a substitute for full PWA offline support.
- Legacy-to-Next mapping, pre-import export, atomic import, reconciliation, rollback rehearsal and any personal financial data migration remain unimplemented and unapproved.

## 6. Release safety

Do not merge these PRs without exact-head CI and user approval for each PR. After the source PRs are merged, apply migration 0007 to the dedicated staging D1 through the staging-scoped Cloudflare connection, deploy only the dedicated staging Worker, and verify the stable-origin browser path before iPhone sync acceptance.

No real financial records have been imported or synced. No production or legacy resource has been modified. Production cutover requires a separate explicit approval after migration, backup, reconciliation, recovery and rollback acceptance.
