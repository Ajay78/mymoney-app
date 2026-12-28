import { useEffect, useState } from "react";
import { getCurrentWorkspace, getWorkspaceIdempotencyResult } from "../auth/workspace-api";
import { toRemoteSettings } from "../auth/workspace-sync";
import { getWorkspaceWriteLock, acquireWorkspaceWriteLock } from "../auth/workspace-write-gate";
import { readLocalCheckpoint } from "../backup/backup-manager";
import { buildLegacyImportMutationBody, createLegacyImportWorkspaceRuntime } from "./legacy-import-runtime";
import { createLegacyImportExclusiveControls } from "./legacy-import-exclusive-controls";
import { createPreparedImportJournal, IndexedDbImportJournalStore, PersistentImportJournal, type ImportJournalRecord } from "./legacy-import-journal";
import { executeLegacyImportOnce } from "./legacy-import-orchestrator";
import { sha256ImportRequest } from "./legacy-import-recovery";
import { verifyMigrationSourceFingerprint, type MigrationDryRunManifest } from "./legacy-migration-safety";
import type { LegacyMigrationResult } from "./legacy-migration";
import { parseWorkspaceBackupSnapshot, type WorkspaceSnapshot } from "./store";
import { inspectLegacyImportRecoveryAtStartup, listUnresolvedImportJournals } from "./legacy-import-startup-recovery";

type RecoveryAssessment = Readonly<{
  record: ImportJournalRecord;
  preImportSnapshot: WorkspaceSnapshot;
  candidate: WorkspaceSnapshot;
  exactRequestBody: string;
  changeCount: number;
}>;

type Props = {
  preview: LegacyMigrationResult | null;
  manifest: MigrationDryRunManifest | null;
};

export default function LegacyImportRecoveryPanel({ preview, manifest }: Props) {
  const [records, setRecords] = useState<ImportJournalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [assessment, setAssessment] = useState<RecoveryAssessment | null>(null);
  const [assessmentMessage, setAssessmentMessage] = useState("");

  async function refresh(preserveMessage = false) {
    setLoading(true);
    try {
      const rows = await listUnresolvedImportJournals();
      setRecords(rows);
      if (!preserveMessage) setMessage("");
    } catch {
      setRecords([]);
      setMessage("Local recovery storage could not be inspected. The workspace remains read-only; do not clear browser data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void refresh(); }, []);

  useEffect(() => {
    let active = true;
    setAssessment(null);
    setAssessmentMessage("");
    if (!preview?.candidate || !manifest) return () => { active = false; };
    const selectedPreview = preview as LegacyMigrationResult;
    const selectedManifest = manifest as MigrationDryRunManifest;
    const selectedCandidate = selectedPreview.candidate as WorkspaceSnapshot;

    async function inspectSelectedSource() {
      try {
        const rows = await listUnresolvedImportJournals();
        if (!active) return;
        setRecords(rows);
        const matches = rows.filter(record =>
          record.sourceSha256 === selectedManifest.source.sha256 &&
          record.mapperVersion === selectedManifest.mapperVersion
        );
        if (!matches.length) {
          setAssessmentMessage("This file does not match an unresolved import journal. Select the exact original legacy backup used for that import.");
          return;
        }
        if (matches.length !== 1) {
          setAssessmentMessage("More than one unresolved journal matches this source. Automatic recovery is ambiguous and remains blocked.");
          return;
        }
        const record = matches[0];
        if (selectedManifest.diagnostics.blockingCount > 0) {
          setAssessmentMessage("The selected source currently has blocking conversion issues. Recovery cannot continue.");
          return;
        }
        if (!selectedManifest.target.collectionCounts) throw new Error("The conversion candidate has no complete target collection manifest.");
        for (const [collection, count] of Object.entries(record.expectedCollectionCounts)) {
          if (selectedManifest.target.collectionCounts[collection] !== count) {
            throw new Error("The rebuilt candidate collection counts differ from the original import journal.");
          }
        }
        if (record.status === "needs_manual_recovery") {
          const owner = await getCurrentWorkspace();
          if (owner.role !== "owner" || owner.ownerId !== record.ownerId || owner.workspaceId !== record.workspaceId) {
            throw new Error("The authenticated owner/workspace does not match the interrupted import journal. The workspace remains blocked.");
          }
          const serverResult = await getWorkspaceIdempotencyResult(record.workspaceId, record.idempotencyKey);
          if (serverResult.workspaceId !== record.workspaceId || serverResult.idempotencyKey !== record.idempotencyKey) {
            throw new Error("The read-only server lookup returned a different workspace or idempotency key. Recovery remains blocked.");
          }
          if (serverResult.requestSha256 && serverResult.requestSha256 !== record.requestSha256) {
            throw new Error("The server idempotency key is bound to a different request fingerprint. Recovery remains blocked.");
          }
          const outcome = serverResult.status === "committed"
            ? "The server reports that the original request committed."
            : serverResult.status === "in_progress"
              ? "The original request is still reported as in progress."
              : serverResult.status === "expired"
                ? "The server's idempotency record has expired."
                : "No idempotency result is visible now; this does not prove the original request never committed.";
          const fingerprint = serverResult.requestSha256 === record.requestSha256
            ? " The server request fingerprint matches the journal."
            : " The server did not return a request fingerprint.";
          const savedReason = record.reason ? " Saved recovery reason: " + record.reason : "";
          setAssessmentMessage("Manual-recovery journal inspected using a read-only server lookup. " + outcome + fingerprint + savedReason + " This is diagnostic evidence only: full reconciliation is still required. The workspace remains read-only. No import, retry, or unlock was performed.");
          return;
        }
        const checkpointScope = "legacy-migration:" + record.ownerId + ":" + record.workspaceId;
        const checkpoint = await readLocalCheckpoint(record.checkpointId);
        if (!checkpoint) {
          const owner = await getCurrentWorkspace();
          if (owner.role !== "owner" || owner.ownerId !== record.ownerId || owner.workspaceId !== record.workspaceId) {
            throw new Error("The authenticated owner/workspace does not match the interrupted import journal. The workspace remains blocked.");
          }
          const serverResult = await getWorkspaceIdempotencyResult(record.workspaceId, record.idempotencyKey);
          if (serverResult.workspaceId !== record.workspaceId || serverResult.idempotencyKey !== record.idempotencyKey) {
            throw new Error("The read-only server lookup returned a different workspace or idempotency key. Recovery remains blocked.");
          }
          if (serverResult.requestSha256 && serverResult.requestSha256 !== record.requestSha256) {
            throw new Error("The server idempotency key is bound to a different request fingerprint. Recovery remains blocked.");
          }
          const fingerprintNote = serverResult.requestSha256 === record.requestSha256
            ? " The server request fingerprint matches the journal."
            : " The server did not return a request fingerprint.";
          const outcomeNote = serverResult.status === "committed"
            ? " The server reports that the original request committed."
            : serverResult.status === "in_progress"
              ? " The original request is still reported as in progress."
              : serverResult.status === "expired"
                ? " The server's idempotency record has expired."
                : " No idempotency result is visible yet; the original request may still commit.";
          setAssessmentMessage("The local pre-import checkpoint is missing. A read-only server lookup was completed." + outcomeNote + fingerprintNote + " Full reconciliation cannot be completed without the checkpoint, so the workspace stays read-only. No retry or unlock was performed.");
          return;
        }
        if (checkpoint.id !== record.checkpointId || checkpoint.scope !== checkpointScope) {
          throw new Error("The original pre-import checkpoint belongs to another local workspace. Recovery remains blocked.");
        }
        if (!await verifyMigrationSourceFingerprint(checkpoint.payload, record.checkpointSha256)) {
          throw new Error("The original pre-import checkpoint fingerprint does not match.");
        }
        const preImportSnapshot = parseWorkspaceBackupSnapshot(checkpoint.payload);
        const candidate = selectedCandidate;
        const built = buildLegacyImportMutationBody({
          workspaceId: record.workspaceId,
          preImportRevision: record.preImportRevision,
          preImportSnapshot,
          candidate,
          revisions: { ...record.preImportRevisions },
          settingsBefore: toRemoteSettings(preImportSnapshot),
          idempotencyKey: record.idempotencyKey
        });
        if (await sha256ImportRequest(built.body) !== record.requestSha256) {
          throw new Error("The rebuilt atomic request fingerprint differs from the original journal. Recovery is blocked.");
        }
        if (!active) return;
        setAssessment({ record, preImportSnapshot, candidate, exactRequestBody: built.body, changeCount: built.changeCount });
        if (record.status === "submitted" || record.status === "unknown") {
          setAssessmentMessage("Exact source, mapper, checkpoint and request fingerprints match. You can check the original server outcome. This action will not submit a new mutation.");
        } else if (record.status === "prepared") {
          setAssessmentMessage("The journal is only prepared; no submission is recorded. This screen will not submit it. The workspace remains blocked for reviewed handling.");
        } else {
          setAssessmentMessage("This journal requires manual recovery. Automated checking and unlocking are disabled.");
        }
      } catch (error) {
        if (active) setAssessmentMessage(error instanceof Error ? error.message : "The original import evidence could not be reconstructed.");
      }
    }

    void inspectSelectedSource();
    return () => { active = false; };
  }, [preview, manifest]);

  async function checkOriginalOutcome() {
    if (!assessment || (assessment.record.status !== "submitted" && assessment.record.status !== "unknown")) return;
    setBusy(true);
    setMessage("");
    let controls: ReturnType<typeof createLegacyImportExclusiveControls> | null = null;
    try {
      const current = await getCurrentWorkspace();
      if (current.role !== "owner" || current.workspaceId !== assessment.record.workspaceId) {
        throw new Error("The authenticated workspace does not match the original import journal.");
      }
      controls = createLegacyImportExclusiveControls("Legacy import recovery", {
        acquireWriteLock: reason => {
          const existing = getWorkspaceWriteLock();
          if (existing && existing.reason.toLowerCase().includes("recovery")) return () => undefined;
          return acquireWorkspaceWriteLock(reason);
        }
      });
      const runtime = createLegacyImportWorkspaceRuntime({
        workspaceId: assessment.record.workspaceId,
        expectedPreImportRevision: assessment.record.preImportRevision,
        expectedPreImportSnapshot: assessment.preImportSnapshot,
        candidate: assessment.candidate,
        checkpointScope: "legacy-migration:" + assessment.record.ownerId + ":" + assessment.record.workspaceId,
        importCreatedAt: assessment.record.createdAt,
        preImportRevisions: { ...assessment.record.preImportRevisions },
        controls
      });
      const prepared = createPreparedImportJournal({
        ownerId: assessment.record.ownerId,
        workspaceId: assessment.record.workspaceId,
        importId: assessment.record.importId,
        idempotencyKey: assessment.record.idempotencyKey,
        requestSha256: assessment.record.requestSha256,
        sourceSha256: assessment.record.sourceSha256,
        checkpointId: assessment.record.checkpointId,
        checkpointSha256: assessment.record.checkpointSha256,
        mapperVersion: assessment.record.mapperVersion,
        preImportRevision: assessment.record.preImportRevision,
        preImportRevisions: { ...assessment.record.preImportRevisions },
        expectedCollectionCounts: { ...assessment.record.expectedCollectionCounts }
      });
      const result = await executeLegacyImportOnce({
        journal: new PersistentImportJournal(new IndexedDbImportJournalStore()),
        record: prepared,
        exactRequestBody: assessment.exactRequestBody,
        changeCount: assessment.changeCount,
        candidate: assessment.candidate,
        runtime
      });
      if (result.status === "committed") {
        const startup = await inspectLegacyImportRecoveryAtStartup();
        setMessage(startup.status === "clear"
          ? "The original import is verified as committed. Sync and editing have resumed."
          : startup.reason);
      } else if (result.status === "not_committed") {
        const startup = await inspectLegacyImportRecoveryAtStartup();
        setMessage(startup.status === "clear"
          ? "The original request was terminally rejected and the unchanged pre-import state was verified. No new submission was made; sync and editing have resumed."
          : startup.reason);
      } else {
        setMessage(result.reason);
      }
      await refresh(true);
    } catch (error) {
      const reason = error instanceof Error ? error.message : "Recovery could not be completed.";
      if (controls) {
        try { await controls.keepWorkspaceBlocked(reason); } catch { /* retain whichever barrier is already held */ }
      }
      setMessage(reason + " The workspace remains blocked; no new import was submitted.");
      await refresh(true);
    } finally {
      setBusy(false);
    }
  }

  if (!loading && records.length === 0 && !message) return null;

  return <section className="settings-card" aria-labelledby="settings-import-recovery-title">
    <div className="settings-card-heading">
      <span className="settings-card-icon" aria-hidden="true">⛨</span>
      <span><h2 id="settings-import-recovery-title">Import recovery</h2><p>Resolve an earlier interrupted import without submitting it again.</p></span>
    </div>
    <p className="settings-footnote">The workspace stays read-only while any import journal is unresolved. To inspect an interrupted attempt, select the exact original legacy JSON file in the dry-run section above. Recovery checks only the saved idempotency result and fresh remote records; it never resubmits the import.</p>
    {loading && <p className="settings-footnote">Checking local recovery records…</p>}
    {message && <p className="settings-footnote" role="status" aria-live="polite">{message}</p>}
    {records.length > 0 && <>
      <p className="settings-footnote"><strong>{records.length} unresolved recovery record{records.length === 1 ? "" : "s"}.</strong> No automatic retry or unlock is allowed.</p>
      <ul className="settings-checkpoint-list">
        {records.map(record => <li key={record.scopeKey}>
          <span><strong>{record.status.replaceAll("_", " ")}</strong><small>Updated {new Date(record.updatedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })} · source {record.sourceSha256.slice(0, 12)}…</small></span>
        </li>)}
      </ul>
    </>}
    {assessmentMessage && <p className="settings-footnote" role="status" aria-live="polite">{assessmentMessage}</p>}
    {assessment && (assessment.record.status === "submitted" || assessment.record.status === "unknown") &&
      <div className="settings-data-actions">
        <button type="button" className="ds-button ds-button--secondary" disabled={busy} onClick={() => void checkOriginalOutcome()}>
          {busy ? "Checking original outcome…" : "Check original server outcome"}
        </button>
      </div>}
  </section>;
}
