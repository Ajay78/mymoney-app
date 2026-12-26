// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import CalendarWorkspace from "./CalendarWorkspace";
import { resetTransactionWorkspaceStore, setSharedPlanningRecords } from "./store";

describe("FM-01F Calendar and forecast", () => {
  beforeEach(() => resetTransactionWorkspaceStore());
  afterEach(() => cleanup());

  it("combines actual and scheduled events while keeping their actions distinct", () => {
    setSharedPlanningRecords({
      paymentCommitments: [{ id: "bill-calendar", name: "Electricity bill", amount: 1200, dueDate: "2026-12-28", status: "pending" }],
      recurringOccurrences: [{ id: "rent-calendar", templateId: "rent", name: "Rent", amount: 10000, kind: "Expense", dueDate: "2026-12-29", status: "upcoming", paidAmount: 0 }],
    });
    const onOpenTransaction = vi.fn();
    const onOpenPlanning = vi.fn();
    render(<CalendarWorkspace onOpenTransaction={onOpenTransaction} onOpenPlanning={onOpenPlanning} />);
    expect(screen.getByText("Sample salary credit")).toBeInTheDocument();
    expect(screen.getByText("Electricity bill")).toBeInTheDocument();
    expect(screen.getByText("Rent")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Open Activity" })[0]);
    expect(onOpenTransaction).toHaveBeenCalledWith("tx-1");
    fireEvent.click(screen.getAllByRole("button", { name: "Open planning" })[0]);
    expect(onOpenPlanning).toHaveBeenCalledOnce();
    expect(screen.getByText("Planned expenses")).toBeInTheDocument();
    expect(screen.getByText("2 planned event(s) in the selected horizon.")).toBeInTheDocument();
  });

  it("filters actual and scheduled events independently", () => {
    setSharedPlanningRecords({
      paymentCommitments: [{ id: "bill-calendar", name: "Electricity bill", amount: 1200, dueDate: "2026-12-28", status: "pending" }],
    });
    render(<CalendarWorkspace onOpenTransaction={vi.fn()} onOpenPlanning={vi.fn()} />);
    fireEvent.change(screen.getByRole("combobox", { name: "Calendar event filter" }), { target: { value: "actual" } });
    expect(screen.getByText("Sample salary credit")).toBeInTheDocument();
    expect(screen.queryByText("Electricity bill")).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: "Calendar event filter" }), { target: { value: "scheduled" } });
    expect(screen.getByText("Electricity bill")).toBeInTheDocument();
    expect(screen.queryByText("Sample salary credit")).not.toBeInTheDocument();
  });
});
