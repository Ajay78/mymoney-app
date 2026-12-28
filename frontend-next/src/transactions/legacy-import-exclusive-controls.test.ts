import { describe, expect, it } from "vitest";
import { getWorkspaceWriteLock } from "../auth/workspace-write-gate";
import { isWorkspaceSyncFrozenForExclusiveOperation } from "../auth/workspace-sync-runtime";
import { createLegacyImportExclusiveControls } from "./legacy-import-exclusive-controls";

describe("legacy import exclusive-operation controls", () => {
  it("acquires the shared write lock before freezing sync and releases only after explicit terminal resume", async () => {
    const events: string[] = [];
    let writeLocked = false;
    let syncFrozen = false;
    const controls = createLegacyImportExclusiveControls("Synthetic import", {
      acquireWriteLock: reason => {
        events.push("write-lock");
        expect(reason).toBe("Synthetic import");
        writeLocked = true;
        return () => { events.push("write-unlock"); writeLocked = false; };
      },
      freezeSync: async () => {
        events.push("sync-freeze");
        expect(writeLocked).toBe(true);
        syncFrozen = true;
      },
      resumeSync: async () => { events.push("sync-resume"); syncFrozen = false; },
      keepSyncBlocked: async () => { events.push("sync-block"); syncFrozen = true; }
    });

    await controls.freezeWorkspace();
    expect(events).toEqual(["write-lock", "sync-freeze"]);
    expect(writeLocked).toBe(true);
    expect(syncFrozen).toBe(true);

    await controls.resumeWorkspace();
    expect(events).toEqual(["write-lock", "sync-freeze", "sync-resume", "write-unlock"]);
    expect(writeLocked).toBe(false);
    expect(syncFrozen).toBe(false);
  });

  it("retains the write lock and blocks sync when freezing fails", async () => {
    let writeLocked = false;
    let syncBlocked = false;
    const controls = createLegacyImportExclusiveControls("Synthetic import", {
      acquireWriteLock: () => { writeLocked = true; return () => { writeLocked = false; }; },
      freezeSync: async () => { throw new Error("sync drain unavailable"); },
      keepSyncBlocked: async () => { syncBlocked = true; }
    });
    await expect(controls.freezeWorkspace()).rejects.toThrow("sync drain unavailable");
    expect(writeLocked).toBe(true);
    expect(syncBlocked).toBe(true);
  });

  it("keeps both real app barriers held after an inconclusive operation until explicit recovery release", async () => {
    const controls = createLegacyImportExclusiveControls("Synthetic restart recovery");
    try {
      await controls.freezeWorkspace();
      await controls.keepWorkspaceBlocked("Synthetic outcome is ambiguous");
      expect(getWorkspaceWriteLock()?.reason).toBe("Synthetic restart recovery");
      expect(isWorkspaceSyncFrozenForExclusiveOperation()).toBe(true);
    } finally {
      await controls.resumeWorkspace();
    }
    expect(getWorkspaceWriteLock()).toBeNull();
    expect(isWorkspaceSyncFrozenForExclusiveOperation()).toBe(false);
  });

  it("requires a non-empty operation reason", () => {
    expect(() => createLegacyImportExclusiveControls(" ")).toThrow(/reason is required/);
  });
});
