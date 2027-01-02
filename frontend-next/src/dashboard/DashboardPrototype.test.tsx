import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DashboardPrototype from "./DashboardPrototype";
import { getWorkspaceSnapshot, resetTransactionWorkspaceStore, setSharedPlanningRecords, setSharedTransactions } from "../transactions/store";

describe("DashboardPrototype", () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 26, 12)); resetTransactionWorkspaceStore(); });
  afterEach(() => { cleanup(); resetTransactionWorkspaceStore(); vi.useRealTimers(); localStorage.removeItem("mymoney-dashboard-layout-v1"); });

  it("renders workspace-derived balances and flow instead of illustrative fixtures", () => {
    render(<DashboardPrototype />);
    expect(screen.getAllByText("₹2,43,150").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("₹50,000")).toBeInTheDocument();
    expect(screen.getAllByText("₹15,500").length).toBeGreaterThan(1);
    expect(screen.getAllByText("₹34,500").length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText("₹5,83,550")).not.toBeInTheDocument();
    expect(screen.queryByText("Vehicle finance · Due in 3 days")).not.toBeInTheDocument();
    expect(screen.queryByText("Rainy-day reserve")).not.toBeInTheDocument();
    expect(screen.getByText(/not a net-worth calculation/i)).toBeInTheDocument();
  });

  it("puts overdue, due-today and next-five-day payments on the radar", () => {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const shift = (days: number) => { const date = new Date(`${today}T00:00:00Z`); date.setUTCDate(date.getUTCDate() + days); return date.toISOString().slice(0, 10); };
    act(() => setSharedPlanningRecords({
      paymentCommitments: [
        { id: "radar-overdue", name: "Overdue electricity", amount: 1200, paidAmount: 0, dueDate: shift(-2), status: "pending" },
        { id: "radar-today", name: "Due today insurance", amount: 7300, paidAmount: 0, dueDate: today, status: "pending" },
      ],
      recurringTemplates: [
        { id: "radar-upcoming", name: "Upcoming EMI", amount: 6350, kind: "Expense", nextDueDate: shift(4), frequency: "monthly", active: true },
        { id: "radar-later", name: "Later bill", amount: 900, kind: "Expense", nextDueDate: shift(8), frequency: "monthly", active: true },
      ],
    }));
    render(<DashboardPrototype />);
    expect(screen.getByRole("heading", { name: "Stay ahead of bills." })).toBeInTheDocument();
    expect(screen.getByText("Overdue electricity")).toBeInTheDocument();
    expect(screen.getByText("Due today insurance")).toBeInTheDocument();
    expect(screen.getAllByText("Upcoming EMI").length).toBeGreaterThan(0);
    expect(screen.queryByText("Later bill")).not.toBeInTheDocument();
    expect(screen.getByText("₹14,850")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Open Payments & Recurring/ })).toBeInTheDocument();
  });

  it("updates flow metrics when the selected period changes", () => {
    render(<DashboardPrototype />);
    fireEvent.change(screen.getByLabelText("Period"), { target: { value: "Previous month" } });
    expect(screen.getAllByText("₹0").length).toBeGreaterThan(0);
    expect(screen.getByText(/Actual recorded movements through/)).toBeInTheDocument();
  });

  it("renders six calendar months from canonical dated income and expenses", () => {
    render(<DashboardPrototype />);
    expect(screen.getByRole("heading", { name: "Six months at a glance." })).toBeInTheDocument();
    expect(screen.getByText("Dec 26")).toBeInTheDocument();
    expect(screen.getByText(/current month is partial/i)).toBeInTheDocument();
    expect(screen.getByText(/Only valid, dated Income and Expense transactions are included/)).toBeInTheDocument();
  });

  it("shows expense categories and reconciles them to the selected-period expense total", () => {
    render(<DashboardPrototype />);
    expect(screen.getByRole("heading", { name: "Where it goes." })).toBeInTheDocument();
    expect(screen.getByText("Household")).toBeInTheDocument();
    expect(screen.getByText(/Category totals reconcile with the Dashboard expense total/)).toBeInTheDocument();
    expect(screen.getByText("Total recorded expenses")).toBeInTheDocument();
  });

  it("renders saved goal progress from the canonical goal ledger", () => {
    act(() => setSharedPlanningRecords({
      goals: [{ id: "goal-trip", name: "Japan trip", target: 100000, saved: 30000, ledgerOpeningBalance: 20000, ledgerStartDate: "2026-12-01", monthlyContribution: 10000, planStartDate: "2026-12-01", planStartSaved: 20000 }],
      goalEntries: [{ id: "goal-entry-1", goalId: "goal-trip", kind: "contribution", amount: 10000, date: "2026-12-10", source: "manual" }],
    }));
    render(<DashboardPrototype />);
    expect(screen.getByText("Japan trip")).toBeInTheDocument();
    expect(screen.getByText("30%")).toBeInTheDocument();
    expect(screen.getByText("On track")).toBeInTheDocument();
    expect(screen.queryByText("NOT CONNECTED")).not.toBeInTheDocument();
  });

  it("masks and restores displayed currency values", () => {
    render(<DashboardPrototype />);
    fireEvent.click(screen.getByRole("button", { name: "Hide amounts" }));
    expect(screen.getAllByText("••••••").length).toBeGreaterThan(1);
    fireEvent.click(screen.getByRole("button", { name: "Show amounts" }));
    expect(screen.getAllByText("₹2,43,150").length).toBeGreaterThanOrEqual(2);
  });

  it("allows dashboard sections to be customised and reset", () => {
    render(<DashboardPrototype />);
    fireEvent.click(screen.getByRole("button", { name: "Customize" }));
    expect(screen.getByLabelText("Goals & progress")).toBeChecked();
    fireEvent.click(screen.getByLabelText("Goals & progress"));
    expect(screen.queryByText("Progress with a purpose.")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reset layout" }));
    expect(screen.getByText("Progress with a purpose.")).toBeInTheDocument();
  });



  it("reorders Dashboard sections with accessible controls and persists the order", () => {
    const { unmount } = render(<DashboardPrototype />);
    fireEvent.click(screen.getByRole("button", { name: "Customize" }));
    const activityUp = screen.getByRole("button", { name: "Move Recent activity up" });
    fireEvent.click(activityUp);
    fireEvent.click(screen.getByRole("button", { name: "Move Recent activity up" }));
    expect(JSON.parse(localStorage.getItem("mymoney-dashboard-layout-v1") ?? "{}").order[4]).toBe("activity");
    unmount();
    render(<DashboardPrototype />);
    fireEvent.click(screen.getByRole("button", { name: "Customize" }));
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(expect.arrayContaining([expect.stringContaining("Recent activity")]));
    expect(screen.getByRole("button", { name: "Move Recent activity up" })).toBeEnabled();
  });

  it("can hide and restore the monthly cash-flow section", () => {
    render(<DashboardPrototype />);
    expect(screen.getByRole("heading", { name: "This month’s cash flow." })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Customize" }));
    fireEvent.click(screen.getByLabelText("Monthly cash flow"));
    expect(screen.queryByRole("heading", { name: "This month’s cash flow." })).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Monthly cash flow"));
    expect(screen.getByRole("heading", { name: "This month’s cash flow." })).toBeInTheDocument();
  });

  it("keeps Dashboard-wide privacy controls available when Financial Position is hidden", () => {
    render(<DashboardPrototype />);
    fireEvent.click(screen.getByRole("button", { name: "Customize" }));
    fireEvent.click(screen.getByLabelText("Financial position"));
    expect(screen.queryByText("Tracked account balances")).not.toBeInTheDocument();
    const hideButton = screen.getByRole("button", { name: "Hide amounts" });
    fireEvent.click(hideButton);
    expect(screen.getAllByText("••••••").length).toBeGreaterThan(0);
    expect(screen.queryByText("₹50,000")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show amounts" }));
    expect(screen.getByText("₹50,000")).toBeInTheDocument();
    expect(screen.queryByText("Tracked account balances")).not.toBeInTheDocument();
  });


  it("closes Customize from its close button and Escape key", () => {
    render(<DashboardPrototype />);
    fireEvent.click(screen.getByRole("button", { name: "Customize" }));
    expect(screen.getByRole("region", { name: "Customise dashboard sections" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close customise panel" }));
    expect(screen.queryByRole("region", { name: "Customise dashboard sections" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Customize" }));
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("region", { name: "Customise dashboard sections" })).not.toBeInTheDocument();
  });

  it("uses a clear action label for the privacy control in both states", () => {
    render(<DashboardPrototype />);
    expect(screen.getByRole("button", { name: "Hide amounts" })).toHaveTextContent("Hide amounts");
    fireEvent.click(screen.getByRole("button", { name: "Hide amounts" }));
    expect(screen.getByRole("button", { name: "Show amounts" })).toHaveTextContent("Show amounts");
  });

  it("uses a period-neutral heading for the Overall view", () => {
    render(<DashboardPrototype />);
    fireEvent.change(screen.getByLabelText("Period"), { target: { value: "Overall" } });
    expect(screen.getByText("Your money, decoded.")).toBeInTheDocument();
  });

  it("opens the existing entry workflow immediately when a Quick Capture type is selected", () => {
    const onQuickAdd = vi.fn();
    render(<DashboardPrototype onQuickAdd={onQuickAdd} />);
    fireEvent.click(screen.getByRole("button", { name: /Add a record/i }));
    fireEvent.click(screen.getByRole("button", { name: /Expense/ }));
    expect(onQuickAdd).toHaveBeenCalledWith("Expense");
    expect(screen.queryByRole("dialog", { name: "What are we recording?" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Continue to entry form/ })).not.toBeInTheDocument();
    expect(getWorkspaceSnapshot().transactions).toHaveLength(2);
  });

  it("renders the selected theme without owning the app-wide appearance control", () => {
    const { container } = render(<DashboardPrototype theme="dark" />);
    const dashboard = container.querySelector(".dashboard-prototype");
    expect(dashboard).not.toBeNull();
    expect(dashboard).toHaveAttribute("data-theme", "dark");
    fireEvent.click(screen.getByRole("button", { name: "Customize" }));
    expect(screen.queryByRole("button", { name: /Switch to light/ })).not.toBeInTheDocument();
  });
  it("subscribes to workspace changes without requiring a reload", () => {
    render(<DashboardPrototype />);
    const workspace = getWorkspaceSnapshot();
    act(() => setSharedTransactions([...workspace.transactions, { id: "tx-live", kind: "Income", amount: 1200, date: "2026-12-20", title: "Live update", category: "Other Income", accountId: "acc-bank-1" }]));
    expect(screen.getByText("₹51,200")).toBeInTheDocument();
    expect(screen.getByText("Live update")).toBeInTheDocument();
  });

  it("customises Dashboard widgets independently, including six-month history and categories", () => {
    render(<DashboardPrototype />);
    fireEvent.click(screen.getByRole("button", { name: "Customize" }));
    expect(screen.getByLabelText("Past six months")).toBeChecked();
    expect(screen.getByLabelText("Spending categories")).toBeChecked();
    fireEvent.click(screen.getByLabelText("Past six months"));
    expect(screen.queryByRole("heading", { name: "Six months at a glance." })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Where it goes." })).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Spending categories"));
    expect(screen.queryByRole("heading", { name: "Where it goes." })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reset layout" }));
    expect(screen.getByRole("heading", { name: "Six months at a glance." })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Where it goes." })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Your modules." })).not.toBeInTheDocument();
  });
});
