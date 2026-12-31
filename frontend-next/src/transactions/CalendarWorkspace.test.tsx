// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import CalendarWorkspace from "./CalendarWorkspace";
import { resetTransactionWorkspaceStore, setSharedPlanningRecords, setSharedTransactions } from "./store";

describe("FM-01F Calendar and forecast", () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(new Date("2026-12-15T12:00:00+05:30")); resetTransactionWorkspaceStore(); });
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it("combines actual and scheduled events while keeping their actions distinct", () => {
    setSharedPlanningRecords({
      paymentCommitments: [{ id: "bill-calendar", name: "Electricity bill", amount: 1200, dueDate: "2026-12-30", status: "pending" }],
      recurringOccurrences: [{ id: "rent-calendar", templateId: "rent", name: "Rent", amount: 10000, kind: "Expense", dueDate: "2026-12-31", status: "upcoming", paidAmount: 0 }],
    });
    const onOpenTransaction = vi.fn();
    const onOpenPlanning = vi.fn();
    render(<CalendarWorkspace onOpenTransaction={onOpenTransaction} onOpenPlanning={onOpenPlanning} />);
    expect(screen.getByRole("grid", { name: /December 2026 calendar/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("gridcell", { name: "2026-12-30, 1 events" }));
    expect(screen.getByText("Electricity bill")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Open planning" }));
    expect(onOpenPlanning).toHaveBeenCalledOnce();
    expect(screen.getByText("Planned expenses")).toBeInTheDocument();
    expect(screen.getByText("2 planned event(s) in the selected horizon.")).toBeInTheDocument();
  });

  it("keeps future-dated transactions visible with an explicit status", () => {
    setSharedTransactions([{
      id: "future-calendar", kind: "Expense", amount: 250, date: "2026-12-31",
      title: "Future purchase", category: "Shopping",
    }]);
    render(<CalendarWorkspace onOpenTransaction={vi.fn()} onOpenPlanning={vi.fn()} />);
    fireEvent.click(screen.getByRole("gridcell", { name: "2026-12-31, 1 events" }));
    expect(screen.getByText("Future purchase")).toBeInTheDocument();
    expect(screen.getByText("Future-dated")).toBeInTheDocument();
  });

  it("filters actual and scheduled events independently", () => {
    setSharedPlanningRecords({
      paymentCommitments: [{ id: "bill-calendar", name: "Electricity bill", amount: 1200, dueDate: "2026-12-30", status: "pending" }],
    });
    render(<CalendarWorkspace onOpenTransaction={vi.fn()} onOpenPlanning={vi.fn()} />);
    fireEvent.click(screen.getByRole("gridcell", { name: "2026-12-30, 1 events" }));
    expect(screen.getByText("Electricity bill")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: "Calendar event filter" }), { target: { value: "actual" } });
    expect(screen.queryByText("Electricity bill")).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: "Calendar event filter" }), { target: { value: "scheduled" } });
    expect(screen.getByText("Electricity bill")).toBeInTheDocument();
  });

  it("projects recurring templates into the selected month and forecast without saving placeholders", () => {
    setSharedPlanningRecords({
      recurringTemplates: [
        { id: "rent-template", name: "Rent", amount: 10000, nextDueDate: "2026-12-30", startDate: "2026-12-30", frequency: "monthly", kind: "Expense", active: true, endMode: "forever" },
        { id: "salary-template", name: "Salary", amount: 50000, nextDueDate: "2026-12-31", startDate: "2026-12-31", frequency: "monthly", kind: "Income", active: true, endMode: "forever" },
      ],
    });
    render(<CalendarWorkspace onOpenTransaction={vi.fn()} onOpenPlanning={vi.fn()} />);
    fireEvent.click(screen.getByRole("gridcell", { name: "2026-12-30, 1 events" }));
    expect(screen.getByText("Rent")).toBeInTheDocument();
    expect(screen.getByText(/Recurring occurrence/)).toBeInTheDocument();
    expect(screen.getByText("2 planned event(s) in the selected horizon.")).toBeInTheDocument();
    expect(screen.getByText("Planned income")).toBeInTheDocument();
    expect(screen.getByText(/₹50,000/)).toBeInTheDocument();
  });

  it("uses saved occurrence history instead of duplicating its projected date", () => {
    setSharedPlanningRecords({
      recurringTemplates: [
        { id: "rent-template", name: "Rent", amount: 10000, nextDueDate: "2026-12-30", startDate: "2026-12-30", frequency: "monthly", kind: "Expense", active: true, endMode: "forever" },
      ],
      recurringOccurrences: [
        { id: "rent-template::2026-12-30", templateId: "rent-template", name: "Rent", amount: 10000, paidAmount: 4000, kind: "Expense", dueDate: "2026-12-30", status: "partial", payments: [{ amount: 4000 }] },
      ],
    });
    render(<CalendarWorkspace onOpenTransaction={vi.fn()} onOpenPlanning={vi.fn()} />);
    expect(screen.getByRole("gridcell", { name: "2026-12-30, 1 events" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("gridcell", { name: "2026-12-30, 1 events" }));
    expect(screen.getByText("Partial")).toBeInTheDocument();
    expect(screen.getAllByText(/₹6,000/)).toHaveLength(2); // Calendar remaining amount + forecast total; event count below guards against duplicate occurrences.
    expect(screen.getByText("1 planned event(s) in the selected horizon.")).toBeInTheDocument();
  });


  it("uses an inclusive horizon of exactly 30 calendar days", () => {
    const now = new Date();
    const start = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const shift = (date: string, days: number) => {
      const value = new Date(`${date}T00:00:00Z`);
      value.setUTCDate(value.getUTCDate() + days);
      return value.toISOString().slice(0, 10);
    };
    setSharedPlanningRecords({
      paymentCommitments: [
        { id: "inside-horizon", name: "Inside horizon", amount: 100, dueDate: shift(start, 29), status: "pending" },
        { id: "outside-horizon", name: "Outside horizon", amount: 200, dueDate: shift(start, 30), status: "pending" },
      ],
    });
    render(<CalendarWorkspace onOpenTransaction={vi.fn()} onOpenPlanning={vi.fn()} />);
    expect(screen.getByText("1 planned event(s) in the selected horizon.")).toBeInTheDocument();
    expect(screen.getByText(/₹100(?:\.00)?/)).toBeInTheDocument();
    expect(screen.queryByText(/₹300(?:\.00)?/)).not.toBeInTheDocument();
  });

});
