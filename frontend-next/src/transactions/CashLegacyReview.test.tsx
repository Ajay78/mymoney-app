import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import CashLegacyReview from "./CashLegacyReview";
import { getWorkspaceSnapshot, getSharedTransactions, resetTransactionWorkspaceStore, reviewHistoricalCashEntry, setSharedLendingRecords, setSharedTransactions } from "./store";

describe("FM-01E historical Cash review", () => {
  afterEach(() => { cleanup(); resetTransactionWorkspaceStore(); });

  it("previews and links an unlinked Cash transaction with the chosen treatment", () => {
    const transaction = { id: "review-cash-expense", kind: "Expense", amount: 250, date: "2026-12-01", title: "Old cash purchase", category: "Other Expenses", accountId: null, paymentMode: "Cash" };
    setSharedTransactions([...getSharedTransactions(), transaction]);
    render(<CashLegacyReview />);
    const card = screen.getByText("Old cash purchase").closest("article") as HTMLElement;
    fireEvent.click(within(card).getByRole("button", { name: "Review entry" }));
    fireEvent.change(within(card).getByLabelText("Link to Cash Wallet"), { target: { value: "acc-cash-1" } });
    fireEvent.click(within(card).getByLabelText(/Link and include/));
    expect(within(card).getByText("After this decision")).toBeInTheDocument();
    fireEvent.click(within(card).getByRole("button", { name: "Link to wallet" }));
    expect(getSharedTransactions().find((item) => item.id === transaction.id)).toMatchObject({ accountId: "acc-cash-1", cashBalanceTreatment: "include" });
    expect(getWorkspaceSnapshot().cashLegacyReviews).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent("linked and recorded");
  });

  it("links a repayment and its interest record together without creating a second income", () => {
    const loan = { id: "review-loan", borrower: "Synthetic borrower", principal: 1000, date: "2026-11-01", paymentMode: "Account", accountId: "acc-bank-1", balanceAffecting: true, repayments: [{ id: "review-repay", principal: 200, interest: 20, date: "2026-12-01", paymentMode: "Cash", accountId: null, balanceAffecting: true }] };
    const interest = { id: "review-interest", kind: "Income", amount: 20, date: "2026-12-01", title: "Interest received", category: "Interest Received", accountId: null, paymentMode: "Cash", lendingLoanId: loan.id, lendingRepaymentId: "review-repay" };
    setSharedLendingRecords({ lendingLoans: [loan] });
    setSharedTransactions([...getSharedTransactions(), interest]);
    render(<CashLegacyReview />);
    const card = screen.getByText("Synthetic borrower").closest("article") as HTMLElement;
    fireEvent.click(within(card).getByRole("button", { name: "Review entry" }));
    fireEvent.change(within(card).getByLabelText("Link to Cash Wallet"), { target: { value: "acc-cash-1" } });
    fireEvent.click(within(card).getByRole("button", { name: "Link to wallet" }));
    const repayment = (getWorkspaceSnapshot().lendingLoans[0].repayments as Record<string, unknown>[])[0];
    expect(repayment).toMatchObject({ accountId: "acc-cash-1", cashBalanceTreatment: "exclude" });
    expect(getSharedTransactions().filter((item) => item.lendingRepaymentId === "review-repay")).toHaveLength(1);
    expect(getSharedTransactions().find((item) => item.id === interest.id)).toMatchObject({ accountId: "acc-cash-1", cashBalanceTreatment: "exclude" });
  });

  it("retains an intentionally unlinked decision and removes the item from the review queue", () => {
    setSharedTransactions([...getSharedTransactions(), { id: "review-left", kind: "Income", amount: 80, date: "2026-12-02", title: "Unlinked cash income", category: "Other Income", accountId: null, paymentMode: "Cash" }]);
    render(<CashLegacyReview />);
    const card = screen.getByText("Unlinked cash income").closest("article") as HTMLElement;
    fireEvent.click(within(card).getByRole("button", { name: "Review entry" }));
    fireEvent.click(within(card).getByRole("button", { name: "Leave unlinked" }));
    expect(getSharedTransactions().find((item) => item.id === "review-left")).toMatchObject({ accountId: null });
    expect(getWorkspaceSnapshot().cashLegacyReviews).toMatchObject([{ key: "transaction:review-left", status: "left_unlinked" }]);
    expect(screen.queryByText("Unlinked cash income")).not.toBeInTheDocument();
  });

  it("preserves an explicit non-balance-affecting repayment flag and explains the unchanged preview", () => {
    setSharedLendingRecords({ lendingLoans: [{ id: "review-legacy-loan", borrower: "Historical borrower", principal: 500, date: "2026-11-01", paymentMode: "Account", accountId: "acc-bank-1", repayments: [{ id: "review-legacy-repay", principal: 100, interest: 10, date: "2026-12-01", paymentMode: "Cash", accountId: null, balanceAffecting: false }] }] });
    render(<CashLegacyReview />);
    const card = screen.getByText("Historical borrower").closest("article") as HTMLElement;
    fireEvent.click(within(card).getByRole("button", { name: "Review entry" }));
    fireEvent.change(within(card).getByLabelText("Link to Cash Wallet"), { target: { value: "acc-cash-1" } });
    fireEvent.click(within(card).getByLabelText(/Link and include/));
    expect(within(card).getByText(/explicitly marked as non-balance-affecting/)).toBeInTheDocument();
    expect(within(card).getByText("After this decision").nextElementSibling).toHaveTextContent("₹8,650");
  });
});
