# FM-01K Import Read-back Reconciliation

Status: read-only verifier and durable recovery primitives exist; they are not yet wired to an importer. Import remains disabled.

## Completion rule

A future import may be marked complete only after a fresh authenticated read-back of the intended workspace has been compared against the exact mapped candidate. A successful mutation response or workspace revision bump alone is insufficient.

The verifier in `frontend-next/src/transactions/legacy-import-reconciliation.ts` compares all 23 synchronized collections using stable identities (the `key` field for `dataHealthReviews`, `id` for other collections), then checks exact canonical record equality. It reports candidate and remote counts, missing identities, extra identities, changed identities, and SHA-256 fingerprints for both versions of changed records. It never returns record payloads in the fingerprint report.

Workspace settings are compared separately, including absent-versus-present differences. The caller must also establish that the read-back belongs to the expected workspace, has a valid committed revision, and that the import commit audit event exists in server audit history.

## Independent financial verification

Collection equality is necessary but not sufficient. The caller must independently calculate financial projections from the mapped candidate and the freshly-read remote snapshot using the reviewed domain posting/projection functions. The verifier compares:
- As-of date.
- Account and lending-pool posting counts.
- Lending Pool balance in integer minor units.
- Per-account calculated balances in integer minor units.
- Projection issue lists.

Account names are intentionally excluded from the numeric projection comparison. The verifier does not itself calculate the remote projection; it accepts a separately calculated remote projection as an input. Until a reviewed remote projection adapter is implemented and tested, this helper cannot certify a real import.

## Durable recovery state

The companion `legacy-import-journal.ts` persists the import identity and recovery evidence envelope in device-local IndexedDB. It stores hashes, counts, revision and checkpoint metadata only. Its monotonic transitions prevent an ambiguous request from being reset or retried. A successful reconciliation is necessary but not sufficient by itself: the journal also requires a committed server idempotency result and audit-event evidence before marking the import complete.

The journal and coordinator now have a `legacy-import-runtime.ts` adapter for the authenticated workspace APIs. It reconstructs the remote snapshot, checks the exact expected audit effects after the journal creation time, and invokes `reconcileWorkspaceSnapshots` so candidate and remote account/Lending Pool projections are calculated independently. The UI-level freeze/resume controls remain an injected dependency. No import screen currently invokes the adapter; this code does not enable a real-data import.

## Failure handling

Any workspace mismatch, invalid revision, absent commit audit event, collection mismatch, settings mismatch, or financial projection mismatch keeps reconciliation failed. The helper performs no mutation, compensation, deletion, or retry. The caller must keep the app in a blocked/recovery state and preserve both the pre-import archive and the remote state for a separately reviewed recovery action.

## Synthetic test coverage

The unit tests cover exact success, changed-record hashes, missing and extra identities, settings differences, independent financial projection mismatch, wrong workspace, invalid revision, missing audit event, and stable `dataHealthReviews.key` identity.

## Safety boundaries

- No import endpoint or UI action is enabled.
- No personal financial backup is uploaded or used in CI.
- No D1 migration or remote mutation is performed.
- No Cloudflare, Google Drive, production, or legacy resource is changed.
- This verifier does not make local rollback helpers capable of rolling back a remote D1 transaction.
