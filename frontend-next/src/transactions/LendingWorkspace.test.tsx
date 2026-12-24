import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import LendingWorkspace from "./LendingWorkspace";
import { getWorkspaceSnapshot, resetTransactionWorkspaceStore, setSharedLendingRecords } from "./store";

describe("Personal Lending workspace presentation", () => {
  beforeEach(() => {
    if (!HTMLDialogElement.prototype.showModal) HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
    if (!HTMLDialogElement.prototype.close) HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); this.dispatchEvent(new Event("close")); };
  });
  afterEach(() => {
    cleanup();
    resetTransactionWorkspaceStore();
  });

  it("shows the new overview hierarchy without changing the workspace data", () => {
    const before = getWorkspaceSnapshot();
    render(<LendingWorkspace />);
    expect(screen.getByRole("heading", { name: "Personal Lending" })).toBeInTheDocument();
    expect(screen.getByText("TOTAL PRINCIPAL OUTSTANDING")).toBeInTheDocument();
    expect(screen.getByText("AVAILABLE LENDING POOL")).toBeInTheDocument();
    expect(screen.getByText("PRINCIPAL LENT")).toBeInTheDocument();
    expect(screen.getByText("PRINCIPAL RECOVERED")).toBeInTheDocument();
    expect(screen.getByText("INTEREST RECEIVED")).toBeInTheDocument();
    expect(screen.getByText("ACTIVE LOANS")).toBeInTheDocument();
    expect(getWorkspaceSnapshot()).toEqual(before);
  });

  it("shows settled loans in the default All view", () => {
    setSharedLendingRecords({ lendingLoans: [{
      id: "settled-loan",
      borrower: "Settled Test Borrower",
      principal: 1000,
      date: "2026-01-10",
      repayments: [{ id: "settled-repayment", principal: 1000, interest: 0, date: "2026-02-10" }],
    }] });
    render(<LendingWorkspace />);
    expect(screen.getByText("Settled Test Borrower")).toBeInTheDocument();
    expect(screen.getByText("Settled Test Borrower").closest(".lend-loan-card")).toHaveTextContent("Settled");
  });

  it("explains empty Pool activity and reconciliation history", () => {
    render(<LendingWorkspace />);
    fireEvent.click(screen.getByRole("button", { name: "Lending Pool" }));
    expect(screen.getByText(/No Pool activity yet/)).toBeInTheDocument();
    expect(screen.getByText(/No reconciliation snapshots yet/)).toBeInTheDocument();
  });

  it("uses the shared design-system dialog and form controls for New loan and Add funds", () => {
    render(<LendingWorkspace />);
    fireEvent.click(screen.getByRole("button", { name: /New loan/ }));
    expect(screen.getByRole("dialog")).toHaveClass("ds-dialog");
    expect(screen.getByLabelText("Borrower name").closest("form")).toHaveClass("lend-form");
    expect(screen.getByLabelText("Borrower name")).toHaveClass("ds-input");
    expect(screen.getByRole("button", { name: "Save loan" })).toHaveClass("ds-button");
    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));
    fireEvent.click(screen.getByRole("button", { name: /Add funds/ }));
    expect(screen.getByRole("heading", { name: "Add funds to Lending Pool" })).toBeInTheDocument();
    expect(screen.getByLabelText("Amount (₹)").closest("form")).toHaveClass("lend-form");
    expect(screen.getByLabelText("Amount (₹)")).toHaveClass("ds-input");
  });
});
