import { useEffect, useState } from "react";
import { downloadLatestPreSyncLocalArchive, getWorkspaceSyncStatus, hasPreSyncLocalArchive, subscribeWorkspaceSync, type WorkspaceSyncStatus } from "./auth/workspace-sync-runtime";

const labels: Record<WorkspaceSyncStatus, string> = {
  checking: "Checking secure access",
  "signed-out": "Local-only mode",
  connecting: "Connecting workspace",
  synced: "Up to date",
  syncing: "Saving changes",
  offline: "Offline changes queued",
  conflict: "Needs conflict review",
  "needs-attention": "Needs attention",
  unavailable: "Sync unavailable"
};

export default function WorkspaceSyncPanel({ onRetry, onResolveConflict }: { onRetry: () => void; onResolveConflict: (preference: "server" | "device") => void }) {
  const initial = getWorkspaceSyncStatus();
  const [state, setState] = useState<{ status: WorkspaceSyncStatus; message: string }>(initial);
  const [archiveAvailable, setArchiveAvailable] = useState(hasPreSyncLocalArchive());
  const [archiveMessage, setArchiveMessage] = useState("");
  useEffect(() => subscribeWorkspaceSync((status, message) => {
    setState({ status, message });
    setArchiveAvailable(hasPreSyncLocalArchive());
  }), []);
  const healthy = state.status === "synced";
  return <section className="settings-card" aria-labelledby="workspace-sync-title">
    <div className="settings-card-heading">
      <span className="settings-card-icon" aria-hidden="true">⇄</span>
      <div><h2 id="workspace-sync-title">Financial workspace sync</h2><p>Passkey-protected, single-owner cloud workspace.</p></div>
    </div>
    <p role="status" aria-live="polite"><strong>{labels[state.status]}</strong></p>
    <p className="settings-footnote">{state.message}</p>
    {state.status === "offline" && <p className="settings-footnote">Queued changes are encrypted at rest in this browser and will retry when connectivity returns. Large batches are never split.</p>}
    {archiveAvailable && <div className="settings-inline-actions"><button type="button" className="ds-button ds-button--secondary" onClick={() => setArchiveMessage(downloadLatestPreSyncLocalArchive() ? "Your preserved local workspace archive was downloaded." : "The local archive could not be downloaded from this browser.")}>Download preserved local workspace</button></div>}
    {archiveMessage && <p className="settings-footnote" role="status">{archiveMessage}</p>}
    {state.status === "conflict" && <><p className="settings-footnote">The local copy and server copy are both preserved. Choose which version to keep for conflicting records. Disjoint changes from either side are retained.</p><div className="settings-inline-actions"><button type="button" className="ds-button ds-button--secondary" onClick={() => onResolveConflict("server")}>Use server version</button><button type="button" className="ds-button ds-button--primary" onClick={() => onResolveConflict("device")}>Keep device version</button></div></>}
    {state.status === "needs-attention" && <p className="settings-footnote">No financial mutation was split or partially submitted. Export a local backup before resolving this state.</p>}
    {!healthy && state.status !== "conflict" && <button type="button" className="ds-button ds-button--secondary" onClick={onRetry}>Retry secure connection</button>}
    <p className="settings-footnote">Local records are saved on this device first. When signed in, changes are sent as atomic multi-collection mutations with server revision checks and audit events. Sign out returns the app to local-only mode.</p>
  </section>;
}
