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

  it("captures account create, update and delete snapshots plus cash-adjustment reasons", async () => {
    vi.resetModules();
    localStorage.clear();
    const store = await import("./store");
    const base = store.getSharedAccounts();
    const created = { ...base[0], id: "acc-audit-lifecycle", name: "Audit lifecycle" };
    store.setSharedAccounts([...base, created]);
    const updated = { ...created, name: "Audit lifecycle updated" };
    store.setSharedAccounts([...base, updated]);
    store.setSharedAccounts(base);
    const adjustment = { id: "adj-audit", accountId: "acc-cash-1", date: "2026-12-23", direction: "increase" as const, amount: 50, reason: "Counted extra cash" };
    store.setSharedCashAdjustments([adjustment], adjustment.reason);
    const events = store.getWorkspaceSnapshot().auditLog;
    expect(events.slice(0, 3).map((event) => event.action)).toEqual(["create", "update", "delete"]);
    expect(events[1].before).toMatchObject({ name: "Audit lifecycle" });
    expect(events[1].after).toMatchObject({ name: "Audit lifecycle updated" });
    expect(events[2].before).toMatchObject({ name: "Audit lifecycle updated" });
    expect(events[2].after).toBeNull();
    expect(events[3]).toMatchObject({ entityType: "cash-adjustment", reason: "Counted extra cash" });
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

  it("loads nullable legacy opening dates, unlinked transactions, unknown kinds and extra source fields without rewriting them", async () => {
    vi.resetModules();
    localStorage.clear();
    const initial = await import("./store");
    const envelope = JSON.parse(localStorage.getItem(initial.WORKSPACE_STORAGE_KEY) ?? "null");
    envelope.data.accounts[0].openingDate = null;
    envelope.data.accounts[0].legacyProviderCode = { preserved: true };
    envelope.data.accounts[0].type = "Legacy account type";
    envelope.data.transactions.push({
      id: "legacy-unlinked", kind: "LegacySpecial", amount: 25, date: "2026-01-02",
      title: "Unlinked historical entry", category: "Cash", accountId: null,
      futureLegacyField: { keep: "exactly" },
    });
    envelope.data.transactions.push({
      id: "legacy-absent-link", kind: "LegacySpecial", amount: 12, date: "2026-01-03",
      title: "Absent account link", category: "Cash",
    });
    localStorage.setItem(initial.WORKSPACE_STORAGE_KEY, JSON.stringify(envelope));
    vi.resetModules();
    const restored = await import("./store");
    expect(restored.getStorageError()).toBe("");
    expect(restored.getWorkspaceSnapshot().accounts[0]).toMatchObject({
      openingDate: null, type: "Legacy account type", legacyProviderCode: { preserved: true },
    });
    expect(restored.getSharedTransactions().find((item) => item.id === "legacy-unlinked")).toMatchObject({
      accountId: null, kind: "LegacySpecial", futureLegacyField: { keep: "exactly" },
    });
    const absent = restored.getSharedTransactions().find((item) => item.id === "legacy-absent-link");
    expect(absent).toBeDefined();
    expect(absent).not.toHaveProperty("accountId");
    expect(JSON.parse(localStorage.getItem(restored.WORKSPACE_STORAGE_KEY) ?? "null")).toEqual(envelope);
  });
});
