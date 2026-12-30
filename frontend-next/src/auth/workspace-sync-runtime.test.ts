import { describe, expect, it, vi } from "vitest";
import { createFullTestSnapshot } from "../transactions/test-fixtures";
import { archiveLocalSnapshot, mergeWorkspaceSnapshots, workspaceDataMatches } from "./workspace-sync-runtime";


describe("first secure sync local-data protection", () => {
  it("does not fail local preservation when the browser localStorage quota is full", () => {
    const snapshot = createFullTestSnapshot();
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
    });

    expect(archiveLocalSnapshot("test-workspace", snapshot)).toBe(false);

    setItem.mockRestore();
  });

  it("writes a safety archive when browser storage is available", () => {
    const snapshot = createFullTestSnapshot();
    const keyPrefix = "mymoney-next:pre-remote-hydration:test-workspace:";
    expect(archiveLocalSnapshot("test-workspace", snapshot)).toBe(true);
    expect(Object.keys(localStorage).some(key => key.startsWith(keyPrefix))).toBe(true);
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(keyPrefix)) localStorage.removeItem(key);
    }
  });

  it("ignores device-only audit history when comparing financial workspace data", () => {
    const local = createFullTestSnapshot();
    const remote = structuredClone(local);
    local.auditLog.push({
      id: "local-audit-only", timestamp: "2026-12-29T00:00:00.000Z",
      action: "create", entityType: "account", entityId: "local-only",
      label: "Local audit entry", before: null, after: { id: "local-only" },
    });
    expect(workspaceDataMatches(local, remote)).toBe(true);
  });

  it("detects a financial record difference so first sync can require an explicit choice", () => {
    const local = createFullTestSnapshot();
    const remote = structuredClone(local);
    local.accounts[0] = { ...local.accounts[0], name: "Device-only account name" };
    expect(workspaceDataMatches(local, remote)).toBe(false);
  });

  it("does not treat collection ordering alone as a financial data difference", () => {
    const local = createFullTestSnapshot();
    const remote = structuredClone(local);
    remote.accounts.reverse();
    expect(workspaceDataMatches(local, remote)).toBe(true);
  });
});

describe("workspace sync exclusive-operation barrier", () => {
  it("pauses outbound sync until the exclusive operation is explicitly resumed", async () => {
    const runtime = await import("./workspace-sync-runtime");
    await runtime.freezeWorkspaceSyncForExclusiveOperation("Synthetic import verification");
    expect(runtime.isWorkspaceSyncFrozenForExclusiveOperation()).toBe(true);
    await runtime.resumeWorkspaceSyncAfterExclusiveOperation();
    expect(runtime.isWorkspaceSyncFrozenForExclusiveOperation()).toBe(false);
  });

  it("keeps sync blocked when an exclusive operation has an ambiguous outcome", async () => {
    const runtime = await import("./workspace-sync-runtime");
    await runtime.keepWorkspaceSyncBlockedForExclusiveOperation("Synthetic recovery is inconclusive");
    expect(runtime.isWorkspaceSyncFrozenForExclusiveOperation()).toBe(true);
    await runtime.resumeWorkspaceSyncAfterExclusiveOperation();
    expect(runtime.isWorkspaceSyncFrozenForExclusiveOperation()).toBe(false);
  });
});

describe("workspace sync three-way reconciliation", () => {
  it("keeps disjoint server and device edits without overwriting either side", () => {
    const base = createFullTestSnapshot();
    const remote = structuredClone(base);
    const local = structuredClone(base);
    remote.accounts[0] = { ...remote.accounts[0], name: "Server account name" };
    local.transactions[0] = { ...local.transactions[0], title: "Device transaction title" };

    const result = mergeWorkspaceSnapshots(base, remote, local);

    expect(result.conflicts).toEqual([]);
    expect(result.snapshot.accounts[0].name).toBe("Server account name");
    expect(result.snapshot.transactions[0].title).toBe("Device transaction title");
  });

  it("automatically combines independent field edits on the same record", () => {
    const base = createFullTestSnapshot();
    const remote = structuredClone(base);
    const local = structuredClone(base);
    remote.accounts[0] = { ...remote.accounts[0], name: "Server account name" };
    local.accounts[0] = { ...local.accounts[0], institution: "Device bank" };

    const result = mergeWorkspaceSnapshots(base, remote, local);

    expect(result.conflicts).toEqual([]);
    expect(result.snapshot.accounts[0].name).toBe("Server account name");
    expect(result.snapshot.accounts[0].institution).toBe("Device bank");
  });

  it("pauses when both sides change the same record differently", () => {
    const base = createFullTestSnapshot();
    const remote = structuredClone(base);
    const local = structuredClone(base);
    remote.accounts[0] = { ...remote.accounts[0], name: "Server account name" };
    local.accounts[0] = { ...local.accounts[0], name: "Device account name" };

    const result = mergeWorkspaceSnapshots(base, remote, local);

    expect(result.conflicts).toContain("accounts:test-acc-hdfc#name");
    expect(result.snapshot.accounts[0].name).toBe("Server account name");
  });

  it("applies an explicit device preference only to conflicting records", () => {
    const base = createFullTestSnapshot();
    const remote = structuredClone(base);
    const local = structuredClone(base);
    remote.accounts[0] = { ...remote.accounts[0], name: "Server account name" };
    local.accounts[0] = { ...local.accounts[0], name: "Device account name" };
    remote.transactions[0] = { ...remote.transactions[0], title: "Server transaction title" };
    local.transactions[1] = { ...local.transactions[1], title: "Device-only transaction title" };

    const result = mergeWorkspaceSnapshots(base, remote, local, true);

    expect(result.conflicts).toContain("accounts:test-acc-hdfc#name");
    expect(result.snapshot.accounts[0].name).toBe("Device account name");
    expect(result.snapshot.transactions[0].title).toBe("Server transaction title");
    expect(result.snapshot.transactions[1].title).toBe("Device-only transaction title");
  });

  it("detects delete-versus-edit conflicts and preserves the selected side", () => {
    const base = createFullTestSnapshot();
    const remoteDeleted = structuredClone(base);
    const localEdited = structuredClone(base);
    const targetId = base.accounts[0].id;
    remoteDeleted.accounts = remoteDeleted.accounts.filter(account => account.id !== targetId);
    localEdited.accounts[0] = { ...localEdited.accounts[0], name: "Device edit after stale read" };

    const serverChoice = mergeWorkspaceSnapshots(base, remoteDeleted, localEdited);
    expect(serverChoice.conflicts).toContain("accounts:" + targetId);
    expect(serverChoice.snapshot.accounts.some(account => account.id === targetId)).toBe(false);

    const deviceChoice = mergeWorkspaceSnapshots(base, remoteDeleted, localEdited, true);
    expect(deviceChoice.conflicts).toContain("accounts:" + targetId);
    expect(deviceChoice.snapshot.accounts.find(account => account.id === targetId)?.name).toBe("Device edit after stale read");
  });

  it("does not report a conflict when both sessions make the same record change", () => {
    const base = createFullTestSnapshot();
    const remote = structuredClone(base);
    const local = structuredClone(base);
    const shared = { ...base.accounts[0], name: "Same intended update" };
    remote.accounts[0] = shared;
    local.accounts[0] = structuredClone(shared);

    const result = mergeWorkspaceSnapshots(base, remote, local);
    expect(result.conflicts).toEqual([]);
    expect(result.snapshot.accounts[0].name).toBe("Same intended update");
  });

  it("detects concurrent edits to the same workspace setting and honours the selected side", () => {
    const base = createFullTestSnapshot();
    const remote = structuredClone(base);
    const local = structuredClone(base);
    remote.brokerCashAccountIds = ["server-account"];
    local.brokerCashAccountIds = ["device-account"];

    const serverChoice = mergeWorkspaceSnapshots(base, remote, local);
    expect(serverChoice.conflicts).toContain("settings:brokerCashAccountIds");
    expect(serverChoice.snapshot.brokerCashAccountIds).toEqual(["server-account"]);

    const deviceChoice = mergeWorkspaceSnapshots(base, remote, local, true);
    expect(deviceChoice.conflicts).toContain("settings:brokerCashAccountIds");
    expect(deviceChoice.snapshot.brokerCashAccountIds).toEqual(["device-account"]);
  });

  it("merges workspace settings with the same conflict rules", () => {
    const base = createFullTestSnapshot();
    const remote = structuredClone(base);
    const local = structuredClone(base);
    remote.brokerCashAccountIds = ["test-acc-invest"];
    local.lendingPoolOpeningBalance = { id: "local-opening", amount: 5000 };

    const result = mergeWorkspaceSnapshots(base, remote, local);

    expect(result.conflicts).toEqual([]);
    expect(result.snapshot.brokerCashAccountIds).toEqual(["test-acc-invest"]);
    expect(result.snapshot.lendingPoolOpeningBalance?.id).toBe("local-opening");
  });
});
