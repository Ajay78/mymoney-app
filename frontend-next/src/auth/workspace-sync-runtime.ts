import { getCurrentWorkspace, getWorkspaceSnapshot, mutateWorkspace, type WorkspaceSnapshotResponse } from "./workspace-api";
import { getPasskeySession } from "./passkey-api";
import {
  buildWorkspaceChanges, buildWorkspaceSettingsChanges, createWorkspaceMutation,
  fromRemoteSnapshot, toRemoteCollections, toRemoteSettings, type WorkspaceSyncState
} from "./workspace-sync";
import type { WorkspaceSnapshot } from "../transactions/store";
import { assertWorkspaceWritable, withTrustedWorkspaceWrite } from "./workspace-write-gate";
import { buildSyncConflictReview, applySyncConflictChoices, type SyncConflictReview, type SyncConflictChoice } from "./workspace-sync-conflict-review";

export type WorkspaceSyncStatus = "checking" | "signed-out" | "connecting" | "synced" | "syncing" | "offline" | "conflict" | "needs-attention" | "unavailable";
type PendingQueue = { workspaceId: string; base: WorkspaceSnapshot; baseSettings: Record<string, unknown>; local: WorkspaceSnapshot; revision: number; revisions: Record<string, number> };
type Listener = (status: WorkspaceSyncStatus, message: string) => void;

const DB_NAME = "mymoney-next-secure-sync";
const DB_VERSION = 1;
const QUEUE_KEY = "pending-workspace-mutation";
const LAST_SUCCESSFUL_SYNC_KEY = "mymoney:last-successful-workspace-sync";
let status: WorkspaceSyncStatus = "checking";
let message = "Checking passkey session before enabling workspace sync.";
let listener: Listener | null = null;
let activeWorkspaceId = "";
let baseSnapshot: WorkspaceSnapshot | null = null;
let baseSettings: Record<string, unknown> = {};
let workspaceState: WorkspaceSyncState | null = null;
let latestLocal: WorkspaceSnapshot | null = null;
let conflictBase: WorkspaceSnapshot | null = null;
let conflictLocal: WorkspaceSnapshot | null = null;
let initialHydrationConflict = false;
let applyLocalSnapshot: ((snapshot: WorkspaceSnapshot) => void) | null = null;
let draining: Promise<void> | null = null;
let queueWriteChain: Promise<void> = Promise.resolve();
let bootstrapped = false;
let connecting: Promise<void> | null = null;
let exclusiveOperationReason: string | null = null;

function applySyncedSnapshot(apply: ((snapshot: WorkspaceSnapshot) => void) | null, snapshot: WorkspaceSnapshot) {
  if (apply) withTrustedWorkspaceWrite(() => apply(snapshot));
}

function publish(next: WorkspaceSyncStatus, detail: string) {
  status = next; message = detail; listener?.(status, message);
}
export function getWorkspaceSyncStatus() { return { status, message }; }

export function getLastSuccessfulWorkspaceSyncAt(): string | null {
  try {
    const value = localStorage.getItem(LAST_SUCCESSFUL_SYNC_KEY);
    return value && Number.isFinite(Date.parse(value)) ? value : null;
  } catch { return null; }
}

function recordSuccessfulWorkspaceSync(): void {
  try { localStorage.setItem(LAST_SUCCESSFUL_SYNC_KEY, new Date().toISOString()); } catch { /* Timestamp is informational; sync success must not depend on storage availability. */ }
}

export async function readWorkspaceImportPreflightState(): Promise<{
  workspaceRevision: number;
  revisions: Record<string, number>;
  currentCollections: ReturnType<typeof toRemoteCollections>;
  currentSettings: Record<string, unknown>;
  pendingOfflineWrites: number;
  mutationInFlight: boolean;
}> {
  if (status !== "synced" || !activeWorkspaceId || !baseSnapshot || !workspaceState || exclusiveOperationReason) {
    throw new Error("A fully synced, unlocked workspace is required for a read-only import preflight.");
  }
  if (connecting || draining) throw new Error("Workspace sync or a mutation is still in progress. Wait for it to finish and retry.");
  const queued = await loadQueue();
  if (queued) throw new Error("An offline workspace write is pending. Sync it before running the import preflight.");
  // Read the latest server snapshot; never use a potentially stale in-memory baseline.
  const latest = await getWorkspaceSnapshot<WorkspaceSnapshotResponse>(activeWorkspaceId);
  if (latest.workspaceId !== activeWorkspaceId || latest.role !== "owner") {
    throw new Error("The authenticated owner workspace could not be verified.");
  }
  if (status !== "synced" || connecting || draining || exclusiveOperationReason) {
    throw new Error("Workspace sync changed while the read-only comparison was running. Retry after it settles.");
  }
  if (await loadQueue()) throw new Error("An offline workspace write appeared during preflight. Sync it before retrying.");
  const snapshot = fromRemoteSnapshot(latest, baseSnapshot.auditLog);
  return {
    workspaceRevision: latest.workspaceRevision,
    revisions: latest.revisions,
    currentCollections: toRemoteCollections(snapshot),
    currentSettings: latest.settings ?? {},
    pendingOfflineWrites: 0,
    mutationInFlight: false
  };
}
export function subscribeWorkspaceSync(next: Listener) { listener = next; next(status, message); return () => { if (listener === next) listener = null; }; }

/**
 * Pause outbound workspace sync for a bounded, app-level exclusive operation.
 * This is a sync barrier only: callers must separately prevent local financial
 * mutations before using it for an import or restore.
 */
export async function freezeWorkspaceSyncForExclusiveOperation(reason: string): Promise<void> {
  const detail = reason.trim();
  if (!detail) throw new TypeError("An exclusive-operation reason is required.");
  exclusiveOperationReason = detail;
  if (connecting) await connecting.catch(() => undefined);
  if (draining) await draining.catch(() => undefined);
  publish("needs-attention", "Workspace sync is paused: " + detail);
}

export function isWorkspaceSyncFrozenForExclusiveOperation(): boolean {
  return exclusiveOperationReason !== null;
}

export async function resumeWorkspaceSyncAfterExclusiveOperation(): Promise<void> {
  exclusiveOperationReason = null;
  if (activeWorkspaceId && baseSnapshot && workspaceState && latestLocal) {
    publish("syncing", "Exclusive operation ended. Checking the preserved workspace queue.");
    await drainQueue();
  } else {
    publish(status, "Exclusive operation ended. Workspace sync can resume when connected.");
  }
}

export async function keepWorkspaceSyncBlockedForExclusiveOperation(reason: string): Promise<void> {
  const detail = reason.trim() || "An earlier exclusive operation requires review.";
  exclusiveOperationReason = detail;
  if (connecting) await connecting.catch(() => undefined);
  if (draining) await draining.catch(() => undefined);
  publish("needs-attention", "Workspace sync remains blocked: " + detail);
}

function openQueueDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("Secure offline queue storage is unavailable."));
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("keys")) db.createObjectStore("keys");
      if (!db.objectStoreNames.contains("queue")) db.createObjectStore("queue");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open secure offline queue storage."));
  });
}
async function storeValue(storeName: "keys" | "queue", key: string, value: unknown): Promise<void> {
  const db = await openQueueDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Could not save the secure offline queue."));
      tx.onabort = () => reject(tx.error ?? new Error("Secure offline queue save was aborted."));
    });
  } finally { db.close(); }
}
async function readValue<T>(storeName: "keys" | "queue", key: string): Promise<T | null> {
  const db = await openQueueDb();
  try {
    return await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(storeName, "readonly");
      const request = tx.objectStore(storeName).get(key);
      request.onsuccess = () => resolve((request.result as T | undefined) ?? null);
      request.onerror = () => reject(request.error ?? new Error("Could not read the secure offline queue."));
    });
  } finally { db.close(); }
}
async function removeValue(storeName: "keys" | "queue", key: string): Promise<void> {
  const db = await openQueueDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Could not clear the secure offline queue."));
    });
  } finally { db.close(); }
}
async function encryptionKey(): Promise<CryptoKey> {
  const existing = await readValue<CryptoKey>("keys", "aes-gcm-v1");
  if (existing) return existing;
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  await storeValue("keys", "aes-gcm-v1", key);
  return key;
}
async function writeEncryptedQueue(queue: PendingQueue): Promise<void> {
  const key = await encryptionKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(JSON.stringify(queue));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);
  await storeValue("queue", QUEUE_KEY, { iv: Array.from(iv), ciphertext: Array.from(new Uint8Array(ciphertext)) });
}
function persistQueue(queue: PendingQueue): Promise<void> {
  queueWriteChain = queueWriteChain.catch(() => undefined).then(() => writeEncryptedQueue(queue));
  return queueWriteChain;
}
async function loadQueue(): Promise<PendingQueue | null> {
  const encrypted = await readValue<{ iv: number[]; ciphertext: number[] }>("queue", QUEUE_KEY);
  if (!encrypted) return null;
  const key = await encryptionKey();
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: new Uint8Array(encrypted.iv) }, key, new Uint8Array(encrypted.ciphertext)
  );
  return JSON.parse(new TextDecoder().decode(plaintext)) as PendingQueue;
}
async function clearQueue() { await queueWriteChain.catch(() => undefined); await removeValue("queue", QUEUE_KEY); }

function identity(collection: string, value: unknown): string {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  const row = value as Record<string, unknown>;
  return String(collection === "dataHealthReviews" ? row.key ?? "" : row.id ?? "");
}
export function mergeWorkspaceSnapshots(
  base: WorkspaceSnapshot, remote: WorkspaceSnapshot, local: WorkspaceSnapshot, preferLocalOnConflict = false
): { snapshot: WorkspaceSnapshot; conflicts: string[] } {
  const conflicts: string[] = [];
  const mergedCollections: Record<string, unknown[]> = {};
  const baseCollections = toRemoteCollections(base);
  const remoteCollections = toRemoteCollections(remote);
  const localCollections = toRemoteCollections(local);
  for (const collection of Object.keys(baseCollections) as (keyof typeof baseCollections)[]) {
    const maps = [baseCollections[collection], remoteCollections[collection], localCollections[collection]].map(rows =>
      new Map(rows.map(row => [identity(collection, row), row])));
    const ids = new Set([...maps[0].keys(), ...maps[1].keys(), ...maps[2].keys()]);
    const merged: unknown[] = [];
    for (const id of ids) {
      const b = maps[0].get(id), r = maps[1].get(id), l = maps[2].get(id);
      const localChanged = JSON.stringify(b) !== JSON.stringify(l);
      const remoteChanged = JSON.stringify(b) !== JSON.stringify(r);
      let selected: unknown;
      if (!localChanged) selected = r;
      else if (!remoteChanged || JSON.stringify(r) === JSON.stringify(l)) selected = l;
      else if (r && l && typeof r === "object" && typeof l === "object" && !Array.isArray(r) && !Array.isArray(l)) {
        const baseRow = (b && typeof b === "object" && !Array.isArray(b) ? b : {}) as Record<string, unknown>;
        const remoteRow = r as Record<string, unknown>;
        const localRow = l as Record<string, unknown>;
        const combined: Record<string, unknown> = {};
        const keys = new Set([...Object.keys(baseRow), ...Object.keys(remoteRow), ...Object.keys(localRow)]);
        for (const key of keys) {
          const baseValue = baseRow[key], remoteValue = remoteRow[key], localValue = localRow[key];
          const localFieldChanged = JSON.stringify(baseValue) !== JSON.stringify(localValue);
          const remoteFieldChanged = JSON.stringify(baseValue) !== JSON.stringify(remoteValue);
          let value: unknown;
          if (!localFieldChanged) value = remoteValue;
          else if (!remoteFieldChanged || JSON.stringify(remoteValue) === JSON.stringify(localValue)) value = localValue;
          else {
            conflicts.push(collection + ":" + id + "#" + key);
            value = preferLocalOnConflict ? localValue : remoteValue;
          }
          if (value !== undefined) combined[key] = value;
        }
        selected = combined;
      } else {
        conflicts.push(collection + ":" + id);
        selected = preferLocalOnConflict ? l : r;
      }
      if (selected !== undefined) merged.push(selected);
    }
    mergedCollections[collection] = merged;
  }
  const mergedSettings: Record<string, unknown> = {};
  for (const key of ["brokerCashAccountIds", "lendingPoolOpeningBalance"] as const) {
    const b = base[key], r = remote[key], l = local[key];
    const localChanged = JSON.stringify(b) !== JSON.stringify(l);
    const remoteChanged = JSON.stringify(b) !== JSON.stringify(r);
    if (!localChanged) mergedSettings[key] = r;
    else if (!remoteChanged || JSON.stringify(r) === JSON.stringify(l)) mergedSettings[key] = l;
    else { conflicts.push("settings:" + key); mergedSettings[key] = preferLocalOnConflict ? l : r; }
  }
  return {
    snapshot: {
      ...remote,
      ...(mergedCollections as unknown as Partial<WorkspaceSnapshot>),
      brokerCashAccountIds: (mergedSettings.brokerCashAccountIds ?? []) as string[],
      lendingPoolOpeningBalance: (mergedSettings.lendingPoolOpeningBalance ?? null) as WorkspaceSnapshot["lendingPoolOpeningBalance"],
      auditLog: local.auditLog
    },
    conflicts
  };
}
export function hasPreSyncLocalArchive(): boolean {
  try {
    if (typeof localStorage === "undefined") return false;
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      if (key?.startsWith("mymoney-next:pre-remote-hydration:")) return true;
    }
  } catch { return false; }
  return false;
}
export function downloadLatestPreSyncLocalArchive(): boolean {
  try {
    if (typeof document === "undefined" || typeof URL === "undefined" || typeof Blob === "undefined") return false;
    const prefix = "mymoney-next:pre-remote-hydration:";
    let latestKey = "";
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index) ?? "";
      if (key.startsWith(prefix) && key > latestKey) latestKey = key;
    }
    if (!latestKey) return false;
    const contents = localStorage.getItem(latestKey);
    if (!contents) return false;
    const blob = new Blob([contents], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "mymoney-preserved-local-workspace.json";
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch { return false; }
}

export function workspaceDataMatches(left: WorkspaceSnapshot, right: WorkspaceSnapshot): boolean {
  const normalize = (snapshot: WorkspaceSnapshot) => Object.fromEntries(
    Object.entries(toRemoteCollections(snapshot)).map(([collection, rows]) => [
      collection,
      [...rows].sort((a, b) => identity(collection, a).localeCompare(identity(collection, b)))
    ])
  );
  return JSON.stringify(normalize(left)) === JSON.stringify(normalize(right))
    && JSON.stringify(toRemoteSettings(left)) === JSON.stringify(toRemoteSettings(right));
}

export function archiveLocalSnapshot(workspaceId: string, snapshot: WorkspaceSnapshot): boolean {
  const archivedAt = new Date().toISOString();
  const key = "mymoney-next:pre-remote-hydration:" + workspaceId + ":" + archivedAt;
  try {
    localStorage.setItem(key, JSON.stringify({
      schemaVersion: 1, createdAt: archivedAt, updatedAt: archivedAt, archivedAt,
      reason: "Preserved before authenticated remote workspace hydration.",
      data: snapshot
    }));
    return true;
  } catch {
    // The live local workspace remains untouched until an explicit conflict choice.
    // A browser quota failure must not prevent a safe, non-destructive connection.
    return false;
  }
}
async function readRemote(workspaceId: string, auditLog: WorkspaceSnapshot["auditLog"]): Promise<{ snapshot: WorkspaceSnapshot; state: WorkspaceSyncState; response: WorkspaceSnapshotResponse }> {
  const response = await getWorkspaceSnapshot<WorkspaceSnapshotResponse>(workspaceId);
  const snapshot = fromRemoteSnapshot(response, auditLog);
  return { snapshot, state: { workspaceRevision: response.workspaceRevision, revisions: response.revisions }, response };
}

async function performWorkspaceSyncConnect(
  getLocal: () => WorkspaceSnapshot,
  replaceLocal: (snapshot: WorkspaceSnapshot) => void
): Promise<void> {
  if (exclusiveOperationReason) {
    publish("needs-attention", "Workspace sync is paused: " + exclusiveOperationReason);
    return;
  }
  if (draining) await draining.catch(() => undefined);
  applyLocalSnapshot = replaceLocal;
  publish("checking", "Checking the passkey session.");
  try {
    const authenticated = await getPasskeySession();
    if (!authenticated) {
      bootstrapped = true; activeWorkspaceId = ""; baseSnapshot = null; baseSettings = {}; workspaceState = null; latestLocal = null; conflictBase = null; conflictLocal = null;
      publish("signed-out", "No active passkey session. This device continues using its local workspace.");
      return;
    }
    publish("connecting", "Loading the authenticated owner workspace before enabling sync.");
    const current = await getCurrentWorkspace();
    const remote = await readRemote(current.workspaceId, getLocal().auditLog);
    const queued = await loadQueue();
    if (queued && queued.workspaceId === current.workspaceId) {
      const merged = mergeWorkspaceSnapshots(queued.base, remote.snapshot, queued.local);
      if (merged.conflicts.length) {
        applySyncedSnapshot(replaceLocal, queued.local);
        activeWorkspaceId = current.workspaceId; baseSnapshot = remote.snapshot; baseSettings = remote.response.settings ?? {}; workspaceState = remote.state; latestLocal = queued.local;
        conflictBase = queued.base; conflictLocal = queued.local;
        bootstrapped = true;
        publish("conflict", "Offline changes overlap newer server changes. Both copies were preserved; sync is paused: " + merged.conflicts.slice(0, 8).join(", "));
        return;
      }
      applySyncedSnapshot(replaceLocal, merged.snapshot);
      activeWorkspaceId = current.workspaceId; baseSnapshot = remote.snapshot; baseSettings = remote.response.settings ?? {}; workspaceState = remote.state; latestLocal = merged.snapshot;
      bootstrapped = true;
      publish("syncing", "Resuming encrypted offline changes.");
      await drainQueue();
      return;
    }
    const localSnapshot = getLocal();
    const matchesRemote = workspaceDataMatches(localSnapshot, remote.snapshot);
    // Identical financial data needs no duplicate archive. This avoids consuming
    // localStorage quota on every first authenticated connection.
    const archived = matchesRemote || archiveLocalSnapshot(current.workspaceId, localSnapshot);
    activeWorkspaceId = current.workspaceId; baseSnapshot = remote.snapshot; baseSettings = remote.response.settings ?? {}; workspaceState = remote.state;
    bootstrapped = true;
    if (!matchesRemote) {
      // There is no common revision proving which copy is newer. Never replace the
      // device copy without an explicit choice. If quota prevents an extra archive,
      // the live local workspace remains in place and the conflict gate stays active.
      latestLocal = localSnapshot;
      conflictBase = remote.snapshot;
      conflictLocal = localSnapshot;
      initialHydrationConflict = true;
      publish("conflict", archived
        ? "This device has local financial data that differs from the server, but no encrypted pending queue proves how it got there. Both copies are preserved. Choose the device copy or server copy before continuing."
        : "This device has local financial data that differs from the server. Browser storage is full, so an extra safety archive could not be created. The original device workspace remains untouched. Export the local data or free browser storage before choosing which copy to keep.");
      return;
    }
    initialHydrationConflict = false;
    applySyncedSnapshot(replaceLocal, remote.snapshot);
    latestLocal = remote.snapshot;
    recordSuccessfulWorkspaceSync();
    publish("synced", "Authenticated workspace loaded and verified against this device.");
  } catch (error) {
    bootstrapped = true;
    publish("unavailable", error instanceof Error ? error.message : "Secure workspace sync is unavailable. Local data remains available.");
  }
}

export function connectWorkspaceSync(
  getLocal: () => WorkspaceSnapshot,
  replaceLocal: (snapshot: WorkspaceSnapshot) => void
): Promise<void> {
  if (exclusiveOperationReason) {
    publish("needs-attention", "Workspace sync is paused: " + exclusiveOperationReason);
    return Promise.resolve();
  }
  if (connecting) {
    const previous = connecting;
    const next = previous.catch(() => undefined).then(() => performWorkspaceSyncConnect(getLocal, replaceLocal));
    const tracked = next.finally(() => { if (connecting === tracked) connecting = null; });
    connecting = tracked;
    return tracked;
  }
  const next = performWorkspaceSyncConnect(getLocal, replaceLocal);
  const tracked = next.finally(() => { if (connecting === tracked) connecting = null; });
  connecting = tracked;
  return tracked;
}

export function queueWorkspaceSnapshot(snapshot: WorkspaceSnapshot): void {
  if (!bootstrapped || status === "conflict" || !activeWorkspaceId || !baseSnapshot || !workspaceState) return;
  latestLocal = snapshot;
  const queue: PendingQueue = {
    workspaceId: activeWorkspaceId, base: baseSnapshot, baseSettings, local: snapshot,
    revision: workspaceState.workspaceRevision, revisions: workspaceState.revisions
  };
  void persistQueue(queue).then(() => drainQueue()).catch(error => {
    publish("needs-attention", error instanceof Error ? "Could not protect the offline queue: " + error.message : "Could not protect the offline queue.");
  });
}

async function drainQueue(): Promise<void> {
  if (exclusiveOperationReason) {
    publish("needs-attention", "Workspace sync is paused: " + exclusiveOperationReason);
    return;
  }
  if (draining) return draining;
  draining = (async () => {
    if (!activeWorkspaceId || !baseSnapshot || !workspaceState || !latestLocal) return;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (exclusiveOperationReason) {
        publish("needs-attention", "Workspace sync is paused: " + exclusiveOperationReason);
        return;
      }
      const localAtStart = latestLocal;
      const before = toRemoteCollections(baseSnapshot);
      const after = toRemoteCollections(localAtStart);
      const changes = buildWorkspaceChanges(before, after, workspaceState.revisions);
      const settings = buildWorkspaceSettingsChanges(baseSettings, toRemoteSettings(localAtStart));
      if (!changes.length && !settings.length) {
        await clearQueue(); publish("synced", "All financial records and workspace settings are synchronized."); return;
      }
      if (changes.length + settings.length > 100) {
        publish("needs-attention", "This offline change set exceeds the 100-effect atomic limit. It has been preserved and will not be split."); return;
      }
      publish("syncing", "Saving " + (changes.length + settings.length) + " change(s) atomically.");
      const baseAtStart = baseSnapshot;
      try {
        const request = createWorkspaceMutation(workspaceState, changes, crypto.randomUUID(), settings);
        await mutateWorkspace(activeWorkspaceId, request);
        const confirmed = await readRemote(activeWorkspaceId, localAtStart.auditLog);
        recordSuccessfulWorkspaceSync();
        baseSnapshot = confirmed.snapshot; baseSettings = confirmed.response.settings ?? {}; workspaceState = confirmed.state;
        if (latestLocal === localAtStart) {
          latestLocal = confirmed.snapshot;
          applySyncedSnapshot(applyLocalSnapshot, confirmed.snapshot);
          await clearQueue();
          publish("synced", "All financial records and workspace settings are synchronized.");
          return;
        }
        const mergedAfterWrite = mergeWorkspaceSnapshots(localAtStart, confirmed.snapshot, latestLocal);
        if (mergedAfterWrite.conflicts.length) {
          await persistQueue({ workspaceId: activeWorkspaceId, base: localAtStart, baseSettings, local: latestLocal, revision: workspaceState.workspaceRevision, revisions: workspaceState.revisions });
          conflictBase = localAtStart; conflictLocal = latestLocal;
          publish("conflict", "A server change overlapped a newer device edit: " + mergedAfterWrite.conflicts.slice(0, 8).join(", "));
          return;
        }
        latestLocal = mergedAfterWrite.snapshot;
        applySyncedSnapshot(applyLocalSnapshot, mergedAfterWrite.snapshot);
        await persistQueue({ workspaceId: activeWorkspaceId, base: baseSnapshot, baseSettings, local: latestLocal, revision: workspaceState.workspaceRevision, revisions: workspaceState.revisions });
      } catch (error) {
        if (error instanceof Error && ((error as Error & { status?: number }).status === 409 || /changed|revision|conflict/i.test(error.message))) {
          const fresh = await readRemote(activeWorkspaceId, localAtStart.auditLog);
          const merged = mergeWorkspaceSnapshots(baseAtStart, fresh.snapshot, latestLocal ?? localAtStart);
          if (merged.conflicts.length) {
            baseSnapshot = fresh.snapshot; baseSettings = fresh.response.settings ?? {}; workspaceState = fresh.state;
            conflictBase = baseAtStart; conflictLocal = latestLocal ?? localAtStart;
            await persistQueue({ workspaceId: activeWorkspaceId, base: baseAtStart, baseSettings, local: conflictLocal, revision: workspaceState.workspaceRevision, revisions: workspaceState.revisions });
            publish("conflict", "Server and device changed the same records. Both copies were preserved: " + merged.conflicts.slice(0, 8).join(", "));
            return;
          }
          baseSnapshot = fresh.snapshot; baseSettings = fresh.response.settings ?? {}; workspaceState = fresh.state;
          latestLocal = merged.snapshot;
          applySyncedSnapshot(applyLocalSnapshot, merged.snapshot);
          continue;
        }
        await persistQueue({ workspaceId: activeWorkspaceId, base: baseSnapshot, baseSettings, local: latestLocal ?? localAtStart, revision: workspaceState.workspaceRevision, revisions: workspaceState.revisions }).catch(() => undefined);
        const statusCode = error instanceof Error ? (error as Error & { status?: number }).status : undefined;
        publish(statusCode === 401 || statusCode === 403 ? "unavailable" : "offline", statusCode === 401 ? "Your passkey session expired. The encrypted queue is preserved; sign in again to resume sync." : statusCode === 403 ? "The secure write was rejected. The encrypted queue is preserved; refresh your session before retrying." : "Changes are saved locally in an encrypted queue and will retry when the connection returns.");
        return;
      }
    }
    publish("needs-attention", "Workspace kept changing during sync. Local changes are preserved; retry when ready.");
  })().finally(() => { draining = null; });
  return draining;
}

export function getWorkspaceConflictReview(): SyncConflictReview {
  if (status !== "conflict" || !conflictBase || !conflictLocal || !baseSnapshot) {
    return { items: [], twoWay: false };
  }
  const twoWay = initialHydrationConflict;
  const settingsAsRows = (snapshot: WorkspaceSnapshot) => [{ id: "workspace-settings", ...toRemoteSettings(snapshot) }];
  return buildSyncConflictReview(
    { ...(twoWay ? {} : toRemoteCollections(conflictBase)), workspaceSettings: twoWay ? [] : settingsAsRows(conflictBase) },
    { ...toRemoteCollections(conflictLocal), workspaceSettings: settingsAsRows(conflictLocal) },
    { ...toRemoteCollections(baseSnapshot), workspaceSettings: settingsAsRows(baseSnapshot) },
    twoWay
  );
}

export async function resolveWorkspaceConflictChoices(choices: Record<string, SyncConflictChoice>): Promise<void> {
  try {
    assertWorkspaceWritable();
    if (status !== "conflict" || !conflictBase || !conflictLocal || !baseSnapshot || !workspaceState || !activeWorkspaceId) {
      throw new Error("There is no active workspace conflict to resolve.");
    }
    const review = getWorkspaceConflictReview();
    if (!review.items.length) throw new Error("No record-level conflicts are available to review.");
    const merged = mergeWorkspaceSnapshots(conflictBase, baseSnapshot, conflictLocal);
    const collections = applySyncConflictChoices(
      { ...toRemoteCollections(merged.snapshot), workspaceSettings: [{ id: "workspace-settings", ...toRemoteSettings(merged.snapshot) }] },
      { ...toRemoteCollections(conflictLocal), workspaceSettings: [{ id: "workspace-settings", ...toRemoteSettings(conflictLocal) }] },
      review,
      choices,
      { ...toRemoteCollections(baseSnapshot), workspaceSettings: [{ id: "workspace-settings", ...toRemoteSettings(baseSnapshot) }] }
    );
    const { workspaceSettings, ...resolvedCollections } = collections;
    const selectedSettings = (workspaceSettings?.[0] ?? toRemoteSettings(merged.snapshot)) as Record<string, unknown>;
    const resolved = {
      ...merged.snapshot,
      ...(resolvedCollections as unknown as Partial<WorkspaceSnapshot>),
      brokerCashAccountIds: (selectedSettings.brokerCashAccountIds ?? []) as string[],
      lendingPoolOpeningBalance: (selectedSettings.lendingPoolOpeningBalance ?? null) as WorkspaceSnapshot["lendingPoolOpeningBalance"]
    };
    latestLocal = resolved;
    applySyncedSnapshot(applyLocalSnapshot, resolved);
    conflictBase = null; conflictLocal = null; initialHydrationConflict = false;
    await persistQueue({
      workspaceId: activeWorkspaceId, base: baseSnapshot, baseSettings, local: resolved,
      revision: workspaceState.workspaceRevision, revisions: workspaceState.revisions
    });
    publish("syncing", "Your selected device/server records are being saved atomically. Both original copies remain archived until verification.");
    await drainQueue();
  } catch (error) {
    publish("needs-attention", error instanceof Error ? error.message : "Workspace conflict resolution could not be saved. Both copies remain available.");
  }
}

export async function resolveWorkspaceConflict(preference: "server" | "device"): Promise<void> {
  try {
    assertWorkspaceWritable();
    if (status !== "conflict" || !conflictBase || !conflictLocal || !baseSnapshot || !workspaceState || !activeWorkspaceId) {
      throw new Error("There is no active workspace conflict to resolve.");
    }
    if (initialHydrationConflict) {
      const deviceSnapshot = conflictLocal;
      initialHydrationConflict = false;
      conflictBase = null; conflictLocal = null;
      if (preference === "server") {
        latestLocal = baseSnapshot;
        applySyncedSnapshot(applyLocalSnapshot, baseSnapshot);
        await clearQueue();
        publish("synced", "Server copy selected. The preserved device archive remains available for recovery.");
        return;
      }
      latestLocal = deviceSnapshot;
      applySyncedSnapshot(applyLocalSnapshot, deviceSnapshot);
      await persistQueue({
        workspaceId: activeWorkspaceId, base: baseSnapshot, baseSettings, local: deviceSnapshot,
        revision: workspaceState.workspaceRevision, revisions: workspaceState.revisions
      });
      publish("syncing", "Device copy selected. Uploading its changes against the verified server revision.");
      await drainQueue();
      return;
    }
    const merged = mergeWorkspaceSnapshots(conflictBase, baseSnapshot, conflictLocal, preference === "device");
    latestLocal = merged.snapshot;
    applyLocalSnapshot?.(merged.snapshot);
    conflictBase = null; conflictLocal = null;
    await persistQueue({
      workspaceId: activeWorkspaceId, base: baseSnapshot, baseSettings, local: merged.snapshot,
      revision: workspaceState.workspaceRevision, revisions: workspaceState.revisions
    });
    publish("syncing", preference === "device"
      ? "You chose to keep the device version for conflicting records. Saving the resolved workspace atomically."
      : "You chose the server version for conflicting records. Saving the remaining disjoint device changes atomically.");
    await drainQueue();
  } catch (error) {
    publish("needs-attention", error instanceof Error ? error.message : "Workspace conflict resolution could not be saved. Both copies remain available.");
  }
}
export function isWorkspaceSyncConflict(): boolean { return status === "conflict"; }

export async function retryWorkspaceSync() {
  if (!activeWorkspaceId) return connectWorkspaceSync(() => latestLocal as WorkspaceSnapshot, () => undefined);
  await drainQueue();
}
export function stopWorkspaceSync() {
  activeWorkspaceId = ""; baseSnapshot = null; baseSettings = {}; workspaceState = null; latestLocal = null; conflictBase = null; conflictLocal = null; applyLocalSnapshot = null; bootstrapped = true;
  publish("signed-out", "Signed out. Local workspace remains on this device.");
}
