import { describe, expect, it } from "vitest";
import { createPreparedImportJournal } from "./legacy-import-journal";
import { StartupImportRecoveryGate } from "./legacy-import-startup-recovery";

const record = createPreparedImportJournal({
  ownerId: "owner-test", workspaceId: "workspace-test", importId: "import-test",
  idempotencyKey: "idem-test", requestSha256: "a".repeat(64), sourceSha256: "b".repeat(64),
  checkpointId: "checkpoint-test", checkpointSha256: "c".repeat(64),
  mapperVersion: "test-v1", preImportRevision: 4, preImportRevisions: { accounts: 3 }, expectedCollectionCounts: { accounts: 1 }
});

describe("startup import recovery gate", () => {
  it("allows startup only when the durable journal was successfully enumerated and is terminal/empty", async () => {
    const events: string[] = [];
    const gate = new StartupImportRecoveryGate(async () => [], {
      acquireWriteLock: () => { events.push("acquire"); return () => events.push("release"); },
      getWriteLock: () => null,
      keepSyncBlocked: async () => { events.push("block"); },
      resumeSync: async () => { events.push("resume"); }
    });
    await expect(gate.inspect()).resolves.toEqual({ status: "clear" });
    expect(events).toEqual([]);
  });

  it("reacquires both barriers for unresolved journals and releases only after a later clean scan", async () => {
    const events: string[] = [];
    let unresolved = [record];
    const currentLock: { value: { reason: string } | null } = { value: null };
    const gate = new StartupImportRecoveryGate(async () => unresolved, {
      acquireWriteLock: reason => {
        events.push("acquire");
        currentLock.value = { reason };
        return () => { events.push("release"); currentLock.value = null; };
      },
      getWriteLock: () => currentLock.value,
      keepSyncBlocked: async () => { events.push("sync-block"); },
      resumeSync: async () => { events.push("sync-resume"); }
    });

    const blocked = await gate.inspect();
    expect(blocked).toMatchObject({ status: "blocked", unresolvedCount: 1 });
    expect(currentLock.value?.reason).toContain("unresolved recovery journal");
    expect(events).toEqual(["acquire", "sync-block"]);

    unresolved = [];
    await expect(gate.inspect()).resolves.toEqual({ status: "clear" });
    expect(events).toEqual(["acquire", "sync-block", "sync-resume", "release"]);
    expect(currentLock.value).toBeNull();
  });

  it("fails closed when recovery storage cannot be read", async () => {
    const events: string[] = [];
    const gate = new StartupImportRecoveryGate(async () => { throw new Error("IndexedDB unavailable"); }, {
      acquireWriteLock: () => { events.push("acquire"); return () => events.push("release"); },
      getWriteLock: () => null,
      keepSyncBlocked: async () => { events.push("sync-block"); }
    });
    const result = await gate.inspect();
    expect(result.status).toBe("blocked");
    if (result.status === "blocked") {
      expect(result.unresolvedCount).toBeNull();
      expect(result.reason).toMatch(/could not be inspected/);
    }
    expect(events).toEqual(["acquire", "sync-block"]);
  });

  it("retains the write lock if sync cannot safely resume after the journal clears", async () => {
    const events: string[] = [];
    let unresolved = [record];
    const gate = new StartupImportRecoveryGate(async () => unresolved, {
      acquireWriteLock: () => { events.push("acquire"); return () => events.push("release"); },
      getWriteLock: () => null,
      keepSyncBlocked: async () => { events.push("sync-block"); },
      resumeSync: async () => { events.push("sync-resume"); throw new Error("resume failed"); }
    });
    await gate.inspect();
    unresolved = [];
    const result = await gate.inspect();
    expect(result.status).toBe("blocked");
    expect(events).toEqual(["acquire", "sync-block", "sync-resume", "sync-block"]);
    expect(events).not.toContain("release");
  });
});
