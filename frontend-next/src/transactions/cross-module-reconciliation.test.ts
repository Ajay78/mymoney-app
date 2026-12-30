// @vitest-environment jsdom
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { selectDashboardExpenseCategories, selectDashboardModel } from "../dashboard/selectors";
import { assertDateOnly } from "../domain/dates";
import { budgetActual } from "../domain/planning";
import { calculateGoalLedgerSummary, type GoalActivityEntry } from "../domain/goal-ledger";
import { selectUpcomingCommitments, selectWealthModel } from "../domain/wealth";
import { createFullTestSnapshot } from "./test-fixtures";
import { buildReportMonth, reportCsvRows } from "./reports";
import CalendarWorkspace from "./CalendarWorkspace";
import TransactionsWorkspace from "./TransactionsWorkspace";
import { resetTransactionWorkspaceStore, setSharedPlanningRecords, setSharedTransactions } from "./store";
import { totalAccountBalances, type Transaction } from "./ledger";

const asOfDate = assertDateOnly(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()));
const futureDateValue = new Date(asOfDate + "T00:00:00Z");
futureDateValue.setUTCDate(futureDateValue.getUTCDate() + 1);
const futureDate = futureDateValue.toISOString().slice(0, 10);
const nextMonthValue = new Date(asOfDate + "T00:00:00Z");
nextMonthValue.setUTCDate(1);
nextMonthValue.setUTCMonth(nextMonthValue.getUTCMonth() + 1);
const nextMonthStart = nextMonthValue.toISOString().slice(0, 10);
const insuranceDueValue = new Date(nextMonthStart + "T00:00:00Z");
insuranceDueValue.setUTCDate(15);
const insuranceDueDate = insuranceDueValue.toISOString().slice(0, 10);
const splitExpense: Transaction = {
  id: "cross-split-expense", kind: "Expense", amount: 1000, date: asOfDate,
  title: "Split household purchase", category: "Other", accountId: "test-acc-hdfc",
  allocations: [{ category: "Groceries", amount: 600 }, { category: "Household", amount: 400 }],
};
const futureExpense: Transaction = {
  id: "cross-future-expense", kind: "Expense", amount: 2000, date: futureDate,
  title: "Future electricity bill", category: "Utilities", accountId: "test-acc-hdfc",
};
const transfer: Transaction = {
  id: "cross-transfer", kind: "Transfer", amount: 5000, date: asOfDate,
  title: "Savings transfer", category: "Transfer", accountId: "test-acc-hdfc", toAccountId: "test-acc-axis",
};

describe("shared cross-module financial fixture", () => {
  beforeEach(() => resetTransactionWorkspaceStore());
  afterEach(() => { cleanup(); resetTransactionWorkspaceStore(); });

  it("reconciles Activity, Dashboard, Calendar, Wealth and Reports without double counting", () => {
    const workspace = createFullTestSnapshot();
    workspace.transactions = [splitExpense, futureExpense, transfer];

    // Dashboard and Reports agree on actuals as of the India-local date.
    const dashboard = selectDashboardModel(workspace, "This month", asOfDate);
    const categories = selectDashboardExpenseCategories(workspace, "This month", asOfDate);
    expect(dashboard.totals.expensesMinor).toBe(100000);
    expect(dashboard.totals.incomeMinor).toBe(0);
    expect(dashboard.totals.investmentsMinor).toBe(0);
    expect(dashboard.recentActivity.some(item => item.id === futureExpense.id)).toBe(false);
    expect(categories.map(item => [item.category, item.amountMinor])).toEqual([
      ["Groceries", 60000], ["Household", 40000],
    ]);

    const report = buildReportMonth(workspace.transactions, asOfDate.slice(0, 7), asOfDate);
    expect(report.expensePaise).toBe(100000);
    expect(report.rows.map(item => item.id)).toContain(splitExpense.id);
    expect(report.rows.map(item => item.id)).not.toContain(futureExpense.id);
    expect(report.rows.filter(item => item.kind === "Transfer")).toHaveLength(1);
    expect(report.categoryTotals).toEqual([
      { category: "Groceries", amountPaise: 60000, count: 1 },
      { category: "Household", amountPaise: 40000, count: 1 },
    ]);
    expect(reportCsvRows(report.rows).find(row => row.description === splitExpense.title)?.allocationDetails)
      .toBe("Groceries: ₹600.00; Household: ₹400.00");

    // Activity keeps the saved future row visible and exposes the split transaction as one event.
    const activityRows = [splitExpense, futureExpense, transfer].map(row => ({
      ...row,
      accountId: row.accountId === "test-acc-hdfc" ? "acc-bank-1" : row.accountId,
      toAccountId: row.toAccountId === "test-acc-axis" ? "acc-bank-2" : row.toAccountId,
    }));
    setSharedTransactions(activityRows);
    render(createElement(TransactionsWorkspace, { mode: "activity" }));
    expect(screen.getByText("Future electricity bill")).toBeInTheDocument();
    expect(screen.getByText(/Split · 2 categories/)).toBeInTheDocument();
    cleanup();

    // Calendar retains the future event and labels it as not yet effective.
    resetTransactionWorkspaceStore();
    setSharedTransactions([{
      ...futureExpense,
      accountId: "acc-bank-1",
    }]);
    render(createElement(CalendarWorkspace, { onOpenTransaction: () => undefined, onOpenPlanning: () => undefined }));
    if (futureDate.slice(0, 7) !== asOfDate.slice(0, 7)) {
      fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    }
    fireEvent.click(screen.getByRole("gridcell", { name: `${futureDate}, 1 events` }));
    expect(screen.getByText("Future-dated")).toBeInTheDocument();

    // Planned commitments are visible in the cash-flow plan, never included in net worth.
    const planned = JSON.parse(JSON.stringify(workspace)) as typeof workspace;
    planned.paymentCommitments = [{
      id: "cross-bill", name: "Insurance premium", amount: 7300, dueDate: insuranceDueDate,
      category: "Insurance", status: "pending",
    }];
    planned.recurringTemplates = [{
      id: "cross-recurring", name: "Internet", amount: 1200, nextDueDate: nextMonthStart,
      startDate: nextMonthStart, frequency: "monthly", kind: "Expense", active: true, endMode: "forever",
    }];
    const wealthBefore = selectWealthModel(workspace, asOfDate);
    const wealthAfter = selectWealthModel(planned, asOfDate);
    expect(wealthBefore.bankCashPaise).toBe(dashboard.bankBalanceMinor + dashboard.cashBalanceMinor);
    expect(wealthBefore.totals.assetsPaise).toBe(wealthBefore.bankCashPaise + wealthBefore.holdingsPaise + wealthBefore.manualAssetsPaise + wealthBefore.lendingReceivablesPaise);
    expect(wealthAfter.totals.netWorthPaise).toBe(wealthBefore.totals.netWorthPaise);
    expect(selectUpcomingCommitments(planned, asOfDate).map(item => item.name)).toEqual(["Internet", "Insurance premium"]);
  });

  it("reconciles Budget and Goals with the same canonical records without financial side effects", () => {
    const workspace = createFullTestSnapshot();
    workspace.transactions = [splitExpense, futureExpense, transfer];
    const month = asOfDate.slice(0, 7);
    workspace.budgets = [
      { id: "budget-overall", month, category: "__overall__", amount: 1500 },
      { id: "budget-groceries", month, category: "Groceries", amount: 700 },
      { id: "budget-household", month, category: "Household", amount: 500 },
    ];
    const goal = {
      id: "cross-goal", name: "Emergency reserve", target: 1000, saved: 200,
      ledgerOpeningBalance: 200, ledgerStartDate: asOfDate,
      monthlyContribution: 0, planStartDate: asOfDate, planStartSaved: 200,
    };
    const goalEntry: GoalActivityEntry = {
      id: "cross-goal-entry", goalId: goal.id, kind: "contribution",
      amount: 100, date: asOfDate, source: "manual",
    };
    workspace.goals = [goal];
    workspace.goalEntries = [goalEntry] as never;

    // Budget overall actual counts the split parent once; category actuals use allocations.
    expect(budgetActual(workspace.transactions, month, "__overall__", asOfDate)).toBe(1000);
    expect(budgetActual(workspace.transactions, month, "Groceries", asOfDate)).toBe(600);
    expect(budgetActual(workspace.transactions, month, "Household", asOfDate)).toBe(400);
    const dashboard = selectDashboardModel(workspace, "This month", asOfDate);
    const dashboardCategories = selectDashboardExpenseCategories(workspace, "This month", asOfDate);
    expect(dashboard.totals.expensesMinor).toBe(100000);
    expect(dashboardCategories.map(item => [item.category, item.amountMinor])).toEqual([
      ["Groceries", 60000], ["Household", 40000],
    ]);
    expect(budgetActual(workspace.transactions, month, "Groceries", asOfDate) * 100)
      .toBe(dashboardCategories.find(item => item.category === "Groceries")?.amountMinor);

    // Goal ledger progress is reflected in Dashboard from the canonical goal collection.
    const goalSummary = calculateGoalLedgerSummary(goal, [goalEntry], asOfDate);
    expect(goalSummary.saved).toBe(300);
    expect(dashboard.goals).toEqual([expect.objectContaining({
      id: goal.id, saved: 300, target: 1000, percentComplete: 30,
    })]);

    // Adding budget/goal planning records is read-only for accounts and Activity.
    const baseline = createFullTestSnapshot();
    baseline.transactions = [splitExpense, futureExpense, transfer];
    const beforeBalances = totalAccountBalances(baseline.accounts, baseline.transactions);
    const beforeTransactions = JSON.stringify(baseline.transactions);
    const afterBalances = totalAccountBalances(workspace.accounts, workspace.transactions);
    expect(afterBalances).toBe(beforeBalances);
    expect(JSON.stringify(workspace.transactions)).toBe(beforeTransactions);
    expect(selectWealthModel(workspace, asOfDate).totals.netWorthPaise)
      .toBe(selectWealthModel(baseline, asOfDate).totals.netWorthPaise);
  });

});