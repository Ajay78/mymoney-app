import { describe, expect, it } from "vitest";
import { createFullTestSnapshot } from "../transactions/test-fixtures";
import { mergeWorkspaceSnapshots } from "./workspace-sync-runtime";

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

  it("pauses when both sides change the same record differently", () => {
    const base = createFullTestSnapshot();
    const remote = structuredClone(base);
    const local = structuredClone(base);
    remote.accounts[0] = { ...remote.accounts[0], name: "Server account name" };
    local.accounts[0] = { ...local.accounts[0], name: "Device account name" };

    const result = mergeWorkspaceSnapshots(base, remote, local);

    expect(result.conflicts).toContain("accounts:test-acc-hdfc");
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

    expect(result.conflicts).toContain("accounts:test-acc-hdfc");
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

describe("workspace import preflight diagnostics", () => {
  it("reports the retained safety lock instead of a generic sync message", async () => {
    const runtime = await import("./workspace-sync-runtime");
    await runtime.keepWorkspaceSyncBlockedForExclusiveOperation("A previous import has an unresolved recovery journal (prepared).");
    await expect(runtime.readWorkspaceImportPreflightState()).rejects.toThrow(
      "Workspace sync is paused for safety: A previous import has an unresolved recovery journal (prepared)."
    );
  });
});
