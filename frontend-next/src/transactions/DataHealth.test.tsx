import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import DataHealth from "./DataHealth";
import { getWorkspaceSnapshot, resetTransactionWorkspaceStore, setSharedTransactions } from "./store";

describe("FM-01E Data Health workspace", () => {
  afterEach(() => { cleanup(); resetTransactionWorkspaceStore(); });

  it("opens a flagged transaction and keeps review decisions without changing the source record", () => {
    const broken = { id: "health-broken", kind: "Expense", amount: 0, date: "not-a-date", title: "Broken record", category: "Other", accountId: "missing-account" };
    setSharedTransactions([...getWorkspaceSnapshot().transactions, broken]);
    const onOpenTransaction = vi.fn(), onOpenLoan = vi.fn();
    render(<DataHealth onOpenTransaction={onOpenTransaction} onOpenLoan={onOpenLoan} />);
    const finding = screen.getByText("Invalid transaction amount").closest("article") as HTMLElement;
    fireEvent.click(within(finding).getByRole("button", { name: "Open record" }));
    expect(onOpenTransaction).toHaveBeenCalledWith("health-broken");
    fireEvent.click(within(finding).getByRole("button", { name: "Mark expected" }));
    expect(getWorkspaceSnapshot().dataHealthReviews).toMatchObject([{ key: expect.any(String), status: "expected", title: "Invalid transaction amount" }]);
    expect(getWorkspaceSnapshot().transactions.find(item => item.id === broken.id)).toMatchObject(broken);
    expect(screen.getByText("Reviewed checks")).toBeInTheDocument();
  });

  it("supports restoring a reviewed finding to active checks", () => {
    const broken = { id: "health-again", kind: "Expense", amount: 0, date: "2026-12-01", title: "Needs review", category: "Other", accountId: "acc-bank-1" };
    setSharedTransactions([...getWorkspaceSnapshot().transactions, broken]);
    render(<DataHealth onOpenTransaction={vi.fn()} onOpenLoan={vi.fn()} />);
    const finding = screen.getByText("Invalid transaction amount").closest("article") as HTMLElement;
    fireEvent.click(within(finding).getByRole("button", { name: "Dismiss" }));
    fireEvent.click(screen.getByText("Reviewed checks"));
    fireEvent.click(screen.getByRole("button", { name: "Show again" }));
    expect(screen.getByText("Invalid transaction amount")).toBeInTheDocument();
  });

  it("records Keep both for a possible duplicate without changing either transaction", () => {
    const base = getWorkspaceSnapshot().transactions;
    const a = { ...base[1], id: "duplicate-a", amount: 1200, date: "2026-12-01", title: "Groceries" };
    const b = { ...base[1], id: "duplicate-b", amount: 1200, date: "2026-12-02", title: "Groceries" };
    setSharedTransactions([...base, a, b]);
    render(<DataHealth onOpenTransaction={vi.fn()} onOpenLoan={vi.fn()} />);
    const pair = screen.getByText(/Match .* confidence/).closest("article") as HTMLElement;
    fireEvent.click(within(pair).getByRole("button", { name: "Keep both" }));
    expect(getWorkspaceSnapshot().duplicateReviews).toHaveLength(1);
    expect(getWorkspaceSnapshot().transactions.filter(item => item.id === a.id || item.id === b.id)).toEqual([a, b]);
  });

  it("opens a selected Lending repayment directly in its editor", () => {
    const onOpenLoan = vi.fn();
    render(<DataHealth onOpenTransaction={vi.fn()} onOpenLoan={onOpenLoan} />);
    // The synthetic workspace includes a linked repayment whose data can be inspected by Data Health.
    const loan = getWorkspaceSnapshot().lendingLoans[0];
    expect(loan).toBeDefined();
    // A malformed linked repayment is surfaced with the nested source identity.
    const repayment = (loan.repayments as Record<string, unknown>[])[0];
    expect(repayment).toBeDefined();
    // The callback is exercised by a finding targeted at the repayment after a synthetic inconsistency is introduced.
    const badLoan = { ...loan, repayments: [{ ...repayment, principal: -1 }] };
    const nextLoans = getWorkspaceSnapshot().lendingLoans.map(item => item.id === loan.id ? badLoan : item);
    // The store's lending setter is intentionally invoked through the exported module API.
    return import("./store").then(({ setSharedLendingRecords }) => {
      setSharedLendingRecords({ lendingLoans: nextLoans });
      cleanup();
      render(<DataHealth onOpenTransaction={vi.fn()} onOpenLoan={onOpenLoan} />);
      const row = screen.getByText("Invalid repayment amounts").closest("article") as HTMLElement;
      fireEvent.click(within(row).getByRole("button", { name: "Open record" }));
      expect(onOpenLoan).toHaveBeenCalledWith(loan.id, repayment.id);
    });
  });
});
