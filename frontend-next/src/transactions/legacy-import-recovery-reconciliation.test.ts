import { describe, expect, it } from "vitest";
import type { WorkspaceSnapshotResponse, WorkspaceAuditEvent } from "../auth/workspace-api";
import { toRemoteCollections, toRemoteSettings } from "../auth/workspace-sync";
import type { BackupProvider, LocalCheckpoint } from "../backup/backup-manager";
import {
  createPreparedImportJournal,
  PersistentImportJournal,
  type ImportJournalRecord,
  type ImportJournalStore
} from "./legacy-import-journal";
import { reconcileFencedImportNotCommitted } from "./legacy-import-recovery-reconciliation";
import { createFullTestSnapshot } from "./test-fixtures";

const ownerId = "owner-test";
const workspaceId = "workspace-test";
const createdAt = "2026-12-28T20:02:00.000Z";
const checkpointCreatedAt = "2026-12-28T20:01:00.000Z";

class MemoryJournalStore implements ImportJournalStore {
  private readonly rows = new Map<string, ImportJournalRecord>();
  async get(key: string) {
    const value = this.rows.get(key);
    return value ? structuredClone(value) : null;
  }
  async put(record: ImportJournalRecord, expectedStatus: ImportJournalRecord["status"] | null) {
    const existing = this.rows.get(record.scopeKey);
    if (expectedStatus === null ? Boolean(existing) : existing?.status !== expectedStatus) return false;
    this.rows.set(record.scopeKey, structuredClone(record));
    return true;
  }
  async listAll() { return [...this.rows.values()].map(record => structuredClone(record)); }
}

async function digest(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function setup() {
  const snapshot = createFullTestSnapshot();
  const payload = JSON.stringify({
    schemaVersion: 1,
    createdAt: checkpointCreatedAt,
    updatedAt: checkpointCreatedAt,
    data: snapshot
  });
  const checkpoint: LocalCheckpoint = {
    id: "checkpoint-test",
    scope: "legacy-migration:" + ownerId + ":" + workspaceId,
    createdAt: checkpointCreatedAt,
    workspaceUpdatedAt: checkpointCreatedAt,
    recordCount: 0,
    payload
  };
  const store = new MemoryJournalStore();
  const journal = new PersistentImportJournal(store);
  const prepared = createPreparedImportJournal({
    ownerId, workspaceId, importId: "import-test", idempotencyKey: "idem-test",
    requestSha256: "a".repeat(64), sourceSha256: "b".repeat(64),
    checkpointId: checkpoint.id, checkpointSha256: await digest(payload),
    mapperVersion: "test-mapper-v1", preImportRevision: 1,
    preImportRevisions: {}, expectedCollectionCounts: {}
  }, createdAt);
  const submitted = await journal.markSubmitted(await journal.prepare(prepared));
  const unknown = await journal.markUnknown(submitted);
  const remote: WorkspaceSnapshotResponse = {
    workspaceId, role: "owner", workspaceRevision: 1,
    collections: toRemoteCollections(snapshot), revisions: {},
    settings: toRemoteSettings(snapshot),
    diagnostics: { valid: true, structural: [], financial: [] }
  };
  const dependencies = {
    getCurrentWorkspace: async () => ({ ownerId, workspaceId, role: "owner" as const, workspaceRevision: 1 }),
    getIdempotency: async () => ({
      workspaceId, idempotencyKey: "idem-test", status: "rejected" as const,
      requestSha256: prepared.requestSha256
    }),
    getSnapshot: async () => remote,
    getAudit: async () => ({ workspaceId, events: [] as WorkspaceAuditEvent[] }),
    backup: {
      id: "test", label: "test", save: async () => undefined,
      list: async () => [], read: async () => checkpoint
    } satisfies BackupProvider,
    journalStore: store,
    inspectStartup: async () => ({ status: "clear" as const })
  };
  return { snapshot, remote, checkpoint, store, journal, unknown, prepared, dependencies };
}

describe("fenced import checkpoint reconciliation", () => {
  it("resolves only after the exact checkpoint, full workspace, revisions and audit state match twice", async () => {
    const state = await setup();
    const result = await reconcileFencedImportNotCommitted(state.unknown, state.dependencies);
    expect(result.journal.status).toBe("not_committed");
    expect(result.syncStatus).toBe("clear");
    expect(await state.journal.listUnresolved()).toEqual([]);
  });

  it("keeps the journal unresolved when any remote collection differs from the checkpoint", async () => {
    const state = await setup();
    const altered = structuredClone(state.remote);
    altered.collections.transactions = [];
    const deps = { ...state.dependencies, getSnapshot: async () => altered };
    await expect(reconcileFencedImportNotCommitted(state.unknown, deps)).rejects.toThrow("complete server record collections");
    expect((await state.journal.get(ownerId, workspaceId, "import-test"))?.status).toBe("unknown");
  });

  it("keeps the journal unresolved when the record revision manifest differs", async () => {
    const state = await setup();
    const altered = { ...state.remote, revisions: { "accounts:unexpected": 1 } };
    const deps = { ...state.dependencies, getSnapshot: async () => altered };
    await expect(reconcileFencedImportNotCommitted(state.unknown, deps)).rejects.toThrow("record revisions");
    expect((await state.journal.get(ownerId, workspaceId, "import-test"))?.status).toBe("unknown");
  });

  it("keeps the journal unresolved if any server audit event exists at or after the attempt", async () => {
    const state = await setup();
    const deps = {
      ...state.dependencies,
      getAudit: async () => ({
        workspaceId,
        events: [{
          id: "late-event", timestamp: createdAt, action: "create" as const,
          entityType: "transaction", entityId: "late-record", before: null, after: {}
        }]
      })
    };
    await expect(reconcileFencedImportNotCommitted(state.unknown, deps)).rejects.toThrow("audit event exists");
    expect((await state.journal.get(ownerId, workspaceId, "import-test"))?.status).toBe("unknown");
  });

  it("does not resolve when the exact request fingerprint is not returned with the fence", async () => {
    const state = await setup();
    const deps = {
      ...state.dependencies,
      getIdempotency: async () => ({
        workspaceId, idempotencyKey: "idem-test", status: "rejected" as const
      })
    };
    await expect(reconcileFencedImportNotCommitted(state.unknown, deps)).rejects.toThrow("exact journal key and request fingerprint");
    expect((await state.journal.get(ownerId, workspaceId, "import-test"))?.status).toBe("unknown");
  });
});
