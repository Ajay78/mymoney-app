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

  it("links an unlinked Cash transaction with an explicit treatment and an audit decision", async () => {
    vi.resetModules();
    localStorage.clear();
    const store = await import("./store");
    const transaction = { id: "legacy-cash-expense", kind: "Expense", amount: 250, date: "2026-12-01", title: "Old cash purchase", category: "Other Expenses", accountId: null, paymentMode: "Cash" };
    store.setSharedTransactions([...store.getSharedTransactions(), transaction]);
    const wallet = store.getWorkspaceSnapshot().accounts.find((item) => item.type === "Cash")!;
    store.reviewHistoricalCashEntry({ key: "transaction:legacy-cash-expense", decision: "link", walletId: wallet.id, balanceTreatment: "include" });
    expect(store.getSharedTransactions().find((item) => item.id === transaction.id)).toMatchObject({ accountId: wallet.id, cashBalanceTreatment: "include" });
    expect(store.getWorkspaceSnapshot().cashLegacyReviews).toMatchObject([{ id: "transaction:legacy-cash-expense", key: "transaction:legacy-cash-expense", status: "linked", walletId: wallet.id, balanceTreatment: "include" }]);
    expect(store.getWorkspaceSnapshot().auditLog.map((event) => event.entityType)).toEqual(["transaction", "transaction", "cash-legacy-review"]);
  });

  it("updates a Cash repayment and its linked interest transaction atomically", async () => {
    vi.resetModules();
    localStorage.clear();
    const store = await import("./store");
    const wallet = store.getWorkspaceSnapshot().accounts.find((item) => item.type === "Cash")!;
    const loan = { id: "legacy-cash-loan", borrower: "Synthetic borrower", principal: 1000, date: "2026-11-01", paymentMode: "Account", accountId: "acc-bank-1", balanceAffecting: true, repayments: [{ id: "legacy-cash-repay", principal: 200, interest: 20, date: "2026-12-01", paymentMode: "Cash", accountId: null, balanceAffecting: true }] };
    const linkedInterest = { id: "legacy-cash-interest", kind: "Income", amount: 20, date: "2026-12-01", title: "Interest", category: "Interest Received", accountId: null, paymentMode: "Cash", lendingLoanId: loan.id, lendingRepaymentId: "legacy-cash-repay" };
    store.setSharedLendingRecords({ lendingLoans: [loan] });
    store.setSharedTransactions([...store.getSharedTransactions(), linkedInterest]);
    store.reviewHistoricalCashEntry({ key: "repayment:legacy-cash-loan:legacy-cash-repay", decision: "link", walletId: wallet.id, balanceTreatment: "exclude" });
    const savedLoan = store.getWorkspaceSnapshot().lendingLoans[0];
    expect((savedLoan.repayments as Record<string, unknown>[])[0]).toMatchObject({ accountId: wallet.id, cashBalanceTreatment: "exclude" });
    expect(store.getSharedTransactions().find((item) => item.id === linkedInterest.id)).toMatchObject({ accountId: wallet.id, cashBalanceTreatment: "exclude" });
    expect(store.getWorkspaceSnapshot().auditLog.map((event) => event.entityType)).toEqual(["lending-loan", "transaction", "transaction", "lending-loan", "cash-legacy-review"]);
  });

  it("records intentionally unlinked decisions without changing the source transaction", async () => {
    vi.resetModules();
    localStorage.clear();
    const store = await import("./store");
    const transaction = { id: "legacy-left-alone", kind: "Income", amount: 100, date: "2026-12-01", title: "Legacy cash income", category: "Other Income", accountId: null, paymentMode: "Cash" };
    store.setSharedTransactions([...store.getSharedTransactions(), transaction]);
    store.reviewHistoricalCashEntry({ key: "transaction:legacy-left-alone", decision: "left_unlinked" });
    expect(store.getSharedTransactions().find((item) => item.id === transaction.id)).toMatchObject({ accountId: null, paymentMode: "Cash" });
    expect(store.getWorkspaceSnapshot().cashLegacyReviews.at(-1)).toMatchObject({ status: "left_unlinked" });
  });

  it("rolls back repayment, linked interest, review and audit changes when storage fails", async () => {
    vi.resetModules();
    localStorage.clear();
    const store = await import("./store");
    const wallet = store.getWorkspaceSnapshot().accounts.find((item) => item.type === "Cash")!;
    const loan = { id: "atomic-loan", borrower: "Synthetic borrower", principal: 1000, date: "2026-11-01", paymentMode: "Account", accountId: "acc-bank-1", balanceAffecting: true, repayments: [{ id: "atomic-repay", principal: 200, interest: 20, date: "2026-12-01", paymentMode: "Cash", accountId: null, balanceAffecting: true }] };
    const linkedInterest = { id: "atomic-interest", kind: "Income", amount: 20, date: "2026-12-01", title: "Interest", category: "Interest Received", accountId: null, paymentMode: "Cash", lendingLoanId: loan.id, lendingRepaymentId: "atomic-repay" };
    store.setSharedLendingRecords({ lendingLoans: [loan] });
    store.setSharedTransactions([...store.getSharedTransactions(), linkedInterest]);
    const before = store.getWorkspaceSnapshot();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Quota exceeded", "QuotaExceededError"); });
    expect(() => store.reviewHistoricalCashEntry({ key: "repayment:atomic-loan:atomic-repay", decision: "link", walletId: wallet.id, balanceTreatment: "include" })).toThrow(/Could not save staging data/);
    expect(store.getWorkspaceSnapshot()).toEqual(before);
  });

  it("persists Data Health and duplicate review decisions while preserving older workspace envelopes", async () => {
    vi.resetModules();
    localStorage.clear();
    const store = await import("./store");
    const finding = { key: "finding-key", status: "expected" as const, group: "Transactions", title: "Invalid transaction amount", detail: "Synthetic finding", target: { type: "transaction", id: "tx-1" }, reviewedAt: "2026-12-25T00:00:00.000Z" };
    store.setSharedDataHealthReviews([finding]);
    store.setSharedDuplicateReviews([{ id: "dup-key", pairKey: "dup-key", status: "intentional", reviewedAt: "2026-12-25T00:01:00.000Z" }]);
    vi.resetModules();
    const restored = await import("./store");
    expect(restored.getWorkspaceSnapshot().dataHealthReviews).toEqual([finding]);
    expect(restored.getWorkspaceSnapshot().duplicateReviews).toHaveLength(1);

    const envelope = JSON.parse(localStorage.getItem(restored.WORKSPACE_STORAGE_KEY) ?? "null");
    delete envelope.data.dataHealthReviews;
    delete envelope.data.duplicateReviews;
    localStorage.setItem(restored.WORKSPACE_STORAGE_KEY, JSON.stringify(envelope));
    vi.resetModules();
    const legacy = await import("./store");
    expect(legacy.getStorageError()).toBe("");
    expect(legacy.getWorkspaceSnapshot().dataHealthReviews).toEqual([]);
    expect(legacy.getWorkspaceSnapshot().duplicateReviews).toEqual([]);
  });
  it("adds FM-01F collections without invalidating older schema-version-1 workspaces", async () => {
    vi.resetModules();
    localStorage.clear();
    const first = await import("./store");
    const envelope = JSON.parse(localStorage.getItem(first.WORKSPACE_STORAGE_KEY) ?? "null");
    delete envelope.data.budgets;
    delete envelope.data.goals;
    delete envelope.data.recurringTemplates;
    delete envelope.data.recurringOccurrences;
    delete envelope.data.paymentCommitments;
    localStorage.setItem(first.WORKSPACE_STORAGE_KEY, JSON.stringify(envelope));
    vi.resetModules();
    const legacy = await import("./store");
    expect(legacy.getStorageError()).toBe("");
    expect(legacy.getWorkspaceSnapshot()).toMatchObject({ budgets: [], goals: [], recurringTemplates: [], recurringOccurrences: [], paymentCommitments: [] });
    expect(JSON.parse(localStorage.getItem(legacy.WORKSPACE_STORAGE_KEY) ?? "null")).toEqual(envelope);
  });

  it("persists and audits canonical planning records without changing account or transaction balances", async () => {
    vi.resetModules();
    localStorage.clear();
    const store = await import("./store");
    const beforeTransactions = store.getSharedTransactions();
    store.setSharedPlanningRecords({
      budgets: [{ id: "budget-a", month: "2026-12", category: "__overall__", amount: 30000 }],
      goals: [{ id: "goal-a", name: "Emergency fund", target: 100000, saved: 20000 }],
      recurringTemplates: [{ id: "rec-a", name: "Internet", amount: 900, accountId: "acc-bank-1" }],
      recurringOccurrences: [{ id: "occ-a", templateId: "rec-a", dueDate: "2026-12-20", status: "upcoming" }],
      paymentCommitments: [{ id: "pay-a", name: "Insurance", amount: 5000, accountId: "acc-bank-1", status: "pending" }],
    });
    expect(store.getSharedTransactions()).toEqual(beforeTransactions);
    expect(store.getWorkspaceSnapshot().auditLog.map((event) => event.entityType)).toEqual(["budget", "goal", "recurring-template", "recurring-occurrence", "payment-commitment"]);
    vi.resetModules();
    const restored = await import("./store");
    expect(restored.getWorkspaceSnapshot().budgets).toEqual([{ id: "budget-a", month: "2026-12", category: "__overall__", amount: 30000 }]);
    expect(restored.getWorkspaceSnapshot().paymentCommitments[0].status).toBe("pending");
  });

  it("rejects malformed FM-01F collections rather than silently replacing them", async () => {
    vi.resetModules();
    localStorage.clear();
    const first = await import("./store");
    const envelope = JSON.parse(localStorage.getItem(first.WORKSPACE_STORAGE_KEY) ?? "null");
    envelope.data.recurringTemplates = "not-an-array";
    localStorage.setItem(first.WORKSPACE_STORAGE_KEY, JSON.stringify(envelope));
    vi.resetModules();
    const invalid = await import("./store");
    expect(invalid.getStorageError()).toMatch(/recurringTemplates data is invalid/);
    expect(localStorage.getItem(invalid.WORKSPACE_STORAGE_KEY)).toContain("not-an-array");
  });
  it("audits Lending Pool funding and adjustment edits and reversals with before/after snapshots", async () => {
    vi.resetModules();
    localStorage.clear();
    const store = await import("./store");
    const funding = { id: "pool-fund-audit", amount: 500, date: "2026-12-20", sourceMode: "Account", accountId: "acc-bank-1", balanceAffecting: true };
    store.setSharedLendingRecords({ lendingPoolFunds: [funding] }, "Lending Pool · Add funds");
    const editedFunding = { ...funding, amount: 450, note: "Corrected amount" };
    store.setSharedLendingRecords({ lendingPoolFunds: [editedFunding] }, "Lending Pool · Edit funds");
    store.setSharedLendingRecords({ lendingPoolFunds: [] }, "Lending Pool · Delete funding");
    const adjustment = { id: "pool-adjust-audit", amount: 75, direction: "increase", date: "2026-12-21", note: "Count correction" };
    store.setSharedLendingRecords({ lendingPoolAdjustments: [adjustment] }, "Lending Pool · Add adjustment");
    store.setSharedLendingRecords({ lendingPoolAdjustments: [{ ...adjustment, amount: 50, note: "Revised count" }] }, "Lending Pool · Edit adjustment");
    store.setSharedLendingRecords({ lendingPoolAdjustments: [] }, "Lending Pool · Delete adjustment");
    const events = store.getWorkspaceSnapshot().auditLog.filter(event => event.entityType === "lending-pool-fund" || event.entityType === "lending-pool-adjustment");
    expect(events.map(event => event.action)).toEqual(["create", "update", "delete", "create", "update", "delete"]);
    expect(events[1]).toMatchObject({ before: { amount: 500 }, after: { amount: 450 }, reason: "Lending Pool · Edit funds" });
    expect(events[2]).toMatchObject({ before: { amount: 450 }, after: null, reason: "Lending Pool · Delete funding" });
    expect(events[4]).toMatchObject({ before: { amount: 75 }, after: { amount: 50 }, reason: "Lending Pool · Edit adjustment" });
    expect(events[5]).toMatchObject({ before: { amount: 50 }, after: null, reason: "Lending Pool · Delete adjustment" });
    const reconciliation = { id: "pool-reconcile-audit", date: "2026-12-22", countedBalance: 525, calculatedBalance: 500, difference: 25 };
    store.setSharedLendingRecords({ lendingPoolReconciliations: [reconciliation] }, "Lending Pool · Reconciliation snapshot");
    store.setSharedLendingRecords({ lendingPoolReconciliations: [{ ...reconciliation, countedBalance: 530, difference: 30 }] }, "Lending Pool · Correct reconciliation snapshot");
    const reconciliationEvents = store.getWorkspaceSnapshot().auditLog.filter(event => event.entityType === "lending-pool-reconciliation");
    expect(reconciliationEvents.map(event => event.action)).toEqual(["create", "update"]);
    expect(reconciliationEvents[1]).toMatchObject({ before: { countedBalance: 525 }, after: { countedBalance: 530 } });
  });


  it("persists liabilities and clears reciprocal links atomically when either side is deleted", async () => {
    vi.resetModules();
    localStorage.clear();
    const store = await import("./store");
    const template = { id: "emi-linked-test", name: "Home loan EMI", amount: 1000, kind: "Expense" };
    store.setSharedPlanningRecords({ recurringTemplates: [template] });
    const liability = {
      id: "liability-linked-test", name: "Test home loan", type: "Home loan" as const,
      outstandingPaise: 5000000 as never, annualRateBasisPoints: 1000,
      emiPaise: 50000 as never, remainingMonths: 120,
      monthlyExtraPaise: 0 as never, annualExtraPaise: 0 as never, balanceHistory: [],
      recurringTemplateId: template.id,
    };
    store.setSharedLiabilityRecords([liability]);
    expect(store.getWorkspaceSnapshot().liabilities[0]?.recurringTemplateId).toBe(template.id);
    expect(store.getWorkspaceSnapshot().recurringTemplates[0]?.liabilityId).toBe(liability.id);
    expect(store.getWorkspaceSnapshot().auditLog.at(-1)).toMatchObject({ action: "create", entityType: "liability", entityId: liability.id });

    store.setSharedLiabilityRecords([]);
    expect(store.getWorkspaceSnapshot().liabilities).toHaveLength(0);
    expect(store.getWorkspaceSnapshot().recurringTemplates[0]?.id).toBe(template.id);
    expect(store.getWorkspaceSnapshot().recurringTemplates[0]?.liabilityId).toBeUndefined();
  });

  it("clears a liability reminder link when the recurring template is deleted", async () => {
    vi.resetModules();
    localStorage.clear();
    const store = await import("./store");
    const template = { id: "emi-delete-test", name: "Vehicle EMI", amount: 900, kind: "Expense" };
    store.setSharedPlanningRecords({ recurringTemplates: [template] });
    const liability = {
      id: "liability-delete-test", name: "Vehicle loan", type: "Vehicle loan" as const,
      outstandingPaise: 900000 as never, annualRateBasisPoints: 900,
      emiPaise: 90000 as never, remainingMonths: 10,
      monthlyExtraPaise: 0 as never, annualExtraPaise: 0 as never, balanceHistory: [],
      recurringTemplateId: template.id,
    };
    store.setSharedLiabilityRecords([liability]);
    store.setSharedPlanningRecords({ recurringTemplates: [] });
    expect(store.getWorkspaceSnapshot().liabilities[0]?.id).toBe(liability.id);
    expect(store.getWorkspaceSnapshot().liabilities[0]?.recurringTemplateId).toBeUndefined();
    expect(store.getWorkspaceSnapshot().recurringTemplates).toHaveLength(0);
  });
  it("exports a versioned workspace, previews it without mutation, and restores only after explicit confirmation", async () => {
    vi.resetModules();
    localStorage.clear();
    const store = await import("./store");
    const before = store.getWorkspaceSnapshot();
    const backup = store.serializeWorkspaceBackup();
    const preview = store.previewWorkspaceImport(backup);
    expect(preview.schemaVersion).toBe(1);
    expect(preview.recordCounts.accounts).toBe(before.accounts.length);
    expect(store.getWorkspaceSnapshot()).toEqual(before);
    store.setSharedAccounts([...before.accounts, { ...before.accounts[0], id: "restore-added", name: "Temporary" }]);
    expect(store.getSharedAccounts()).toHaveLength(before.accounts.length + 1);
    const restored = store.restoreWorkspaceBackup(backup);
    expect(restored.totalRecords).toBeGreaterThan(0);
    expect(store.getSharedAccounts()).toEqual(before.accounts);
    expect(store.getWorkspaceSnapshot().auditLog.at(-1)).toMatchObject({
      entityType: "workspace", entityId: "workspace", label: "Workspace restored from local file",
    });
  });

  it("rejects invalid backup files without changing the active workspace", async () => {
    vi.resetModules();
    localStorage.clear();
    const store = await import("./store");
    const before = store.getWorkspaceSnapshot();
    expect(() => store.previewWorkspaceImport("{bad")).toThrow(/not valid JSON/);
    expect(() => store.restoreWorkspaceBackup(JSON.stringify({ schemaVersion: 99 }))).toThrow(/supported My Money Next workspace file/);
    const incomplete = JSON.parse(store.serializeWorkspaceBackup()); delete incomplete.data.investmentHoldings;
    expect(() => store.previewWorkspaceImport(JSON.stringify(incomplete))).toThrow(/invalid investmentHoldings records/);
    expect(store.getWorkspaceSnapshot()).toEqual(before);
  });

  it("allows a validated backup to recover a workspace whose saved browser JSON is malformed", async () => {
    vi.resetModules();
    localStorage.clear();
    const source = await import("./store");
    const backup = source.serializeWorkspaceBackup();
    localStorage.setItem(source.WORKSPACE_STORAGE_KEY, "{broken");
    vi.resetModules();
    const damaged = await import("./store");
    expect(damaged.getStorageError()).toMatch(/malformed JSON/);
    const result = damaged.restoreWorkspaceBackup(backup);
    expect(result.totalRecords).toBeGreaterThan(0);
    expect(damaged.getStorageError()).toBe("");
    expect(damaged.getSharedAccounts()).toHaveLength(2);
    expect(damaged.getWorkspaceSnapshot().auditLog.at(-1)?.entityType).toBe("workspace");
  });

  it("blocks every shared financial write and local restore while an exclusive operation holds the gate", async () => {
    vi.resetModules();
    localStorage.clear();
    const gate = await import("../auth/workspace-write-gate");
    const store = await import("./store");
    const before = store.getWorkspaceSnapshot();
    const backup = store.serializeWorkspaceBackup();
    const release = gate.acquireWorkspaceWriteLock("Synthetic import is in progress");
    try {
      expect(() => store.setSharedTransactions([])).toThrow(/temporarily read-only/);
      expect(() => store.restoreWorkspaceBackup(backup)).toThrow(/temporarily read-only/);
      expect(() => store.hydrateWorkspaceFromRemote(before)).toThrow(/temporarily read-only/);
      expect(() => store.resetTransactionWorkspaceStore()).toThrow(/temporarily read-only/);
      expect(store.getWorkspaceSnapshot()).toEqual(before);
    } finally {
      release();
    }
    store.setSharedTransactions([]);
    expect(store.getSharedTransactions()).toEqual([]);
  });

  it("parses a validated backup snapshot for recovery without mutating the active workspace", async () => {
    vi.resetModules();
    localStorage.clear();
    const store = await import("./store");
    const before = store.getWorkspaceSnapshot();
    const backup = store.serializeWorkspaceBackup();
    const recovered = store.parseWorkspaceBackupSnapshot(backup);
    expect(recovered).toEqual(before);
    recovered.accounts[0].name = "Changed only in recovery preview";
    expect(store.getWorkspaceSnapshot()).toEqual(before);
    expect(() => store.parseWorkspaceBackupSnapshot("{broken")).toThrow(/not valid JSON/);
    expect(store.getWorkspaceSnapshot()).toEqual(before);
  });

});
