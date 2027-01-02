import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LendingWorkspace from "./LendingWorkspace";
import { getLendingInterestPosition } from "../domain/lending-interest";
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

  const expandBorrowerLoans = () => {
    const toggle = screen.queryByRole("button", { name: /View loan details/ });
    if (toggle) fireEvent.click(toggle);
  };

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

  it("shows an in-form borrower picker and reuses the selected borrower's mobile number", () => {
    setSharedLendingRecords({ lendingLoans: [
      { id: "existing-borrower-loan", borrower: "Asha Sharma", borrowerPhone: "9876543210", principal: 2500, date: "2026-02-01", repayments: [] },
    ] });
    render(<LendingWorkspace />);
    fireEvent.click(screen.getByRole("button", { name: /New loan/i }));
    const borrowerInput = screen.getByRole("combobox", { name: "Borrower name" });
    fireEvent.change(borrowerInput, { target: { value: "Asha" } });
    const suggestion = screen.getByRole("option", { name: /Asha Sharma.*9876543210/ });
    expect(suggestion).toBeInTheDocument();
    // Mobile Safari may blur the input as the user taps a suggestion; keep the list
    // mounted long enough for the option click to be delivered.
    fireEvent.blur(borrowerInput);
    fireEvent.click(suggestion);
    expect(borrowerInput).toHaveValue("Asha Sharma");
    expect(screen.getByLabelText("Mobile number (optional)")).toHaveValue("9876543210");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("shows settled loans in the default All view", () => {
    setSharedLendingRecords({ lendingLoans: [{
      id: "settled-loan",
      borrower: "Settled Test Borrower",
      principal: 1000,
      date: "2026-01-10",
      repayments: [{ id: "settled-repayment", principal: 1000, interest: 0, date: "2026-02-10" }],
    }] });
    const { container } = render(<LendingWorkspace />);
    const borrowerGroup = container.querySelector(".lend-borrower-group");
    expect(borrowerGroup).toBeInTheDocument();
    expect(borrowerGroup).toHaveTextContent("Settled Test Borrower");
    expandBorrowerLoans();
    expect(borrowerGroup?.querySelector(".lend-loan-card")).toHaveTextContent("Settled");
  });

  it("explains empty Pool activity and reconciliation history", () => {
    render(<LendingWorkspace />);
    fireEvent.click(screen.getByRole("button", { name: "Lending Pool" }));
    expect(screen.getByText(/No Pool activity yet/)).toBeInTheDocument();
    expect(screen.getByText(/No reconciliation snapshots yet/)).toBeInTheDocument();
  });

  it("shows the opening balance baseline and labels reconciliation variance", () => {
    setSharedLendingRecords({
      lendingPoolOpeningBalance: { id: "pool-opening", amount: 500, date: "2026-12-01", note: "Opening count" },
      lendingPoolReconciliations: [
        { id: "pool-match", date: "2026-12-10", countedBalance: 500, calculatedBalance: 500, difference: 0 },
        { id: "pool-surplus", date: "2026-12-11", countedBalance: 550, calculatedBalance: 500, difference: 50 },
        { id: "pool-shortfall", date: "2026-12-12", countedBalance: 450, calculatedBalance: 500, difference: -50 },
      ],
    });
    render(<LendingWorkspace />);
    fireEvent.click(screen.getByRole("button", { name: "Lending Pool" }));
    expect(screen.getByText("Opening balance")).toBeInTheDocument();
    expect(screen.getByText("Matched")).toBeInTheDocument();
    expect(screen.getByText("Surplus counted")).toBeInTheDocument();
    expect(screen.getByText("Shortfall counted")).toBeInTheDocument();
  });

  it("previews and confirms an opening-balance correction without rewriting reconciliation snapshots", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    setSharedLendingRecords({
      lendingPoolOpeningBalance: { id: "opening-correction", amount: 500, date: "2026-12-01", note: "Original count" },
      lendingPoolFunds: [{ id: "fund-after-opening", amount: 100, date: "2026-12-10", sourceMode: "Cash", accountId: null, note: "Cash funding" }],
      lendingPoolReconciliations: [{ id: "historic-snapshot", date: "2026-12-12", countedBalance: 600, calculatedBalance: 600, difference: 0, createdAt: "2026-12-12T12:00:00.000Z" }],
    });
    render(<LendingWorkspace />);
    fireEvent.click(screen.getByRole("button", { name: "Lending Pool" }));
    fireEvent.click(screen.getByRole("button", { name: "Set opening balance" }));
    fireEvent.change(screen.getByLabelText("Opening balance (₹)"), { target: { value: "700" } });
    fireEvent.change(screen.getByLabelText("Effective from"), { target: { value: "2026-12-15" } });
    const preview = screen.getByText("Correction preview").parentElement!;
    expect(preview).toHaveTextContent("Current Pool balance₹600.00");
    expect(preview).toHaveTextContent("After correction₹800.00");
    fireEvent.click(screen.getByRole("button", { name: "Review correction" }));
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining("1 reconciliation snapshot(s)"));
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining("will remain as originally recorded"));
    const saved = getWorkspaceSnapshot();
    expect(saved.lendingPoolOpeningBalance).toMatchObject({ id: "opening-correction", amount: 700, date: "2026-12-15" });
    expect(saved.lendingPoolReconciliations[0]).toMatchObject({ id: "historic-snapshot", calculatedBalance: 600, difference: 0 });
  });

  it("cancels an opening-balance correction without changing the existing baseline", () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    setSharedLendingRecords({ lendingPoolOpeningBalance: { id: "opening-stays", amount: 500, date: "2026-12-01", note: "Keep me" } });
    render(<LendingWorkspace />);
    fireEvent.click(screen.getByRole("button", { name: "Lending Pool" }));
    fireEvent.click(screen.getByRole("button", { name: "Set opening balance" }));
    fireEvent.change(screen.getByLabelText("Opening balance (₹)"), { target: { value: "900" } });
    fireEvent.click(screen.getByRole("button", { name: "Review correction" }));
    expect(getWorkspaceSnapshot().lendingPoolOpeningBalance).toMatchObject({ id: "opening-stays", amount: 500, date: "2026-12-01" });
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
  it("keeps optional loan fields optional and restores legacy purpose choices", () => {
    render(<LendingWorkspace />);
    fireEvent.click(screen.getByRole("button", { name: /New loan/ }));
    expect(screen.getByLabelText("Mobile number (optional)")).not.toBeRequired();
    const purpose = screen.getByLabelText("PURPOSE (OPTIONAL)") as HTMLSelectElement;
    expect(purpose).not.toBeRequired();
    expect(Array.from(purpose.options).map(option => option.textContent)).toEqual([
      "Select purpose", "Personal", "Emergency", "Business", "Education", "Other",
    ]);
  });

  it("clears the previous loan identity before opening another loan", () => {
    render(<LendingWorkspace />);
    fireEvent.click(screen.getByRole("button", { name: /New loan/ }));
    fireEvent.change(screen.getByLabelText("Borrower name"), { target: { value: "First borrower" } });
    fireEvent.change(screen.getByLabelText("Principal lent (₹)"), { target: { value: "1000" } });
    fireEvent.submit(screen.getByLabelText("Borrower name").closest("form")!);
    fireEvent.click(screen.getByRole("button", { name: /New loan/ }));
    expect(screen.getByLabelText("Principal lent (₹)")).not.toBeDisabled();
  });

  it("accepts a manual full-interest period when a loan is repaid early", () => {
    const accountId = getWorkspaceSnapshot().accounts.find(account => account.type !== "Cash")!.id;
    const now = new Date();
    const date = [now.getFullYear(), String(now.getMonth()+1).padStart(2,"0"), String(now.getDate()).padStart(2,"0")].join("-");
    setSharedLendingRecords({ lendingLoans: [{
      id: "early-full-interest-loan", borrower: "Early repayment borrower", principal: 1000,
      date, monthlyInterestRate: 2, paymentMode: "Account", accountId, repayments: [],
    }] });
    render(<LendingWorkspace />);
    expandBorrowerLoans();
    fireEvent.click(screen.getByRole("button", { name: /Repayment/ }));
    fireEvent.change(screen.getByLabelText("Principal received (₹)"), { target: { value: "1000" } });
    fireEvent.change(screen.getByLabelText("Interest actually received (₹)"), { target: { value: "20" } });
    fireEvent.change(screen.getByLabelText("Months since last principal repayment (0.5 steps)"), { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: "Save repayment" }));
    expect(screen.queryByText(/cannot exceed the date-based elapsed months/)).not.toBeInTheDocument();
    const saved = getWorkspaceSnapshot().lendingLoans.find(loan => loan.id === "early-full-interest-loan")!;
    expect(saved.repayments).toHaveLength(1);
    const repayment = (saved.repayments as Array<Record<string, unknown>>)[0];
    expect(repayment).toMatchObject({ principal: 1000, interest: 20, interestMonths: 1, interestDue: 20 });
  });

  it("selects the actual Cash Wallet account when repayment mode changes to Cash", () => {
    const accountId = getWorkspaceSnapshot().accounts.find(account => account.type !== "Cash")!.id;
    const cashWallet = getWorkspaceSnapshot().accounts.find(account => account.type === "Cash")!;
    const now = new Date();
    const date = [now.getFullYear(), String(now.getMonth()+1).padStart(2,"0"), String(now.getDate()).padStart(2,"0")].join("-");
    setSharedLendingRecords({ lendingLoans: [{
      id: "cash-wallet-repayment-loan", borrower: "Cash repayment borrower", principal: 1000,
      date, monthlyInterestRate: 0, paymentMode: "Account", accountId, repayments: [],
    }] });
    render(<LendingWorkspace />);
    expandBorrowerLoans();
    fireEvent.click(screen.getByRole("button", { name: /Repayment/ }));
    const selects = screen.getByRole("dialog").querySelectorAll("select");
    expect(selects).toHaveLength(2);
    fireEvent.change(selects[0], { target: { value: "Cash" } });
    expect(selects[1]).toHaveValue(cashWallet.id);
    expect(selects[1].selectedOptions[0].textContent).toContain(cashWallet.name);
    fireEvent.change(screen.getByLabelText("Principal received (₹)"), { target: { value: "1000" } });
    fireEvent.change(screen.getByLabelText("Interest actually received (₹)"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Months since last principal repayment (0.5 steps)"), { target: { value: "0" } });
    fireEvent.click(screen.getByRole("button", { name: "Save repayment" }));
    const saved = getWorkspaceSnapshot().lendingLoans.find(loan => loan.id === "cash-wallet-repayment-loan")!;
    const repayment = (saved.repayments as Array<Record<string, unknown>>)[0];
    expect(repayment.paymentMode).toBe("Cash");
    expect(repayment.accountId).toBe(cashWallet.id);
  });

  it("adds Pool funds from the actual Cash Wallet account", () => {
    const cashWallet = getWorkspaceSnapshot().accounts.find(account => account.type === "Cash")!;
    render(<LendingWorkspace />);
    fireEvent.click(screen.getByRole("button", { name: /Add funds/ }));
    const dialog = screen.getByRole("dialog");
    const sourceSelect = dialog.querySelector("select") as HTMLSelectElement;
    expect(sourceSelect).toHaveValue("Account");
    expect(Array.from(sourceSelect.options).map(option => option.textContent)).toContain("Cash Wallet");
    fireEvent.change(sourceSelect, { target: { value: "Cash" } });
    expect(sourceSelect).toHaveValue("Cash");
    fireEvent.change(screen.getByLabelText("Amount (₹)"), { target: { value: "100" } });
    fireEvent.click(screen.getByRole("button", { name: "Add to Pool" }));
    const saved = getWorkspaceSnapshot();
    const fund = saved.lendingPoolFunds[saved.lendingPoolFunds.length - 1] as Record<string, unknown>;
    expect(fund.sourceMode).toBe("Cash");
    expect(fund.accountId).toBe(cashWallet.id);
  });

  it("opens the exact nested repayment editor from a Data Health finding", () => {
    const loan = { id: "focus-loan", borrower: "Focus borrower", principal: 1000, date: "2026-12-01", monthlyInterestRate: 2, paymentMode: "Account", accountId: "acc-bank-1", repayments: [{ id: "focus-repayment", principal: 100, interest: 20, date: "2026-12-10", paymentMode: "Account", accountId: "acc-bank-1", interestMonths: 1 }] };
    setSharedLendingRecords({ lendingLoans: [loan] });
    const handled = vi.fn();
    render(<LendingWorkspace focusLoanId={loan.id} focusRepaymentId="focus-repayment" onFocusHandled={handled} />);
    expect(screen.getByRole("heading", { name: "Edit repayment" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save repayment" })).toBeInTheDocument();
    expect(handled).toHaveBeenCalled();
  });

  it("does not preselect an account when opening a repayment with a broken account reference", () => {
    const loan = { id: "missing-account-loan", borrower: "Unlinked borrower", principal: 1000, date: "2026-12-01", monthlyInterestRate: 0, paymentMode: "Account", accountId: null, repayments: [{ id: "missing-account-repayment", principal: 100, interest: 0, date: "2026-12-10", paymentMode: "Account", accountId: null }] };
    setSharedLendingRecords({ lendingLoans: [loan] });
    render(<LendingWorkspace focusLoanId={loan.id} focusRepaymentId="missing-account-repayment" onFocusHandled={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Edit repayment" })).toBeInTheDocument();
    expect(screen.getByLabelText("RECEIVED INTO")).toHaveValue("");
  });

  it("supports a guided interest-only repayment without asking for elapsed months", () => {
    const accountId = getWorkspaceSnapshot().accounts.find(account => account.type !== "Cash")!.id;
    const now = new Date();
    const date = [now.getFullYear(), String(now.getMonth()+1).padStart(2,"0"), String(now.getDate()).padStart(2,"0")].join("-");
    setSharedLendingRecords({ lendingLoans: [{
      id: "interest-only-guided-loan", borrower: "Interest only borrower", principal: 6000,
      date, monthlyInterestRate: 2, paymentMode: "Account", accountId, repayments: [],
    }] });
    render(<LendingWorkspace />);
    expandBorrowerLoans();
    fireEvent.click(screen.getByRole("button", { name: /Repayment/ }));
    fireEvent.click(screen.getByRole("button", { name: "Interest only" }));
    expect(screen.queryByLabelText("Principal received (₹)")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Interest actually received (₹)")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Interest actually received (₹)"), { target: { value: "120" } });
    expect(screen.getByText("Principal remaining").parentElement).toHaveTextContent("₹6,000.00");
    fireEvent.click(screen.getByRole("button", { name: "Save repayment" }));
    const saved = getWorkspaceSnapshot().lendingLoans.find(loan => loan.id === "interest-only-guided-loan")!;
    const repayment = (saved.repayments as Array<Record<string, unknown>>)[0];
    expect(repayment.principal).toBe(0);
    expect(repayment.interest).toBe(120);
  });

  it("shows a precise repayment validation message for a future date", () => {
    const accountId = getWorkspaceSnapshot().accounts.find(account => account.type !== "Cash")!.id;
    const now = new Date();
    const date = [now.getFullYear(), String(now.getMonth()+1).padStart(2,"0"), String(now.getDate()).padStart(2,"0")].join("-");
    setSharedLendingRecords({ lendingLoans: [{
      id: "future-date-validation-loan", borrower: "Date validation borrower", principal: 1000,
      date, monthlyInterestRate: 0, paymentMode: "Account", accountId, repayments: [],
    }] });
    render(<LendingWorkspace />);
    expandBorrowerLoans();
    fireEvent.click(screen.getByRole("button", { name: /Repayment/ }));
    fireEvent.change(screen.getByLabelText("Principal received (₹)"), { target: { value: "100" } });
    const future = new Date(now.getFullYear(), now.getMonth(), now.getDate()+1);
    const futureDate = [future.getFullYear(), String(future.getMonth()+1).padStart(2,"0"), String(future.getDate()).padStart(2,"0")].join("-");
    fireEvent.change(screen.getByLabelText("Date received"), { target: { value: futureDate } });
    fireEvent.submit(screen.getByRole("button", { name: "Save repayment" }).closest("form")!);
    expect(screen.getByText("Repayment date cannot be in the future.")).toBeInTheDocument();
    expect(getWorkspaceSnapshot().lendingLoans.find(loan => loan.id === "future-date-validation-loan")!.repayments).toHaveLength(0);
  });

  it("shows a chronological loan activity timeline with remaining principal after each repayment", () => {
    setSharedLendingRecords({ lendingLoans: [{
      id: "timeline-loan", borrower: "Timeline Borrower", principal: 2000,
      date: "2026-12-01", monthlyInterestRate: 0, repayments: [
        { id: "timeline-repay-2", principal: 500, interest: 10, date: "2026-12-20" },
        { id: "timeline-repay-1", principal: 300, interest: 5, date: "2026-12-10" },
      ],
    }] });
    render(<LendingWorkspace />);
    expandBorrowerLoans();
    fireEvent.click(screen.getByText("Loan activity · 3 events"));
    const timeline = screen.getByText("Loan activity · 3 events").parentElement!;
    expect(timeline.textContent).toContain("Principal lent");
    expect(timeline.textContent).toContain("Principal remaining after event · ₹1,700.00");
    expect(timeline.textContent).toContain("Principal remaining after event · ₹1,200.00");
    expect(timeline.textContent!.indexOf("2026-12-10")).toBeLessThan(timeline.textContent!.indexOf("2026-12-20"));
  });

  it("distinguishes recovered principal from a loan with interest still pending", () => {
    setSharedLendingRecords({ lendingLoans: [{
      id: "pending-interest-settlement-loan", borrower: "Pending Interest Borrower", principal: 1000,
      date: "2026-11-01", monthlyInterestRate: 2,
      repayments: [{ id: "pending-interest-settlement-repayment", principal: 1000, interest: 0, interestDue: 40, date: "2026-12-01" }],
    }] });
    render(<LendingWorkspace />);
    expandBorrowerLoans();
    expect(screen.getByText("Principal recovered")).toBeInTheDocument();
    expect(screen.getByText("₹40.00 interest still pending.")).toBeInTheDocument();
  });

  it("records an interest discount separately from cash received and reduces future interest to remaining principal", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 26, 12));
    const accountId = getWorkspaceSnapshot().accounts.find(account => account.type !== "Cash")!.id;
    const date = "2026-11-26";
    setSharedLendingRecords({ lendingLoans: [{
      id: "interest-writeoff-loan", borrower: "Discount borrower", principal: 10000,
      date, monthlyInterestRate: 4, paymentMode: "Account", accountId, repayments: [],
    }] });
    render(<LendingWorkspace />);
    expandBorrowerLoans();
    fireEvent.click(screen.getByRole("button", { name: /Repayment/ }));
    fireEvent.change(screen.getByLabelText("Principal received (₹)"), { target: { value: "5000" } });
    fireEvent.change(screen.getByLabelText("Interest actually received (₹)"), { target: { value: "300" } });
    fireEvent.change(screen.getByLabelText("Months since last principal repayment (0.5 steps)"), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText("Interest discount / write-off (₹)"), { target: { value: "100" } });
    fireEvent.click(screen.getByRole("button", { name: "Save repayment" }));
    const saved = getWorkspaceSnapshot();
    const loan = saved.lendingLoans.find(item => item.id === "interest-writeoff-loan")!;
    const repayment = (loan.repayments as Array<Record<string, unknown>>)[0];
    expect(repayment).toMatchObject({ principal: 5000, interest: 300, interestDue: 400, interestWrittenOff: 100 });
    const linkedIncome = saved.transactions.find(transaction => (transaction as unknown as Record<string, unknown>).lendingRepaymentId === repayment.id);
    expect(linkedIncome?.amount).toBe(300);
    expect(getLendingInterestPosition(loan as never, "2026-12-26").principalOutstanding).toBe(5000);
    expect(getLendingInterestPosition(loan as never, "2026-12-26").pending).toBe(0);
    vi.useRealTimers();
  });

});
