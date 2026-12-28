export type BackupStatus = {
  state: "idle" | "queued" | "saving" | "saved" | "error";
  lastSuccessAt: string | null;
  checkpointCount: number;
  message: string;
};

export type LocalCheckpoint = {
  id: string;
  scope: string;
  createdAt: string;
  workspaceUpdatedAt: string;
  recordCount: number;
  payload: string;
};

export interface BackupProvider {
  readonly id: string;
  readonly label: string;
  save(checkpoint: LocalCheckpoint): Promise<void>;
  list(scope: string): Promise<Omit<LocalCheckpoint, "payload">[]>;
  read(id: string): Promise<LocalCheckpoint | null>;
}

const DATABASE_NAME = "my-money-next-backups";
const DATABASE_VERSION = 1;
const STORE_NAME = "checkpoints";
const RETENTION_LIMIT = 5;
const MIGRATION_CHECKPOINT_PREFIX = "migration-rollback:";
const DEBOUNCE_MS = 1500;

/** Keep migration rollback evidence until the import journal reaches reviewed terminal cleanup. */
export function getExpiredCheckpointIds(
  checkpoints: readonly Pick<LocalCheckpoint, "id" | "createdAt">[],
  retentionLimit = RETENTION_LIMIT
): string[] {
  const ordinary = checkpoints
    .filter(checkpoint => !checkpoint.id.startsWith(MIGRATION_CHECKPOINT_PREFIX))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return ordinary.slice(retentionLimit).map(checkpoint => checkpoint.id);
}

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("Local recovery storage is not available in this browser."));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("scope", "scope", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open local recovery storage."));
    request.onblocked = () => reject(new Error("Local recovery storage is busy in another tab. Close the other My Money tab and retry."));
  });
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Local recovery storage request failed."));
  });
}

export class IndexedDbBackupProvider implements BackupProvider {
  readonly id = "local-indexeddb";
  readonly label = "This device";

  async save(checkpoint: LocalCheckpoint): Promise<void> {
    const db = await openDatabase();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).put(checkpoint);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error("Could not save a local recovery point."));
        tx.onabort = () => reject(tx.error ?? new Error("Local recovery save was cancelled."));
      });
      const all = await this.list(checkpoint.scope);
      const expiredIds = getExpiredCheckpointIds(all);
      if (expiredIds.length) {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, "readwrite");
          const store = tx.objectStore(STORE_NAME);
          expiredIds.forEach(id => store.delete(id));
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error ?? new Error("Could not apply local recovery retention."));
          tx.onabort = () => reject(tx.error ?? new Error("Local recovery retention was cancelled."));
        });
      }
    } finally {
      db.close();
    }
  }

  async list(scope: string): Promise<Omit<LocalCheckpoint, "payload">[]> {
    const db = await openDatabase();
    try {
      const rows = await requestResult<LocalCheckpoint[]>(db.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).index("scope").getAll(scope));
      return rows.map(row => ({
        id: row.id, scope: row.scope, createdAt: row.createdAt,
        workspaceUpdatedAt: row.workspaceUpdatedAt, recordCount: row.recordCount,
      })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } finally {
      db.close();
    }
  }

  async read(id: string): Promise<LocalCheckpoint | null> {
    const db = await openDatabase();
    try {
      return await requestResult<LocalCheckpoint | undefined>(db.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).get(id)) ?? null;
    } finally {
      db.close();
    }
  }
}

export const localBackupProvider = new IndexedDbBackupProvider();
const statuses = new Map<string, BackupStatus>();
const listeners = new Set<(scope: string, status: BackupStatus) => void>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();

function statusFor(scope: string): BackupStatus {
  return statuses.get(scope) ?? { state: "idle", lastSuccessAt: null, checkpointCount: 0, message: "No local recovery point yet." };
}
function publish(scope: string, status: BackupStatus) {
  statuses.set(scope, status);
  listeners.forEach(listener => listener(scope, status));
}

export function getLocalBackupStatus(scope: string): BackupStatus { return statusFor(scope); }
export function subscribeLocalBackupStatus(listener: (scope: string, status: BackupStatus) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export async function listLocalCheckpoints(scope: string) { return localBackupProvider.list(scope); }
export async function readLocalCheckpoint(id: string) { return localBackupProvider.read(id); }

async function saveCheckpoint(payload: string, scope: string): Promise<void> {
  publish(scope, { ...statusFor(scope), state: "saving", message: "Saving a recovery point on this device…" });
  try {
    const parsed = JSON.parse(payload) as { updatedAt?: string; data?: Record<string, unknown> };
    if (!parsed || typeof parsed.updatedAt !== "string" || !parsed.data || typeof parsed.data !== "object") {
      throw new Error("The saved workspace could not be packaged as a recovery point.");
    }
    const recordCount = Object.values(parsed.data).reduce((total: number, value: unknown): number => {
      if (Array.isArray(value)) return total + value.length;
      return total + (value !== null && typeof value === "object" ? 1 : 0);
    }, 0);
    const createdAt = new Date().toISOString();
    const checkpoint: LocalCheckpoint = {
      id: `${scope}:${createdAt}:${Math.random().toString(36).slice(2, 8)}`,
      scope, createdAt, workspaceUpdatedAt: parsed.updatedAt, recordCount, payload,
    };
    await localBackupProvider.save(checkpoint);
    const rows = await localBackupProvider.list(scope);
    publish(scope, { state: "saved", lastSuccessAt: createdAt, checkpointCount: rows.length, message: "Recovery point saved on this device." });
  } catch (error) {
    publish(scope, { ...statusFor(scope), state: "error", message: error instanceof Error ? error.message : "Local recovery point could not be saved." });
  }
}

/** Debounced local checkpoint. This never calls a network or cloud service. */
export function scheduleLocalCheckpoint(payload: string, scope: string): void {
  const prior = timers.get(scope);
  if (prior) clearTimeout(prior);
  publish(scope, { ...statusFor(scope), state: "queued", message: "Changes saved. Local recovery point queued…" });
  timers.set(scope, setTimeout(() => {
    timers.delete(scope);
    void saveCheckpoint(payload, scope);
  }, DEBOUNCE_MS));
}

export async function createLocalCheckpointNow(payload: string, scope: string): Promise<void> {
  const prior = timers.get(scope);
  if (prior) clearTimeout(prior);
  timers.delete(scope);
  await saveCheckpoint(payload, scope);
}
