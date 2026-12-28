import { useCallback, useEffect, useState } from "react";
import { getCurrentWorkspace, getWorkspaceIdempotencyResult, getWorkspaceSnapshot } from "./auth/workspace-api";
import { IndexedDbImportJournalStore, PersistentImportJournal, type ImportJournalRecord } from "./transactions/legacy-import-journal";

type Evidence = Readonly<{
  journal: ImportJournalRecord;
  lookup: string;
  remoteRevision: number | null;
  message: string;
}>;

/**
 * Read-only inspector for unresolved device-local import journals.
 * It deliberately cannot mutate, delete, retry, or resolve a journal.
 */
export default function LegacyImportRecoveryPanel() {
  const [journals, setJournals] = useState<ImportJournalRecord[]>([]);
  const [evidence, setEvidence] = useState<Evidence[]>([]);
  const [loading, setLoading] = useState(true);
  const [inspecting, setInspecting] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const rows = await new PersistentImportJournal(new IndexedDbImportJournalStore()).listUnresolved();
      setJournals(rows);
      setEvidence([]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Local import recovery records could not be read.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const inspect = async () => {
    setInspecting(true);
    setError("");
    try {
      const owner = await getCurrentWorkspace();
      const results: Evidence[] = [];
      for (const journal of journals) {
        if (journal.ownerId !== owner.ownerId || journal.workspaceId !== owner.workspaceId) {
          results.push({ journal, lookup: "Not checked", remoteRevision: null, message: "This journal belongs to a different signed-in workspace. No server lookup was made." });
          continue;
        }
        try {
          const [lookup, snapshot] = await Promise.all([
            getWorkspaceIdempotencyResult(journal.workspaceId, journal.idempotencyKey),
            getWorkspaceSnapshot(journal.workspaceId)
          ]);
          results.push({
            journal,
            lookup: lookup.status,
            remoteRevision: snapshot.workspaceRevision,
            message: lookup.requestSha256 && lookup.requestSha256 !== journal.requestSha256
              ? "The server request fingerprint does not match this device journal. Keep the workspace blocked."
              : lookup.status === "committed"
                ? "The server reports a commit, but this screen cannot verify the original candidate read-back and full reconciliation. Do not resume editing yet."
                : lookup.status === "not_found_now"
                  ? "No idempotency result is currently available. This does not prove the request cannot still commit."
                  : lookup.status === "in_progress"
                    ? "The server reports that the request is still in progress."
                    : lookup.status === "expired"
                      ? "The server idempotency record has expired; the outcome is not proven."
                      : "Server evidence was retrieved. The outcome still requires full reconciliation."
          });
        } catch (reason) {
          results.push({ journal, lookup: "Unavailable", remoteRevision: null, message: reason instanceof Error ? reason.message : "Server evidence could not be retrieved." });
        }
      }
      setEvidence(results);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The signed-in workspace could not be verified.");
    } finally {
      setInspecting(false);
    }
  };

  return <section className="settings-card" aria-labelledby="settings-import-recovery-title">
    <div className="settings-card-heading"><span className="settings-card-icon" aria-hidden="true">!</span><span><h2 id="settings-import-recovery-title">Legacy import recovery</h2><p>Inspect an interrupted import without changing it.</p></span></div>
    <p className="settings-footnote">This inspector reads the device-local import journal and, on request, checks read-only server evidence for the currently signed-in workspace. It never retries, edits, deletes, or clears a journal. An ambiguous result keeps editing and sync paused.</p>
    {loading ? <p role="status">Reading local recovery journal…</p> : error && journals.length === 0 ? <p role="alert">{error}</p> : journals.length === 0 ? <p role="status">No unresolved legacy import journals were found on this device.</p> : <>
      <p role="alert"><strong>{journals.length} unresolved import journal{journals.length === 1 ? "" : "s"}.</strong> Workspace editing and sync must remain paused until the outcome is conclusively verified.</p>
      {journals.map((journal) => <div key={journal.scopeKey} className="settings-migration-preflight">
        <p><strong>Status: {journal.status}</strong> · Created {new Date(journal.createdAt).toLocaleString("en-IN")} · Updated {new Date(journal.updatedAt).toLocaleString("en-IN")}</p>
        <p>Workspace revision before import: {journal.preImportRevision} · Mapper: {journal.mapperVersion}</p>
        <p>Source SHA-256: <code style={{ overflowWrap: "anywhere" }}>{journal.sourceSha256}</code></p>
        <p>Request SHA-256: <code style={{ overflowWrap: "anywhere" }}>{journal.requestSha256}</code></p>
        <p>Idempotency key: <code style={{ overflowWrap: "anywhere" }}>{journal.idempotencyKey}</code></p>
        <p>Rollback checkpoint: {journal.checkpointId} · SHA-256: <code style={{ overflowWrap: "anywhere" }}>{journal.checkpointSha256}</code></p>
        {journal.reason && <p>Recorded reason: {journal.reason}</p>}
      </div>)}
      <div className="settings-data-actions">
        <button type="button" className="ds-button ds-button--secondary" disabled={inspecting} onClick={() => void inspect()}>{inspecting ? "Checking evidence…" : "Inspect server evidence (read-only)"}</button>
        <button type="button" className="ds-button ds-button--ghost" disabled={loading || inspecting} onClick={() => void refresh()}>Refresh local journal</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {evidence.map((item) => <div key={item.journal.scopeKey} className="settings-migration-preflight">
        <p><strong>Server idempotency status: {item.lookup}</strong>{item.remoteRevision === null ? "" : ` · Current workspace revision: ${item.remoteRevision}`}</p>
        <p>{item.message}</p>
      </div>)}
      <p className="settings-footnote">Important: a missing idempotency row or an unchanged workspace snapshot alone is not proof that an in-flight request cannot commit. This panel intentionally offers no “clear” or “retry” control. A committed result still requires candidate read-back and full audit/reconciliation before the journal can be marked resolved.</p>
    </>}
  </section>;
}
