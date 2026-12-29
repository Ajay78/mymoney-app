import { useEffect, useMemo, useState } from "react";
import {
  downloadLatestPreSyncLocalArchive, getWorkspaceConflictReview, getWorkspaceSyncStatus,
  hasPreSyncLocalArchive, getLastSuccessfulWorkspaceSyncAt, subscribeWorkspaceSync, type WorkspaceSyncStatus
} from "./auth/workspace-sync-runtime";
import type { SyncConflictChoice } from "./auth/workspace-sync-conflict-review";

const labels: Record<WorkspaceSyncStatus, string> = {
  checking: "Checking secure access", "signed-out": "Local-only mode", connecting: "Connecting workspace",
  synced: "Up to date", syncing: "Saving changes", offline: "Offline changes queued",
  conflict: "Needs conflict review", "needs-attention": "Needs attention", unavailable: "Sync unavailable"
};
function display(value: unknown): string {
  if (value === undefined) return "Not present";
  if (value === null) return "None";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  try { return JSON.stringify(value); } catch { return "Value unavailable"; }
}

export default function WorkspaceSyncPanel({ onRetry, onResolveConflict }: {
  onRetry: () => void;
  onResolveConflict: (choices: Record<string, SyncConflictChoice>) => void;
}) {
  const [state, setState] = useState(getWorkspaceSyncStatus());
  const [lastSuccessfulSyncAt, setLastSuccessfulSyncAt] = useState(getLastSuccessfulWorkspaceSyncAt());
  const [archiveAvailable, setArchiveAvailable] = useState(hasPreSyncLocalArchive());
  const [archiveMessage, setArchiveMessage] = useState("");
  const [choices, setChoices] = useState<Record<string, SyncConflictChoice>>({});
  useEffect(() => subscribeWorkspaceSync((status, message) => {
    setState({ status, message });
    setLastSuccessfulSyncAt(getLastSuccessfulWorkspaceSyncAt());
    setArchiveAvailable(hasPreSyncLocalArchive());
    if (status !== "conflict") setChoices({});
  }), []);
  const review = useMemo(() => state.status === "conflict" ? getWorkspaceConflictReview() : { items: [], twoWay: false }, [state.status, state.message]);
  const choiceKeys = review.items.flatMap(item => item.fields.some(field => field.kind === "record") ? [item.id] : item.fields.map(field => item.id + "#" + field.key));
  const resolvedCount = choiceKeys.filter(key => Boolean(choices[key])).length;
  return <section className="settings-card" aria-labelledby="workspace-sync-title">
    <div className="settings-card-heading">
      <span className="settings-card-icon" aria-hidden="true">⇄</span>
      <div><h2 id="workspace-sync-title">Financial workspace sync</h2><p>Passkey-protected, single-owner cloud workspace.</p></div>
    </div>
    <p role="status" aria-live="polite"><strong>{labels[state.status]}</strong></p>
    <p className="settings-footnote">{state.message}</p>
    <p className="settings-footnote">Last successful sync: <strong>{lastSuccessfulSyncAt ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(lastSuccessfulSyncAt)) : "Not yet recorded on this device"}</strong></p>
    {state.status === "offline" && <p className="settings-footnote">Queued changes are encrypted at rest in this browser and will retry when connectivity returns. Large batches are never split.</p>}
    {archiveAvailable && <div className="settings-inline-actions"><button type="button" className="ds-button ds-button--secondary" onClick={() => setArchiveMessage(downloadLatestPreSyncLocalArchive() ? "Your preserved local workspace archive was downloaded." : "The local archive could not be downloaded from this browser.")}>Download preserved local workspace</button></div>}
    {archiveMessage && <p className="settings-footnote" role="status">{archiveMessage}</p>}
    {state.status === "conflict" && <div className="sync-conflict-review" aria-labelledby="sync-conflict-review-title">
      <h3 id="sync-conflict-review-title">Compare device and server changes</h3>
      <p className="settings-footnote">{review.twoWay ? "First-sync comparison: there is no shared base revision, so each differing record needs your choice." : "Only overlapping changes need review. Non-overlapping changes are combined automatically."}</p>
      {review.items.length === 0 ? <p className="settings-footnote">No record-level differences were returned. Keep both copies and contact support before continuing.</p> : <>
        <p className="settings-footnote">{resolvedCount} of {choiceKeys.length} differences reviewed.</p>
        {review.items.map(item => <article className="sync-conflict-item" key={item.id}>
          <h4>{item.label}</h4>
          <p className="settings-footnote">{item.collection} · {item.recordId}</p>
          {item.fields.map(field => <div className="sync-conflict-field" key={field.key}>
            <strong>{field.label}</strong>
            <div><span>Device</span><p>{display(field.deviceValue)}</p></div>
            <div><span>Server</span><p>{display(field.serverValue)}</p></div>
          </div>)}
          {(item.fields.some(field => field.kind === "record") ? [item.fields[0]] : item.fields).map(field => {
            const choiceKey = field.kind === "record" ? item.id : item.id + "#" + field.key;
            return <div className="settings-inline-actions" role="group" aria-label={"Choose " + field.label + " for " + item.label} key={choiceKey}>
              <span>{field.label}</span>
              <button type="button" className={choices[choiceKey] === "device" ? "ds-button ds-button--primary" : "ds-button ds-button--secondary"} aria-pressed={choices[choiceKey] === "device"} onClick={() => setChoices(current => ({ ...current, [choiceKey]: "device" }))}>Device</button>
              <button type="button" className={choices[choiceKey] === "server" ? "ds-button ds-button--primary" : "ds-button ds-button--secondary"} aria-pressed={choices[choiceKey] === "server"} onClick={() => setChoices(current => ({ ...current, [choiceKey]: "server" }))}>Server</button>
            </div>;
          })}
        </article>)}
        <div className="settings-inline-actions">
          <button type="button" className="ds-button ds-button--primary" disabled={resolvedCount !== choiceKeys.length || !choiceKeys.length} onClick={() => onResolveConflict(choices)}>Apply reviewed choices</button>
        </div>
      </>}
      <p className="settings-footnote">Neither original copy is intentionally discarded during comparison. Sync stays paused until the resolved workspace is saved and verified.</p>
    </div>}
    {state.status === "needs-attention" && <p className="settings-footnote">No financial mutation was split or partially submitted. Export a local backup before resolving this state.</p>}
    {state.status !== "synced" && state.status !== "conflict" && <button type="button" className="ds-button ds-button--secondary" onClick={onRetry}>Retry secure connection</button>}
    <p className="settings-footnote">Local records are saved on this device first. When signed in, changes are sent as atomic multi-collection mutations with server revision checks and audit events. Sign out returns the app to local-only mode.</p>
  </section>;
}
