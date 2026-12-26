import { describe, expect, it } from "vitest";
import { accountBalance, createTransaction, sampleAccounts, sampleTransactions, updateTransaction } from "./ledger";

describe("split expense category allocations", () => {
  const splitExpense = {
    kind: "Expense",
    amount: 5000,
    date: "2026-12-10",
    title: "Supermarket bill",
    category: "Groceries",
    accountId: "acc-bank-1",
    paymentMode: "Account" as const,
    allocations: [
      { category: "Groceries", amount: 3000 },
      { category: "Household", amount: 1200 },
      { category: "Personal care", amount: 800 },
    ],
  };

  it("accepts allocations that add up exactly to the single payment", () => {
    const transaction = createTransaction(splitExpense, sampleAccounts, sampleTransactions, true);
    expect(transaction.allocations).toEqual(splitExpense.allocations);
    expect(transaction.category).toBe("Groceries");
    expect(transaction.amount).toBe(5000);
    expect(accountBalance(sampleAccounts[0], [...sampleTransactions, transaction])).toBe(229500);
  });

  it("accepts ordinary two-decimal rupee values despite binary floating-point representation", () => {
    const transaction = createTransaction({
      ...splitExpense,
      amount: 1,
      allocations: [{ category: "Groceries", amount: 0.29 }, { category: "Food", amount: 0.71 }],
    }, sampleAccounts, sampleTransactions, true);
    expect(transaction.amount).toBe(1);
  });

  it("rejects allocations that do not match the payment total", () => {
    expect(() => createTransaction({
      ...splitExpense,
      allocations: [...splitExpense.allocations.slice(0, 2), { category: "Personal care", amount: 700 }],
    }, sampleAccounts, sampleTransactions, true)).toThrow(/add up exactly/);
  });

  it("requires at least two positive, categorised allocations", () => {
    expect(() => createTransaction({ ...splitExpense, allocations: [{ category: "Groceries", amount: 5000 }] }, sampleAccounts, sampleTransactions, true)).toThrow(/at least two/);
    expect(() => createTransaction({ ...splitExpense, allocations: [{ category: "Groceries", amount: 0 }, { category: "Household", amount: 5000 }] }, sampleAccounts, sampleTransactions, true)).toThrow(/positive amount/);
  });

  it("rejects split totals with fractions smaller than one paisa", () => {
    expect(() => createTransaction({ ...splitExpense, amount: 5000.001 }, sampleAccounts, sampleTransactions, true)).toThrow(/at most two decimal places/);
  });

  it("does not allow split allocations on non-expense transactions", () => {
    expect(() => createTransaction({ ...splitExpense, kind: "Income" }, sampleAccounts, sampleTransactions, true)).toThrow(/expenses only/);
  });

  it("preserves allocations and transaction identity when an expense is edited", () => {
    const original = createTransaction(splitExpense, sampleAccounts, sampleTransactions, true);
    const updated = updateTransaction(original.id, { ...splitExpense, amount: 5000, allocations: [
      { category: "Groceries", amount: 2500 },
      { category: "Household", amount: 1500 },
      { category: "Personal care", amount: 1000 },
    ] }, sampleAccounts, [...sampleTransactions, original], true);
    expect(updated.find((item) => item.id === original.id)).toMatchObject({
      id: original.id,
      amount: 5000,
      allocations: [
        { category: "Groceries", amount: 2500 },
        { category: "Household", amount: 1500 },
        { category: "Personal care", amount: 1000 },
      ],
    });
  });

  it("leaves ordinary single-category expenses unchanged", () => {
    const transaction = createTransaction({
      kind: "Expense", amount: 500, date: "2026-12-11", title: "Tea", category: "Food",
      accountId: "acc-bank-1", paymentMode: "Account",
    }, sampleAccounts, sampleTransactions, true);
    expect(transaction.allocations).toBeUndefined();
    expect(transaction.category).toBe("Food");
  });


  it("rejects duplicate allocation categories regardless of letter case or whitespace", () => {
    expect(() => createTransaction({
      ...splitExpense,
      allocations: [
        { category: "Groceries", amount: 3000 },
        { category: " groceries ", amount: 2000 },
      ],
    }, sampleAccounts, sampleTransactions, true)).toThrow(/Use each category only once/);
  });
});
