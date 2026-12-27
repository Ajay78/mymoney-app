# FM-01K Phase 2 — backend integration

**Status:** In progress  
**Branch:** `fm01k-financial-one-effect-validation`  
**Target:** `staging-next`  
**Safety:** synthetic fixtures only; no Worker deployment, live D1 mutation, personal backup, OAuth/Drive, real-data import, production or legacy service change.

## Objective

Turn the existing Next backend foundations into a coherent, testable data layer before connecting the frontend:

- Read every supported workspace collection and setting in one D1 batch snapshot.
- Enforce workspace membership and read capability before returning data.
- Preserve per-record revisions alongside the decoded records.
- Run structural reference validation and financial one-economic-effect validation against the same snapshot.
- Return diagnostics without mutating data or silently repairing financial records.
- Keep the Worker fail-closed until a real authentication/session issuer and route-level protections are implemented.

## Delivered in this milestone branch

- Carries the financial one-economic-effect validator from the existing PR #278 work.
- Adds `readWorkspaceSnapshot`, which reads membership, records and settings in a single D1 batch.
- Rejects unsupported collections, corrupt JSON, invalid record identity and invalid revisions.
- Returns role, settings, record revisions, and separate structural/financial diagnostics.
- Adds synthetic SQLite tests for snapshot shape, single-batch reads, diagnostics, non-member denial and corrupt storage.

## Remaining Phase 2 acceptance gates

1. **Verified sessions:** choose and implement the actual identity/session issuer. The existing principal marker is only an internal contract; it is not cryptographic authentication. Do not expose read/write routes while callers can construct a principal object.
2. **Atomic financial writes:** validate the complete candidate workspace state against one consistent revision boundary; write records, audit event and idempotency result atomically. Per-record optimistic revision alone is not sufficient for cross-record financial invariants.
3. **Route security:** derive principal only from the verified session; enforce membership and role inside the write transaction; apply CSRF protection to cookie-authenticated writes; add strict origin/CORS and request-size handling.
4. **D1 migration:** test migration 0002 and any follow-up migrations locally first; apply only to the dedicated staging D1 after exact-head CI and explicit staging review. Never use the legacy production database.
5. **Worker integration:** only configure a Next-specific build from `worker-next/`; do not run the legacy root Wrangler build trigger or deploy either Worker as part of this PR.
6. **End-to-end tests:** prove read/write denial, stale revision, duplicate request replay, concurrent update, audit rollback, financial invariant rejection and workspace isolation against synthetic D1.
7. **Documentation:** update feature register, roadmap and PR history when the milestone reaches acceptance.

## Explicitly not complete

- The Worker remains HTTP 503 / fail-closed.
- No login/session issuance or identity-provider integration exists yet.
- No HTTP read/write routes are enabled.
- No staging D1 migration beyond `0001_workspace_storage.sql` is applied by this work.
- No frontend connection, PWA/offline integration, backup/restore or real-data migration is enabled.
- The real-data import remains disabled until export, atomic import, reconciliation and rollback are independently rehearsed.

## Next milestone sequence

1. Complete verified session lifecycle and route security.
2. Complete workspace-wide atomic write coordinator and concurrency tests.
3. Wire read/write APIs while retaining fail-closed defaults.
4. Connect the Next frontend and finish PWA/offline behaviour.
5. Complete legacy mapping, pre-import export, atomic import, reconciliation and rollback rehearsal.
6. Complete iPhone acceptance; request separate approval for production cutover.
