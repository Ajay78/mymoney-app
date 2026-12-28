import {
  getCurrentWorkspace,
  getWorkspaceAuditEvents,
  getWorkspaceIdempotencyResult,
  getWorkspaceSnapshot,
  type CurrentWorkspaceResponse,
  type WorkspaceAuditEvent,
  type WorkspaceSnapshotResponse
} from "../auth/workspace-api";
import {
  fromRemoteSnapshot,
  SYNC_COLLECTIONS,
  toRemoteCollections,
  toRemoteSettings
} from "../auth/workspace-sync";
import {
  localBackupProvider,
  type BackupProvider,
  type LocalCheckpoint
} from "../backup/backup-manager";
import {
  IndexedDbImportJournalStore,
  PersistentImportJournal,
  type ImportJournalRecord,
  type ImportJournalStore
} from "./legacy-import-journal";
import { inspectLegacyImportRecoveryAtStartup } from "./legacy-import-startup-recovery";
import type { WorkspaceSnapshot } from "./store";

type RecoveryDependencies = Readonly<{
  getCurrentWorkspace: () => Promise<CurrentWorkspaceResponse>;
  getIdempotency: typeof getWorkspaceIdempotencyResult;
  getSnapshot: typeof getWorkspaceSnapshot<WorkspaceSnapshotResponse>;
  getAudit: typeof getWorkspaceAuditEvents;
  backup: BackupProvider;
  journalStore?: ImportJournalStore;
  inspectStartup: typeof inspectLegacyImportRecoveryAtStartup;
}>;

const defaults: RecoveryDependencies = {
  getCurrentWorkspace,
  getIdempotency: getWorkspaceIdempotencyResult,
  getSnapshot: getWorkspaceSnapshot<WorkspaceSnapshotResponse>,
  getAudit: getWorkspaceAuditEvents,
  backup: localBackupProvider,
  inspectStartup: inspectLegacyImportRecoveryAtStartup
};

function stable(value: unknown): string {
  if (value === undefined) return '"[undefined]"';
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return "[" + value.map(stable).join(",") + "]";
  const row = value as Record<string, unknown>;
  return "{" + Object.keys(row).sort().map(key => JSON.stringify(key) + ":" + stable(row[key])).join(",") + "}";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

function checkpointSnapshot(checkpoint: LocalCheckpoint): WorkspaceSnapshot {
  let envelope: unknown;
  try {
    envelope = JSON.parse(checkpoint.payload);
  } catch {
    throw new Error("The saved checkpoint is not valid JSON.");
  }
  if (!isRecord(envelope) || envelope.schemaVersion !== 1 || !isRecord(envelope.data)
    || typeof envelope.createdAt !== "string" || typeof envelope.updatedAt !== "string") {
    throw new Error("The saved checkpoint is not a supported My Money workspace envelope.");
  }
  const data = envelope.data;
  if (!Array.isArray(data.auditLog) || !Array.isArray(data.brokerCashAccountIds)
    || !data.brokerCashAccountIds.every(value => typeof value === "string")
    || (data.lendingPoolOpeningBalance !== null && !isRecord(data.lendingPoolOpeningBalance))) {
    throw new Error("The saved checkpoint is missing valid audit or workspace settings data.");
  }
  for (const collection of SYNC_COLLECTIONS) {
    if (!Array.isArray(data[collection])) {
      throw new Error("The saved checkpoint is missing the complete " + collection + " collection.");
    }
  }
  const snapshot = data as unknown as WorkspaceSnapshot;
  // Validate stable record identities and reject duplicates before comparing.
  toRemoteCollections(snapshot);
  toRemoteSettings(snapshot);
  return snapshot;
}

function verifyNoPostAttemptAuditEvents(events: readonly WorkspaceAuditEvent[], createdAt: string): void {
  const start = Date.parse(createdAt);
  if (!Number.isFinite(start)) throw new Error("The import journal timestamp is invalid.");
  if (events.length > 200) throw new Error("The audit service returned more than its supported read limit.");
  let previous = Number.POSITIVE_INFINITY;
  for (const event of events) {
    const timestamp = Date.parse(event.timestamp);
    if (!Number.isFinite(timestamp)) throw new Error("The server audit history contains an invalid timestamp.");
    if (timestamp > previous) throw new Error("The server audit history is not in newest-first order.");
    previous = timestamp;
    if (timestamp >= start) {
      throw new Error("A server audit event exists at or after the original import attempt. The journal must remain unresolved.");
    }
  }
}

function verifyRemoteMatchesCheckpoint(
  journal: ImportJournalRecord,
  checkpoint: LocalCheckpoint,
  snapshotResponse: WorkspaceSnapshotResponse,
  checkpointData: WorkspaceSnapshot
): void {
  if (snapshotResponse.workspaceId !== journal.workspaceId || snapshotResponse.role !== "owner") {
    throw new Error("The fresh workspace read-back does not belong to the authenticated owner workspace.");
  }
  if (snapshotResponse.workspaceRevision !== journal.preImportRevision) {
    throw new Error("The server workspace revision no longer matches the saved pre-import revision.");
  }
  if (stable(snapshotResponse.revisions) !== stable(journal.preImportRevisions)) {
    throw new Error("The server record revisions do not match the pre-import revision manifest.");
  }
  const remote = fromRemoteSnapshot(snapshotResponse, checkpointData.auditLog);
  if (stable(toRemoteCollections(remote)) !== stable(toRemoteCollections(checkpointData))) {
    throw new Error("The complete server record collections do not match the saved pre-import checkpoint.");
  }
  const remoteSettings = { ...toRemoteSettings(remote), ...(snapshotResponse.settings ?? {}) };
  if (stable(remoteSettings) !== stable(toRemoteSettings(checkpointData))) {
    throw new Error("The server workspace settings do not match the saved pre-import checkpoint.");
  }
  if (checkpoint.id !== journal.checkpointId) {
    throw new Error("The local recovery point ID does not match the import journal.");
  }
}

async function readAndVerify(
  journal: ImportJournalRecord,
  checkpoint: LocalCheckpoint,
  checkpointData: WorkspaceSnapshot,
  deps: RecoveryDependencies
): Promise<void> {
  const [idempotency, remote, audit] = await Promise.all([
    deps.getIdempotency(journal.workspaceId, journal.idempotencyKey),
    deps.getSnapshot(journal.workspaceId),
    deps.getAudit(journal.workspaceId, 200)
  ]);
  if (idempotency.workspaceId !== journal.workspaceId || idempotency.idempotencyKey !== journal.idempotencyKey
    || idempotency.status !== "rejected" || idempotency.requestSha256 !== journal.requestSha256) {
    throw new Error("The server's permanent rejection does not match the exact journal key and request fingerprint.");
  }
  verifyRemoteMatchesCheckpoint(journal, checkpoint, remote, checkpointData);
  if (audit.workspaceId !== journal.workspaceId) throw new Error("The audit history belongs to a different workspace.");
  verifyNoPostAttemptAuditEvents(audit.events, journal.createdAt);
}

/**
 * Resolves only a fenced, unchanged import. It verifies the exact device
 * checkpoint, every server collection and setting, record revisions, and
 * newest-first audit history twice before transitioning the journal.
 */
export async function reconcileFencedImportNotCommitted(
  record: ImportJournalRecord,
  dependencies: Partial<RecoveryDependencies> = {}
): Promise<{ journal: ImportJournalRecord; syncStatus: "clear" | "blocked" }> {
  const deps = { ...defaults, ...dependencies };
  const journal = new PersistentImportJournal(deps.journalStore ?? new IndexedDbImportJournalStore());
  const stored = await journal.get(record.ownerId, record.workspaceId, record.importId);
  if (!stored || stored.scopeKey !== record.scopeKey || stored.status !== record.status
    || stored.status !== "unknown" && stored.status !== "submitted"
    || stored.idempotencyKey !== record.idempotencyKey
    || stored.requestSha256 !== record.requestSha256
    || stored.checkpointId !== record.checkpointId
    || stored.checkpointSha256 !== record.checkpointSha256) {
    throw new Error("The durable import journal identity or status changed. Recovery remains blocked.");
  }

  const owner = await deps.getCurrentWorkspace();
  if (owner.ownerId !== stored.ownerId || owner.workspaceId !== stored.workspaceId || owner.role !== "owner") {
    throw new Error("Sign in as the owner of the original workspace before reconciliation.");
  }

  const expectedScope = "legacy-migration:" + stored.ownerId + ":" + stored.workspaceId;
  const checkpoint = await deps.backup.read(stored.checkpointId);
  if (!checkpoint || checkpoint.id !== stored.checkpointId || checkpoint.scope !== expectedScope) {
    throw new Error("The exact saved pre-import checkpoint is unavailable on this device.");
  }
  const checkpointTime = Date.parse(checkpoint.createdAt);
  const journalTime = Date.parse(stored.createdAt);
  if (!Number.isFinite(checkpointTime) || !Number.isFinite(journalTime) || checkpointTime > journalTime) {
    throw new Error("The saved checkpoint was created after the import journal and cannot prove pre-import state.");
  }
  if (await sha256(checkpoint.payload) !== stored.checkpointSha256) {
    throw new Error("The saved pre-import checkpoint fingerprint does not match the journal.");
  }
  const checkpointData = checkpointSnapshot(checkpoint);

  // Two independent complete reads reduce the chance of accepting a moving
  // workspace; the permanent server fence prevents the original request later.
  await readAndVerify(stored, checkpoint, checkpointData, deps);
  await readAndVerify(stored, checkpoint, checkpointData, deps);

  const resolved = await journal.markNotCommitted(stored, {
    terminalServerRejection: true,
    preImportReadBackMatches: true,
    candidateReadBackMatches: false
  });
  const startup = await deps.inspectStartup();
  return { journal: resolved, syncStatus: startup.status };
}
