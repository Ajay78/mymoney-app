import { describe, expect, it } from "vitest";
import { acquireWorkspaceWriteLock, getWorkspaceWriteLock } from "../auth/workspace-write-gate";
import {
  isWorkspaceSyncFrozenForExclusiveOperation,
  keepWorkspaceSyncBlockedForExclusiveOperation,
  resumeWorkspaceSyncAfterExclusiveOperation
} from "../auth/workspace-sync-runtime";
import { createLegacyImportExclusiveControls } from "./legacy-import-exclusive-controls";
import {
  createPreparedImportJournal, PersistentImportJournal,
  type ImportJournalRecord, type ImportJournalStore
} from "./legacy-import-journal";
import { executeLegacyImportOnce, type ImportRemoteSnapshot, type LegacyImportRuntime } from "./legacy-import-orchestrator";
import { sha256ImportRequest } from "./legacy-import-recovery";
import { StartupImportRecoveryGate } from "./legacy-import-startup-recovery";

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

async function runReloadScenario(outcome: "committed" | "not_found_now") {
  const body = JSON.stringify({
    expectedWorkspaceRevision: 10,
    changes: [{ collection: "accounts", recordId: "synthetic-account", operation: "upsert", payload: { balance: 12345 } }],
    idempotencyKey: "synthetic-recovery-key"
  });
  const store = new MemoryJournalStore();
  const journal = new PersistentImportJournal(store, () => "2026-12-28T03:00:00.000Z");
  const record = createPreparedImportJournal({
    ownerId: "synthetic-owner", workspaceId: "synthetic-workspace", importId: "synthetic-import",
    idempotencyKey: "synthetic-recovery-key", requestSha256: await sha256ImportRequest(body),
    sourceSha256: "b".repeat(64), checkpointId: "synthetic-checkpoint",
    checkpointSha256: "c".repeat(64), mapperVersion: "synthetic-mapper-v1",
    preImportRevision: 10, preImportRevisions: { accounts: 4 },
    expectedCollectionCounts: { accounts: 1 }
  }, "2026-12-28T02:59:00.000Z");

  let serverRevision = 10;
  let serverValue: { snapshot: "before" | "candidate" } = { snapshot: "before" };
  let idempotencyStatus: "committed" | "not_found_now" = "not_found_now";
  const calls = { submitted: 0, reconciled: 0 };
  const candidate = { synthetic: "candidate" };
  const startupReleaseRef: { current: (() => void) | null } = { current: null };
  let firstControls: ReturnType<typeof createLegacyImportExclusiveControls> | null = null;
  let recoveryControls: ReturnType<typeof createLegacyImportExclusiveControls> | null = null;
  let firstReleased = false;
  let recoveryReleased = false;

  const runtimeFor = (controls: ReturnType<typeof createLegacyImportExclusiveControls>): LegacyImportRuntime => ({
    freezeWorkspace: controls.freezeWorkspace,
    resumeWorkspace: controls.resumeWorkspace,
    keepWorkspaceBlocked: controls.keepWorkspaceBlocked,
    verifyPreImportCheckpoint: async () => true,
    readWorkspace: async (): Promise<ImportRemoteSnapshot> => ({
      workspaceId: "synthetic-workspace", revision: serverRevision, value: structuredClone(serverValue)
    }),
    submitAtomicMutation: async () => {
      calls.submitted += 1;
      if (outcome === "committed") {
        serverRevision = 11;
        serverValue = { snapshot: "candidate" };
        idempotencyStatus = "committed";
      }
      // Simulate the browser losing the response after the server accepted (or did not accept) the request.
      throw new Error("synthetic response lost");
    },
    lookupIdempotency: async () => ({
      status: idempotencyStatus,
      ...(idempotencyStatus === "committed" ? { requestSha256: record.requestSha256 } : {})
    }),
    reconcile: async ({ remote }) => {
      calls.reconciled += 1;
      return {
        matches: (remote.value as { snapshot: string }).snapshot === "candidate",
        auditEventPresent: true
      };
    },
    matchesPreImportSnapshot: async remote =>
      remote.revision === 10 && (remote.value as { snapshot: string }).snapshot === "before",
    containsCandidateSnapshot: async remote =>
      (remote.value as { snapshot: string }).snapshot === "candidate"
  });

  try {
    const initialControls = createLegacyImportExclusiveControls("Synthetic first import attempt");
    firstControls = initialControls;
    const first = await executeLegacyImportOnce({
      journal, record, exactRequestBody: body, changeCount: 1, candidate,
      runtime: runtimeFor(initialControls)
    });
    expect(first.status).toBe("blocked");
    expect(first.journal.status).toBe("unknown");
    expect(calls.submitted).toBe(1);
    expect(getWorkspaceWriteLock()).not.toBeNull();
    expect(isWorkspaceSyncFrozenForExclusiveOperation()).toBe(true);

    // Simulate the old browser context ending. Its in-memory locks disappear;
    // the durable IndexedDB journal remains available to the new context.
    await firstControls.resumeWorkspace();
    firstReleased = true;
    expect(getWorkspaceWriteLock()).toBeNull();
    expect(isWorkspaceSyncFrozenForExclusiveOperation()).toBe(false);

    const startupGate = new StartupImportRecoveryGate(() => journal.listUnresolved(), {
      acquireWriteLock: reason => {
        const release = acquireWorkspaceWriteLock(reason);
        startupReleaseRef.current = release;
        return release;
      },
      getWriteLock: getWorkspaceWriteLock,
      keepSyncBlocked: keepWorkspaceSyncBlockedForExclusiveOperation,
      resumeSync: resumeWorkspaceSyncAfterExclusiveOperation
    });
    const startup = await startupGate.inspect();
    expect(startup.status).toBe("blocked");
    expect(getWorkspaceWriteLock()?.reason).toContain("unresolved recovery journal");
    expect(isWorkspaceSyncFrozenForExclusiveOperation()).toBe(true);

    const postReloadControls = createLegacyImportExclusiveControls("Synthetic post-reload recovery", {
      acquireWriteLock: reason => getWorkspaceWriteLock()
        ? () => undefined
        : acquireWorkspaceWriteLock(reason)
    });
    recoveryControls = postReloadControls;
    const recovered = await executeLegacyImportOnce({
      journal, record, exactRequestBody: body, changeCount: 1, candidate,
      runtime: runtimeFor(postReloadControls)
    });

    if (outcome === "committed") {
      expect(recovered.status).toBe("committed");
      expect(recovered.journal.status).toBe("committed");
      expect(calls.reconciled).toBe(1);
      const clean = await startupGate.inspect();
      expect(clean).toEqual({ status: "clear" });
      recoveryReleased = true;
      expect(getWorkspaceWriteLock()).toBeNull();
      expect(isWorkspaceSyncFrozenForExclusiveOperation()).toBe(false);
    } else {
      expect(recovered.status).toBe("blocked");
      expect(recovered.journal.status).toBe("unknown");
      expect(calls.reconciled).toBe(0);
      expect(getWorkspaceWriteLock()).not.toBeNull();
      expect(isWorkspaceSyncFrozenForExclusiveOperation()).toBe(true);
    }
    expect(calls.submitted).toBe(1);
    return { journal, calls, outcome };
  } finally {
    if (!firstReleased && firstControls) {
      try { await firstControls.resumeWorkspace(); } catch { /* cleanup only */ }
    }
    if (!recoveryReleased && recoveryControls) {
      try { await recoveryControls.resumeWorkspace(); } catch { /* cleanup only */ }
    }
    if (startupReleaseRef.current) startupReleaseRef.current();
  }
}

describe("synthetic legacy import restart/recovery end-to-end", () => {
  it("recovers a server commit after a lost response and never submits a second time", async () => {
    const result = await runReloadScenario("committed");
    expect((await result.journal.listUnresolved())).toEqual([]);
    expect(result.calls.submitted).toBe(1);
    expect(result.outcome).toBe("committed");
  });

  it("keeps an inconclusive not-found result blocked after reload without resubmitting", async () => {
    const result = await runReloadScenario("not_found_now");
    expect((await result.journal.listUnresolved()).map(item => item.status)).toEqual(["unknown"]);
    expect(result.calls.submitted).toBe(1);
    expect(result.outcome).toBe("not_found_now");
  });
});
