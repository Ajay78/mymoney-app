import { afterEach, describe, expect, it } from "vitest";
import { totalAccountBalances } from "./ledger";
import { getWorkspaceSnapshot, resetTransactionWorkspaceStore, setSharedPlanningRecords, setSharedTransactions } from "./store";
import type { GoalActivityEntry } from "../domain/goal-ledger";

describe("Goals v2 activity persistence and transaction links", () => {
  afterEach(() => resetTransactionWorkspaceStore());

  it("derives saved balance from the opening balance and dated activity entries", () => {
    resetTransactionWorkspaceStore();
    const goal = { id: "g1", name: "Travel", target: 1000, saved: 200, ledgerOpeningBalance: 200, ledgerStartDate: "2026-12-01", monthlyContribution: 0 };
    const rows: GoalActivityEntry[] = [
      { id: "e1", goalId: "g1", kind: "contribution", amount: 100, date: "2026-12-10", source: "manual" },
      { id: "e2", goalId: "g1", kind: "withdrawal", amount: 25, date: "2026-12-12", source: "manual" },
    ];
    setSharedPlanningRecords({ goals: [goal], goalEntries: rows as never }, "test goal ledger");
    expect(getWorkspaceSnapshot().goals[0].saved).toBe(275);
    expect(getWorkspaceSnapshot().goalEntries).toHaveLength(2);
    expect(getWorkspaceSnapshot().auditLog.some(event => event.entityType === "goal-entry")).toBe(true);
  });

  it("links an existing transaction once, synchronizes its amount/date, and blocks deletion until unlink", () => {
    resetTransactionWorkspaceStore();
    const transaction = { id: "goal-link-tx", kind: "Income", amount: 50, date: "2026-12-10", title: "Savings transfer", category: "Savings", accountId: "acc-bank-1" };
    setSharedTransactions([...getWorkspaceSnapshot().transactions, transaction]);
    const goal = { id: "g1", name: "Travel", target: 1000, saved: 100, ledgerOpeningBalance: 100, ledgerStartDate: "2026-12-01", monthlyContribution: 0 };
    const linked: GoalActivityEntry = { id: "e1", goalId: "g1", kind: "contribution", amount: 50, date: "2026-12-10", source: "transaction", transactionId: transaction.id };
    const beforeBalance = totalAccountBalances(getWorkspaceSnapshot().accounts, getWorkspaceSnapshot().transactions);
    const beforeCount = getWorkspaceSnapshot().transactions.length;
    setSharedPlanningRecords({ goals: [goal], goalEntries: [linked] as never }, "link existing transaction");
    expect(getWorkspaceSnapshot().transactions).toHaveLength(beforeCount);
    expect(totalAccountBalances(getWorkspaceSnapshot().accounts, getWorkspaceSnapshot().transactions)).toBe(beforeBalance);
    expect(getWorkspaceSnapshot().goals[0].saved).toBe(150);

    setSharedTransactions(getWorkspaceSnapshot().transactions.map(item => item.id === transaction.id ? { ...item, amount: 75, date: "2026-12-11" } : item));
    expect(getWorkspaceSnapshot().goalEntries[0]).toMatchObject({ amount: 75, date: "2026-12-11" });
    expect(getWorkspaceSnapshot().goals[0].saved).toBe(175);
    expect(() => setSharedTransactions(getWorkspaceSnapshot().transactions.filter(item => item.id !== transaction.id))).toThrow(/Unlink or remove/);

    setSharedPlanningRecords({ goalEntries: [{ ...getWorkspaceSnapshot().goalEntries[0], source: "manual", transactionId: undefined }] }, "unlink goal transaction");
    expect(() => setSharedTransactions(getWorkspaceSnapshot().transactions.filter(item => item.id !== transaction.id))).not.toThrow();
    expect(getWorkspaceSnapshot().goals[0].saved).toBe(175);
  });

  it("removes goal activity when a goal is deleted without deleting Activity transactions", () => {
    resetTransactionWorkspaceStore();
    const goal = { id: "g1", name: "Travel", target: 1000, saved: 100, ledgerOpeningBalance: 100, ledgerStartDate: "2026-12-01", monthlyContribution: 0 };
    const row: GoalActivityEntry = { id: "e1", goalId: "g1", kind: "contribution", amount: 10, date: "2026-12-10", source: "manual" };
    setSharedPlanningRecords({ goals: [goal], goalEntries: [row] as never });
    const count = getWorkspaceSnapshot().transactions.length;
    setSharedPlanningRecords({ goals: [] });
    expect(getWorkspaceSnapshot().goalEntries).toHaveLength(0);
    expect(getWorkspaceSnapshot().transactions).toHaveLength(count);
  });
});
