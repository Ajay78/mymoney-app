# FM-01K — Migration safety and rollback runbook

**Status:** Safety primitives implemented for review; migration import remains disabled.
**Scope:** `staging-next` application code and same-device recovery only. No public preview should receive personal financial files.

## Current staging verification status — 2026-12-28

This status note supersedes older statements below that say no Settings import action is wired. The current Next staging Settings screen has a **synthetic-only** migration action. It accepts only the exact built-in fixture, runs a read-only authenticated workspace preflight, creates a verified local rollback checkpoint, submits one bounded atomic mutation, then verifies server read-back, collection reconciliation and audit evidence. Public staging rejects personal backups. The separate production-origin personal import path is not part of this staging test.

The first fixture dry run exposed a zero-difference case: the generated candidate exactly matched the existing staging workspace. The preflight then attempted to construct an empty mutation and surfaced the shared builder's "There are no workspace changes to submit" exception as an unavailable preflight. This is a no-op, not a database or sync outage. The fix reports it as a clear blocker and avoids constructing an empty request.

The synthetic fixture is now version 2 and adds a distinct synthetic transaction so the replacement candidate differs from the original fixture baseline and exercises a real atomic change. After this change is reviewed and deployed to Next staging, download the fixture again; the previous V1 file is intentionally no longer accepted. No database was created or changed, and no staging or production records were imported as part of this code change.


## Dry-run manifest

`buildLegacyMigrationManifest(sourceText, result)` produces a privacy-minimised manifest from the exact file text selected by the user:

- SHA-256 of the exact original UTF-8 file bytes (including a BOM, if present) and byte length; the bytes are checked against the decoded text and the mapper result is bound to that same parsed source.
- Source collection counts, nested lending repayment count, and backup timestamp.
- Candidate counts for the 23 collections that actually sync remotely, nested lending repayments, non-default workspace settings, and local-only audit events reported separately. Local audit events are not misrepresented as remote collections.
- Blocking issue and warning counts, with field-level diagnostics; source record IDs are omitted from the manifest.
- Mapper and manifest versions for reproducibility.
- A permanent `importEligible: false` guard.

Settings → Legacy backup · dry run now displays the source fingerprint, byte size, mapper version, source-record count, remote collection counts, settings count, unmapped legacy settings, locally retained audit-event count and diagnostic totals alongside the existing in-browser candidate report. The manifest contains no account balances, transaction amounts, borrower details, or other financial values. The original source text is not modified, uploaded, or persisted by this helper. A future import action must re-check the exact source fingerprint immediately before proceeding.

## Verified rollback checkpoint

`createVerifiedMigrationRollbackCheckpoint`:

1. Requires a version 1 workspace export and a non-empty workspace-specific scope.
2. Writes a same-device IndexedDB checkpoint through the backup provider.
3. Refuses to overwrite an existing checkpoint ID.
4. Reads it back and verifies scope, payload equality, record count, and SHA-256.
5. Fails closed if read-back verification fails.

`rollbackFromMigrationCheckpoint`:

1. Requires the exact workspace scope and an expected SHA-256 for the selected checkpoint.
2. Verifies the checkpoint fingerprint before any restore callback can run.
3. Saves and verifies a guard checkpoint of the current workspace.
4. Only then calls the supplied restore function.

These helpers do not upload, sync, mutate D1, or change the active workspace by themselves. The restore callback must use the application's validated all-or-nothing restore path. If restore fails, the guard checkpoint remains available.

## Explicitly not implemented

- No legacy importer or replacement action is enabled; `convertLegacyBackup` remains a read-only candidate builder and reports `canImport: false`.
- No public Pages preview upload of a personal backup.
- No bulk remote D1 import endpoint, no partial chunking of financial writes, and no automatic remote rollback.
- No production/legacy app, Worker, D1, Drive, or credential changes.

A future import milestone must add a reviewed atomic server-side import transaction or a private local-only importer with a tested transaction boundary. It must create and verify the pre-import export/checkpoint, validate the source fingerprint again, reject stale workspace revisions, commit all collections/settings/audit as one unit, reload the committed snapshot, and compare collection counts, IDs, references and financial projections. If any gate fails, the existing workspace must remain unchanged. Remote rollback must be a separate atomic compensating transaction; restoring only a local browser checkpoint is not sufficient to undo a committed remote import.

## Verification gates

- Unit tests cover exact-byte/BOM fingerprinting, source-text binding, tamper detection, manifest import lock, invalid export rejection, checkpoint overwrite protection, same-scope rollback, checkpoint hash mismatch and guard-before-restore ordering.
- Synthetic fixtures only. The selected personal legacy backup must stay local and must not be used in public preview tests.
- Do not clear or overwrite the legacy source, frozen legacy branch, or legacy Google Drive backup.


## Durable import recovery journal (staging code; not wired to import)

`frontend-next/src/transactions/legacy-import-journal.ts` adds an IndexedDB-backed, device-local journal keyed by owner, workspace and import identity. It persists only source/request/checkpoint SHA-256 fingerprints, mapper version, pre-import revision, collection counts, idempotency key and monotonic status; it never stores transaction or account payloads. The journal survives refresh and browser restarts on the same device. It is not a cross-device backup and must not replace the verified source archive.

Allowed states are `prepared → submitted → unknown → committed | not_committed | needs_manual_recovery` (a submitted request may also reach a terminal state when proof is complete). Unknown outcomes cannot be reset or blindly resubmitted. `committed` requires a committed idempotency lookup, matching candidate read-back, complete reconciliation and audit-event evidence. `not_committed` requires an explicit terminal server rejection plus a fresh unchanged pre-import read-back and no candidate read-back. Conflicting or incomplete evidence remains blocked for manual recovery.

The companion `legacy-import-orchestrator.ts` composes the journal with an injected runtime adapter. It enforces the 100-change and 256-KiB limits, one exact request body/key, checkpoint verification, pre-import revision recheck, server idempotency lookup, fresh remote read-back, full reconciliation and fail-closed recovery. It never chunks or retries. The `legacy-import-runtime.ts` adapter binds the coordinator to the authenticated workspace API and device-local checkpoint store, including exact-body submission, idempotency lookup and audit-history checks. It requires explicit app-level freeze/resume controls. The coordinator, journal and adapter use synthetic test fixtures only; no import screen currently invokes them and real-data import remains disabled. No D1 migration or personal backup is used.

## Exclusive workspace-sync barrier (staging foundation)

The authenticated sync runtime now exposes an explicit exclusive-operation barrier. Freezing waits for an already-running sync drain to settle, blocks subsequent outbound drains, and retains later queued device snapshots in the encrypted offline queue. Resume is explicit; an inconclusive operation can keep sync blocked. Automated tests cover freeze, explicit resume and the blocked state.

**Important limitation:** this is not yet a complete app-wide write lock. Existing transaction, account, lending and other screens can still mutate local state while the barrier is active. Therefore the legacy-import runtime must not be connected to the Settings screen or invoked for personal data until a shared mutation gate is enforced by every write path, the UI visibly enters a read-only state, and synthetic restart/interruption tests prove the entire flow. This PR deliberately does not enable or invoke import, create checkpoints for import, or mutate remote data.

## Shared workspace write gate (staging foundation)

A single-owner, in-memory write lock now sits at the shared workspace persistence boundary. It publishes an app-wide read-only state, rejects a second exclusive operation, and fails closed in every shared commit path plus local backup restore, test-workspace replacement/reset and remote hydration. The shell displays a persistent read-only notice while held. Synthetic tests cover lock ownership/release, listener updates, blocked shared mutations, blocked restore/hydration and banner visibility.

The lock is a primitive, not an enabled import workflow. Future import orchestration must acquire the write lock before freezing sync, await the sync barrier (which waits for an in-flight connection and drain), capture the verified checkpoint and revision only after both barriers are held, and release both only after a proven terminal outcome. On an ambiguous outcome, keep both barriers held. Do not expose a user action to acquire/release this lock yet.

## Import lock orchestration primitive (staging only)

The coordinator can now be supplied a standard exclusive-control adapter. It acquires the shared workspace write lock first, then freezes authenticated sync. Only a coordinator-proven terminal result calls resume; sync is resumed before the local write lock is released. Any ambiguous outcome or freeze/resume failure keeps the write lock and sync barrier held. Synthetic tests exercise the lock order and an actual coordinator attempt that ends in an ambiguous idempotency result.

This does not yet make recovery restart-safe at the app shell. The in-memory locks are lost on reload; although the durable journal survives, the app does not yet scan unresolved journals before enabling normal editing/sync and reacquire both barriers. Therefore the helper remains unconnected to Settings, the legacy dry-run UI remains read-only, and personal-data import remains disabled. The next step must add startup journal discovery and fail-closed recovery gating before any import action can be exposed.

## Startup recovery lock (staging safety gate)

The durable IndexedDB journal can now enumerate all recovery records. Before the app attempts authenticated workspace hydration/sync, it scans that origin's journal. Any non-terminal record (including prepared, submitted, unknown or manual-recovery) causes the app to acquire the shared write lock and keep sync blocked. If IndexedDB cannot be inspected or contains an invalid record, startup also fails closed. The lock is released only after a later successful scan proves there are no unresolved records and sync resumes successfully. A narrow trusted-write scope permits an already-running sync hydration to finish while the user write lock is held; new sync reconnects and user conflict resolution remain blocked.

The scan is origin-wide because this app has a single owner and each environment has a separate origin. This startup gate is not a recovery UI: it deliberately leaves unresolved imports blocked until a separately reviewed recovery path can prove a terminal state. No Settings action invokes the coordinator and personal-data import remains disabled.

## Recovery evidence completeness

The durable journal now stores the exact pre-import collection revision map as immutable, validated metadata. This is needed to rebuild the original atomic request after a browser restart and to verify expected audit effects. The local store also exposes a read-only parser for a validated workspace checkpoint; it returns a detached snapshot and never restores or mutates the active workspace. The original source backup must be selected again for recovery, and its exact SHA-256 plus mapper version must match the journal before any candidate can be used.

These are recovery primitives only. No UI currently reconstructs a candidate or resumes an unresolved journal. The startup gate remains locked for all non-terminal journals; personal-data import remains disabled.

## Read-only interrupted-import recovery preview

Settings now lists non-terminal import journals and can compare a reselected legacy source against the exact source SHA-256 and mapper version. Before offering a server-outcome check, it verifies the original local checkpoint ID/scope/hash, parses a detached pre-import snapshot, rebuilds the one-batch request from the saved collection revisions and idempotency key, and requires the exact request hash plus collection counts to match the journal. Only submitted/unknown records get a "Check original server outcome" action. Prepared and manual-recovery records remain blocked without a submit action.

The action invokes the existing coordinator's recovery branch only; it does not call the mutation endpoint or submit a new request. It performs idempotency lookup, fresh remote read-back, audit and financial reconciliation. Only a proven committed result or terminal rejection with unchanged pre-import snapshot can clear the journal and release the startup barriers. All other outcomes remain blocked. This is a recovery path for an already-submitted attempt, not a new import workflow; personal-data import remains disabled.

## Synthetic restart/recovery E2E coverage

A synthetic end-to-end test now drives the actual journal, one-shot coordinator, exclusive-control adapter, startup recovery gate and sync/write barriers together. It simulates a server commit followed by a lost browser response, ends the first in-memory context, re-inspects the durable journal in a fresh gate, and recovers the commit using idempotency lookup plus read-back/reconciliation. It asserts exactly one mutation submission across the restart. A second scenario simulates an idempotency lookup that remains not-found and proves the journal stays unknown, editing/sync remain blocked, and no second submission occurs.

These are deterministic in-memory synthetic tests, not a live D1/Worker import. They validate the client recovery protocol but do not authorize real-data import or prove production cutover readiness. A disposable backend integration environment remains a separate verification gate.

## Worker/D1 recovery protocol integration tests

The Worker test suite now exercises the actual protected HTTP routes and mutation/idempotency/read/audit implementations against an isolated in-memory SQLite database initialized with all seven current D1 migrations. It simulates a committed atomic mutation whose HTTP response is lost, then verifies the idempotency endpoint reports committed with the matching request hash, the fresh workspace read contains the mutation, and audit history contains exactly one event. Replaying the same request returns the stored response without duplicate audit/revision effects; reusing the key for a different request is rejected. A second test keeps not-found, in-progress and expired lookup states distinct.

This is a local SQLite/D1-compatible integration test, not a deployed Cloudflare D1 or production test. It uses a disposable in-memory database and synthetic owner/workspace only. No existing staging database or real user data is touched.

## Guarded synthetic staging import action

The existing Settings legacy dry-run now has a single executable action for synthetic validation on the stable `staging-next.mymoney-next-staging.pages.dev` origin only. It is hidden in browser-only `testData=1` mode and unavailable on production or Pages preview hosts. The UI can generate a tiny synthetic legacy fixture locally. The importer compares the complete parsed source bytes (canonical JSON) to that exact built-in fixture before it even reads the authenticated workspace; arbitrary backups are rejected, even if they copy the fixture marker. A confirmation prompt is an additional safeguard, not the authorization mechanism.

Immediately before submission, the runner rechecks the selected source SHA-256, authenticated owner/workspace identity and role, current server revision, synced/offline queue state, and exact local-versus-server snapshot equality. It reruns the existing atomic preflight, creates and reads back a device-local rollback checkpoint, fingerprints the one exact mutation body, and persists the existing IndexedDB journal before calling the one-shot coordinator. The coordinator retains the write/sync barriers for ambiguous outcomes and only marks success after server idempotency evidence, full destination collection/settings/financial read-back reconciliation, and expected audit events.

This action is strictly for synthetic staging validation. It is not a route for personal backups and does not change the legacy source or production. The actual personal-data migration remains a separate, explicitly approved action against an appropriately isolated non-public destination. If the existing 100-change or 256 KiB atomic limits are exceeded, the run is blocked; no chunking or new architecture is started under this working agreement.
