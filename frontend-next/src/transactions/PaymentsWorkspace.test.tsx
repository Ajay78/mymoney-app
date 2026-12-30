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
    expect(screen.getAllByText(/External payment/)).toHaveLength(2);
  });

  it("materializes due recurring dates and exposes Make payment and Mark missed actions", () => {
    const current = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const due = new Date(current + "T00:00:00Z");
    due.setUTCDate(due.getUTCDate() - 1);
    const dueDate = due.toISOString().slice(0, 10);
    setSharedPlanningRecords({ recurringTemplates: [{ id: "rent-template", name: "Rent", amount: 10000, nextDueDate: dueDate, startDate: dueDate, frequency: "monthly", kind: "Expense", active: true, endMode: "forever" }] });
    render(<PaymentsWorkspace />);
    fireEvent.click(screen.getByRole("tab", { name: "Recurring reminders" }));
    expect(screen.getAllByText("Rent").length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: "Due & upcoming occurrences" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Make payment" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: "Mark missed" }).length).toBeGreaterThan(0);
    expect(getWorkspaceSnapshot().recurringOccurrences.some(item => item.id === "rent-template::" + dueDate)).toBe(true);
  });



  it("keeps overdue and next-30-day occurrences visible while allowing the full 90-day queue", () => {
    const current = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const date = (offset: number) => {
      const value = new Date(current + "T00:00:00Z");
      value.setUTCDate(value.getUTCDate() + offset);
      return value.toISOString().slice(0, 10);
    };
    setSharedPlanningRecords({
      recurringOccurrences: [
        { id: "past-due", name: "Past due", amount: 100, dueDate: date(-5), status: "pending" },
        { id: "soon-due", name: "Soon due", amount: 200, dueDate: date(20), status: "pending" },
        { id: "later-due", name: "Later due", amount: 300, dueDate: date(60), status: "pending" },
      ],
    });
    render(<PaymentsWorkspace />);
    fireEvent.click(screen.getByRole("tab", { name: "Recurring reminders" }));
    expect(screen.getByText("Past due")).toBeInTheDocument();
    expect(screen.getByText("Soon due")).toBeInTheDocument();
    expect(screen.queryByText("Later due")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /View all upcoming \(1 more\)/i }));
    expect(screen.getByText("Later due")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Show next 30 days" })).not.toBeInTheDocument();
  });

  it("materializes occurrences when recurring templates arrive after the workspace first mounts", () => {
    const current = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const due = new Date(current + "T00:00:00Z");
    due.setUTCDate(due.getUTCDate() - 1);
    const dueDate = due.toISOString().slice(0, 10);
    render(<PaymentsWorkspace />);
    setSharedPlanningRecords({
      recurringTemplates: [{ id: "hydrated-quarterly", name: "Quarterly insurance", amount: 7300, nextDueDate: dueDate, startDate: dueDate, frequency: "quarterly", kind: "Expense", active: true, endMode: "forever" }],
    });
    fireEvent.click(screen.getByRole("tab", { name: "Recurring reminders" }));
    expect(screen.getByRole("heading", { name: "Due & upcoming occurrences" })).toBeInTheDocument();
    expect(screen.getAllByText("Quarterly insurance").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Make payment" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mark missed" })).toBeInTheDocument();
    const makePayment = screen.getAllByRole("button", { name: "Make payment" })[0];
    fireEvent.click(makePayment);
    const occurrenceTile = makePayment.closest("article");
    expect(occurrenceTile?.querySelector("form.occurrence-payment-form")).toBeInTheDocument();
    expect(occurrenceTile?.querySelector("h3")).toHaveTextContent("Record payment · Quarterly insurance");
    expect(getWorkspaceSnapshot().recurringOccurrences.some(item => item.id === "hydrated-quarterly::" + dueDate)).toBe(true);
  });

  it("records a recurring occurrence as externally paid without creating an Activity transaction", () => {
    const current = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const due = new Date(current + "T00:00:00Z");
    due.setUTCDate(due.getUTCDate() - 1);
    const dueDate = due.toISOString().slice(0, 10);
    setSharedPlanningRecords({ recurringTemplates: [{ id: "rent-template", name: "Rent", amount: 10000, nextDueDate: dueDate, startDate: dueDate, frequency: "monthly", kind: "Expense", active: true, endMode: "forever" }] });
    render(<PaymentsWorkspace />);
    fireEvent.click(screen.getByRole("tab", { name: "Recurring reminders" }));
    fireEvent.click(screen.getAllByRole("button", { name: "Make payment" })[0]);
    fireEvent.change(screen.getByLabelText("Amount paid (₹)"), { target: { value: "10000" } });
    fireEvent.change(screen.getByLabelText("Actual payment source"), { target: { value: "external" } });
    const beforeTransactions = getWorkspaceSnapshot().transactions.length;
    fireEvent.click(screen.getByRole("button", { name: "Record payment" }));
    const occurrence = getWorkspaceSnapshot().recurringOccurrences.find(item => item.id === "rent-template::" + dueDate);
    expect(occurrence?.status).toBe("paid");
    expect(occurrence?.paidAmount).toBe(10000);
    expect(getWorkspaceSnapshot().transactions).toHaveLength(beforeTransactions);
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
