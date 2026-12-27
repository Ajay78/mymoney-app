import { describe, expect, it } from "vitest";
import { createFullTestSnapshot } from "../transactions/test-fixtures";
import { mergeWorkspaceSnapshots } from "./workspace-sync-runtime";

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
