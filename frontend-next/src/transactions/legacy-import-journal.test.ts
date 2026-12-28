import { describe, expect, it } from "vitest";
import {
  createPreparedImportJournal,
  PersistentImportJournal,
  type ImportJournalRecord,
  type ImportJournalStore
} from "./legacy-import-journal";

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

const hash = "a".repeat(64);
function fixture() {
  return createPreparedImportJournal({
    ownerId: "owner-test",
    workspaceId: "workspace-test",
    importId: "import-test",
    idempotencyKey: "idem-test",
    requestSha256: hash,
    sourceSha256: "b".repeat(64),
    checkpointId: "checkpoint-test",
    checkpointSha256: "c".repeat(64),
    mapperVersion: "test-mapper-v1",
    preImportRevision: 7,
    preImportRevisions: { accounts: 2, transactions: 5 },
    expectedCollectionCounts: { accounts: 2, transactions: 4 }
  }, "2026-12-27T10:00:00.000Z");
}

describe("persistent legacy import recovery journal", () => {
  it("persists a prepared record and retrieves it by owner/workspace/import scope", async () => {
    const store = new MemoryJournalStore();
    const journal = new PersistentImportJournal(store);
    const prepared = fixture();
    await journal.prepare(prepared);
    expect(await journal.get("owner-test", "workspace-test", "import-test")).toEqual(prepared);
  });

  it("survives an ambiguous result as unknown and refuses blind retry/reset", async () => {
    const store = new MemoryJournalStore();
    const journal = new PersistentImportJournal(store, () => "2026-12-27T10:01:00.000Z");
    const prepared = await journal.prepare(fixture());
    const submitted = await journal.markSubmitted(prepared);
    const unknown = await journal.markUnknown(submitted);
    expect(unknown.status).toBe("unknown");
    await expect(journal.markSubmitted(unknown)).rejects.toThrow("Illegal import journal transition");
    await expect(journal.markNotCommitted(unknown, {
      terminalServerRejection: true,
      preImportReadBackMatches: true,
      candidateReadBackMatches: false
    })).resolves.toMatchObject({ status: "not_committed" });
  });

  it("requires committed lookup, full reconciliation and audit event before completion", async () => {
    const journal = new PersistentImportJournal(new MemoryJournalStore());
    const submitted = await journal.markSubmitted(await journal.prepare(fixture()));
    await expect(journal.markCommitted(submitted, {
      idempotencyLookup: "committed",
      candidateReadBackMatches: true,
      fullReconciliationPassed: false,
      auditEventPresent: true
    })).rejects.toThrow("complete verified read-back");
    const committed = await journal.markCommitted(submitted, {
      idempotencyLookup: "committed",
      candidateReadBackMatches: true,
      fullReconciliationPassed: true,
      auditEventPresent: true
    });
    expect(committed.status).toBe("committed");
  });

  it("blocks a terminal rejection unless the untouched pre-import snapshot is proven", async () => {
    const journal = new PersistentImportJournal(new MemoryJournalStore());
    const submitted = await journal.markSubmitted(await journal.prepare(fixture()));
    const unknown = await journal.markUnknown(submitted);
    await expect(journal.markNotCommitted(unknown, {
      terminalServerRejection: true,
      preImportReadBackMatches: false,
      candidateReadBackMatches: false
    })).rejects.toThrow("unchanged pre-import state");
  });

  it("does not overwrite an existing import identity with a different request", async () => {
    const journal = new PersistentImportJournal(new MemoryJournalStore());
    await journal.prepare(fixture());
    const changed = { ...fixture(), requestSha256: "d".repeat(64) };
    await expect(journal.prepare(changed)).rejects.toThrow("different request identity");
  });

  it("requires manual recovery rather than clearing conflicting evidence", async () => {
    const journal = new PersistentImportJournal(new MemoryJournalStore());
    const submitted = await journal.markSubmitted(await journal.prepare(fixture()));
    const blocked = await journal.requireManualRecovery(submitted, "Candidate and remote snapshots differ.");
    expect(blocked.status).toBe("needs_manual_recovery");
    await expect(journal.markUnknown(blocked)).rejects.toThrow("Illegal import journal transition");
  });
  it("enumerates all non-terminal journals for fail-closed startup recovery", async () => {
    const store = new MemoryJournalStore();
    const journal = new PersistentImportJournal(store, () => "2026-12-27T10:01:00.000Z");
    const prepared = await journal.prepare(fixture());
    expect((await journal.listUnresolved()).map(item => item.status)).toEqual(["prepared"]);
    const submitted = await journal.markSubmitted(prepared);
    const unknown = await journal.markUnknown(submitted);
    expect((await journal.listUnresolved()).map(item => item.status)).toEqual(["unknown"]);
    const notCommitted = await journal.markNotCommitted(unknown, {
      terminalServerRejection: true,
      preImportReadBackMatches: true,
      candidateReadBackMatches: false
    });
    expect(notCommitted.status).toBe("not_committed");
    expect(await journal.listUnresolved()).toEqual([]);
  });

  it("treats pre-import collection revisions as immutable recovery identity", async () => {
    const journal = new PersistentImportJournal(new MemoryJournalStore());
    await journal.prepare(fixture());
    const changed = { ...fixture(), preImportRevisions: { accounts: 99, transactions: 5 } };
    await expect(journal.prepare(changed)).rejects.toThrow("different request identity");
  });

  it("rejects malformed pre-import revision maps", () => {
    expect(() => createPreparedImportJournal({
      ...fixture(),
      preImportRevisions: { accounts: -1 }
    })).toThrow("collection revisions are invalid");
  });

});
