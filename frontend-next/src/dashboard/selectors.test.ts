import { describe, expect, it } from "vitest";
import { assertDateOnly } from "../domain/dates";
import { assertMinorUnits, minorUnitsToRupeeNumber } from "../domain/money";
import { getWorkspaceSnapshot, resetTransactionWorkspaceStore, type WorkspaceSnapshot } from "../transactions/store";
import { selectDashboardExpenseCategories, selectDashboardModel } from "./selectors";

const today = assertDateOnly("2026-12-24");
const cloneWorkspace = (): WorkspaceSnapshot => JSON.parse(JSON.stringify(getWorkspaceSnapshot())) as WorkspaceSnapshot;

describe("selectDashboardModel", () => {
  it("derives balances and flow from canonical staging workspace records", () => {
    resetTransactionWorkspaceStore();
    const model = selectDashboardModel(getWorkspaceSnapshot(), "This month", today);
    expect(minorUnitsToRupeeNumber(model.totals.incomeMinor)).toBe(50000);
    expect(minorUnitsToRupeeNumber(model.totals.expensesMinor)).toBe(15500);
    expect(minorUnitsToRupeeNumber(model.totals.investmentsMinor)).toBe(0);
    expect(minorUnitsToRupeeNumber(model.totals.surplusMinor)).toBe(34500);
    expect(minorUnitsToRupeeNumber(model.bankBalanceMinor)).toBe(234500);
    expect(minorUnitsToRupeeNumber(model.cashBalanceMinor)).toBe(8650);
    expect(minorUnitsToRupeeNumber(model.trackedAccountTotalMinor)).toBe(243150);
    expect(model.poolBalanceMinor).toBeNull();
  });

  it("filters periods by actual effective date and excludes future-dated entries", () => {
    resetTransactionWorkspaceStore();
    const workspace = cloneWorkspace();
    workspace.transactions.push({ id: "future-income", kind: "Income", amount: 90000, date: "2026-12-31", title: "Future income", category: "Salary", accountId: "acc-bank-1" });
    const current = selectDashboardModel(workspace, "This month", today);
    const previous = selectDashboardModel(workspace, "Previous month", today);
    expect(minorUnitsToRupeeNumber(current.totals.incomeMinor)).toBe(50000);
    expect(minorUnitsToRupeeNumber(previous.totals.incomeMinor)).toBe(0);
    expect(current.recentActivity.some((item) => item.id === "future-income")).toBe(false);
  });

  it("allocates split expenses across Dashboard categories without changing overall expense totals", () => {
    resetTransactionWorkspaceStore();
    const workspace = cloneWorkspace();
    workspace.transactions = [{ id: "split-expense", kind: "Expense", amount: 1000, date: "2026-12-10", title: "Mixed purchase", category: "Food",
      allocations: [{ category: "Food", amount: 600 }, { category: "Travel", amount: 400 }] }];
    const model = selectDashboardModel(workspace, "This month", today);
    const categories = selectDashboardExpenseCategories(workspace, "This month", today);
    expect(minorUnitsToRupeeNumber(model.totals.expensesMinor)).toBe(1000);
    expect(categories.map((item) => [item.category, minorUnitsToRupeeNumber(item.amountMinor)])).toEqual([["Food", 600], ["Travel", 400]]);
  });

  it("derives goal progress from the canonical goal ledger without mutating it", () => {
    resetTransactionWorkspaceStore();
    const workspace = cloneWorkspace();
    workspace.goals = [{ id: "goal-trip", name: "Japan trip", target: 100000, saved: 30000, ledgerOpeningBalance: 20000, ledgerStartDate: "2026-12-01", monthlyContribution: 10000, planStartDate: "2026-12-01", planStartSaved: 20000 }];
    workspace.goalEntries = [{ id: "goal-entry-1", goalId: "goal-trip", kind: "contribution", amount: 10000, date: "2026-12-10", source: "manual" }];
    const before = JSON.stringify(workspace.goals);
    const model = selectDashboardModel(workspace, "This month", today);
    expect(model.goals).toEqual([expect.objectContaining({ id: "goal-trip", name: "Japan trip", saved: 30000, target: 100000, percentComplete: 30 })]);
    expect(JSON.stringify(workspace.goals)).toBe(before);
  });

  it("includes Lending principal and matched interest exactly once in account balance", () => {
    resetTransactionWorkspaceStore();
    const workspace = cloneWorkspace();
    workspace.lendingLoans = [{
      id: "loan-1", borrower: "Ravi", date: "2026-12-04", principal: 10000,
      accountId: "acc-bank-1", paymentMode: "Account", balanceAffecting: true,
      repayments: [{ id: "repay-1", date: "2026-12-10", principal: 2000, interest: 100, accountId: "acc-bank-1", paymentMode: "Account", balanceAffecting: true }],
    }];
    workspace.transactions.push({
      id: "interest-1", kind: "Income", amount: 100, date: "2026-12-10",
      title: "Interest from Ravi", category: "Interest Received", accountId: "acc-bank-1",
      lendingLoanId: "loan-1", lendingRepaymentId: "repay-1",
    });
    const model = selectDashboardModel(workspace, "This month", today);
    expect(minorUnitsToRupeeNumber(model.bankBalanceMinor)).toBe(226600);
    expect(model.recentActivity.filter((item) => item.id === "interest-1")).toHaveLength(1);
    expect(model.recentActivity.some((item) => item.id === "loan-loan-1")).toBe(true);
    expect(model.recentActivity.some((item) => item.id === "repayment-repay-1")).toBe(true);
  });

  it("keeps Lending Pool separate from account totals", () => {
    resetTransactionWorkspaceStore();
    const workspace = cloneWorkspace();
    workspace.lendingPoolFunds = [{ id: "fund-1", amount: 5000, date: "2026-12-05", sourceMode: "Cash", balanceAffecting: true }];
    const model = selectDashboardModel(workspace, "This month", today);
    expect(minorUnitsToRupeeNumber(model.trackedAccountTotalMinor)).toBe(243150);
    expect(model.poolBalanceMinor === null ? null : minorUnitsToRupeeNumber(model.poolBalanceMinor)).toBe(5000);
  });
  it("includes current investment holding values without counting investment accounts twice", () => {
    resetTransactionWorkspaceStore();
    const workspace = cloneWorkspace();
    workspace.investmentHoldings = [{
      id: "holding-1", name: "Index fund", type: "Mutual Fund",
      openingInvestedPaise: assertMinorUnits(1000000), openingValuePaise: assertMinorUnits(1250000),
      openingValuationDate: "2026-12-20",
    }];
    const model = selectDashboardModel(workspace, "This month", today);
    expect(minorUnitsToRupeeNumber(model.portfolioValueMinor)).toBe(12500);
    expect(minorUnitsToRupeeNumber(model.investmentAccountBalanceMinor)).toBe(0);
  });

  it("surfaces unpaid commitments and active recurring reminders in due-date order", () => {
    resetTransactionWorkspaceStore();
    const workspace = cloneWorkspace();
    workspace.paymentCommitments = [
      { id: "bill-1", name: "Electricity", amount: assertMinorUnits(1800), paidAmount: assertMinorUnits(300), dueDate: "2026-12-28", status: "partial" },
      { id: "bill-paid", name: "Already paid", amount: assertMinorUnits(50000), paidAmount: assertMinorUnits(50000), dueDate: "2026-12-29", status: "paid" },
    ];
    workspace.recurringTemplates = [
      { id: "sip-1", name: "Monthly SIP", amount: 5000, kind: "Investment", nextDueDate: "2027-01-05", frequency: "monthly", active: true },
      { id: "paused-1", name: "Paused bill", amount: 700, nextDueDate: "2026-12-30", frequency: "monthly", active: false },
    ];
    const model = selectDashboardModel(workspace, "This month", today);
    expect(model.upcomingPayments).toEqual([
      expect.objectContaining({ id: "bill-1", amountMinor: 150000, dueDate: "2026-12-28" }),
      expect.objectContaining({ id: "template-sip-1", amountMinor: 500000, dueDate: "2027-01-05", kind: "Investment" }),
    ]);
    expect(model.upcomingPayments.filter(item => item.overdue || item.dueDate <= "2026-12-29")).toHaveLength(1);
  });

});
