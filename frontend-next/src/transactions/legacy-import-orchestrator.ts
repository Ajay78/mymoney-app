import { sha256ImportRequest } from "./legacy-import-recovery";
import { PersistentImportJournal, type ImportJournalRecord } from "./legacy-import-journal";

export type ImportRemoteSnapshot = Readonly<{
  workspaceId: string;
  revision: number;
  value: unknown;
}>;

export type ImportAttemptOutcome =
  | Readonly<{ status: "committed"; journal: ImportJournalRecord }>
  | Readonly<{ status: "not_committed"; journal: ImportJournalRecord }>
  | Readonly<{ status: "blocked"; journal: ImportJournalRecord; reason: string }>;

export type ImportIdempotencyResult = Readonly<{
  status: "committed" | "not_found_now" | "expired" | "in_progress" | "rejected" | "unavailable";
  requestSha256?: string;
}>;

export interface LegacyImportRuntime {
  freezeWorkspace(): Promise<void>;
  resumeWorkspace(): Promise<void>;
  keepWorkspaceBlocked(reason: string): Promise<void>;
  verifyPreImportCheckpoint(checkpointId: string, expectedSha256: string): Promise<boolean>;
  readWorkspace(): Promise<ImportRemoteSnapshot>;
  submitAtomicMutation(input: {
    workspaceId: string;
    expectedRevision: number;
    idempotencyKey: string;
    exactRequestBody: string;
  }): Promise<void>;
  lookupIdempotency(input: {
    workspaceId: string;
    idempotencyKey: string;
  }): Promise<ImportIdempotencyResult>;
  reconcile(input: {
    candidate: unknown;
    remote: ImportRemoteSnapshot;
  }): Promise<{ matches: boolean; auditEventPresent: boolean }>;
  matchesPreImportSnapshot(remote: ImportRemoteSnapshot): Promise<boolean>;
  containsCandidateSnapshot(remote: ImportRemoteSnapshot): Promise<boolean>;
}

/**
 * One-shot coordinator for the existing single-request/single-D1-batch import
 * path. It never chunks, retries, changes idempotency keys, or compensates.
 * Unknown outcomes deliberately leave editing/sync blocked.
 */
export async function executeLegacyImportOnce(args: {
  journal: PersistentImportJournal;
  record: ImportJournalRecord;
  exactRequestBody: string;
  changeCount: number;
  candidate: unknown;
  runtime: LegacyImportRuntime;
}): Promise<ImportAttemptOutcome> {
  const { journal, record, exactRequestBody, runtime } = args;
  const failClosed = async (reason: string, current: ImportJournalRecord): Promise<ImportAttemptOutcome> => {
    const blocked = current.status === "needs_manual_recovery"
      ? current
      : await journal.requireManualRecovery(current, reason);
    await runtime.keepWorkspaceBlocked(reason);
    return { status: "blocked", journal: blocked, reason };
  };

  let current = await journal.prepare(record);
  if (current.status === "submitted" || current.status === "unknown") {
    try { await runtime.freezeWorkspace(); }
    catch {
      const reason = "The workspace could not be frozen for interrupted-import recovery.";
      if (current.status === "submitted") current = await journal.markUnknown(current);
      await runtime.keepWorkspaceBlocked(reason);
      return { status: "blocked", journal: current, reason };
    }
    let checkpointVerified = false;
    try { checkpointVerified = await runtime.verifyPreImportCheckpoint(current.checkpointId, current.checkpointSha256); }
    catch { checkpointVerified = false; }
    if (!checkpointVerified) {
      const reason = "The saved pre-import checkpoint cannot be verified; recovery remains blocked.";
      await runtime.keepWorkspaceBlocked(reason);
      return { status: "blocked", journal: current, reason };
    }
    let lookup: Awaited<ReturnType<LegacyImportRuntime["lookupIdempotency"]>>;
    try {
      lookup = await runtime.lookupIdempotency({ workspaceId: current.workspaceId, idempotencyKey: current.idempotencyKey });
    } catch { lookup = { status: "unavailable" }; }
    if ((lookup.status === "committed" || lookup.status === "rejected") && lookup.requestSha256 !== current.requestSha256) {
      const reason = "The server idempotency key is bound to a different request fingerprint.";
      const blocked = await journal.requireManualRecovery(current, reason);
      await runtime.keepWorkspaceBlocked(reason);
      return { status: "blocked", journal: blocked, reason };
    }
    let remote: ImportRemoteSnapshot;
    try { remote = await runtime.readWorkspace(); }
    catch {
      if (current.status === "submitted") current = await journal.markUnknown(current);
      const reason = "The interrupted import still has no fresh remote read-back; do not retry or resume editing.";
      await runtime.keepWorkspaceBlocked(reason);
      return { status: "blocked", journal: current, reason };
    }
    if (remote.workspaceId !== current.workspaceId) {
      const reason = "The recovery read-back belongs to a different workspace.";
      const blocked = await journal.requireManualRecovery(current, reason);
      await runtime.keepWorkspaceBlocked(reason);
      return { status: "blocked", journal: blocked, reason };
    }
    if (lookup.status === "committed" && Number.isSafeInteger(remote.revision) && remote.revision > current.preImportRevision) {
      try {
        const proof = await runtime.reconcile({ candidate: args.candidate, remote });
        if (proof.matches && proof.auditEventPresent) {
          current = await journal.markCommitted(current, {
            idempotencyLookup: "committed", candidateReadBackMatches: true,
            fullReconciliationPassed: true, auditEventPresent: true
          });
          await runtime.resumeWorkspace();
          return { status: "committed", journal: current };
        }
      } catch { /* preserve the ambiguous state below */ }
    }
    if (lookup.status === "rejected") {
      try {
        const unchanged = await runtime.matchesPreImportSnapshot(remote);
        const candidatePresent = await runtime.containsCandidateSnapshot(remote);
        if (unchanged && !candidatePresent) {
          current = await journal.markNotCommitted(current, {
            terminalServerRejection: true, preImportReadBackMatches: true, candidateReadBackMatches: false
          });
          await runtime.resumeWorkspace();
          return { status: "not_committed", journal: current };
        }
      } catch { /* preserve the ambiguous state below */ }
    }
    if (current.status === "submitted") current = await journal.markUnknown(current);
    const reason = lookup.status === "not_found_now"
      ? "No idempotency row is visible yet; the original request may still commit. No retry was made."
      : "The interrupted import has no conclusive server and read-back evidence. Keep the workspace blocked.";
    await runtime.keepWorkspaceBlocked(reason);
    return { status: "blocked", journal: current, reason };
  }
  if (current.status !== "prepared") {
    const reason = "This import already reached a terminal recovery state; it cannot be submitted again.";
    await runtime.keepWorkspaceBlocked(reason);
    return { status: "blocked", journal: current, reason };
  }

  if (!Number.isSafeInteger(args.changeCount) || args.changeCount < 0 || args.changeCount > 100) {
    return failClosed("The complete import exceeds the single-batch 100-change limit; chunking is prohibited.", current);
  }
  const byteLength = new TextEncoder().encode(exactRequestBody).byteLength;
  if (!byteLength || byteLength > 256 * 1024) {
    return failClosed("The exact import request is empty or exceeds the 256 KiB request limit.", current);
  }
  let requestFingerprint: string;
  try { requestFingerprint = await sha256ImportRequest(exactRequestBody); }
  catch { return failClosed("Secure request fingerprinting is unavailable.", current); }
  if (requestFingerprint !== record.requestSha256) {
    return failClosed("The request body fingerprint does not match the persisted import journal.", current);
  }
  if (record.workspaceId.trim() === "" || record.preImportRevision < 1) {
    return failClosed("The import journal is not bound to a valid workspace revision.", current);
  }

  try { await runtime.freezeWorkspace(); }
  catch { return failClosed("The workspace could not be frozen before import submission.", current); }
  let checkpointVerified = false;
  try { checkpointVerified = await runtime.verifyPreImportCheckpoint(record.checkpointId, record.checkpointSha256); }
  catch { return failClosed("The device-local pre-import checkpoint could not be verified.", current); }
  if (!checkpointVerified) return failClosed("The device-local pre-import checkpoint failed fingerprint verification.", current);

  let before: ImportRemoteSnapshot;
  try { before = await runtime.readWorkspace(); }
  catch { return failClosed("The fresh pre-import workspace snapshot could not be read.", current); }
  let unchangedBefore = false;
  try { unchangedBefore = await runtime.matchesPreImportSnapshot(before); }
  catch { return failClosed("The pre-import snapshot could not be verified against its checkpoint.", current); }
  if (before.workspaceId !== record.workspaceId || before.revision !== record.preImportRevision || !unchangedBefore) {
    return failClosed("The workspace changed after preflight; rebuild the candidate and checkpoint before any submission.", current);
  }

  current = await journal.markSubmitted(current);
  try {
    await runtime.submitAtomicMutation({
      workspaceId: record.workspaceId,
      expectedRevision: record.preImportRevision,
      idempotencyKey: record.idempotencyKey,
      exactRequestBody
    });
  } catch {
    current = await journal.markUnknown(current);
    const reason = "The submission response was lost or ambiguous. Do not retry, compensate, or resume editing.";
    await runtime.keepWorkspaceBlocked(reason);
    return { status: "blocked", journal: current, reason };
  }

  let lookup: Awaited<ReturnType<LegacyImportRuntime["lookupIdempotency"]>>;
  try {
    lookup = await runtime.lookupIdempotency({
      workspaceId: record.workspaceId,
      idempotencyKey: record.idempotencyKey
    });
  } catch {
    lookup = { status: "unavailable" };
  }
  if ((lookup.status === "committed" || lookup.status === "rejected") && lookup.requestSha256 !== record.requestSha256) {
    return failClosed("The server idempotency key is bound to a different request fingerprint.", current);
  }

  let remote: ImportRemoteSnapshot;
  try {
    remote = await runtime.readWorkspace();
  } catch {
    current = await journal.markUnknown(current);
    const reason = "The post-submission workspace read-back is unavailable; preserve the checkpoint and wait for reviewed recovery.";
    await runtime.keepWorkspaceBlocked(reason);
    return { status: "blocked", journal: current, reason };
  }
  if (remote.workspaceId !== record.workspaceId) {
    return failClosed("The fresh read-back belongs to a different workspace.", current);
  }

  if (lookup.status === "committed") {
    if (!Number.isSafeInteger(remote.revision) || remote.revision <= record.preImportRevision) {
      return failClosed("The committed result has no newer, valid workspace revision in read-back.", current);
    }
    let reconciliation: { matches: boolean; auditEventPresent: boolean };
    try {
      reconciliation = await runtime.reconcile({ candidate: args.candidate, remote });
    } catch {
      return failClosed("Full post-commit reconciliation could not be completed.", current);
    }
    if (!reconciliation.matches || !reconciliation.auditEventPresent) {
      return failClosed("The server reports a commit but full read-back reconciliation or audit evidence does not match.", current);
    }
    current = await journal.markCommitted(current, {
      idempotencyLookup: "committed",
      candidateReadBackMatches: true,
      fullReconciliationPassed: true,
      auditEventPresent: true
    });
    await runtime.resumeWorkspace();
    return { status: "committed", journal: current };
  }

  if (lookup.status === "rejected") {
    let unchanged = false;
    let candidatePresent = true;
    try {
      unchanged = await runtime.matchesPreImportSnapshot(remote);
      candidatePresent = await runtime.containsCandidateSnapshot(remote);
    } catch {
      current = await journal.markUnknown(current);
      const reason = "The terminal rejection could not be verified against fresh remote state; keep the workspace blocked.";
      await runtime.keepWorkspaceBlocked(reason);
      return { status: "blocked", journal: current, reason };
    }
    if (unchanged && !candidatePresent) {
      current = await journal.markNotCommitted(current, {
        terminalServerRejection: true,
        preImportReadBackMatches: true,
        candidateReadBackMatches: false
      });
      await runtime.resumeWorkspace();
      return { status: "not_committed", journal: current };
    }
    return failClosed("A terminal rejection was reported but the remote workspace does not prove the unchanged pre-import state.", current);
  }

  current = await journal.markUnknown(current);
  const reason = lookup.status === "not_found_now"
    ? "No idempotency row is visible yet; that does not prove the original request cannot still commit."
    : "The server has not provided terminal commit or rejection evidence.";
  await runtime.keepWorkspaceBlocked(reason);
  return { status: "blocked", journal: current, reason };
}
