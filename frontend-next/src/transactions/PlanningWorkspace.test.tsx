import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PlanningWorkspace from "./PlanningWorkspace";
import { getWorkspaceSnapshot, resetTransactionWorkspaceStore, setSharedPlanningRecords, setSharedTransactions } from "./store";

describe("FM-01F planning workspaces", () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 26, 12)); resetTransactionWorkspaceStore(); vi.stubGlobal("confirm", () => true); });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); resetTransactionWorkspaceStore(); vi.useRealTimers(); });

  it("shows the complete legacy expense category list in the budget dropdown", () => {
    render(<PlanningWorkspace mode="budgets" />);
    fireEvent.click(screen.getByRole("button", { name: /Add budget/ }));
    const categorySelect = screen.getByLabelText("Category") as HTMLSelectElement;
    expect(categorySelect).toHaveDisplayValue("Overall monthly budget");
    expect(categorySelect.querySelectorAll("option")).toHaveLength(23);
    expect(screen.getByRole("option", { name: "Groceries" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Other Expenses" })).toBeInTheDocument();
  });

  it("saves overall and category budgets without changing transactions", () => {
    const before = JSON.stringify(getWorkspaceSnapshot().transactions);
    render(<PlanningWorkspace mode="budgets" />);
    const addBudget = screen.getByRole("button", { name: /Add budget/ });
    const monthlyLimits = screen.getByRole("heading", { name: "Monthly limits" });
    expect(addBudget.compareDocumentPosition(monthlyLimits) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByLabelText("Monthly limit (₹)")).not.toBeInTheDocument();
    fireEvent.click(addBudget);
    const budgetForm = screen.getByLabelText("Monthly limit (₹)").closest("form");
    expect(addBudget.compareDocumentPosition(budgetForm!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(budgetForm!.compareDocumentPosition(monthlyLimits) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Monthly limit (₹)"), { target: { value: "30000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save budget" }));
    expect(screen.getByText("Overall monthly budget")).toBeInTheDocument();
    expect(screen.queryByLabelText("Monthly limit (₹)")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Add budget/ }));
    fireEvent.change(screen.getByLabelText("Category"), { target: { value: "Household" } });
    fireEvent.change(screen.getByLabelText("Monthly limit (₹)"), { target: { value: "15000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save budget" }));
    expect(screen.getAllByText("Household").length).toBeGreaterThan(0);
    expect(screen.getByText("₹15,500 spent of ₹15,000")).toBeInTheDocument();
    expect(JSON.stringify(getWorkspaceSnapshot().transactions)).toBe(before);
  });

  it("copies only one valid budget per category from the previous month", () => {
    const now = new Date();
    const current = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const previousDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const previous = `${previousDate.getFullYear()}-${String(previousDate.getMonth() + 1).padStart(2, "0")}`;
    setSharedPlanningRecords({ budgets: [
      { id: "prev-house-1", month: previous, category: "Household", amount: 12000 },
      { id: "prev-house-2", month: previous, category: "Household", amount: 14000 },
      { id: "prev-invalid", month: previous, category: "Invalid", amount: 0 },
    ] });
    render(<PlanningWorkspace mode="budgets" />);
    fireEvent.click(screen.getByRole("button", { name: "Copy previous month" }));
    expect(screen.getByRole("heading", { name: "Review budgets to copy" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Copy 1 budget(s)" }));
    const copied = getWorkspaceSnapshot().budgets.filter(item => item.month === current);
    expect(copied).toHaveLength(1);
    expect(copied[0]).toMatchObject({ category: "Household", amount: 12000 });
  });

  it("drills from a category budget into its matching Activity transactions", () => {
    const today = new Date();
    const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    setSharedTransactions([{ id: "budget-drill-activity", kind: "Expense", amount: 1000, date, title: "Household purchase", category: "Household", accountId: "acc-bank-1" }]);
    const onOpenTransaction = vi.fn();
    render(<PlanningWorkspace mode="budgets" onOpenTransaction={onOpenTransaction} />);
    fireEvent.click(screen.getByRole("button", { name: /Add budget/ }));
    fireEvent.change(screen.getByLabelText("Category"), { target: { value: "Household" } });
    fireEvent.change(screen.getByLabelText("Monthly limit (₹)"), { target: { value: "20000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save budget" }));
    fireEvent.click(screen.getAllByRole("button", { name: /View \d+ transaction/ })[0]);
    const openButtons = screen.getAllByRole("button", { name: "Open Activity" });
    expect(openButtons.length).toBeGreaterThan(0);
    fireEvent.click(openButtons[0]);
    expect(onOpenTransaction).toHaveBeenCalledTimes(1);
    expect(typeof onOpenTransaction.mock.calls[0][0]).toBe("string");
  });

  it("creates a goal with an opening balance and records a manual contribution without creating a transaction", () => {
    const before = JSON.stringify(getWorkspaceSnapshot().transactions);
    render(<PlanningWorkspace mode="goals" />);
    fireEvent.click(screen.getByRole("button", { name: /Create goal/ }));
    fireEvent.change(screen.getByLabelText("Goal name"), { target: { value: "Emergency fund" } });
    fireEvent.change(screen.getByLabelText("Target amount (₹)"), { target: { value: "100000" } });
    fireEvent.change(screen.getByLabelText("Already saved (₹)"), { target: { value: "25000" } });
    fireEvent.change(screen.getByPlaceholderText("e.g. 5000"), { target: { value: "5000" } });
    fireEvent.click(screen.getByRole("button", { name: "Create goal" }));
    expect(screen.getByText("Emergency fund")).toBeInTheDocument();
    expect(screen.getByText("₹25,000 saved of ₹1,00,000")).toBeInTheDocument();
    expect(getWorkspaceSnapshot().goals[0]).toMatchObject({ ledgerOpeningBalance: 25000, saved: 25000 });
    fireEvent.click(screen.getByRole("button", { name: "Edit goal" }));
    fireEvent.change(screen.getByLabelText("Target amount (₹)"), { target: { value: "120000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(screen.getByText("₹25,000 saved of ₹1,20,000")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Add contribution/ }));
    fireEvent.change(screen.getByLabelText("Amount (₹)"), { target: { value: "5000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save activity" }));
    expect(screen.getByText("₹30,000 saved of ₹1,20,000")).toBeInTheDocument();
    expect(getWorkspaceSnapshot().goalEntries).toHaveLength(1);
    expect(JSON.stringify(getWorkspaceSnapshot().transactions)).toBe(before);
  });

  it("preserves over-target saved values and past target dates, and records withdrawals as ledger activity", () => {
    render(<PlanningWorkspace mode="goals" />);
    fireEvent.click(screen.getByRole("button", { name: /Create goal/ }));
    fireEvent.change(screen.getByLabelText("Goal name"), { target: { value: "Travel fund" } });
    fireEvent.change(screen.getByLabelText("Target amount (₹)"), { target: { value: "100" } });
    fireEvent.change(screen.getByLabelText("Already saved (₹)"), { target: { value: "150" } });
    fireEvent.change(screen.getByLabelText(/Target date/), { target: { value: "2025-01-01" } });
    fireEvent.change(screen.getByPlaceholderText("e.g. 5000"), { target: { value: "20" } });
    fireEvent.click(screen.getByRole("button", { name: "Create goal" }));
    expect(screen.getByText("₹150 saved of ₹100")).toBeInTheDocument();
    expect(screen.getByText(/Target date passed/)).toBeInTheDocument();
    const created = getWorkspaceSnapshot().goals[0];
    fireEvent.click(screen.getByRole("button", { name: "Record withdrawal" }));
    fireEvent.change(screen.getByLabelText("Amount (₹)"), { target: { value: "70" } });
    fireEvent.click(screen.getByRole("button", { name: "Save activity" }));
    expect(screen.getByText("₹80 saved of ₹100")).toBeInTheDocument();
    expect(getWorkspaceSnapshot().goalEntries[0].kind).toBe("withdrawal");
    expect(getWorkspaceSnapshot().goals[0].planStartSaved).toBe(150);
    fireEvent.click(screen.getByRole("button", { name: "Edit goal" }));
    fireEvent.change(screen.getByLabelText("Goal name"), { target: { value: "Holiday fund" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(getWorkspaceSnapshot().goals[0].planStartSaved).toBe(150);
    expect(getWorkspaceSnapshot().goals[0].planStartDate).toBe(created.planStartDate);
  });


  it("links an existing Activity transaction without posting twice and follows source edits", () => {
    const now = new Date();
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    setSharedPlanningRecords({ goals: [{ id: "linked-goal", name: "Holiday", target: 1000, saved: 100, ledgerOpeningBalance: 100, ledgerStartDate: date, monthlyContribution: 0 }] });
    const transaction = { id: "goal-link-ui", kind: "Income", amount: 50, date, title: "Savings contribution", category: "Savings", accountId: "acc-bank-1" };
    setSharedTransactions([...getWorkspaceSnapshot().transactions, transaction]);
    const count = getWorkspaceSnapshot().transactions.length;
    const balances = getWorkspaceSnapshot().accounts.map(account => account.openingBalance);
    render(<PlanningWorkspace mode="goals" />);
    fireEvent.click(screen.getByRole("button", { name: "Link Activity transaction" }));
    fireEvent.change(screen.getByLabelText("Existing Activity transaction"), { target: { value: transaction.id } });
    fireEvent.click(screen.getByRole("button", { name: "Link transaction" }));
    expect(screen.getByText("₹150 saved of ₹1,000")).toBeInTheDocument();
    expect(getWorkspaceSnapshot().transactions).toHaveLength(count);
    expect(getWorkspaceSnapshot().goalEntries[0]).toMatchObject({ source: "transaction", transactionId: transaction.id, amount: 50 });
    expect(getWorkspaceSnapshot().accounts.map(account => account.openingBalance)).toEqual(balances);
    setSharedTransactions(getWorkspaceSnapshot().transactions.map(item => item.id === transaction.id ? { ...item, amount: 75 } : item));
    expect(getWorkspaceSnapshot().goals[0].saved).toBe(175);
    expect(() => setSharedTransactions(getWorkspaceSnapshot().transactions.filter(item => item.id !== transaction.id))).toThrow(/Unlink or remove/);
  });

  it("resets the plan baseline only when the monthly contribution changes", () => {
    const oldDate = "2025-01-01";
    setSharedPlanningRecords({ goals: [{ id: "baseline-goal", name: "Home", target: 500000, saved: 100000, monthlyContribution: 5000, planStartDate: oldDate, planStartSaved: 80000 }] });
    render(<PlanningWorkspace mode="goals" />);
    fireEvent.click(screen.getByRole("button", { name: "Edit goal" }));
    fireEvent.change(screen.getByLabelText("Goal name"), { target: { value: "Home fund" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(getWorkspaceSnapshot().goals[0].planStartDate).toBe(oldDate);
    expect(getWorkspaceSnapshot().goals[0].planStartSaved).toBe(80000);
    fireEvent.click(screen.getByRole("button", { name: "Edit goal" }));
    fireEvent.change(screen.getByPlaceholderText("e.g. 5000"), { target: { value: "6000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(getWorkspaceSnapshot().goals[0].planStartDate).not.toBe(oldDate);
    expect(getWorkspaceSnapshot().goals[0].planStartSaved).toBe(100000);
  });


  it("shows a month-end estimate, daily pace and previous-month comparison without changing records", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 26, 12));
    setSharedTransactions([
      { id: "budget-current-house", kind: "Expense", amount: 1200, date: "2026-12-05", title: "Household", category: "Household", accountId: "acc-bank-1" },
      { id: "budget-current-other", kind: "Expense", amount: 300, date: "2026-12-10", title: "Other", category: "Other", accountId: "acc-bank-1" },
      { id: "budget-prior", kind: "Expense", amount: 1000, date: "2026-11-10", title: "Prior", category: "Household", accountId: "acc-bank-1" },
    ]);
    setSharedPlanningRecords({ budgets: [
      { id: "budget-overall", month: "2026-12", category: "__overall__", amount: 2500 },
      { id: "budget-house", month: "2026-12", category: "Household", amount: 1000 },
    ] });
    const before = JSON.stringify(getWorkspaceSnapshot());
    render(<PlanningWorkspace mode="budgets" />);
    expect(screen.getByText("Month-end estimate")).toBeInTheDocument();
    expect(screen.getByText("₹1,788")).toBeInTheDocument();
    expect(screen.getByText("+50%")).toBeInTheDocument();
    expect(screen.getByText("₹58")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Needs attention" })).toBeInTheDocument();
    expect(screen.getAllByText("Over limit").length).toBeGreaterThan(1);
    expect(JSON.stringify(getWorkspaceSnapshot())).toBe(before);
    vi.useRealTimers();
  });

  it("previews previous-month budgets and copies only missing categories after review", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 26, 12));
    setSharedPlanningRecords({ budgets: [
      { id: "prev-overall", month: "2026-11", category: "__overall__", amount: 30000 },
      { id: "prev-household", month: "2026-11", category: "Household", amount: 12000 },
      { id: "current-overall", month: "2026-12", category: "__overall__", amount: 25000 },
    ] });
    render(<PlanningWorkspace mode="budgets" />);
    fireEvent.click(screen.getByRole("button", { name: "Copy previous month" }));
    expect(screen.getByRole("heading", { name: "Review budgets to copy" })).toBeInTheDocument();
    expect(screen.getByText("Household")).toBeInTheDocument();
    expect(screen.getByText("1 existing or duplicate limit(s) will be left unchanged.")).toBeInTheDocument();
    expect(getWorkspaceSnapshot().budgets.filter(item => item.month === "2026-12")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Copy 1 budget(s)" }));
    const copied = getWorkspaceSnapshot().budgets.filter(item => item.month === "2026-12");
    expect(copied).toHaveLength(2);
    expect(copied.find(item => item.category === "__overall__")?.amount).toBe(25000);
    expect(copied.find(item => item.category === "Household")?.amount).toBe(12000);
    vi.useRealTimers();
  });

  it("keeps month-end estimates out of future months and labels closed months as final actuals", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 26, 12));
    render(<PlanningWorkspace mode="budgets" />);
    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(screen.getByText("Month-end estimate")).toBeInTheDocument();
    expect(screen.getByText("Month has not started")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
    fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
    expect(screen.getByText("Final recorded actual")).toBeInTheDocument();
    vi.useRealTimers();
  });

});
