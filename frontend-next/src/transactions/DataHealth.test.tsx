import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import DataHealth from "./DataHealth";
import { getWorkspaceSnapshot, resetTransactionWorkspaceStore, setSharedLendingRecords, setSharedPlanningRecords, setSharedTransactions } from "./store";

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
    expect(getWorkspaceSnapshot().auditLog.at(-1)).toMatchObject({ entityType: "data-health-review", label: "Invalid transaction amount" });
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
    expect(getWorkspaceSnapshot().auditLog.at(-1)).toMatchObject({ entityType: "duplicate-review" });
    expect(getWorkspaceSnapshot().transactions.filter(item => item.id === a.id || item.id === b.id)).toEqual([a, b]);
  });

  it("opens a selected Lending repayment directly in its editor", () => {
    const onOpenLoan = vi.fn();
    const loan = { id: "health-loan", borrower: "Synthetic borrower", principal: 100, date: "2026-12-01", paymentMode: "Account", accountId: "acc-bank-1", repayments: [{ id: "health-repayment", principal: -1, interest: 10, date: "2026-12-02", paymentMode: "Account", accountId: "acc-bank-1" }] };
    setSharedLendingRecords({ lendingLoans: [loan] });
    render(<DataHealth onOpenTransaction={vi.fn()} onOpenLoan={onOpenLoan} />);
    const row = screen.getByText("Invalid repayment amounts").closest("article") as HTMLElement;
    fireEvent.click(within(row).getByRole("button", { name: "Open record" }));
    expect(onOpenLoan).toHaveBeenCalledWith(loan.id, "health-repayment");
  });

  it("opens the owning workspace for a cross-module finding", () => {
    setSharedPlanningRecords({ budgets: [{ id: "health-budget", month: "2026-13", category: "Food", amount: 100 }] });
    const onNavigate = vi.fn();
    render(<DataHealth onOpenTransaction={vi.fn()} onOpenLoan={vi.fn()} onNavigate={onNavigate} />);
    const finding = screen.getByText("Invalid budget month").closest("article") as HTMLElement;
    fireEvent.click(within(finding).getByRole("button", { name: "Open workspace" }));
    expect(onNavigate).toHaveBeenCalledWith("budgets");
  });


});
