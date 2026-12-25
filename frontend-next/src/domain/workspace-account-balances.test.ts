import { describe, expect, it } from "vitest";
import { deriveWorkspaceAccountBalances } from "./workspace-account-balances";

const account = {
  id: "bank-1", name: "Salary account", institution: "HDFC", type: "Savings",
  openingBalance: 1000, openingDate: "2026-01-01", purpose: "Salary",
};

describe("FM-01E-02 unified workspace account balance read model", () => {
  it("composes ordinary transactions, Lending principal, linked interest and account-funded Pool movements exactly once", () => {
    const result = deriveWorkspaceAccountBalances({
      accounts: [account],
      transactions: [
        { id: "salary", kind: "Income", amount: 500, date: "2026-01-02", title: "Salary", category: "Salary", accountId: "bank-1" },
        { id: "expense", kind: "Expense", amount: 100, date: "2026-01-03", title: "Bills", category: "Bills", accountId: "bank-1" },
        { id: "interest", kind: "Income", amount: 10, date: "2026-01-10", title: "Loan interest", category: "Interest", accountId: "bank-1", lendingLoanId: "loan-1", lendingRepaymentId: "rep-1" },
      ],
      cashAdjustments: [],
      lendingLoans: [{
        id: "loan-1", borrower: "Borrower", principal: 200, date: "2026-01-04",
        accountId: "bank-1", paymentMode: "Account", balanceAffecting: true,
        repayments: [{ id: "rep-1", principal: 50, interest: 10, interestDue: 0, date: "2026-01-10", accountId: "bank-1", paymentMode: "Account", balanceAffecting: true }],
      }],
      lendingPoolFunds: [{ id: "fund-1", amount: 100, date: "2026-01-05", sourceMode: "Account", accountId: "bank-1", balanceAffecting: true }],
      lendingPoolAdjustments: [],
      asOfDate: "2026-01-31",
    });

    expect(result.balances.get("bank-1")).toBe(1160);
    expect(result.poolBalance).toBe(100);
    expect(result.issues).toEqual([]);
  });

  it("uses date-effective projections and keeps future movements out of an earlier balance", () => {
    const result = deriveWorkspaceAccountBalances({
      accounts: [account],
      transactions: [
        { id: "income", kind: "Income", amount: 500, date: "2026-01-02", title: "Income", category: "Income", accountId: "bank-1" },
        { id: "future", kind: "Expense", amount: 200, date: "2026-02-02", title: "Future expense", category: "Expense", accountId: "bank-1" },
      ],
      cashAdjustments: [], lendingLoans: [], lendingPoolFunds: [], lendingPoolAdjustments: [],
      asOfDate: "2026-01-31",
    });
    expect(result.balances.get("bank-1")).toBe(1500);
  });

  it("keeps source collections unchanged and rejects an invalid as-of date", () => {
    const accounts = [{ ...account }];
    const before = JSON.stringify(accounts);
    expect(() => deriveWorkspaceAccountBalances({
      accounts, transactions: [], cashAdjustments: [], lendingLoans: [],
      lendingPoolFunds: [], lendingPoolAdjustments: [], asOfDate: "2026-02-30",
    })).toThrow("valid YYYY-MM-DD");
    expect(JSON.stringify(accounts)).toBe(before);
  });
  it("preserves issue codes and account references so account screens can surface projection warnings", () => {
    const result = deriveWorkspaceAccountBalances({
      accounts: [account],
      transactions: [
        { id: "bad-amount", kind: "Expense", amount: "not-a-number", date: "2026-01-03", title: "Malformed bill", category: "Bills", accountId: "bank-1" },
      ],
      cashAdjustments: [], lendingLoans: [], lendingPoolFunds: [], lendingPoolAdjustments: [],
      asOfDate: "2026-01-31",
    });

    expect(result.issues).toEqual(expect.arrayContaining([
      expect.objectContaining({
        source: "transaction",
        recordId: "bad-amount",
        field: "amount",
        code: "invalid",
      }),
      expect.objectContaining({
        source: "transaction",
        recordId: "bad-amount",
        accountId: "bank-1",
        code: "invalid-transaction-amount",
      }),
    ]));
    expect(result.balances.get("bank-1")).toBe(1000);
  });

  it("retains nested repayment IDs from Lending adapter issues", () => {
    const result = deriveWorkspaceAccountBalances({
      accounts: [account],
      transactions: [],
      cashAdjustments: [],
      lendingLoans: [{
        id: "loan-1", borrower: "Borrower", principal: 200, date: "2026-01-02",
        accountId: "bank-1", paymentMode: "Account", balanceAffecting: true,
        repayments: [{ id: "rep-malformed", principal: "bad", interest: 0, date: "2026-01-05", accountId: "bank-1", paymentMode: "Account", balanceAffecting: true }],
      }],
      lendingPoolFunds: [], lendingPoolAdjustments: [], asOfDate: "2026-01-31",
    });

    expect(result.issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ source: "lending", recordId: "rep-malformed", field: "principal", code: "invalid" }),
    ]));
  });

  it("matches the legacy accountBalanceBreakdown components across Lending and Pool movements", () => {
    const result = deriveWorkspaceAccountBalances({
      accounts: [account],
      transactions: [
        { id: "salary", kind: "Income", amount: 500, date: "2026-01-02", title: "Salary", category: "Salary", accountId: "bank-1" },
        { id: "expense", kind: "Expense", amount: 100, date: "2026-01-03", title: "Bills", category: "Bills", accountId: "bank-1" },
        { id: "interest", kind: "Income", amount: 10, date: "2026-01-10", title: "Loan interest", category: "Interest", accountId: "bank-1", lendingLoanId: "loan-1", lendingRepaymentId: "rep-1" },
      ],
      cashAdjustments: [],
      lendingLoans: [{
        id: "loan-1", borrower: "Borrower", principal: 200, date: "2026-01-04",
        accountId: "bank-1", paymentMode: "Account", balanceAffecting: true,
        repayments: [{ id: "rep-1", principal: 50, interest: 10, interestDue: 0, date: "2026-01-10", accountId: "bank-1", paymentMode: "Account", balanceAffecting: true }],
      }],
      lendingPoolFunds: [{ id: "fund-1", amount: 100, date: "2026-01-05", sourceMode: "Account", accountId: "bank-1", balanceAffecting: true }],
      lendingPoolAdjustments: [],
      asOfDate: "2026-01-31",
    });

    expect(result.breakdowns.get("bank-1")).toEqual({
      opening: 1000, income: 510, outflows: 100, transferIn: 0, transferOut: 0,
      lentPrincipal: 200, repaidPrincipal: 50, poolFunding: 100,
      cashAdjustments: 0, undated: 0, calculated: 1160,
    });
  });

  it("keeps the breakdown date-specific and excludes future events from each component", () => {
    const result = deriveWorkspaceAccountBalances({
      accounts: [account],
      transactions: [
        { id: "income", kind: "Income", amount: 500, date: "2026-01-02", title: "Income", category: "Income", accountId: "bank-1" },
        { id: "future-expense", kind: "Expense", amount: 200, date: "2026-02-02", title: "Future expense", category: "Expense", accountId: "bank-1" },
      ],
      cashAdjustments: [], lendingLoans: [], lendingPoolFunds: [], lendingPoolAdjustments: [],
      asOfDate: "2026-01-31",
    });
    expect(result.breakdowns.get("bank-1")).toMatchObject({
      opening: 1000, income: 500, outflows: 0, calculated: 1500,
    });
  });

  it("matches legacy undated counting before exclusion filters and respects inactive Cash opening dates", () => {
    const result = deriveWorkspaceAccountBalances({
      accounts: [account],
      transactions: [
        { id: "undated-excluded", kind: "Expense", amount: 20, date: "not-a-date", title: "Legacy", category: "Test", accountId: "bank-1", cashBalanceTreatment: "exclude" },
      ],
      cashAdjustments: [{ id: "undated-adjustment", accountId: "bank-1", amount: 5, date: "bad-date", direction: "increase" }],
      lendingLoans: [{
        id: "undated-loan", borrower: "Borrower", principal: 100, date: "bad-date",
        accountId: "bank-1", paymentMode: "Account", balanceAffecting: true,
        repayments: [{ id: "undated-repayment", principal: 10, interest: 0, date: "bad-date", accountId: "bank-1", paymentMode: "Account", balanceAffecting: true, cashBalanceTreatment: "exclude" }],
      }],
      lendingPoolFunds: [{ id: "undated-fund", amount: 10, date: "bad-date", sourceMode: "Account", accountId: "bank-1", balanceAffecting: true }],
      lendingPoolAdjustments: [], asOfDate: "2026-01-31",
    });
    expect(result.breakdowns.get("bank-1")?.undated).toBe(4);

    const cashResult = deriveWorkspaceAccountBalances({
      accounts: [{ id: "cash-1", name: "Cash", bank: "Cash", type: "Cash", openingBalance: 100, openingDate: "2026-02-01" }],
      transactions: [{ id: "before-open", kind: "Income", amount: 20, date: "bad-date", title: "Old", category: "Test", accountId: "cash-1" }],
      cashAdjustments: [], lendingLoans: [], lendingPoolFunds: [], lendingPoolAdjustments: [],
      asOfDate: "2026-01-31",
    });
    expect(cashResult.breakdowns.get("cash-1")?.undated).toBe(0);
  });

});