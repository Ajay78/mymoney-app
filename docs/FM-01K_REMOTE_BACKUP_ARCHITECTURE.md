# FM-01K — Remote Backup Architecture Design

**Status:** Design proposed for review. No remote provider, authentication, network transport or production infrastructure is implemented by this document.
**Date:** 27 December 2026

## Decision and scope

Build the Next backup engine independently from its eventual remote provider. The accepted local recovery foundation remains useful now; a remote provider will be connected only after legacy data migration is completed and accepted.

The existing legacy application, production Worker, D1 database, Google OAuth credentials, Google Drive files and legacy browser data must remain unchanged during migration and this design phase. Do not connect Next to the legacy backup endpoint or write to `MyMoneyBackup.json`.

This is a snapshot-backup system, not multi-device live sync. The local Next workspace remains authoritative while remote backup is unavailable.

## Target architecture

1. **Workspace adapter** — obtains the validated, versioned Next workspace envelope. It must never serialize partial or unvalidated state.
2. **Backup coordinator** — decides when a snapshot is due, deduplicates pending work, records status, and orchestrates retries.
3. **Provider contract** — provider-neutral operations for saving a snapshot, listing available snapshots and reading a selected snapshot. Provider-specific authentication, transport and storage remain behind this boundary.
4. **Local recovery provider** — current IndexedDB rolling checkpoints, retained as same-device recovery only.
5. **Future remote provider** — a separately implemented adapter. Google Drive is the intended first candidate because the user wants to reuse the existing connection after migration; its connection and implementation are deferred.
6. **Restore coordinator** — validates a downloaded snapshot, previews its version/date/record counts, preserves a pre-restore local export, and then uses the existing validated whole-workspace restore path.

The UI talks to the coordinator, not directly to Google Drive or a Worker.

## Snapshot format and integrity

A remote snapshot should be a self-contained, versioned package containing:
- backup format identifier and format version;
- app identity and workspace schema version;
- stable snapshot ID and creation timestamp;
- source workspace updated timestamp;
- record counts by collection;
- complete validated workspace envelope;
- payload byte length and SHA-256 checksum.

The format must distinguish backup-format version from workspace-schema version. Unknown future versions fail closed with a clear message; they must not be partially imported. Integrity checks must verify the checksum, size limits, required envelope fields, collection types, stable IDs and cross-record references before a restore is offered.

Do not include OAuth tokens, session credentials, secrets or unrelated browser storage in the snapshot.

## Backup scheduling and reliability

- Keep local workspace persistence first. A remote backup failure must never block, roll back or duplicate a successful financial save.
- Queue a snapshot after a successful workspace commit, with debounce/coalescing so a burst of edits produces one upload of the latest complete state.
- On app foreground/reopen, inspect pending work and resume safely.
- Offer a clear manual **Back up now** action.
- Use bounded exponential retry with jitter for transient network, rate-limit and provider errors. Persist retry metadata locally so a reload does not lose the queue.
- Do not retry permanent validation, authorization or unsupported-version failures indefinitely; show the action needed.
- Make uploads idempotent using snapshot IDs/checksums. A retry must not create confusing duplicate history.
- Show separate states for local recovery and remote backup: not connected, queued, uploading, backed up, retry scheduled, needs attention and last successful remote backup.
- The app must never imply that a same-device IndexedDB checkpoint is an off-device backup.

Browser timers are best-effort. Reliable background upload while the browser is closed is not promised; pending work resumes when the app next runs unless a separately reviewed platform capability is added.

## Remote storage and legacy isolation

When the remote provider is eventually implemented:
- Use a Next-specific namespace and distinct file identity, separate from legacy `MyMoneyBackup.json`.
- Never overwrite, rename, delete or repurpose legacy backup files.
- Treat remote snapshots as immutable. Retention/deletion is a separately reviewed policy; no silent pruning during initial rollout.
- Use the existing legacy Google connection only after a secure, supported connection strategy is designed and approved. Do not ask the user to repeat Google consent if the existing connection can safely be reused.
- Do not assume the existing legacy Worker can be changed safely for staging. Any later Worker extension requires a backward-compatibility review, an isolated test strategy, explicit approval and separate production-change authorization.
- No staging test may upload synthetic data to the user's real Drive. No real personal backup may be placed in public staging.

The precise authentication handoff, CORS/origin rules, Worker routing, storage namespace and deployment topology remain open design decisions for the post-migration connection phase.

## Restore and recovery safeguards

1. List remote snapshots with date, app/schema version, size and integrity status.
2. Download only the selected snapshot; never restore the newest automatically.
3. Verify checksum and full schema/reference integrity before showing a restore action.
4. Show a preview with collection counts and source timestamp.
5. Create or require a separate pre-restore portable export of the current workspace.
6. Require explicit confirmation that restore replaces the complete current workspace.
7. Apply through the existing validated restore function and append the restore audit event.
8. Re-read the saved workspace and verify expected counts/identity after restore.
9. If validation or write fails, preserve the existing workspace and report the failure; do not silently fall back to a partial restore.

Backup restore is not merge or sync. Conflict resolution between multiple devices is out of scope until separately designed.

## Migration sequencing

**Before migration acceptance:** local recovery and manual JSON export/import only. Do not connect the remote provider or upload the migration file.

**After migration acceptance:**
1. Confirm the migrated Next workspace is the accepted source of truth.
2. Create and validate a portable export and local recovery point.
3. Connect the approved remote provider without changing the legacy backup identity.
4. Upload the first Next snapshot into its separate namespace.
5. Read it back and verify checksum, schema, counts and references.
6. Rehearse restore into an isolated test workspace using synthetic data.
7. Enable automatic remote scheduling only after the rehearsal passes.
8. Keep the legacy app and its last known-good backup untouched through an agreed observation period.

## Rollout stages

| Stage | Scope | Gate |
|---|---|---|
| A | Provider-neutral coordinator, metadata, status and retry state | Unit tests; no network calls |
| B | Local provider contract conformance and failure tests | Existing local recovery remains stable |
| C | Remote provider adapter in a mocked/local test harness | No real credentials or Drive writes |
| D | Authentication and isolated remote namespace design | Explicit user approval and security review |
| E | Synthetic remote upload/list/read/restore rehearsal | Verified read-back and restore; legacy file untouched |
| F | Post-migration activation | User acceptance; production Worker/Drive changes separately authorized |

## Decisions still required later

- Exact authentication/session handoff and whether the legacy Worker can support it without weakening legacy behaviour.
- Whether app-level encryption is required in addition to provider-side encryption, and how a recoverable key would be managed.
- Remote snapshot retention limits and whether users can manually delete snapshots.
- Whether remote backup should be enabled by default after connection or require an explicit opt-in.
- How the app handles account revocation, expired sessions, quota limits and provider outages.
- Whether any background execution capability is appropriate; do not promise closed-browser scheduling.

## Explicit non-goals

No Google login/consent flow, OAuth/session handoff, Worker/D1/API change, Drive upload/download, real backup inspection, cloud sync, legacy migration, production deployment, production `main` merge, data deletion or legacy backup replacement is included.
