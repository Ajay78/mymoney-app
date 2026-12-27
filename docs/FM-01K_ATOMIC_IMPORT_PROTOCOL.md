# FM-01K Atomic Legacy Import Protocol

Status: design only. Import remains disabled. This document is not authorization to import real financial data or to change production/legacy resources.

## Safety invariants

1. The source backup is read locally in the browser. It is never uploaded to GitHub, a preview service, telemetry, or a generic file endpoint.
2. The source is immutable for the duration of preflight. The exact byte fingerprint, decoded source, mapper version, and candidate manifest must refer to the same file bytes.
3. A complete candidate must pass the legacy mapper, workspace schema/reference validation, duplicate-identity checks, and financial-effect validation before any remote write is attempted.
4. There is no incremental visible import. Never split a financial migration into ordinary workspace mutation batches: a failure after batch N would expose a partial workspace.
5. Before any future import, create and verify a device-local pre-import archive, record its fingerprint, ensure the encrypted offline queue is empty and no mutation is in flight, and obtain an explicit user confirmation.
6. The remote operation must be idempotent, workspace-revision guarded, passkey-session authenticated, same-origin/CSRF protected, and scoped to the staging workspace.
7. After commit, read the complete remote snapshot back and reconcile it against the candidate. A mismatch blocks normal use and requires the documented recovery path; it must not silently retry writes.
8. Production and the legacy app remain untouched until a separate production cutover decision and plan are approved.

## Current backend constraints (do not bypass)

The existing workspace mutation coordinator validates and commits one D1 batch with optimistic workspace and record revisions, idempotency, audit events, and cross-collection financial-effect checks. It currently accepts at most 100 total record and settings changes. The HTTP workspace route also caps the JSON request body at 256 KiB.

Therefore, the first import implementation may use the existing mutation endpoint only when the *entire* replacement can be represented in one request within both limits and the whole mutation can be committed in one D1 batch. Preflight must count inserts, updates, deletes, and settings changes—not merely source records. If either limit is exceeded, import is ineligible. It is forbidden to split the import into multiple calls or to temporarily expose partial records.

The 100-change/256-KiB limits are implementation constraints, not promises that a typical legacy backup will fit. The UI must state the exact blocking reason and preserve the source archive.

## Required preflight

- Fingerprint exact original source bytes and bind the mapper result to those bytes.
- Run the complete legacy-to-Next mapper without mutating local or remote financial state.
- Validate all 23 supported workspace collections, stable IDs, unique IDs, date/money precision, cross-collection references, review targets, and lending repayment relationships.
- Validate settings and financial projections, including account balances and Lending Pool opening/closing calculations.
- Build the full replacement diff against the authenticated staging workspace revision. Count inserts, updates, deletes, and setting changes.
- Calculate the exact serialized request byte length using the same serialization path as the API client.
- Mark import ineligible if there are mapper errors, unresolved warnings designated as blocking, unsupported source fields that affect money, missing target workspace state, a non-empty offline queue, an in-flight write, stale workspace revision, more than 100 changes, or a body over 256 KiB.
- Display a privacy-minimised manifest: source fingerprint, mapper version, collection counts, change counts, diagnostic counts, and eligibility. Do not include record IDs, names, balances, transaction descriptions, borrower details, or amounts in a shareable/exported manifest.

## Durable interruption journal

Before a future submission, persist a device-local IndexedDB journal bound to the authenticated owner, workspace and import identity. Bind the exact idempotency key, request SHA-256, source SHA-256, verified pre-import checkpoint ID/fingerprint, mapper version, pre-import workspace revision and privacy-minimised collection counts. Persist `prepared` before network submission, then `submitted` before sending. If the response is lost or ambiguous, persist `unknown` and keep the workspace blocked.

The journal is monotonic and must survive refresh/restart. A missing idempotency lookup is only `not_found_now`, never proof of non-commit. `committed` requires the server's committed idempotency result, candidate read-back, full 23-collection/settings/financial reconciliation and audit-event evidence. `not_committed` requires an explicit terminal server rejection plus unchanged pre-import read-back and no candidate read-back. Every other case remains `unknown` or moves to `needs_manual_recovery`. Never clear the journal, mint a replacement key, retry with a changed body, or compensate automatically.

The current client journal is a tested storage primitive, not yet wired to an import UI or endpoint. Import remains disabled.

## Single-batch commit protocol (only for a candidate that fits)

1. Freeze local financial edits and pause automatic sync.
2. Re-read the authenticated staging workspace revision and snapshot; rebuild the diff if anything changed. Never reuse a stale diff.
3. Verify the device-local pre-import archive by reading it back and comparing its fingerprint.
4. Submit one idempotent mutation request containing the complete set of changes and settings with the current workspace revision. A retry must reuse the same idempotency key and exact request body.
5. The server validates the complete candidate and all financial effects before the single D1 batch. No visible partial state is permitted.
6. On an ambiguous network result, query the idempotency result and re-read the workspace; do not submit a new key blindly.
7. Re-read the full remote snapshot. Compare every collection and setting with the mapped candidate using stable identity and canonical record equality; compare account and lending financial projections independently.
8. Only after exact reconciliation succeeds may the app mark migration complete and resume normal editing/sync.

Any failed precondition, server validation, batch, or reconciliation leaves the app in a blocked/recovery state. Do not automatically delete or compensate records without an explicit, reviewed recovery operation.

## Larger-backup architecture (future work; not implemented)

For candidates exceeding the current limits, do not chunk ordinary workspace writes. A future design must stage data in isolated, non-visible import-generation tables keyed by workspace, import ID, and generation. Upload chunks must be idempotent and validated independently, but readers must continue seeing only the active generation. A final server-side transaction must verify the complete staged generation, record counts and hashes, financial invariants, expected active generation/revision, and then atomically switch one active-generation pointer and append one audit event. Abandoned generations must be safely expirable without touching active data. This requires a new read/write storage model and migration; it must not be approximated with multiple visible workspace mutations.

## Reconciliation requirements

The post-commit verifier must report, at minimum:

- Per-collection source candidate count, remote count, missing IDs, extra IDs, and changed-record hashes.
- Per-setting exact equality (including absent-versus-default semantics).
- Account opening/current balance projections and transaction posting totals.
- Lending pool opening balance, funds, repayments, adjustments, loan principal and interest projections, and closing balance.
- Cross-reference validity, review target validity, and no duplicate identities.
- Workspace revision and audit event presence for the import operation.
- No records outside the intended workspace or collection set changed.

A successful HTTP response is not proof of a successful migration. Only a complete read-back reconciliation can mark it complete.

## Explicit non-goals

- No import endpoint is enabled by this design.
- No real financial backup is requested, uploaded, or processed by CI.
- No migration is applied to D1 by this document.
- No Cloudflare, Google Drive, production, or legacy app resource is changed.
- Local rollback checkpoints do not roll back a committed remote D1 batch. Remote recovery requires its own audited, revision-guarded restore design.

## Release gates

- [ ] PR #287 migration fingerprint and local rollback safeguards reviewed and merged separately.
- [ ] Confirm staging D1 migration history, including migration 0007, before relying on settings mutations.
- [ ] Implement server-side import preflight and exact request-size/change-count gates.
- [ ] Implement one-batch commit only for fitting candidates; add D1 rollback tests for every failure point.
- [ ] Implement idempotent result lookup for ambiguous network outcomes.
- [ ] Implement full read-back reconciliation and blocked recovery UX.
- [ ] Add synthetic tests for boundary sizes (100/101 changes and 256 KiB), duplicate IDs, dangling references, lending arithmetic, stale revisions, idempotent retries, failed batches, and reconciliation mismatch.
- [ ] For larger candidates, build and review isolated generation staging plus atomic activation before enabling any multi-chunk import.
- [ ] Obtain explicit user approval before importing real data or changing production/legacy resources.
