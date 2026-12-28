import { afterEach, describe, expect, it, vi } from "vitest";

describe("isolated FM-01E staging test workspace", () => {
  afterEach(() => {
    vi.resetModules();
    localStorage.clear();
    window.history.replaceState({}, "", "/");
  });

  it("uses a separate test storage key and never overwrites normal staging data", async () => {
    const normalKey = "mymoney-next:fm01e:workspace:v1";
    const testKey = "mymoney-next:fm01e:test-workspace:v2";
    localStorage.setItem(normalKey, "preserve-normal-workspace");
    window.history.replaceState({}, "", "/?testData=1");
    vi.resetModules();
    const store = await import("./store");
    expect(store.isTestWorkspaceEnabled()).toBe(true);
    expect(store.WORKSPACE_STORAGE_KEY).toBe(testKey);
    // The isolated workspace is seeded on first load; users no longer need a manual Load click.
    expect(store.getWorkspaceSnapshot().accounts).toHaveLength(6);
    expect(store.getWorkspaceSnapshot().lendingLoans).toHaveLength(6);
    expect(store.getWorkspaceSnapshot().lendingLoans.some((loan) => loan.borrower === "Ajay Ingole")).toBe(true);
    expect(localStorage.getItem(normalKey)).toBe("preserve-normal-workspace");
    expect(localStorage.getItem(testKey)).not.toBeNull();
    store.setSharedTransactions([]);
    store.resetTestWorkspaceSnapshot();
    expect(store.getWorkspaceSnapshot().transactions.length).toBeGreaterThanOrEqual(8);
    expect(localStorage.getItem(normalKey)).toBe("preserve-normal-workspace");
  });

  it("does not enable test storage without the explicit query flag", async () => {
    window.history.replaceState({}, "", "/");
    vi.resetModules();
    const store = await import("./store");
    expect(store.isTestWorkspaceEnabled()).toBe(false);
    expect(store.WORKSPACE_STORAGE_KEY).toBe("mymoney-next:fm01e:workspace:v1");
    expect(() => store.loadTestWorkspaceSnapshot()).toThrow(/only in the explicitly enabled staging test workspace/);
  });
});
