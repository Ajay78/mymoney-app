import { afterEach, describe, expect, it, vi } from "vitest";

describe("FM-01E isolated workspace persistence and audit", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    vi.resetModules();
  });

  it("seeds synthetic fixtures only on first run and restores committed records after module reload", async () => {
    vi.resetModules();
    localStorage.clear();
    const first = await import("./store");
    expect(first.getSharedAccounts()).toHaveLength(2);
    const created = { ...first.getSharedAccounts()[0], id: "acc-persist-test", name: "Persistence test account" };
    first.setSharedAccounts([...first.getSharedAccounts(), created]);
    const envelope = JSON.parse(localStorage.getItem(first.WORKSPACE_STORAGE_KEY) ?? "null");
    expect(envelope.schemaVersion).toBe(1);
    expect(envelope.data.auditLog.at(-1)).toMatchObject({ action: "create", entityType: "account", entityId: created.id, label: created.name, before: null });
    vi.resetModules();
    const reloaded = await import("./store");
    expect(reloaded.getSharedAccounts().find((account) => account.id === created.id)?.name).toBe(created.name);
    expect(reloaded.getWorkspaceSnapshot().auditLog).toHaveLength(1);
  });

  it("keeps intentionally empty collections empty after reload", async () => {
    vi.resetModules();
    localStorage.clear();
    const first = await import("./store");
    first.setSharedTransactions([]);
    vi.resetModules();
    const reloaded = await import("./store");
    expect(reloaded.getSharedTransactions()).toEqual([]);
  });

  it("preserves malformed stored data and blocks writes instead of silently reseeding", async () => {
    vi.resetModules();
    localStorage.setItem("mymoney-next:fm01e:workspace:v1", "{broken");
    const store = await import("./store");
    expect(store.getStorageError()).toMatch(/Saved staging data/);
    expect(localStorage.getItem(store.WORKSPACE_STORAGE_KEY)).toBe("{broken");
    expect(() => store.setSharedAccounts([])).toThrow(/Saved staging data/);
    expect(localStorage.getItem(store.WORKSPACE_STORAGE_KEY)).toBe("{broken");
  });

  it("does not publish a record or audit event when the storage write fails", async () => {
    vi.resetModules();
    localStorage.clear();
    const store = await import("./store");
    const before = store.getWorkspaceSnapshot();
    const writeFailure = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Quota exceeded", "QuotaExceededError"); });
    const next = [...store.getSharedTransactions(), { ...store.getSharedTransactions()[0], id: "tx-write-failure" }];
    expect(() => store.setSharedTransactions(next)).toThrow(/Could not save staging data/);
    expect(store.getWorkspaceSnapshot()).toEqual(before);
    expect(writeFailure).toHaveBeenCalled();
  });

  it("retains only the newest 250 audit events", async () => {
    vi.resetModules();
    localStorage.clear();
    const store = await import("./store");
    let accounts = store.getSharedAccounts();
    for (let index = 0; index < 255; index += 1) {
      const account = { ...accounts[0], id: `audit-${index}`, name: `Audit account ${index}` };
      accounts = [...accounts, account];
      store.setSharedAccounts(accounts);
    }
    expect(store.getWorkspaceSnapshot().auditLog).toHaveLength(250);
    expect(store.getWorkspaceSnapshot().auditLog[0].label).toBe("Audit account 5");
    expect(store.getWorkspaceSnapshot().auditLog.at(-1)?.label).toBe("Audit account 254");
  });
});
