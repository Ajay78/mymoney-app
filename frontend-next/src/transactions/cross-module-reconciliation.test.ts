// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { selectDashboardExpenseCategories, selectDashboardModel } from "../dashboard/selectors";
import { selectUpcomingCommitments, selectWealthModel } from "../domain/wealth";
import { createFullTestSnapshot } from "./test-fixtures";
import { buildReportMonth, reportCsvRows } from "./reports";
import CalendarWorkspace from "./CalendarWorkspace";
import TransactionsWorkspace from "./TransactionsWorkspace";
import { resetTransactionWorkspaceStore, setSharedTransactions } from "./store";
import type { Transaction } from "./ledger";

const asOfDate = "2026-12-30";
const splitExpense: Transaction = {
  id: "cross-split-expense", kind: "Expense", amount: 1000, date: asOfDate,
  title: "Split household purchase", category: "Other", accountId: "test-acc-hdfc",
  allocations: [{ category: "Groceries", amount: 600 }, { category: "Household", amount: 400 }],
};
const futureExpense: Transaction = {
  id: "cross-future-expense", kind: "Expense", amount: 2000, date: "2026-12-31",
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

    const report = buildReportMonth(workspace.transactions, "2026-12", asOfDate);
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
    render(<TransactionsWorkspace mode="activity" />);
    expect(screen.getByText("Future electricity bill")).toBeInTheDocument();
    expect(screen.getByText("Split · 2 categories")).toBeInTheDocument();
    cleanup();

    // Calendar retains the future event and labels it as not yet effective.
    resetTransactionWorkspaceStore();
    setSharedTransactions([{
      ...futureExpense,
      accountId: "acc-bank-1",
    }]);
    render(<CalendarWorkspace onOpenTransaction={() => undefined} onOpenPlanning={() => undefined} />);
    if ("2026-12-31".slice(0, 7) !== asOfDate.slice(0, 7)) {
      fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    }
    fireEvent.click(screen.getByRole("gridcell", { name: "2026-12-31, 1 events" }));
    expect(screen.getByText("Future-dated")).toBeInTheDocument();

    // Planned commitments are visible in the cash-flow plan, never included in net worth.
    const planned = JSON.parse(JSON.stringify(workspace)) as typeof workspace;
    planned.paymentCommitments = [{
      id: "cross-bill", name: "Insurance premium", amount: 7300, dueDate: "2027-01-15",
      category: "Insurance", status: "pending",
    }];
    planned.recurringTemplates = [{
      id: "cross-recurring", name: "Internet", amount: 1200, nextDueDate: "2027-01-05",
      startDate: "2027-01-05", frequency: "monthly", kind: "Expense", active: true, endMode: "forever",
    }];
    const wealthBefore = selectWealthModel(workspace, asOfDate);
    const wealthAfter = selectWealthModel(planned, asOfDate);
    expect(wealthAfter.totals.netWorthPaise).toBe(wealthBefore.totals.netWorthPaise);
    expect(selectUpcomingCommitments(planned, asOfDate).map(item => item.name)).toEqual(["Internet", "Insurance premium"]);
  });
});
