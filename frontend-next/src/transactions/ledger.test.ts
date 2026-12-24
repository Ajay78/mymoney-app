import { describe, expect, it } from "vitest";
import { accountBalance, createTransaction, deleteTransaction, sampleAccounts, sampleTransactions, totalAccountBalances, updateTransaction } from "./ledger";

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
  it("edits an ordinary transaction without changing its identity", () => {
    const original = sampleTransactions[1];
    const updated = updateTransaction(original.id, { kind: "Expense", amount: 17000, date: "2026-12-04", title: "Updated household", category: "Home", accountId: "acc-bank-1", notes: "Monthly supplies" }, sampleAccounts, sampleTransactions);
    expect(updated).toHaveLength(sampleTransactions.length);
    expect(updated.find((transaction) => transaction.id === original.id)).toMatchObject({ id: original.id, amount: 17000, title: "Updated household", notes: "Monthly supplies" });
    expect(accountBalance(sampleAccounts[0], updated)).toBe(233000);
  });
  it("deletes an ordinary transaction and recalculates its account balance", () => {
    const updated = deleteTransaction("tx-2", sampleTransactions);
    expect(updated.some((transaction) => transaction.id === "tx-2")).toBe(false);
    expect(accountBalance(sampleAccounts[0], updated)).toBe(250000);
  });
  it("blocks edits and deletion of linked system-managed transactions", () => {
    const linked = { ...sampleTransactions[1], id: "linked-1", linkedRecordType: "lending" as const };
    const records = [...sampleTransactions, linked];
    const input = { kind: "Expense" as const, amount: 100, date: "2026-12-05", title: "Change", category: "Other", accountId: "acc-bank-1" };
    expect(() => updateTransaction("linked-1", input, sampleAccounts, records)).toThrow(/managed by a linked feature/);
    expect(() => deleteTransaction("linked-1", records)).toThrow(/managed by a linked feature/);
  });
  it("rejects zero amounts and same-account transfers for bank and Cash Wallet", () => {
    expect(() => createTransaction({ kind: "Expense", amount: 0, date: "2026-12-10", title: "Invalid", category: "", accountId: "acc-bank-1" }, sampleAccounts)).toThrow(/greater than zero/);
    expect(() => createTransaction({ kind: "Transfer", amount: 100, date: "2026-12-10", title: "Same bank", category: "", accountId: "acc-bank-1", toAccountId: "acc-bank-1" }, sampleAccounts, sampleTransactions)).toThrow(/different destination account/);
    expect(() => createTransaction({ kind: "Transfer", amount: 9000, date: "2026-12-10", title: "Same Cash Wallet", category: "", accountId: "acc-cash-1", toAccountId: "acc-cash-1" }, sampleAccounts, sampleTransactions)).toThrow(/different destination account/);
  });
  it("rejects a Cash expense that exceeds the available Cash Wallet balance", () => {
    expect(() => createTransaction({ kind: "Expense", amount: 9000, date: "2026-12-10", title: "Too much cash", category: "Groceries", accountId: "acc-cash-1", paymentMode: "Cash" }, sampleAccounts, sampleTransactions))
      .toThrow(/Insufficient balance in Cash Wallet.*Available: ₹8,650.*required: ₹9,000/);
  });
  it("rejects a transfer that would make the source Cash Wallet negative", () => {
    expect(() => createTransaction({ kind: "Transfer", amount: 9000, date: "2026-12-10", title: "Overdraw wallet", category: "", accountId: "acc-cash-1", toAccountId: "acc-bank-1" }, sampleAccounts, sampleTransactions))
      .toThrow(/Insufficient balance in Cash Wallet/);
  });
  it("rejects a Bank to Cash Wallet transfer when the source bank balance is insufficient", () => {
    expect(() => createTransaction({ kind: "Transfer", amount: 300000, date: "2026-12-10", title: "Overdraw bank into wallet", category: "", accountId: "acc-bank-1", toAccountId: "acc-cash-1" }, sampleAccounts, sampleTransactions))
      .toThrow(/Insufficient balance in Primary savings/);
  });
  it("rejects an expense or investment that exceeds a bank account balance", () => {
    expect(() => createTransaction({ kind: "Expense", amount: 300000, date: "2026-12-10", title: "Overdraw bank", category: "Other Expenses", accountId: "acc-bank-1" }, sampleAccounts, sampleTransactions))
      .toThrow(/Insufficient balance in Primary savings/);
    expect(() => createTransaction({ kind: "Investment", amount: 300000, date: "2026-12-10", title: "Overdraw investment", category: "Gold", accountId: "acc-bank-1" }, sampleAccounts, sampleTransactions))
      .toThrow(/Insufficient balance in Primary savings/);
  });
  it("validates an edited outgoing transaction against the balance excluding its old value", () => {
    expect(() => updateTransaction("tx-2", { kind: "Expense", amount: 260000, date: "2026-12-03", title: "Too large after edit", category: "Home", accountId: "acc-bank-1" }, sampleAccounts, sampleTransactions))
      .toThrow(/Insufficient balance in Primary savings/);
  });


  it("allows a negative-balance write only when the caller supplies explicit DEC-050 confirmation", () => {
    const input = { kind: "Expense" as const, amount: 300000, date: "2026-12-10", title: "Confirmed correction", category: "Other", accountId: "acc-bank-1" };
    expect(() => createTransaction(input, sampleAccounts, sampleTransactions)).toThrow(/Insufficient balance/);
    expect(createTransaction(input, sampleAccounts, sampleTransactions, true)).toMatchObject({ title: "Confirmed correction", amount: 300000 });
  });

  it("accepts valid future-dated records while retaining the account opening-date guard", () => {
    const futureIncome = createTransaction({ kind: "Income", amount: 100000, date: "2027-01-05", title: "Future salary", category: "Salary", accountId: "acc-bank-1" }, sampleAccounts);
    const futureExpense = createTransaction({ kind: "Expense", amount: 250000, date: "2027-01-10", title: "Future expense", category: "Home", accountId: "acc-bank-1" }, sampleAccounts, [...sampleTransactions, futureIncome], true);
    expect(futureIncome.date).toBe("2027-01-05");
    expect(futureExpense.date).toBe("2027-01-10");
    expect(() => createTransaction({ kind: "Expense", amount: 100, date: "2025-12-31", title: "Before opening", category: "", accountId: "acc-bank-1" }, sampleAccounts, [], true))
      .toThrow(/before the source account opening date/);
  });


  it("does not invent an opening period or apply dated postings to an account with no opening date", () => {
    const historicalAccount = { ...sampleAccounts[0], id: "legacy-no-opening-date", openingDate: null };
    expect(accountBalance(historicalAccount, [
      { id: "old-income", kind: "Income", amount: 5000, date: "2026-01-01", title: "Old", category: "Other", accountId: historicalAccount.id },
    ])).toBe(historicalAccount.openingBalance);
    expect(() => createTransaction({
      kind: "Expense", amount: 10, date: "2026-12-10", title: "Needs date", category: "Other", accountId: historicalAccount.id,
    }, [historicalAccount])).toThrow(/opening date needs review/);
  });

  it("preserves unknown source fields when an ordinary transaction is edited", () => {
    const original = { ...sampleTransactions[1], legacyMetadata: { source: "legacy", version: 4 }, lendingLoanId: "linked-loan" };
    const records = sampleTransactions.map((item) => item.id === original.id ? original : item);
    const updated = updateTransaction(original.id, {
      kind: "Expense", amount: 17000, date: "2026-12-04", title: "Updated household",
      category: "Home", accountId: "acc-bank-1", notes: "Monthly supplies",
    }, sampleAccounts, records);
    expect(updated.find((item) => item.id === original.id)).toMatchObject({
      legacyMetadata: { source: "legacy", version: 4 }, lendingLoanId: "linked-loan",
    });
  });

  it("does not post an unknown historical transaction kind as income or expense", () => {
    const unknown = { id: "legacy-kind", kind: "LegacySpecial", amount: 900, date: "2026-12-04", title: "Legacy", category: "Other", accountId: "acc-bank-1" };
    expect(accountBalance(sampleAccounts[0], [...sampleTransactions, unknown])).toBe(234500);
    expect(() => createTransaction({
      kind: "LegacySpecial", amount: 10, date: "2026-12-10", title: "Unknown", category: "Other", accountId: "acc-bank-1",
    }, sampleAccounts)).toThrow(/read-only until its behaviour is reviewed/);
  });
});
