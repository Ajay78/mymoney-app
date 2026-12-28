import { describe, expect, it } from "vitest";
import { sha256ImportRequest } from "./legacy-import-recovery";
import { createPreparedImportJournal, PersistentImportJournal, type ImportJournalRecord, type ImportJournalStore } from "./legacy-import-journal";
import { executeLegacyImportOnce, type ImportRemoteSnapshot, type LegacyImportRuntime } from "./legacy-import-orchestrator";
import { getWorkspaceWriteLock } from "../auth/workspace-write-gate";
import { isWorkspaceSyncFrozenForExclusiveOperation } from "../auth/workspace-sync-runtime";
import { createLegacyImportExclusiveControls } from "./legacy-import-exclusive-controls";

class MemoryStore implements ImportJournalStore {
  rows = new Map<string, ImportJournalRecord>();
  async get(key: string) { return this.rows.get(key) ?? null; }
  async put(record: ImportJournalRecord, expectedStatus: ImportJournalRecord["status"] | null) {
    const existing = this.rows.get(record.scopeKey);
    if (expectedStatus === null ? Boolean(existing) : existing?.status !== expectedStatus) return false;
    this.rows.set(record.scopeKey, record);
    return true;
  }
}
const body = JSON.stringify({ workspaceRevision: 3, changes: [{ collection: "accounts", id: "synthetic", operation: "upsert" }] });
async function setup(status: "committed" | "rejected" | "not_found_now" | "in_progress" | "unavailable" = "committed") {
  const store = new MemoryStore();
  const journal = new PersistentImportJournal(store, () => "2026-12-27T10:02:00.000Z");
  const record = createPreparedImportJournal({
    ownerId: "owner-test", workspaceId: "workspace-test", importId: "import-test",
    idempotencyKey: "idempotency-test", requestSha256: await sha256ImportRequest(body),
    sourceSha256: "b".repeat(64), checkpointId: "checkpoint-test", checkpointSha256: "c".repeat(64),
    mapperVersion: "test-v1", preImportRevision: 3, preImportRevisions: { accounts: 2 }, expectedCollectionCounts: { accounts: 1 }
  }, "2026-12-27T10:00:00.000Z");
  const before: ImportRemoteSnapshot = { workspaceId: "workspace-test", revision: 3, value: { imported: false } };
  const after: ImportRemoteSnapshot = { workspaceId: "workspace-test", revision: status === "rejected" ? 3 : 4, value: status === "rejected" ? { imported: false } : { imported: true } };
  let reads = 0;
  let snapshotChecks = 0;
  const calls = { submitted: 0, resumed: 0, blocked: 0 };
  const runtime: LegacyImportRuntime = {
    freezeWorkspace: async () => undefined,
    resumeWorkspace: async () => { calls.resumed += 1; },
    keepWorkspaceBlocked: async () => { calls.blocked += 1; },
    verifyPreImportCheckpoint: async () => true,
    readWorkspace: async () => { reads += 1; return reads === 1 ? before : after; },
    submitAtomicMutation: async () => { calls.submitted += 1; },
    lookupIdempotency: async () => ({ status, requestSha256: record.requestSha256 }),
    reconcile: async () => ({ matches: true, auditEventPresent: true }),
    matchesPreImportSnapshot: async () => { snapshotChecks += 1; return snapshotChecks === 1 || status === "rejected"; },
    containsCandidateSnapshot: async () => false
  };
  return { journal, record, runtime, calls, after };
}

describe("one-shot legacy import coordinator", () => {
  it("commits only after idempotency lookup and complete reconciliation", async () => {
    const x = await setup("committed");
    const result = await executeLegacyImportOnce({
      journal: x.journal, record: x.record, exactRequestBody: body, changeCount: 1,
      candidate: { synthetic: true }, runtime: x.runtime
    });
    expect(result.status).toBe("committed");
    expect(result.journal.status).toBe("committed");
    expect(x.calls).toEqual({ submitted: 1, resumed: 1, blocked: 0 });
  });

  it("keeps workspace blocked after an ambiguous submission and never retries", async () => {
    const x = await setup("committed");
    x.runtime.submitAtomicMutation = async () => { x.calls.submitted += 1; throw new Error("network lost"); };
    const result = await executeLegacyImportOnce({
      journal: x.journal, record: x.record, exactRequestBody: body, changeCount: 1,
      candidate: { synthetic: true }, runtime: x.runtime
    });
    expect(result.status).toBe("blocked");
    expect(result.journal.status).toBe("unknown");
    expect(x.calls.submitted).toBe(1);
    expect(x.calls.resumed).toBe(0);
    expect(x.calls.blocked).toBe(1);
  });

  it("does not treat a missing idempotency row and unchanged snapshot as not committed", async () => {
    const x = await setup("not_found_now");
    x.runtime.matchesPreImportSnapshot = async () => true;
    const result = await executeLegacyImportOnce({
      journal: x.journal, record: x.record, exactRequestBody: body, changeCount: 1,
      candidate: {}, runtime: x.runtime
    });
    expect(result.status).toBe("blocked");
    expect(result.journal.status).toBe("unknown");
    expect(x.calls.resumed).toBe(0);
  });

  it("resumes only after terminal rejection and unchanged pre-import read-back", async () => {
    const x = await setup("rejected");
    const result = await executeLegacyImportOnce({
      journal: x.journal, record: x.record, exactRequestBody: body, changeCount: 1,
      candidate: {}, runtime: x.runtime
    });
    expect(result.status).toBe("not_committed");
    expect(result.journal.status).toBe("not_committed");
    expect(x.calls.resumed).toBe(1);
  });

  it("blocks if a terminal rejection conflicts with the remote snapshot", async () => {
    const x = await setup("rejected");
    x.runtime.matchesPreImportSnapshot = async () => false;
    const result = await executeLegacyImportOnce({
      journal: x.journal, record: x.record, exactRequestBody: body, changeCount: 1,
      candidate: {}, runtime: x.runtime
    });
    expect(result.status).toBe("blocked");
    expect(result.journal.status).toBe("needs_manual_recovery");
    expect(x.calls.resumed).toBe(0);
  });

  it("rejects oversized or over-count candidates before submission", async () => {
    const x = await setup();
    const result = await executeLegacyImportOnce({
      journal: x.journal, record: x.record, exactRequestBody: body, changeCount: 101,
      candidate: {}, runtime: x.runtime
    });
    expect(result.status).toBe("blocked");
    expect(x.calls.submitted).toBe(0);
  });


  it("recovers a committed interrupted import after refresh without submitting again", async () => {
    const x = await setup("committed");
    const prepared = await x.journal.prepare(x.record);
    await x.journal.markUnknown(await x.journal.markSubmitted(prepared));
    x.runtime.readWorkspace = async () => x.after;
    const result = await executeLegacyImportOnce({
      journal: x.journal, record: x.record, exactRequestBody: body, changeCount: 1,
      candidate: { synthetic: true }, runtime: x.runtime
    });
    expect(result.status).toBe("committed");
    expect(result.journal.status).toBe("committed");
    expect(x.calls.submitted).toBe(0);
    expect(x.calls.resumed).toBe(1);
  });

  it("recovers a terminally rejected interrupted import only with unchanged snapshot", async () => {
    const x = await setup("rejected");
    const prepared = await x.journal.prepare(x.record);
    await x.journal.markUnknown(await x.journal.markSubmitted(prepared));
    x.runtime.readWorkspace = async () => x.after;
    const result = await executeLegacyImportOnce({
      journal: x.journal, record: x.record, exactRequestBody: body, changeCount: 1,
      candidate: {}, runtime: x.runtime
    });
    expect(result.status).toBe("not_committed");
    expect(result.journal.status).toBe("not_committed");
    expect(x.calls.submitted).toBe(0);
  });

  it("keeps an interrupted import unknown when the idempotency lookup is missing", async () => {
    const x = await setup("not_found_now");
    const prepared = await x.journal.prepare(x.record);
    await x.journal.markUnknown(await x.journal.markSubmitted(prepared));
    x.runtime.readWorkspace = async () => x.after;
    const result = await executeLegacyImportOnce({
      journal: x.journal, record: x.record, exactRequestBody: body, changeCount: 1,
      candidate: {}, runtime: x.runtime
    });
    expect(result.status).toBe("blocked");
    expect(result.journal.status).toBe("unknown");
    expect(x.calls.submitted).toBe(0);
    expect(x.calls.resumed).toBe(0);
  });

  it("refuses to submit again when a durable journal already records a prior attempt", async () => {
    const x = await setup();
    const existing = await x.journal.prepare(x.record);
    await x.journal.markSubmitted(existing);
    const result = await executeLegacyImportOnce({
      journal: x.journal, record: x.record, exactRequestBody: body, changeCount: 1,
      candidate: {}, runtime: x.runtime
    });
    expect(result.status).toBe("blocked");
    expect(result.journal.status).toBe("unknown");
    expect(x.calls.submitted).toBe(0);
    expect(x.calls.resumed).toBe(0);
  });
  it("keeps both app barriers held when the one-shot coordinator cannot prove the outcome", async () => {
    const x = await setup("not_found_now");
    const controls = createLegacyImportExclusiveControls("Synthetic coordinator recovery");
    x.runtime.freezeWorkspace = controls.freezeWorkspace;
    x.runtime.resumeWorkspace = controls.resumeWorkspace;
    x.runtime.keepWorkspaceBlocked = controls.keepWorkspaceBlocked;
    try {
      const result = await executeLegacyImportOnce({
        journal: x.journal, record: x.record, exactRequestBody: body, changeCount: 1,
        candidate: { synthetic: true }, runtime: x.runtime
      });
      expect(result.status).toBe("blocked");
      expect(result.journal.status).toBe("unknown");
      expect(getWorkspaceWriteLock()?.reason).toBe("Synthetic coordinator recovery");
      expect(isWorkspaceSyncFrozenForExclusiveOperation()).toBe(true);
      expect(x.calls.submitted).toBe(1);
      expect(x.calls.resumed).toBe(0);
    } finally {
      await controls.resumeWorkspace();
    }
    expect(getWorkspaceWriteLock()).toBeNull();
    expect(isWorkspaceSyncFrozenForExclusiveOperation()).toBe(false);
  });

});
