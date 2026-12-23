import { describe, expect, it } from "vitest";
import { accountBalance, createTransaction, sampleAccounts, sampleTransactions, totalAccountBalances } from "./ledger";

describe("FM-01E ledger invariants", () => {
  it("keeps Cash Wallet as a distinct account", () => {
    const cash = sampleAccounts.find((account) => account.type === "Cash");
    expect(cash).toBeDefined();
    expect(accountBalance(cash!, sampleTransactions)).toBe(8650);
  });
  it("applies income once and expenses once to their selected account", () => {
    const bank = sampleAccounts[0];
    expect(accountBalance(bank, sampleTransactions)).toBe(234500);
  });
  it("moves a transfer between accounts without changing combined balances", () => {
    const transfer = createTransaction({ kind: "Transfer", amount: 2500, date: "2026-12-10", title: "Move to wallet", category: "Transfer", accountId: "acc-bank-1", toAccountId: "acc-cash-1" }, sampleAccounts);
    const before = totalAccountBalances(sampleAccounts, sampleTransactions);
    const after = totalAccountBalances(sampleAccounts, [...sampleTransactions, transfer]);
    expect(accountBalance(sampleAccounts[0], [...sampleTransactions, transfer])).toBe(232000);
    expect(accountBalance(sampleAccounts[1], [...sampleTransactions, transfer])).toBe(11150);
    expect(after).toBe(before);
  });
  it("rejects transactions dated before an account opens", () => {
    expect(() => createTransaction({ kind: "Expense", amount: 100, date: "2025-12-31", title: "Before opening", category: "", accountId: "acc-bank-1" }, sampleAccounts)).toThrow(/before the source account opening date/);
  });
  it("rejects zero amounts and same-account transfers", () => {
    expect(() => createTransaction({ kind: "Expense", amount: 0, date: "2026-12-10", title: "Invalid", category: "", accountId: "acc-bank-1" }, sampleAccounts)).toThrow(/greater than zero/);
    expect(() => createTransaction({ kind: "Transfer", amount: 100, date: "2026-12-10", title: "Invalid", category: "", accountId: "acc-bank-1", toAccountId: "acc-bank-1" }, sampleAccounts)).toThrow(/different destination/);
  });
});
