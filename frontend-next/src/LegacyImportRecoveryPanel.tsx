import { useCallback, useEffect, useState } from "react";
import { getCurrentWorkspace, getWorkspaceIdempotencyResult, getWorkspaceSnapshot, terminalizeWorkspaceImport } from "./auth/workspace-api";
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
  const [fencingScope, setFencingScope] = useState("");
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

  const fenceImport = async (journal: ImportJournalRecord) => {
    setFencingScope(journal.scopeKey);
    setError("");
    try {
      const owner = await getCurrentWorkspace();
      if (journal.ownerId !== owner.ownerId || journal.workspaceId !== owner.workspaceId) {
        throw new Error("This recovery journal does not belong to the currently signed-in workspace.");
      }
      const snapshot = await getWorkspaceSnapshot(journal.workspaceId);
      if (snapshot.workspaceRevision !== journal.preImportRevision) {
        throw new Error("The workspace revision has changed. The import cannot be terminalized as not committed.");
      }
      const result = await terminalizeWorkspaceImport(
        journal.workspaceId, journal.idempotencyKey, journal.requestSha256, journal.preImportRevision
      );
      if (result.status !== "rejected") {
        throw new Error(result.status === "committed"
          ? "The server reports that the import committed. Keep the workspace blocked for full reconciliation."
          : result.status === "in_progress"
            ? "The server reports an in-progress mutation. Keep the workspace blocked."
            : "The server could not install a terminal fence. No recovery state was cleared.");
      }
      await inspect();
      setEvidence(current => current.map(item => item.journal.scopeKey === journal.scopeKey
        ? { ...item, lookup: "rejected", message: "A permanent server fence now prevents this idempotency key from committing later. The journal remains unresolved until the saved pre-import checkpoint and full workspace read-back are reconciled." }
        : item));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The terminal recovery fence could not be installed.");
    } finally {
      setFencingScope("");
    }
  };

  return <section className="settings-card" aria-labelledby="settings-import-recovery-title">
    <div className="settings-card-heading"><span className="settings-card-icon" aria-hidden="true">!</span><span><h2 id="settings-import-recovery-title">Legacy import recovery</h2><p>Inspect an interrupted import without changing it.</p></span></div>
    <p className="settings-footnote">This inspector reads the device-local import journal and checks server evidence. For a matching unchanged workspace, you may install a permanent server fence for that exact import key. This never retries or changes financial records; the journal remains blocked until full read-back reconciliation succeeds.</p>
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
        {item.lookup === "not_found_now" && item.remoteRevision === item.journal.preImportRevision && <button type="button" className="ds-button ds-button--secondary" disabled={Boolean(fencingScope) || inspecting} onClick={() => void fenceImport(item.journal)}>{fencingScope === item.journal.scopeKey ? "Installing permanent fence…" : "Permanently fence this import request"}</button>}
      </div>)}
      <p className="settings-footnote">Important: a missing idempotency row or an unchanged workspace snapshot alone is not proof that an in-flight request cannot commit. A terminal fence is permanent and prevents the exact idempotency key from ever being submitted later. Installing it does not clear the journal or unlock editing/sync. The pre-import checkpoint, unchanged full snapshot, and audit state still require reconciliation.</p>
    </>}
  </section>;
}
