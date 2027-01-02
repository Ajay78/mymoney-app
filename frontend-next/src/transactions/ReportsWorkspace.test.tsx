// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import ReportsWorkspace from "./ReportsWorkspace";
import { resetTransactionWorkspaceStore, setSharedTransactions } from "./store";

describe("FM-01I Reports workspace", () => {
  beforeEach(() => resetTransactionWorkspaceStore());
  afterEach(() => cleanup());

  it("keeps future transactions out of actual totals and drills into the canonical split expense", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 30, 12));
    setSharedTransactions([
      {
        id: "salary-report", kind: "Income", amount: 50000, date: "2026-12-01",
        title: "Salary", category: "Income",
      },
      {
        id: "groceries-report", kind: "Expense", amount: 1000, date: "2026-12-29",
        title: "Groceries", category: "Food",
        allocations: [{ category: "Food", amount: 600 }, { category: "Travel", amount: 400 }],
      },
      {
        id: "future-report", kind: "Expense", amount: 9000, date: "2026-12-31",
        title: "Future purchase", category: "Shopping",
      },
    ]);
    const onOpenTransaction = vi.fn();
    render(<ReportsWorkspace onOpenTransaction={onOpenTransaction} onBack={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Reporting month"), { target: { value: "2026-12" } });

    expect(screen.getByRole("heading", { name: "Reports" })).toBeInTheDocument();
    expect(screen.getByText("₹1,000")).toBeInTheDocument();
    expect(screen.queryByText("₹10,000")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Spending analysis" }));
    fireEvent.click(screen.getAllByRole("button", { name: /Food/ })[0]);
    fireEvent.click(screen.getByRole("button", { name: /Groceries/ }));

    expect(onOpenTransaction).toHaveBeenCalledWith("groceries-report");
    expect(onOpenTransaction).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });

  it("shows unavailable savings rates when the selected month has no recorded income", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 30, 12));
    setSharedTransactions([
      {
        id: "expense-report", kind: "Expense", amount: 500, date: "2026-12-10",
        title: "Utilities", category: "Bills",
      },
    ]);
    render(<ReportsWorkspace onOpenTransaction={vi.fn()} onBack={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Reporting month"), { target: { value: "2026-12" } });

    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
    expect(screen.getByText(/There is no recorded income for this month/)).toBeInTheDocument();
    vi.useRealTimers();
  });
  
  it("keeps PDF preview inside Reports and provides a return action", () => {
    const openSpy = vi.spyOn(window, "open").mockReturnValue(null);
    render(<ReportsWorkspace onOpenTransaction={vi.fn()} onBack={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /PDF \/ Print/ }));
    expect(screen.getByTitle("Printable monthly report")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Back to Reports/ })).toBeInTheDocument();
    expect(openSpy).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Back to Reports/ }));
    expect(screen.getByRole("heading", { name: "Reports" })).toBeInTheDocument();
    openSpy.mockRestore();
  });
});
