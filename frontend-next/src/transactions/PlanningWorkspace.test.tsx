import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PlanningWorkspace from "./PlanningWorkspace";
import { getWorkspaceSnapshot, resetTransactionWorkspaceStore, setSharedPlanningRecords } from "./store";

describe("FM-01F planning workspaces", () => {
  beforeEach(() => { resetTransactionWorkspaceStore(); vi.stubGlobal("confirm", () => true); });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); resetTransactionWorkspaceStore(); });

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
    fireEvent.change(screen.getByPlaceholderText("Overall monthly budget"), { target: { value: "Household" } });
    fireEvent.change(screen.getByLabelText("Monthly limit (₹)"), { target: { value: "15000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save budget" }));
    expect(screen.getByText("Household")).toBeInTheDocument();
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
    const copied = getWorkspaceSnapshot().budgets.filter(item => item.month === current);
    expect(copied).toHaveLength(1);
    expect(copied[0]).toMatchObject({ category: "Household", amount: 12000 });
  });

  it("drills from a category budget into its matching Activity transactions", () => {
    const onOpenTransaction = vi.fn();
    render(<PlanningWorkspace mode="budgets" onOpenTransaction={onOpenTransaction} />);
    fireEvent.click(screen.getByRole("button", { name: /Add budget/ }));
    fireEvent.change(screen.getByPlaceholderText("Overall monthly budget"), { target: { value: "Household" } });
    fireEvent.change(screen.getByLabelText("Monthly limit (₹)"), { target: { value: "20000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save budget" }));
    fireEvent.click(screen.getAllByRole("button", { name: "View transactions" })[0]);
    const openButtons = screen.getAllByRole("button", { name: "Open Activity" });
    expect(openButtons.length).toBeGreaterThan(0);
    fireEvent.click(openButtons[0]);
    expect(onOpenTransaction).toHaveBeenCalledTimes(1);
    expect(typeof onOpenTransaction.mock.calls[0][0]).toBe("string");
  });

  it("creates and edits a manual goal without creating a transaction", () => {
    const before = JSON.stringify(getWorkspaceSnapshot().transactions);
    render(<PlanningWorkspace mode="goals" />);
    fireEvent.click(screen.getByRole("button", { name: /Create goal/ }));
    fireEvent.change(screen.getByLabelText("Goal name"), { target: { value: "Emergency fund" } });
    fireEvent.change(screen.getByLabelText("Target amount (₹)"), { target: { value: "100000" } });
    fireEvent.change(screen.getByLabelText("Already saved (₹)"), { target: { value: "25000" } });
    fireEvent.change(screen.getByPlaceholderText("e.g. 5000"), { target: { value: "5000" } });
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByLabelText("Goal name")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Create goal/ }));
    fireEvent.change(screen.getByLabelText("Goal name"), { target: { value: "Emergency fund" } });
    fireEvent.change(screen.getByLabelText("Target amount (₹)"), { target: { value: "100000" } });
    fireEvent.change(screen.getByLabelText("Already saved (₹)"), { target: { value: "25000" } });
    fireEvent.change(screen.getByPlaceholderText("e.g. 5000"), { target: { value: "5000" } });
    fireEvent.click(screen.getByRole("button", { name: "Create goal" }));
    expect(screen.getByText("Emergency fund")).toBeInTheDocument();
    expect(screen.getByText("₹25,000 saved of ₹1,00,000")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("Already saved (₹)"), { target: { value: "30000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(screen.getByText("₹30,000 saved of ₹1,00,000")).toBeInTheDocument();
    expect(JSON.stringify(getWorkspaceSnapshot().transactions)).toBe(before);
  });
  it("preserves over-target saved values and past target dates, with progress-only updates", () => {
    const transactionsBefore = JSON.stringify(getWorkspaceSnapshot().transactions);
    render(<PlanningWorkspace mode="goals" />);
    fireEvent.click(screen.getByRole("button", { name: /Create goal/ }));
    fireEvent.change(screen.getByLabelText("Goal name"), { target: { value: "Travel fund" } });
    fireEvent.change(screen.getByLabelText("Target amount (₹)"), { target: { value: "100" } });
    fireEvent.change(screen.getByLabelText("Already saved (₹)"), { target: { value: "150" } });
    fireEvent.change(screen.getByLabelText(/Target date/), { target: { value: "2025-01-01" } });
    fireEvent.change(screen.getByPlaceholderText("e.g. 5000"), { target: { value: "20" } });
    fireEvent.click(screen.getByRole("button", { name: "Create goal" }));
    expect(screen.getByText("₹150 saved of ₹100")).toBeInTheDocument();
    expect(screen.getAllByText("₹0", { selector: "strong" }).length).toBeGreaterThan(0);
    expect(screen.getByText(/Target date passed/)).toBeInTheDocument();
    const created = getWorkspaceSnapshot().goals[0];
    expect(created.planStartSaved).toBe(150);
    fireEvent.click(screen.getByRole("button", { name: "Update saved" }));
    fireEvent.change(screen.getByLabelText("Current saved amount (₹)"), { target: { value: "80" } });
    fireEvent.click(screen.getByRole("button", { name: "Update progress" }));
    expect(screen.getByText("₹80 saved of ₹100")).toBeInTheDocument();
    expect(getWorkspaceSnapshot().goals[0].planStartSaved).toBe(150);
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("Goal name"), { target: { value: "Holiday fund" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(getWorkspaceSnapshot().goals[0].planStartSaved).toBe(150);
    expect(getWorkspaceSnapshot().goals[0].planStartDate).toBe(created.planStartDate);
    expect(JSON.stringify(getWorkspaceSnapshot().transactions)).toBe(transactionsBefore);
  });

  it("resets the goal plan baseline only when the monthly contribution changes", () => {
    const oldDate = "2025-01-01";
    setSharedPlanningRecords({ goals: [{ id: "baseline-goal", name: "Home", target: 500000, saved: 100000, monthlyContribution: 5000, planStartDate: oldDate, planStartSaved: 80000 }] });
    render(<PlanningWorkspace mode="goals" />);
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("Already saved (₹)"), { target: { value: "120000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(getWorkspaceSnapshot().goals[0].planStartDate).toBe(oldDate);
    expect(getWorkspaceSnapshot().goals[0].planStartSaved).toBe(80000);
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByPlaceholderText("e.g. 5000"), { target: { value: "6000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(getWorkspaceSnapshot().goals[0].planStartDate).not.toBe(oldDate);
    expect(getWorkspaceSnapshot().goals[0].planStartSaved).toBe(120000);
  });

});
