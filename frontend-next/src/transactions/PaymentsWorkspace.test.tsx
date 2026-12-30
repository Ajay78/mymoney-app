import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import PaymentsWorkspace from "./PaymentsWorkspace";
import { getWorkspaceSnapshot, resetTransactionWorkspaceStore, setSharedPlanningRecords } from "./store";

describe("FM-01F Payments & Recurring workspace", () => {
  beforeEach(() => { resetTransactionWorkspaceStore(); });
  afterEach(() => { cleanup(); resetTransactionWorkspaceStore(); });

  it("keeps both planning tabs inside the scoped workspace in dark mode", () => {
    const { container } = render(
      <div className="app-shell" data-theme="dark">
        <PaymentsWorkspace />
      </div>,
    );
    expect(container.querySelector(".payments-workspace")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "One-time payments" })).toHaveAttribute("aria-selected", "true");
    fireEvent.click(screen.getByRole("tab", { name: "Recurring reminders" }));
    expect(screen.getByRole("tab", { name: "Recurring reminders" })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("button", { name: /Generate next 12 months/i })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Occurrence history" })).toBeInTheDocument();
    expect(screen.getByText(/Upcoming dates appear automatically in Calendar/i)).toBeInTheDocument();
  });

  it("does not preselect a reminder's funding account as the actual payment source", () => {
    setSharedPlanningRecords({
      paymentCommitments: [{ id: "insurance", name: "Health insurance", amount: 7300, dueDate: "2026-12-30", accountId: "acc-bank-1", status: "pending" }],
    });
    render(<PaymentsWorkspace />);
    fireEvent.click(screen.getByRole("button", { name: "Record payment" }));
    expect(screen.getByLabelText("Actual payment source")).toHaveValue("account");
    expect(screen.getByLabelText("Paid from")).toHaveValue("");
    fireEvent.change(screen.getByLabelText("Actual payment source"), { target: { value: "external" } });
    expect(screen.queryByLabelText("Paid from")).not.toBeInTheDocument();
    expect(screen.getByText(/does not debit a bank account or create a card balance/i)).toBeInTheDocument();
  });

  it("shows every commitment payment with its own reversal action", () => {
    setSharedPlanningRecords({
      paymentCommitments: [{
        id: "insurance", name: "Health insurance", amount: 7300, dueDate: "2026-12-30",
        paidAmount: 7300, status: "paid",
        payments: [
          { paymentId: "insurance-part-1", amount: 3000, date: "2026-12-20", source: "external" },
          { paymentId: "insurance-part-2", amount: 4300, date: "2026-12-29", source: "external" },
        ],
      }],
    });
    render(<PaymentsWorkspace />);
    expect(screen.getByText("Payment history · 2")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Undo payment" })).toHaveLength(2);
    expect(screen.getByText(/External payment/)).toBeInTheDocument();
  });

  it("keeps recurring reminders as templates without creating future occurrence placeholders", () => {
    setSharedPlanningRecords({ recurringTemplates: [{ id: "rent-template", name: "Rent", amount: 10000, nextDueDate: "2026-12-28", frequency: "monthly", kind: "Expense", active: true, endMode: "forever" }] });
    const before = getWorkspaceSnapshot();
    render(<PaymentsWorkspace />);
    fireEvent.click(screen.getByRole("tab", { name: "Recurring reminders" }));
    expect(screen.getByText("Rent")).toBeInTheDocument();
    expect(getWorkspaceSnapshot().recurringOccurrences).toEqual(before.recurringOccurrences);
  });

  it("opens the recurring form without posting a transaction", () => {
    const transactionsBefore = JSON.stringify(getWorkspaceSnapshot().transactions);
    render(<PaymentsWorkspace />);
    fireEvent.click(screen.getByRole("tab", { name: "Recurring reminders" }));
    fireEvent.click(screen.getByRole("button", { name: /Add recurring reminder/ }));
    expect(screen.getByRole("heading", { name: "Create recurring reminder" })).toBeInTheDocument();
    expect(screen.getByLabelText("Description")).toBeInTheDocument();
    expect(JSON.stringify(getWorkspaceSnapshot().transactions)).toBe(transactionsBefore);
  });
});
