export type ImportJournalStatus =
  | "prepared"
  | "submitted"
  | "unknown"
  | "committed"
  | "not_committed"
  | "needs_manual_recovery";

export type ImportJournalRecord = Readonly<{
  schemaVersion: 1;
  scopeKey: string;
  ownerId: string;
  workspaceId: string;
  importId: string;
  idempotencyKey: string;
  requestSha256: string;
  sourceSha256: string;
  checkpointId: string;
  checkpointSha256: string;
  mapperVersion: string;
  preImportRevision: number;
  expectedCollectionCounts: Readonly<Record<string, number>>;
  status: ImportJournalStatus;
  createdAt: string;
  updatedAt: string;
  reason?: string;
}>;

export interface ImportJournalStore {
  get(scopeKey: string): Promise<ImportJournalRecord | null>;
  put(record: ImportJournalRecord): Promise<void>;
}

const HEX_256 = /^[a-f0-9]{64}$/;
const SAFE_ID = /^[A-Za-z0-9._:-]{1,200}$/;

function assertValid(record: ImportJournalRecord): void {
  if (record.schemaVersion !== 1 || !SAFE_ID.test(record.ownerId) ||
      !SAFE_ID.test(record.workspaceId) || !SAFE_ID.test(record.importId) ||
      !SAFE_ID.test(record.checkpointId) || !SAFE_ID.test(record.idempotencyKey)) {
    throw new Error("Import journal identity is invalid.");
  }
  if (record.scopeKey !== importJournalScope(record.ownerId, record.workspaceId, record.importId) ||
      !HEX_256.test(record.requestSha256) || !HEX_256.test(record.sourceSha256) ||
      !HEX_256.test(record.checkpointSha256) || !record.mapperVersion ||
      !Number.isSafeInteger(record.preImportRevision) || record.preImportRevision < 1) {
    throw new Error("Import journal fingerprint or revision is invalid.");
  }
  for (const [name, count] of Object.entries(record.expectedCollectionCounts)) {
    if (!SAFE_ID.test(name) || !Number.isSafeInteger(count) || count < 0) {
      throw new Error("Import journal collection manifest is invalid.");
    }
  }
  if (!Number.isFinite(Date.parse(record.createdAt)) || !Number.isFinite(Date.parse(record.updatedAt))) {
    throw new Error("Import journal timestamps are invalid.");
  }
}

export function importJournalScope(ownerId: string, workspaceId: string, importId: string): string {
  return [ownerId, workspaceId, importId].join(":");
}

export function createPreparedImportJournal(input: Omit<ImportJournalRecord,
  "schemaVersion" | "scopeKey" | "status" | "createdAt" | "updatedAt">, now = new Date().toISOString()): ImportJournalRecord {
  const record: ImportJournalRecord = {
    ...input,
    schemaVersion: 1,
    scopeKey: importJournalScope(input.ownerId, input.workspaceId, input.importId),
    status: "prepared",
    createdAt: now,
    updatedAt: now
  };
  assertValid(record);
  return record;
}

function nextStatus(current: ImportJournalStatus, next: ImportJournalStatus): boolean {
  if (current === "prepared") return next === "submitted" || next === "needs_manual_recovery";
  if (current === "submitted") return next === "unknown" || next === "committed" ||
    next === "not_committed" || next === "needs_manual_recovery";
  if (current === "unknown") return next === "committed" || next === "not_committed" ||
    next === "needs_manual_recovery";
  return false;
}

/**
 * Persists a monotonic, device-local import recovery journal. It stores only
 * fingerprints and counts, never financial record payloads. Records cannot
 * be deleted through this API and ambiguous states cannot be reset.
 */
export class PersistentImportJournal {
  constructor(private readonly store: ImportJournalStore, private readonly now = () => new Date().toISOString()) {}

  async prepare(record: ImportJournalRecord): Promise<ImportJournalRecord> {
    assertValid(record);
    if (record.status !== "prepared") throw new Error("A new journal must begin in prepared state.");
    const existing = await this.store.get(record.scopeKey);
    if (existing) {
      assertValid(existing);
      if (existing.requestSha256 !== record.requestSha256 ||
          existing.idempotencyKey !== record.idempotencyKey) {
        throw new Error("An import journal already exists with different request identity.");
      }
      return existing;
    }
    await this.store.put(record);
    return record;
  }

  async get(ownerId: string, workspaceId: string, importId: string): Promise<ImportJournalRecord | null> {
    const record = await this.store.get(importJournalScope(ownerId, workspaceId, importId));
    if (record) assertValid(record);
    return record;
  }

  async markSubmitted(record: ImportJournalRecord): Promise<ImportJournalRecord> {
    return this.transition(record, "submitted");
  }

  async markUnknown(record: ImportJournalRecord): Promise<ImportJournalRecord> {
    return this.transition(record, "unknown", "The server outcome is ambiguous; do not retry or resume editing.");
  }

  async markCommitted(record: ImportJournalRecord, evidence: {
    idempotencyLookup: "committed";
    candidateReadBackMatches: boolean;
    fullReconciliationPassed: boolean;
    auditEventPresent: boolean;
  }): Promise<ImportJournalRecord> {
    if (evidence.idempotencyLookup !== "committed" || !evidence.candidateReadBackMatches ||
        !evidence.fullReconciliationPassed || !evidence.auditEventPresent) {
      throw new Error("Commit requires a committed idempotency result and complete verified read-back.");
    }
    return this.transition(record, "committed");
  }

  async markNotCommitted(record: ImportJournalRecord, evidence: {
    terminalServerRejection: boolean;
    preImportReadBackMatches: boolean;
    candidateReadBackMatches: boolean;
  }): Promise<ImportJournalRecord> {
    if (!evidence.terminalServerRejection || !evidence.preImportReadBackMatches ||
        evidence.candidateReadBackMatches) {
      throw new Error("Not-committed requires terminal rejection and unchanged pre-import state.");
    }
    return this.transition(record, "not_committed",
      "The server terminally rejected this request and the pre-import snapshot is unchanged.");
  }

  async requireManualRecovery(record: ImportJournalRecord, reason: string): Promise<ImportJournalRecord> {
    if (!reason.trim()) throw new Error("A recovery reason is required.");
    return this.transition(record, "needs_manual_recovery", reason.slice(0, 500));
  }

  private async transition(record: ImportJournalRecord, status: ImportJournalStatus, reason?: string) {
    assertValid(record);
    const stored = await this.store.get(record.scopeKey);
    if (!stored) throw new Error("The durable import journal is missing.");
    assertValid(stored);
    if (stored.requestSha256 !== record.requestSha256 || stored.idempotencyKey !== record.idempotencyKey ||
        stored.ownerId !== record.ownerId || stored.workspaceId !== record.workspaceId) {
      throw new Error("Import journal identity changed; recovery is blocked.");
    }
    if (stored.status === status) return stored;
    if (!nextStatus(stored.status, status)) throw new Error(`Illegal import journal transition: ${stored.status} -> ${status}.`);
    const updated: ImportJournalRecord = {
      ...stored, status, updatedAt: this.now(), ...(reason ? { reason } : {})
    };
    assertValid(updated);
    await this.store.put(updated);
    return updated;
  }
}

const DB_NAME = "mymoney-import-recovery";
const STORE_NAME = "journals";

/** IndexedDB-backed persistence survives refresh and browser restarts on this device. */
export class IndexedDbImportJournalStore implements ImportJournalStore {
  private database?: Promise<IDBDatabase>;

  constructor(private readonly factory: IDBFactory = indexedDB) {}

  private open(): Promise<IDBDatabase> {
    if (!this.database) {
      this.database = new Promise((resolve, reject) => {
        const request = this.factory.open(DB_NAME, 1);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: "scopeKey" });
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error("Could not open import recovery storage."));
        request.onblocked = () => reject(new Error("Import recovery storage upgrade is blocked by another tab."));
      });
    }
    return this.database;
  }

  async get(scopeKey: string): Promise<ImportJournalRecord | null> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const request = db.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).get(scopeKey);
      request.onsuccess = () => resolve((request.result as ImportJournalRecord | undefined) ?? null);
      request.onerror = () => reject(request.error ?? new Error("Could not read import recovery journal."));
    });
  }

  async put(record: ImportJournalRecord): Promise<void> {
    const db = await this.open();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Could not persist import recovery journal."));
      tx.onabort = () => reject(tx.error ?? new Error("Import recovery journal write was aborted."));
    });
  }
}
