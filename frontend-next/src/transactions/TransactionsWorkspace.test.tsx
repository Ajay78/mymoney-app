import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import TransactionsWorkspace from "./TransactionsWorkspace";
import { getSharedTransactions, resetTransactionWorkspaceStore, setSharedTransactions, setSharedLendingRecords, reviewHistoricalCashEntry, getWorkspaceSnapshot, setSharedAccounts, setSharedCashAdjustments, setSharedReconciliations } from "./store";

describe("FM-01E accounts and activity workspace", () => {
  afterEach(() => { cleanup(); resetTransactionWorkspaceStore(); });

  it("edits account purpose through the purpose dropdown", () => {
    render(<TransactionsWorkspace mode="accounts" />);
    fireEvent.click(screen.getAllByRole("button", { name: "Edit" })[0]);
    const purpose = screen.getByRole("combobox", { name: "Purpose" });
    fireEvent.change(purpose, { target: { value: "Emergency fund" } });
    fireEvent.click(screen.getByRole("button", { name: "Save details" }));
    expect(getWorkspaceSnapshot().accounts.find((account) => account.id === "acc-bank-1")?.purpose).toBe("Emergency fund");
  });

  it("adds money directly from an account as income without leaving Accounts", () => {
    render(<TransactionsWorkspace mode="accounts" />);
    const primary = screen.getByText("Primary savings").closest(".tw-account-card");
    expect(primary).not.toBeNull();
    fireEvent.click(within(primary as HTMLElement).getByRole("button", { name: "Details" }));
    fireEvent.click(within(primary as HTMLElement).getByRole("button", { name: /Add money/ }));
    expect(screen.getByRole("heading", { name: "Add money to account" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Amount (₹)"), { target: { value: "1000" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Cashback credit" } });
    fireEvent.click(screen.getByRole("button", { name: "Save transaction" }));
    const added = getWorkspaceSnapshot().transactions.find((transaction) => transaction.title === "Cashback credit");
    expect(added).toMatchObject({ kind: "Income", amount: 1000, accountId: "acc-bank-1" });
  });

  it("supports adding money to an account by transfer without classifying it as income", () => {
    render(<TransactionsWorkspace mode="accounts" />);
    const primary = screen.getByText("Primary savings").closest(".tw-account-card");
    expect(primary).not.toBeNull();
    fireEvent.click(within(primary as HTMLElement).getByRole("button", { name: "Details" }));
    fireEvent.click(within(primary as HTMLElement).getByRole("button", { name: /Add money/ }));
    fireEvent.change(screen.getByLabelText("Type"), { target: { value: "Transfer" } });
    expect(screen.getByLabelText("To account")).toHaveValue("acc-bank-1");
    fireEvent.change(screen.getByLabelText("Amount (₹)"), { target: { value: "100" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Move savings" } });
    fireEvent.click(screen.getByRole("button", { name: "Save transaction" }));
    const transfer = getWorkspaceSnapshot().transactions.find((transaction) => transaction.title === "Move savings");
    expect(transfer).toMatchObject({ kind: "Transfer", amount: 100, toAccountId: "acc-bank-1" });
  });

  it("shows separate bank and Cash Wallet balances", () => {
    render(<TransactionsWorkspace mode="accounts" />);
    expect(screen.getAllByText("₹2,34,500")).toHaveLength(2);
    expect(screen.getAllByText("₹8,650")).toHaveLength(2);
    expect(screen.getAllByText("Cash Wallet").length).toBeGreaterThanOrEqual(2);
  });

  it("restores the legacy account and distinct-purpose summary", () => {
    setSharedAccounts([...getWorkspaceSnapshot().accounts, {
      id: "acc-purpose-travel", name: "Travel savings", institution: "Axis", type: "Savings",
      openingBalance: 5000, openingDate: "2026-01-01", purpose: "Travel fund",
    }]);
    render(<TransactionsWorkspace mode="accounts" />);
    expect(screen.getByLabelText("Account summary")).toHaveTextContent("3Accounts");
    expect(screen.getByLabelText("Account summary")).toHaveTextContent("3Purposes");
  });

  it("searches accounts by name, bank or purpose and sorts by current balance or name", () => {
    setSharedAccounts([...getWorkspaceSnapshot().accounts, {
      id: "acc-account-tools-travel", name: "Travel savings", institution: "Axis", type: "Savings",
      openingBalance: 5000, openingDate: "2026-01-01", purpose: "Travel fund",
    }]);
    const { container } = render(<TransactionsWorkspace mode="accounts" />);
    const names = () => Array.from(container.querySelectorAll(".tw-account-card .tw-account-name strong")).map((node) => node.textContent);
    expect(names()).toEqual(["Primary savings", "Cash Wallet", "Travel savings"]);
    fireEvent.change(screen.getByRole("combobox", { name: "Sort accounts" }), { target: { value: "balance-asc" } });
    expect(names()).toEqual(["Travel savings", "Cash Wallet", "Primary savings"]);
    fireEvent.change(screen.getByRole("combobox", { name: "Sort accounts" }), { target: { value: "name-asc" } });
    expect(names()).toEqual(["Cash Wallet", "Primary savings", "Travel savings"]);
    fireEvent.change(screen.getByRole("searchbox", { name: "Search accounts" }), { target: { value: "travel" } });
    expect(names()).toEqual(["Travel savings"]);
    expect(screen.getByText("1 of 3 accounts")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("searchbox", { name: "Search accounts" }), { target: { value: "not found" } });
    expect(screen.getByText("No matching accounts")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(names()).toHaveLength(3);
  });

  it("includes Lending principal and account-funded Pool movements in the account balance read model", () => {
    setSharedLendingRecords({
      lendingLoans: [{ id: "loan-balance", borrower: "Sample borrower", principal: 2000, date: "2026-12-02", accountId: "acc-bank-1", paymentMode: "Account", balanceAffecting: true, repayments: [] }],
      lendingPoolFunds: [{ id: "pool-fund-balance", amount: 1000, date: "2026-12-03", sourceMode: "Account", accountId: "acc-bank-1", balanceAffecting: true }],
    });
    render(<TransactionsWorkspace mode="accounts" />);
    const overview = screen.getByRole("region", { name: "Account balance overview" });
    expect(within(overview).getByText("₹2,31,500")).toBeInTheDocument();
  });

  it("refreshes the account balance when Lending or Pool records change in the shared workspace", () => {
    render(<TransactionsWorkspace mode="accounts" />);
    const overview = screen.getByRole("region", { name: "Account balance overview" });
    expect(within(overview).getByText("₹2,34,500")).toBeInTheDocument();
    act(() => setSharedLendingRecords({
      lendingLoans: [{ id: "loan-live", borrower: "Sample borrower", principal: 2000, date: "2026-12-02", accountId: "acc-bank-1", paymentMode: "Account", balanceAffecting: true, repayments: [] }],
      lendingPoolFunds: [{ id: "pool-live", amount: 1000, date: "2026-12-03", sourceMode: "Account", accountId: "acc-bank-1", balanceAffecting: true }],
    }));
    expect(within(overview).getByText("₹2,31,500")).toBeInTheDocument();
  });

  it("opens and scrolls the existing transaction form into view with a Dashboard-selected type", () => {
    const onHandled = vi.fn();
    const scrollIntoView = vi.fn();
    HTMLElement.prototype.scrollIntoView = scrollIntoView;
    render(<TransactionsWorkspace mode="activity" initialTransactionKind="Income" onInitialTransactionKindHandled={onHandled} />);
    expect(screen.getByRole("heading", { name: "New transaction" })).toBeInTheDocument();
    expect(screen.getByLabelText("Type")).toHaveValue("Income");
    expect(screen.getByLabelText("Amount (₹)")).toBeInTheDocument();
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "start" });
    expect(onHandled).toHaveBeenCalled();
    expect(getSharedTransactions()).toHaveLength(2);
  });

  it("keeps account balance summary cards off the Activity page", () => {
    render(<TransactionsWorkspace mode="activity" />);
    expect(screen.queryByText("Bank & other accounts")).not.toBeInTheDocument();
    expect(screen.queryByText("Total account balances")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Activity" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Transaction activity" })).toBeInTheDocument();
  });

  it("groups Activity entries under chronological date headings", () => {
    setSharedTransactions([
      ...getSharedTransactions(),
      { id: "tx-day-group-newer", kind: "Expense", amount: 250, date: "2026-12-05", title: "Saturday purchase", category: "Shopping", accountId: "acc-bank-1" },
      { id: "tx-day-group-older", kind: "Income", amount: 900, date: "2026-12-02", title: "Wednesday income", category: "Other Income", accountId: "acc-bank-1" },
    ]);
    render(<TransactionsWorkspace mode="activity" />);
    const newer = screen.getByRole("heading", { name: "5 Dec 2026" });
    const older = screen.getByRole("heading", { name: "2 Dec 2026" });
    expect(newer).toBeInTheDocument();
    expect(older).toBeInTheDocument();
    expect(newer.compareDocumentPosition(older) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(newer.parentElement).toHaveTextContent(/\d+ entr(y|ies)/);
    expect(screen.getByText("Saturday purchase")).toBeInTheDocument();
    expect(screen.getByText("Wednesday income")).toBeInTheDocument();
  });

  it("shows canonical Income, Expenses and Invested summaries on Activity", () => {
    render(<TransactionsWorkspace mode="activity" />);
    const summary = screen.getByRole("region", { name: "Activity summary" });
    expect(within(summary).getByText("INCOME")).toBeInTheDocument();
    expect(within(summary).getByText("₹50,000")).toBeInTheDocument();
    expect(within(summary).getByText("EXPENSES")).toBeInTheDocument();
    expect(within(summary).getByText("₹15,500")).toBeInTheDocument();
    expect(within(summary).getByText("INVESTED")).toBeInTheDocument();
    expect(within(summary).getByText("₹0")).toBeInTheDocument();
  });

  it("keeps Activity summaries independent of filters and excludes transfers and future-dated records", () => {
    setSharedTransactions([
      ...getSharedTransactions(),
      { id: "tx-summary-transfer", kind: "Transfer", amount: 7000, date: "2026-12-10", title: "Internal movement", category: "", accountId: "acc-bank-1", toAccountId: "acc-cash-1" },
      { id: "tx-summary-future", kind: "Income", amount: 30000, date: "2027-01-05", title: "Future income", category: "Salary", accountId: "acc-bank-1" },
    ]);
    render(<TransactionsWorkspace mode="activity" />);
    const summary = screen.getByRole("region", { name: "Activity summary" });
    expect(within(summary).getByText("₹50,000")).toBeInTheDocument();
    expect(within(summary).getByText("₹15,500")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Expand activity filters" }));
    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "no matching record" } });
    expect(within(summary).getByText("₹50,000")).toBeInTheDocument();
    expect(within(summary).getByText("₹15,500")).toBeInTheDocument();
    expect(within(summary).getByText("₹0")).toBeInTheDocument();
  });

  it("supports quick Activity date ranges", () => {
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
    }).format(new Date());
    const yesterdayDate = new Date(`${today}T00:00:00+05:30`);
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
    }).format(yesterdayDate);
    setSharedTransactions([
      ...getSharedTransactions(),
      { id: "quick-today", kind: "Expense", amount: 321, date: today, title: "Today quick filter", category: "Shopping", accountId: "acc-bank-1" },
      { id: "quick-yesterday", kind: "Expense", amount: 123, date: yesterday, title: "Yesterday quick filter", category: "Shopping", accountId: "acc-bank-1" },
    ]);
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: "This week" }));
    expect(screen.getByText("Today quick filter")).toBeInTheDocument();
    const isMonday = new Date(`${today}T00:00:00Z`).getUTCDay() === 1;
    if (isMonday) {
      expect(screen.queryByText("Yesterday quick filter")).not.toBeInTheDocument();
    } else {
      expect(screen.getByText("Yesterday quick filter")).toBeInTheDocument();
    }
    fireEvent.click(screen.getByRole("button", { name: "Today" }));
    expect(screen.getByText("Today quick filter")).toBeInTheDocument();
    expect(screen.queryByText("Yesterday quick filter")).not.toBeInTheDocument();
  });

  it("supports selecting multiple categories and filtering by Cash Wallet source", () => {
    setSharedTransactions([
      ...getSharedTransactions(),
      { id: "cash-source-filter", kind: "Expense", amount: 250, date: "2026-12-24", title: "Cash source purchase", category: "Food & Dining", accountId: "acc-cash-1", paymentMode: "Cash" },
    ]);
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: "Expand activity filters" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Household" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Salary" }));
    expect(screen.getByText("Household expenses")).toBeInTheDocument();
    expect(screen.getByText("Sample salary credit")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: "Household" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Salary" }));
    fireEvent.change(screen.getByLabelText("Payment source filter"), { target: { value: "Cash" } });
    expect(screen.getByText("Cash source purchase")).toBeInTheDocument();
    expect(screen.queryByText("Sample salary credit")).not.toBeInTheDocument();
  });

  it("shows prior-period comparisons and lets summary cards filter Activity", () => {
    setSharedTransactions([
      ...getSharedTransactions(),
      { id: "comparison-current", kind: "Income", amount: 1000, date: "2026-12-12", title: "Comparison current income", category: "Other Income", accountId: "acc-bank-1" },
      { id: "comparison-previous", kind: "Income", amount: 500, date: "2026-11-12", title: "Comparison previous income", category: "Other Income", accountId: "acc-bank-1" },
    ]);
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: "Filter activity by income" }));
    expect(screen.getByText("Comparison current income")).toBeInTheDocument();
    expect(screen.queryByText("Household expenses")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Filter activity by income" }));
    expect(screen.getByText("Household expenses")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Activity period"), { target: { value: "2026-12" } });
    expect(screen.getAllByText(/vs previous month/).length).toBe(3);
  });

  it("shows the active Activity filter count and lets users clear filters while collapsed", () => {
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: "Expand activity filters" }));
    fireEvent.change(screen.getByRole("combobox", { name: "Type filter" }), { target: { value: "Expense" } });
    fireEvent.click(screen.getByRole("button", { name: "Collapse activity filters" }));
    expect(screen.getByText("1 active filter")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.queryByText(/active filters?/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Expand activity filters" }));
    expect(screen.getByRole("combobox", { name: "Type filter" })).toHaveValue("All");
  });

  it("updates Activity summaries when the selected period changes", () => {
    setSharedTransactions([
      ...getSharedTransactions(),
      { id: "tx-summary-november", kind: "Income", amount: 4000, date: "2026-11-20", title: "November income", category: "Other Income", accountId: "acc-bank-1" },
    ]);
    render(<TransactionsWorkspace mode="activity" />);
    const summary = screen.getByRole("region", { name: "Activity summary" });
    expect(within(summary).getByText("₹54,000")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Expand activity filters" }));
    fireEvent.change(screen.getByRole("combobox", { name: "Activity period" }), { target: { value: "2026-12" } });
    expect(within(summary).getByText("₹50,000")).toBeInTheDocument();
  });

  it("places Add account immediately after the total balance tile and before the account list", () => {
    const { container } = render(<TransactionsWorkspace mode="accounts" />);
    const overview = screen.getByRole("region", { name: "Account balance overview" });
    const addRow = overview.nextElementSibling as HTMLElement;
    expect(addRow).toHaveClass("tw-account-add-row");
    expect(within(addRow).getByRole("button", { name: /Add account/i })).toBeInTheDocument();
    expect(container.querySelector(".tw-account-list")).not.toBeNull();
    expect(addRow.compareDocumentPosition(container.querySelector(".tw-account-list")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(overview).getByText("Bank & other accounts")).toBeInTheDocument();
    expect(within(overview).getByText("Cash Wallet")).toBeInTheDocument();
  });

  it("adds a bank account with an opening balance", () => {
    render(<TransactionsWorkspace mode="accounts" />);
    fireEvent.click(screen.getByRole("button", { name: /Add account/i }));
    expect(screen.getByRole("region", { name: "Account essentials" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Opening balance" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Purpose and notes" })).toBeInTheDocument();
    expect(screen.getByLabelText("Purpose").tagName).toBe("SELECT");
    expect(screen.getByRole("option", { name: "Salary account" })).toBeInTheDocument();
    expect(screen.getByLabelText("Purpose")).toHaveValue("General");
    fireEvent.change(screen.getByLabelText("Account name"), { target: { value: "Travel account" } });
    fireEvent.change(screen.getByLabelText("Bank"), { target: { value: "Other" } });
    fireEvent.change(screen.getByLabelText("Custom bank name"), { target: { value: "Sample Credit Union" } });
    fireEvent.change(screen.getByLabelText("Purpose"), { target: { value: "Other" } });
    fireEvent.change(screen.getByLabelText("Custom purpose"), { target: { value: "Annual insurance premiums and medical buffer" } });
    fireEvent.change(screen.getByLabelText("Opening balance (₹)"), { target: { value: "12000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save account" }));
    expect(screen.getByText("Travel account")).toBeInTheDocument();
    expect(screen.getByText("₹12,000")).toBeInTheDocument();
    expect(screen.getByText(/Sample Credit Union/)).toBeInTheDocument();
    const createdCard = screen.getByText("Travel account").closest("article") as HTMLElement;
    fireEvent.click(within(createdCard).getByRole("button", { name: "Details" }));
    expect(within(createdCard).getByText("Purpose: Annual insurance premiums and medical buffer")).toBeInTheDocument();
  });


  it("saves a selected standard purpose when creating an account", () => {
    render(<TransactionsWorkspace mode="accounts" />);
    fireEvent.click(screen.getByRole("button", { name: /Add account/i }));
    fireEvent.change(screen.getByLabelText("Account name"), { target: { value: "Emergency savings" } });
    fireEvent.change(screen.getByLabelText("Purpose"), { target: { value: "Emergency fund" } });
    expect(screen.getByLabelText("Purpose")).toHaveValue("Emergency fund");
    fireEvent.click(screen.getByRole("button", { name: "Save account" }));
    const card = screen.getByText("Emergency savings").closest("article") as HTMLElement;
    fireEvent.click(within(card).getByRole("button", { name: "Details" }));
    expect(within(card).getByText("Purpose: Emergency fund")).toBeInTheDocument();
  });

  it("shows the selected bank logo in the account form and account list", () => {
    render(<TransactionsWorkspace mode="accounts" />);
    fireEvent.click(screen.getByRole("button", { name: /Add account/i }));
    fireEvent.change(screen.getByLabelText("Bank"), { target: { value: "HDFC" } });
    expect(screen.getAllByAltText("HDFC logo")[0]).toHaveAttribute("src", "/bank-logos/hdfc.svg");
    fireEvent.change(screen.getByLabelText("Account name"), { target: { value: "Salary account" } });
    fireEvent.click(screen.getByRole("button", { name: "Save account" }));
    expect(screen.getAllByAltText("HDFC logo").length).toBeGreaterThanOrEqual(2);
  });

  it("keeps a newly created account available after navigating to Activity", () => {
    const { unmount } = render(<TransactionsWorkspace mode="accounts" />);
    fireEvent.click(screen.getByRole("button", { name: /Add account/i }));
    fireEvent.change(screen.getByLabelText("Account name"), { target: { value: "New HDFC account" } });
    fireEvent.change(screen.getByLabelText("Bank"), { target: { value: "HDFC" } });
    fireEvent.click(screen.getByRole("button", { name: "Save account" }));
    unmount();
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: /Add transaction/i }));
    const accountPicker = screen.getByLabelText("Account");
    expect(within(accountPicker).getByRole("option", { name: /New HDFC account/ })).toBeInTheDocument();
  });

  it("edits account name, purpose and notes without changing its financial identity", () => {
    render(<TransactionsWorkspace mode="accounts" />);
    const card = screen.getByText("Primary savings").closest("article") as HTMLElement;
    fireEvent.click(within(card).getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("Account name"), { target: { value: "Salary and bills" } });
    fireEvent.change(screen.getByLabelText("Purpose"), { target: { value: "Other" } });
    fireEvent.change(screen.getByLabelText("Custom purpose"), { target: { value: "Salary account plus emergency buffer" } });
    fireEvent.change(screen.getByLabelText("Notes (optional)"), { target: { value: "Main salary account" } });
    fireEvent.click(screen.getByRole("button", { name: "Save details" }));
    expect(screen.getByText("Salary and bills")).toBeInTheDocument();
    const updatedCard = screen.getByText("Salary and bills").closest("article") as HTMLElement;
    expect(within(updatedCard).getByText("₹2,34,500")).toBeInTheDocument();
    fireEvent.click(within(updatedCard).getByRole("button", { name: "Details" }));
    expect(within(updatedCard).getByText("Notes: Main salary account")).toBeInTheDocument();
    expect(within(updatedCard).getByText("Purpose: Salary account plus emergency buffer")).toBeInTheDocument();
    expect(screen.queryByText("Primary savings")).not.toBeInTheDocument();
  });

  it("preserves an existing purpose when editing only other account details", () => {
    render(<TransactionsWorkspace mode="accounts" />);
    const card = screen.getByText("Primary savings").closest("article") as HTMLElement;
    fireEvent.click(within(card).getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("Account name"), { target: { value: "Primary salary account" } });
    fireEvent.click(screen.getByRole("button", { name: "Save details" }));
    const updatedCard = screen.getByText("Primary salary account").closest("article") as HTMLElement;
    fireEvent.click(within(updatedCard).getByRole("button", { name: "Details" }));
    expect(within(updatedCard).getByText("Purpose: Salary and household")).toBeInTheDocument();
  });

  it("prevents deleting an account referenced by transaction history", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<TransactionsWorkspace mode="accounts" />);
    const card = screen.getByText("Primary savings").closest("article") as HTMLElement;
    fireEvent.click(within(card).getByRole("button", { name: "Delete" }));
    expect(confirm).not.toHaveBeenCalled();
    expect(screen.getByText("Primary savings")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("transaction history");
    confirm.mockRestore();
  });

  it("deletes an account only when it has no linked transactions", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<TransactionsWorkspace mode="accounts" />);
    fireEvent.click(screen.getByRole("button", { name: /Add account/i }));
    fireEvent.change(screen.getByLabelText("Account name"), { target: { value: "Unused account" } });
    fireEvent.click(screen.getByRole("button", { name: "Save account" }));
    const card = screen.getByText("Unused account").closest("article") as HTMLElement;
    fireEvent.click(within(card).getByRole("button", { name: "Delete" }));
    expect(confirm).toHaveBeenCalled();
    expect(screen.queryByText("Unused account")).not.toBeInTheDocument();
    confirm.mockRestore();
  });

  it.each([
    {
      label: "a transfer destination",
      accountName: "Cash Wallet",
      seed: () => setSharedTransactions([...getSharedTransactions(), {
        id: "delete-guard-transfer-destination", kind: "Transfer", amount: 100, date: "2026-12-18",
        title: "Referenced Cash Wallet", category: "", accountId: "acc-bank-1", toAccountId: "acc-cash-1",
      }]),
    },
    {
      label: "a physical Cash adjustment",
      accountName: "Cash Wallet",
      seed: () => setSharedCashAdjustments([{ id: "delete-guard-cash-adjustment", accountId: "acc-cash-1", date: "2026-12-18", direction: "increase", amount: 100, reason: "Synthetic reference test" }]),
    },
    {
      label: "a reconciliation snapshot",
      accountName: "Primary savings",
      seed: () => setSharedReconciliations([{ id: "delete-guard-reconciliation", accountId: "acc-bank-1", date: "2026-12-18", actualBalance: 100, appBalance: 100, difference: 0 }]),
    },
    {
      label: "a Lending loan funding account",
      accountName: "Primary savings",
      seed: () => setSharedLendingRecords({ lendingLoans: [{
        id: "delete-guard-loan", borrower: "Synthetic borrower", principal: 100, date: "2026-12-18",
        accountId: "acc-bank-1", paymentMode: "Account", balanceAffecting: true, repayments: [],
      }] }),
    },
    {
      label: "a nested Lending repayment destination",
      accountName: "Cash Wallet",
      seed: () => setSharedLendingRecords({ lendingLoans: [{
        id: "delete-guard-repayment-loan", borrower: "Synthetic borrower", principal: 100, date: "2026-12-18",
        accountId: "acc-bank-1", paymentMode: "Account", balanceAffecting: true,
        repayments: [{ id: "delete-guard-repayment", principal: 10, interest: 0, date: "2026-12-19", accountId: "acc-cash-1", paymentMode: "Cash" }],
      }] }),
    },
    {
      label: "a retained historical Cash review wallet reference",
      accountName: "Cash Wallet",
      seed: () => {
        const transactionId = "delete-guard-reviewed-cash-entry";
        setSharedTransactions([...getSharedTransactions(), {
          id: transactionId, kind: "Expense", amount: 25, date: "2026-12-18",
          title: "Reviewed historical Cash", category: "Other", accountId: null, paymentMode: "Cash",
        }]);
        reviewHistoricalCashEntry({ key: `transaction:${transactionId}`, decision: "link", walletId: "acc-cash-1", balanceTreatment: "exclude" });
        setSharedTransactions(getSharedTransactions().filter((item) => item.id !== transactionId));
      },
    },
    {
      label: "an Account-funded Lending Pool contribution",
      accountName: "Primary savings",
      seed: () => setSharedLendingRecords({ lendingPoolFunds: [{
        id: "delete-guard-pool-fund", amount: 100, date: "2026-12-18", sourceMode: "Account",
        accountId: "acc-bank-1", balanceAffecting: true,
      }] }),
    },
  ])("blocks deletion when the account is referenced by $label without changing records", ({ accountName, seed }) => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    seed();
    render(<TransactionsWorkspace mode="accounts" />);
    const card = screen.getAllByText(accountName, { exact: true }).map((element) => element.closest("article.tw-account-card")).find((element): element is HTMLElement => element !== null)!;
    fireEvent.click(within(card).getByRole("button", { name: "Delete" }));
    expect(confirm).not.toHaveBeenCalled();
    expect(screen.getAllByText(accountName, { exact: true }).length).toBeGreaterThan(0);
    expect(screen.getByRole("alert")).toHaveTextContent("Resolve those records first");
    expect(getWorkspaceSnapshot().accounts.some((account) => account.id === (accountName === "Cash Wallet" ? "acc-cash-1" : "acc-bank-1"))).toBe(true);
    confirm.mockRestore();
  });

  it("does not treat Cash-sourced Lending Pool funding as a Cash Wallet account reference", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    setSharedLendingRecords({ lendingPoolFunds: [{
      id: "delete-guard-cash-pool-fund", amount: 100, date: "2026-12-18",
      sourceMode: "Cash", accountId: "acc-cash-1", balanceAffecting: true,
    }] });
    render(<TransactionsWorkspace mode="accounts" />);
    const card = screen.getAllByText("Cash Wallet", { exact: true }).map((element) => element.closest("article.tw-account-card")).find((element): element is HTMLElement => element !== null)!;
    fireEvent.click(within(card).getByRole("button", { name: "Delete" }));
    expect(confirm).toHaveBeenCalled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(getWorkspaceSnapshot().accounts.some((account) => account.id === "acc-cash-1")).toBe(false);
    confirm.mockRestore();
  });

  it("keeps the legacy Physical cash purpose default for newly created Cash accounts", () => {
    render(<TransactionsWorkspace mode="accounts" />);
    fireEvent.click(screen.getByRole("button", { name: /Add account/i }));
    fireEvent.change(screen.getByLabelText("Account name"), { target: { value: "Cash drawer" } });
    fireEvent.change(screen.getByLabelText("Account type"), { target: { value: "Cash" } });
    fireEvent.click(screen.getByRole("button", { name: "Save account" }));
    const card = screen.getByText("Cash drawer").closest("article") as HTMLElement;
    fireEvent.click(within(card).getByRole("button", { name: "Details" }));
    expect(within(card).getByText("Purpose: Physical cash")).toBeInTheDocument();
  });

  it("uses a non-bank cash mark for Cash Wallet", () => {
    render(<TransactionsWorkspace mode="accounts" />);
    expect(screen.getByRole("img", { name: "Cash wallet" })).toBeInTheDocument();
  });

  it("creates a transfer without changing the combined account total", () => {
    const { unmount } = render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: /Add transaction/i }));
    fireEvent.change(screen.getAllByLabelText("Type")[0], { target: { value: "Transfer" } });
    fireEvent.change(screen.getByLabelText("Amount (₹)"), { target: { value: "2500" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Move to wallet" } });
    fireEvent.click(screen.getByRole("button", { name: "Save transaction" }));
    expect(screen.queryByText("Total account balances")).not.toBeInTheDocument();
    unmount();
    render(<TransactionsWorkspace mode="accounts" />);
    expect(screen.getAllByText("₹2,32,000").length).toBeGreaterThan(0);
    expect(screen.getAllByText("₹11,150").length).toBeGreaterThan(0);
    expect(screen.getByText("₹2,43,150")).toBeInTheDocument();
  });

  it("records Cash income and expenses against the Cash Wallet only", () => {
    const { unmount } = render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: /Add transaction/i }));
    fireEvent.change(screen.getByLabelText("Payment mode"), { target: { value: "Cash" } });
    expect(within(screen.getByLabelText("Cash Wallet")).getByRole("option", { name: /Cash Wallet/ })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Amount (₹)"), { target: { value: "500" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Cash groceries" } });
    fireEvent.click(screen.getByRole("button", { name: "Save transaction" }));
    expect(screen.getByText("Cash groceries").closest("article")).toHaveTextContent("Cash Wallet");
    fireEvent.click(screen.getByRole("button", { name: /Add transaction/i }));
    expect(screen.getByLabelText("Payment mode")).toHaveValue("Cash");
    expect((screen.getByLabelText("Cash Wallet") as HTMLSelectElement).selectedOptions[0]?.textContent).toMatch(/Cash Wallet/);
    unmount();
    render(<TransactionsWorkspace mode="accounts" />);
    expect(screen.getAllByText("₹8,150").length).toBeGreaterThan(0);
    expect(screen.getAllByText("₹2,34,500").length).toBeGreaterThan(0);
  });

  it("keeps Cash Wallet out of Account payment mode and resets payment mode for transfers", () => {
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: /Add transaction/i }));
    const accountPicker = screen.getByLabelText("Account");
    expect(within(accountPicker).queryByRole("option", { name: /Cash Wallet/ })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Payment mode"), { target: { value: "Cash" } });
    fireEvent.change(screen.getAllByLabelText("Type")[0], { target: { value: "Transfer" } });
    expect(screen.queryByLabelText("Payment mode")).not.toBeInTheDocument();
    expect(screen.getByLabelText("From account")).toBeInTheDocument();
    expect(screen.getByLabelText("To account")).toBeInTheDocument();
  });

  it("restores the legacy category dropdown for each transaction type", () => {
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: /Add transaction/i }));
    const category = screen.getByLabelText("Category");
    expect(within(category).getByRole("option", { name: "Home & Rent" })).toBeInTheDocument();
    expect(within(category).getByRole("option", { name: "Groceries" })).toBeInTheDocument();

    fireEvent.change(screen.getAllByLabelText("Type")[0], { target: { value: "Income" } });
    expect(within(screen.getByLabelText("Category")).getByRole("option", { name: "Salary" })).toBeInTheDocument();
    expect(within(screen.getByLabelText("Category")).queryByRole("option", { name: "Groceries" })).not.toBeInTheDocument();

    fireEvent.change(screen.getAllByLabelText("Type")[0], { target: { value: "Investment" } });
    expect(within(screen.getByLabelText("Category")).getByRole("option", { name: "Mutual Funds / SIP" })).toBeInTheDocument();

    fireEvent.change(screen.getAllByLabelText("Type")[0], { target: { value: "Transfer" } });
    expect(screen.queryByLabelText("Category")).not.toBeInTheDocument();
  });

  it("keeps transaction entry on Activity and not on Accounts", () => {
    const { rerender } = render(<TransactionsWorkspace mode="accounts" />);
    expect(screen.queryByRole("button", { name: /Add transaction/i })).not.toBeInTheDocument();
    rerender(<TransactionsWorkspace mode="activity" />);
    expect(screen.getByRole("button", { name: /Add transaction/i })).toBeInTheDocument();
  });

  it("closes open account and transaction forms when switching sections", () => {
    const { rerender } = render(<TransactionsWorkspace mode="accounts" />);
    fireEvent.click(screen.getByRole("button", { name: /Add account/i }));
    expect(screen.getByRole("heading", { name: "New account" })).toBeInTheDocument();
    rerender(<TransactionsWorkspace mode="activity" />);
    expect(screen.queryByRole("heading", { name: "New account" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Add transaction/i }));
    expect(screen.getByRole("heading", { name: "New transaction" })).toBeInTheDocument();
    rerender(<TransactionsWorkspace mode="accounts" />);
    expect(screen.queryByRole("heading", { name: "New transaction" })).not.toBeInTheDocument();
  });

  it("filters activity by search text and transaction kind", () => {
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: "Expand activity filters" }));
    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "salary" } });
    expect(screen.getByText("Sample salary credit")).toBeInTheDocument();
    expect(screen.queryByText("Household expenses")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Type"), { target: { value: "Expense" } });
    expect(screen.getByText("Household expenses")).toBeInTheDocument();
    expect(screen.queryByText("Sample salary credit")).not.toBeInTheDocument();
  });

  it("integrates Lending principal into Activity filters without duplicating linked interest", () => {
    setSharedLendingRecords({
      lendingLoans: [{
        id: "activity-integration-loan",
        borrower: "Integration borrower",
        principal: 2000,
        date: "2026-12-02",
        accountId: "acc-bank-1",
        paymentMode: "Account",
        balanceAffecting: true,
        repayments: [{
          id: "activity-integration-repayment",
          principal: 500,
          interest: 100,
          date: "2026-12-05",
          accountId: "acc-bank-1",
          paymentMode: "Account",
          balanceAffecting: true,
        }],
      }],
    });
    setSharedTransactions([...getSharedTransactions(), {
      id: "activity-integration-interest",
      kind: "Income",
      amount: 100,
      date: "2026-12-05",
      title: "Interest from Integration borrower",
      category: "Interest Received",
      accountId: "acc-bank-1",
      lendingLoanId: "activity-integration-loan",
      lendingRepaymentId: "activity-integration-repayment",
    }]);

    render(<TransactionsWorkspace mode="activity" />);
    expect(screen.getByText("Principal lent to Integration borrower")).toBeInTheDocument();
    expect(screen.getByText("Principal repaid by Integration borrower")).toBeInTheDocument();
    expect(screen.getAllByText("Interest from Integration borrower")).toHaveLength(1);

    const repayment = screen.getByText("Principal repaid by Integration borrower").closest("article") as HTMLElement;
    fireEvent.click(within(repayment).getByRole("button", { name: "Details for Principal repaid by Integration borrower" }));
    expect(within(repayment).getByText("Type: Lending principal")).toBeInTheDocument();
    expect(within(repayment).getByText("Source record: repayment")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Expand activity filters" }));
    fireEvent.change(screen.getByRole("combobox", { name: "Type filter" }), { target: { value: "Lending" } });
    expect(screen.getByText("Principal lent to Integration borrower")).toBeInTheDocument();
    expect(screen.getByText("Principal repaid by Integration borrower")).toBeInTheDocument();
    expect(screen.queryByText("Interest from Integration borrower")).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole("combobox", { name: "Account filter" }), { target: { value: "acc-bank-1" } });
    fireEvent.change(screen.getByLabelText("Minimum amount (₹)"), { target: { value: "600" } });
    expect(screen.queryByText("Principal repaid by Integration borrower")).not.toBeInTheDocument();
    expect(screen.getByText("Principal lent to Integration borrower")).toBeInTheDocument();
  });

  it("applies search, Lending category, custom date range and maximum amount filters to principal activity", () => {
    setSharedLendingRecords({
      lendingLoans: [{
        id: "filter-integration-loan",
        borrower: "Filter integration borrower",
        principal: 2000,
        date: "2026-12-02",
        accountId: "acc-bank-1",
        paymentMode: "Account",
        balanceAffecting: true,
        repayments: [{
          id: "filter-integration-repayment",
          principal: 500,
          interest: 0,
          date: "2026-12-05",
          accountId: "acc-bank-1",
          paymentMode: "Account",
          balanceAffecting: true,
        }],
      }],
    });

    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: "Expand activity filters" }));

    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "Filter integration borrower" } });
    expect(screen.getByText("Principal lent to Filter integration borrower")).toBeInTheDocument();
    expect(screen.getByText("Principal repaid by Filter integration borrower")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Lending · Principal" }));
    expect(screen.getByText("Principal lent to Filter integration borrower")).toBeInTheDocument();
    expect(screen.getByText("Principal repaid by Filter integration borrower")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Activity period"), { target: { value: "Custom" } });
    fireEvent.change(screen.getByLabelText("From date"), { target: { value: "2026-12-04" } });
    fireEvent.change(screen.getByLabelText("To date"), { target: { value: "2026-12-05" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply range" }));
    expect(screen.queryByText("Principal lent to Filter integration borrower")).not.toBeInTheDocument();
    expect(screen.getByText("Principal repaid by Filter integration borrower")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("From date"), { target: { value: "2026-12-01" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply range" }));
    fireEvent.change(screen.getByLabelText("Maximum amount"), { target: { value: "500" } });
    expect(screen.queryByText("Principal lent to Filter integration borrower")).not.toBeInTheDocument();
    expect(screen.getByText("Principal repaid by Filter integration borrower")).toBeInTheDocument();
  });

  it("organises transaction entry into essentials and account details without dropping conditional fields", () => {
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: /Add transaction/i }));
    expect(screen.getByRole("region", { name: "Transaction essentials" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Category and account details" })).toBeInTheDocument();
    expect(screen.getByLabelText("Amount (₹)")).toBeInTheDocument();
    expect(screen.getByLabelText("Description")).toBeInTheDocument();
    expect(screen.getByLabelText("Date")).toBeInTheDocument();
    expect(screen.getByLabelText("Payment mode")).toBeInTheDocument();
    expect(screen.getByLabelText("Category")).toBeInTheDocument();
    expect(screen.getByLabelText("Account")).toBeInTheDocument();
    expect(screen.getByLabelText(/Notes/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Type"), { target: { value: "Transfer" } });
    expect(screen.queryByLabelText("Payment mode")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Category")).not.toBeInTheDocument();
    expect(screen.getByLabelText("From account")).toBeInTheDocument();
    expect(screen.getByLabelText("To account")).toBeInTheDocument();
  });

  it("shows transaction details and edits an ordinary transaction", () => {
    render(<TransactionsWorkspace mode="activity" />);
    const salaryRow = screen.getByText("Sample salary credit").closest("article");
    fireEvent.click(within(salaryRow as HTMLElement).getByRole("button", { name: "Details for Sample salary credit" }));
    expect(screen.getByText("Type: Income")).toBeInTheDocument();
    fireEvent.click(within(salaryRow as HTMLElement).getByRole("button", { name: "Edit Sample salary credit" }));
    expect(screen.getByRole("heading", { name: "Edit transaction" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Amount (₹)"), { target: { value: "52000" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Corrected salary" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(screen.getByText("Corrected salary")).toBeInTheDocument();
    expect(screen.queryByText("Sample salary credit")).not.toBeInTheDocument();
    expect(screen.getByText("+₹52,000")).toBeInTheDocument();
  });

  it("duplicates an ordinary transaction into a new draft dated today without changing the original", () => {
    const original = getSharedTransactions().find((transaction) => transaction.title === "Sample salary credit");
    expect(original).toBeTruthy();
    const beforeCount = getSharedTransactions().length;
    render(<TransactionsWorkspace mode="activity" />);
    const row = screen.getByText("Sample salary credit").closest("article") as HTMLElement;
    fireEvent.click(within(row).getByRole("button", { name: "Duplicate Sample salary credit" }));
    expect(screen.getByRole("heading", { name: "New transaction" })).toBeInTheDocument();
    expect(screen.getByLabelText("Amount (₹)")).toHaveValue(original!.amount);
    expect(screen.getByLabelText("Description")).toHaveValue("Sample salary credit");
    expect(screen.getByLabelText("Date")).not.toHaveValue(original!.date);
    expect(getSharedTransactions()).toHaveLength(beforeCount);
    fireEvent.click(screen.getByRole("button", { name: "Save transaction" }));
    expect(getSharedTransactions()).toHaveLength(beforeCount + 1);
    expect(getSharedTransactions().find((transaction) => transaction.id === original!.id)).toEqual(original);
    expect(getSharedTransactions().filter((transaction) => transaction.title === "Sample salary credit")).toHaveLength(2);
  });

  it("warns about a matching transaction but allows an intentional duplicate", () => {
    const existing = getSharedTransactions().find((transaction) => transaction.title === "Household expenses")!;
    const beforeCount = getSharedTransactions().length;
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: /Add transaction/i }));
    fireEvent.change(screen.getByLabelText("Type"), { target: { value: existing.kind } });
    fireEvent.change(screen.getByLabelText("Amount (₹)"), { target: { value: String(existing.amount) } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: existing.title } });
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: existing.date } });
    fireEvent.change(screen.getByLabelText("Payment mode"), { target: { value: existing.paymentMode ?? "Account" } });
    const sourceLabel = (existing.paymentMode ?? "Account") === "Cash" ? "Cash Wallet" : "Account";
    fireEvent.change(screen.getByLabelText(sourceLabel), { target: { value: existing.accountId } });
    fireEvent.click(screen.getByRole("button", { name: "Save transaction" }));
    expect(screen.getByRole("status")).toHaveTextContent("Possible duplicate found");
    expect(screen.getByRole("button", { name: "Save anyway" })).toBeInTheDocument();
    expect(getSharedTransactions()).toHaveLength(beforeCount);
    fireEvent.click(screen.getByRole("button", { name: "Save anyway" }));
    expect(getSharedTransactions()).toHaveLength(beforeCount + 1);
  });

  it("clears a duplicate warning when the draft details change", () => {
    const existing = getSharedTransactions().find((transaction) => transaction.title === "Household expenses")!;
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: /Add transaction/i }));
    fireEvent.change(screen.getByLabelText("Type"), { target: { value: existing.kind } });
    fireEvent.change(screen.getByLabelText("Amount (₹)"), { target: { value: String(existing.amount) } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: existing.title } });
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: existing.date } });
    fireEvent.change(screen.getByLabelText("Payment mode"), { target: { value: existing.paymentMode ?? "Account" } });
    const sourceLabel = (existing.paymentMode ?? "Account") === "Cash" ? "Cash Wallet" : "Account";
    fireEvent.change(screen.getByLabelText(sourceLabel), { target: { value: existing.accountId } });
    fireEvent.click(screen.getByRole("button", { name: "Save transaction" }));
    expect(screen.getByRole("status")).toHaveTextContent("Possible duplicate found");
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "A genuinely different entry" } });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save transaction" })).toBeInTheDocument();
  });

  it("supports selecting a transaction and applying a same-type bulk category update", () => {
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Household expenses" }));
    expect(screen.getByText("1 selected")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: "Bulk category" }), { target: { value: "Utilities & Bills" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(getSharedTransactions().find((transaction) => transaction.title === "Household expenses")?.category).toBe("Utilities & Bills");
    expect(screen.queryByText("1 selected")).not.toBeInTheDocument();
  });

  it("bulk deletes only selected ordinary transactions after confirmation", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    const before = getSharedTransactions().length;
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all visible transactions" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete selected" }));
    expect(confirm).toHaveBeenCalled();
    expect(getSharedTransactions()).toHaveLength(before - 2);
    confirm.mockRestore();
  });

  it("remembers recent Activity searches for quick reuse", () => {
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: "Expand activity filters" }));
    const search = screen.getByRole("searchbox", { name: "Search" });
    fireEvent.change(search, { target: { value: "Household" } });
    fireEvent.keyDown(search, { key: "Enter" });
    expect(screen.getByRole("button", { name: "Household" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Household" }));
    expect(search).toHaveValue("Household");
  });

  it("confirms transaction deletion and updates the account balance", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    const { unmount } = render(<TransactionsWorkspace mode="activity" />);
    const row = screen.getByText("Household expenses").closest("article");
    fireEvent.click(within(row as HTMLElement).getByRole("button", { name: "Delete Household expenses" }));
    expect(confirm).toHaveBeenCalled();
    expect(screen.queryByText("Household expenses")).not.toBeInTheDocument();
    expect(screen.queryByText("Total account balances")).not.toBeInTheDocument();
    unmount();
    render(<TransactionsWorkspace mode="accounts" />);
    expect(screen.getAllByText("₹2,50,000").length).toBeGreaterThan(0);
    confirm.mockRestore();
  });


  it("filters Activity by account and category", () => {
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: "Expand activity filters" }));
    fireEvent.change(screen.getByLabelText("Account filter"), { target: { value: "acc-bank-1" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Household" }));
    expect(screen.getByText("Household expenses")).toBeInTheDocument();
    expect(screen.queryByText("Sample salary credit")).not.toBeInTheDocument();
    expect(document.querySelector(".tw-filter-count")).toHaveTextContent("1 item");
  });

  it("filters Activity by inclusive minimum and maximum amounts", () => {
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: "Expand activity filters" }));
    fireEvent.change(screen.getByLabelText("Minimum amount"), { target: { value: "15500" } });
    expect(screen.getByText("Household expenses")).toBeInTheDocument();
    expect(screen.getByText("Sample salary credit")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Maximum amount"), { target: { value: "15500" } });
    expect(screen.getByText("Household expenses")).toBeInTheDocument();
    expect(screen.queryByText("Sample salary credit")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Minimum amount"), { target: { value: "15501" } });
    expect(screen.queryByText("Household expenses")).not.toBeInTheDocument();
    expect(screen.getByText(/No matching activity/)).toBeInTheDocument();
  });

  it("filters Activity by month and validated custom date range", () => {
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: "Expand activity filters" }));
    fireEvent.change(screen.getByLabelText("Activity period"), { target: { value: "2026-12" } });
    expect(screen.getByText("Sample salary credit")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Activity period"), { target: { value: "Custom" } });
    fireEvent.change(screen.getByLabelText("From date"), { target: { value: "2026-12-02" } });
    fireEvent.change(screen.getByLabelText("To date"), { target: { value: "2026-12-03" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply range" }));
    expect(screen.getByText("Household expenses")).toBeInTheDocument();
    expect(screen.queryByText("Sample salary credit")).not.toBeInTheDocument();
  });

  it("rejects an invalid custom Activity date range", () => {
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: "Expand activity filters" }));
    fireEvent.change(screen.getByLabelText("Activity period"), { target: { value: "Custom" } });
    fireEvent.change(screen.getByLabelText("From date"), { target: { value: "2026-12-10" } });
    fireEvent.change(screen.getByLabelText("To date"), { target: { value: "2026-12-01" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply range" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Choose a valid date range");
  });

  it("searches Activity by transaction kind and clears all filter dimensions", () => {
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: "Expand activity filters" }));
    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "income" } });
    expect(screen.getByText("Sample salary credit")).toBeInTheDocument();
    expect(screen.queryByText("Household expenses")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Type filter"), { target: { value: "Expense" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Household" }));
    fireEvent.change(screen.getByLabelText("Minimum amount"), { target: { value: "15000" } });
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByText("Sample salary credit")).toBeInTheDocument();
    expect(screen.getByText("Household expenses")).toBeInTheDocument();
    expect(screen.getByLabelText("Type filter")).toHaveValue("All");
    expect(screen.getByRole("checkbox", { name: "Household" })).not.toBeChecked();
    expect(screen.getByLabelText("Minimum amount")).toHaveValue(null);
    expect(screen.getByLabelText("Activity period")).toHaveValue("All");
  });

  it("filters transfers by either source or destination account", () => {
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: "Expand activity filters" }));
    fireEvent.click(screen.getByRole("button", { name: /Add transaction/i }));
    fireEvent.change(within(screen.getByRole("heading", { name: "New transaction" }).closest("form") as HTMLElement).getByLabelText("Type"), { target: { value: "Transfer" } });
    fireEvent.change(screen.getByLabelText("Amount (₹)"), { target: { value: "1000" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Test transfer" } });
    fireEvent.click(screen.getByRole("button", { name: "Save transaction" }));
    fireEvent.change(screen.getByLabelText("Account filter"), { target: { value: "acc-cash-1" } });
    expect(screen.getByText("Test transfer")).toBeInTheDocument();
  });

  it("adjusts a bank account without creating income or expense activity", () => {
    render(<TransactionsWorkspace mode="accounts" />);
    const bankCard = screen.getAllByText("Primary savings").find((element) => element.closest(".tw-account-card"))?.closest(".tw-account-card") as HTMLElement;
    fireEvent.click(within(bankCard).getByRole("button", { name: "Details" }));
    fireEvent.click(within(bankCard).getByRole("button", { name: "Adjust balance" }));
    fireEvent.change(within(bankCard).getByLabelText("Adjustment"), { target: { value: "decrease" } });
    fireEvent.change(within(bankCard).getByLabelText("Amount (₹)"), { target: { value: "1000" } });
    fireEvent.change(within(bankCard).getByLabelText("Reason (required)"), { target: { value: "Small unrecorded expenses" } });
    fireEvent.click(within(bankCard).getByRole("button", { name: "Save balance adjustment" }));
    expect(within(bankCard).getAllByText("₹2,33,500")).toHaveLength(3);
    expect(within(bankCard).getByText(/Small unrecorded expenses/)).toBeInTheDocument();
    expect(getWorkspaceSnapshot().cashAdjustments).toHaveLength(1);
    cleanup();
    render(<TransactionsWorkspace mode="activity" />);
    const summary = screen.getByRole("region", { name: "Activity summary" });
    expect(within(summary).getByText("₹50,000")).toBeInTheDocument();
    expect(within(summary).getByText("₹15,500")).toBeInTheDocument();
  });

  it("lets users remove balance adjustments before deleting an account", () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const workspace = getWorkspaceSnapshot();
    const sourceAccount = workspace.accounts[0];
    const testAccount = { ...sourceAccount, id: "acc-adjustment-test", name: "Adjustment test account" };
    setSharedAccounts([...workspace.accounts, testAccount]);
    setSharedCashAdjustments([
      { id: "adjustment-one", accountId: testAccount.id, date: "2026-12-01", direction: "decrease", amount: 100, reason: "Small cash expenses" },
      { id: "adjustment-two", accountId: testAccount.id, date: "2026-12-02", direction: "decrease", amount: 200, reason: "Correction" },
    ]);
    render(<TransactionsWorkspace mode="accounts" />);
    const accountCard = screen.getByText("Adjustment test account").closest(".tw-account-card") as HTMLElement;
    fireEvent.click(within(accountCard).getByRole("button", { name: "Details" }));

    fireEvent.click(within(accountCard).getByRole("button", { name: /Delete adjustment 2026-12-01/ }));
    expect(getWorkspaceSnapshot().cashAdjustments).toHaveLength(1);
    fireEvent.click(within(accountCard).getByRole("button", { name: /Delete adjustment 2026-12-02/ }));
    expect(getWorkspaceSnapshot().cashAdjustments).toHaveLength(0);

    fireEvent.click(within(accountCard).getByRole("button", { name: "Delete" }));
    expect(getWorkspaceSnapshot().accounts.some((account) => account.id === testAccount.id)).toBe(false);
  });

  it("blocks a balance decrease that would make the account negative", () => {
    render(<TransactionsWorkspace mode="accounts" />);
    const bankCard = screen.getAllByText("Primary savings").find((element) => element.closest(".tw-account-card"))?.closest(".tw-account-card") as HTMLElement;
    fireEvent.click(within(bankCard).getByRole("button", { name: "Details" }));
    fireEvent.click(within(bankCard).getByRole("button", { name: "Adjust balance" }));
    fireEvent.change(within(bankCard).getByLabelText("Adjustment"), { target: { value: "decrease" } });
    fireEvent.change(within(bankCard).getByLabelText("Amount (₹)"), { target: { value: "300000" } });
    fireEvent.change(within(bankCard).getByLabelText("Reason (required)"), { target: { value: "Correction test" } });
    fireEvent.click(within(bankCard).getByRole("button", { name: "Save balance adjustment" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/cannot make the account balance negative/);
    expect(getWorkspaceSnapshot().cashAdjustments).toHaveLength(0);
    expect(within(bankCard).getByRole("button", { name: "Save balance adjustment" })).toBeInTheDocument();
  });

  it("records reasoned physical-cash adjustments and reflects them in the wallet balance", () => {
    render(<TransactionsWorkspace mode="accounts" />);
    const cashCard = screen.getAllByText("Cash Wallet").find((element) => element.closest(".tw-account-card"))?.closest(".tw-account-card") as HTMLElement;
    fireEvent.click(within(cashCard).getByRole("button", { name: "Details" }));
    fireEvent.click(within(cashCard).getByRole("button", { name: "Adjust balance" }));
    fireEvent.change(within(cashCard).getByLabelText("Amount (₹)"), { target: { value: "1000" } });
    fireEvent.change(within(cashCard).getByLabelText("Reason (required)"), { target: { value: "Physical cash count found extra notes" } });
    fireEvent.click(within(cashCard).getByRole("button", { name: "Save balance adjustment" }));
    expect(within(cashCard).getAllByText("₹9,650")).toHaveLength(3);
    expect(within(cashCard).getByText("Balance breakdown")).toBeInTheDocument();
    expect(within(cashCard).getByText(/Physical cash count found extra notes/)).toBeInTheDocument();
  });

  it("saves reconciliation history without changing the account balance", () => {
    render(<TransactionsWorkspace mode="accounts" />);
    const bankCard = screen.getByText("Primary savings").closest("article") as HTMLElement;
    fireEvent.click(within(bankCard).getByRole("button", { name: "Details" }));
    fireEvent.click(within(bankCard).getByRole("button", { name: "Reconcile balance" }));
    fireEvent.change(within(bankCard).getByLabelText("Actual closing balance (₹)"), { target: { value: "235000" } });
    expect(within(bankCard).getByText(/Difference:/)).toBeInTheDocument();
    expect(within(bankCard).getByText("Balance breakdown")).toBeInTheDocument();
    fireEvent.click(within(bankCard).getByRole("button", { name: "Save reconciliation" }));
    expect(within(bankCard).getAllByText("₹2,34,500")).toHaveLength(3);
    expect(within(bankCard).getByText(/Actual ₹2,35,000 · App ₹2,34,500/)).toBeInTheDocument();
    expect(within(bankCard).getByText("+₹500")).toBeInTheDocument();
  });

  it("keeps saved reconciliation snapshots immutable when later ledger activity changes the account balance", () => {
    render(<TransactionsWorkspace mode="accounts" />);
    const bankCard = screen.getByText("Primary savings").closest("article") as HTMLElement;
    fireEvent.click(within(bankCard).getByRole("button", { name: "Details" }));
    fireEvent.click(within(bankCard).getByRole("button", { name: "Reconcile balance" }));
    fireEvent.change(within(bankCard).getByLabelText("Actual closing balance (₹)"), { target: { value: "235000" } });
    fireEvent.click(within(bankCard).getByRole("button", { name: "Save reconciliation" }));

    const saved = getWorkspaceSnapshot().reconciliations.find((item) => item.accountId === "acc-bank-1");
    expect(saved).toMatchObject({ actualBalance: 235000, appBalance: 234500, difference: 500 });

    act(() => setSharedTransactions([
      ...getSharedTransactions(),
      { id: "tx-after-reconciliation", kind: "Income", amount: 1000, date: "2026-12-26", title: "Later salary correction", category: "Salary", accountId: "acc-bank-1" },
    ]));

    expect(within(bankCard).getAllByText("₹2,35,500").length).toBeGreaterThan(0);
    expect(within(bankCard).getByText(/Actual ₹2,35,000 · App ₹2,34,500/)).toBeInTheDocument();
    expect(getWorkspaceSnapshot().reconciliations.find((item) => item.id === saved?.id)).toEqual(saved);
  });

  it("shows account details without hiding the account balance", () => {
    render(<TransactionsWorkspace mode="accounts" />);
    const bankCard = screen.getByText("Primary savings").closest("article");
    expect(bankCard).toBeTruthy();
    fireEvent.click(within(bankCard as HTMLElement).getByRole("button", { name: "Details" }));
    expect(screen.getByText("Purpose: Salary and household")).toBeInTheDocument();
    expect(screen.getByText("2 linked money movements · latest 5 shown")).toBeInTheDocument();
  });

  it("shows Lending principal in account details without duplicating linked interest", () => {
    setSharedLendingRecords({
      lendingLoans: [{
        id: "account-detail-loan",
        borrower: "Account detail borrower",
        principal: 2000,
        date: "2026-12-02",
        accountId: "acc-bank-1",
        paymentMode: "Account",
        balanceAffecting: true,
        repayments: [{
          id: "account-detail-repayment",
          principal: 500,
          interest: 100,
          date: "2026-12-05",
          accountId: "acc-bank-1",
          paymentMode: "Account",
          balanceAffecting: true,
        }],
      }],
    });
    setSharedTransactions([...getSharedTransactions(), {
      id: "account-detail-interest",
      kind: "Income",
      amount: 100,
      date: "2026-12-05",
      title: "Interest from Account detail borrower",
      category: "Interest Received",
      accountId: "acc-bank-1",
      lendingLoanId: "account-detail-loan",
      lendingRepaymentId: "account-detail-repayment",
    }]);

    render(<TransactionsWorkspace mode="accounts" />);
    const bankCard = screen.getByText("Primary savings").closest("article") as HTMLElement;
    fireEvent.click(within(bankCard).getByRole("button", { name: "Details" }));

    const accountActivity = within(bankCard).getByRole("heading", { name: "Recent account activity" }).closest(".tw-detail-history") as HTMLElement;
    expect(within(accountActivity).getByText("5 linked money movements · latest 5 shown")).toBeInTheDocument();
    expect(within(accountActivity).getByText(/Principal lent to Account detail borrower/)).toBeInTheDocument();
    expect(within(accountActivity).getByText(/Principal repaid by Account detail borrower/)).toBeInTheDocument();
    const linkedInterest = within(accountActivity).getAllByText((_, element) => element?.tagName === "SPAN" && element.textContent?.includes("Interest from Account detail borrower") === true);
    expect(linkedInterest).toHaveLength(1);
    expect(screen.queryByRole("heading", { name: "Lending principal activity" })).not.toBeInTheDocument();
  });

  it("groups account activity under newest-first date headings", () => {
    setSharedTransactions([
      ...getSharedTransactions(),
      { id: "account-day-group-newer-a", kind: "Expense", amount: 250, date: "2026-12-05", title: "Saturday purchase", category: "Shopping", accountId: "acc-bank-1" },
      { id: "account-day-group-newer-b", kind: "Income", amount: 900, date: "2026-12-05", title: "Saturday income", category: "Other Income", accountId: "acc-bank-1" },
      { id: "account-day-group-older", kind: "Expense", amount: 150, date: "2026-12-02", title: "Wednesday bill", category: "Utilities", accountId: "acc-bank-1" },
    ]);
    render(<TransactionsWorkspace mode="accounts" />);
    const bankCard = screen.getByText("Primary savings").closest("article") as HTMLElement;
    fireEvent.click(within(bankCard).getByRole("button", { name: "Details" }));
    const activity = within(bankCard).getByRole("heading", { name: "Recent account activity" }).closest(".tw-detail-history") as HTMLElement;
    const newer = within(activity).getByRole("heading", { name: "5 Dec 2026 2 movements" });
    const older = within(activity).getByRole("heading", { name: "2 Dec 2026 1 movement" });
    expect(newer).toBeInTheDocument();
    expect(older).toBeInTheDocument();
    expect(newer.compareDocumentPosition(older) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(activity).getByText(/Saturday purchase/)).toBeInTheDocument();
    expect(within(activity).getByText(/Saturday income/)).toBeInTheDocument();
    expect(within(activity).getByText(/Wednesday bill/)).toBeInTheDocument();
  });

  it("lets users expand recent account activity beyond the latest five movements", () => {
    setSharedTransactions([
      ...getSharedTransactions(),
      { id: "account-history-older-1", kind: "Expense", amount: 100, date: "2026-01-01", title: "Oldest account activity", category: "Shopping", accountId: "acc-bank-1" },
      { id: "account-history-older-2", kind: "Expense", amount: 100, date: "2026-01-02", title: "Older account activity two", category: "Shopping", accountId: "acc-bank-1" },
      { id: "account-history-older-3", kind: "Expense", amount: 100, date: "2026-01-03", title: "Older account activity three", category: "Shopping", accountId: "acc-bank-1" },
      { id: "account-history-older-4", kind: "Expense", amount: 100, date: "2026-01-04", title: "Older account activity four", category: "Shopping", accountId: "acc-bank-1" },
    ]);
    render(<TransactionsWorkspace mode="accounts" />);
    const bankCard = screen.getByText("Primary savings").closest("article") as HTMLElement;
    fireEvent.click(within(bankCard).getByRole("button", { name: "Details" }));
    const accountActivity = within(bankCard).getByRole("heading", { name: "Recent account activity" }).closest(".tw-detail-history") as HTMLElement;

    expect(within(accountActivity).getByText("6 linked money movements · latest 5 shown")).toBeInTheDocument();
    expect(within(accountActivity).queryByText(/Oldest account activity/)).not.toBeInTheDocument();
    fireEvent.click(within(accountActivity).getByRole("button", { name: "Show all activity (6)" }));
    expect(within(accountActivity).getByText(/Oldest account activity/)).toBeInTheDocument();
    fireEvent.click(within(accountActivity).getByRole("button", { name: "Show latest 5" }));
    expect(within(accountActivity).queryByText(/Oldest account activity/)).not.toBeInTheDocument();
  });

  it("filters account activity by money-in and money-out while preserving search", () => {
    setSharedTransactions([
      ...getSharedTransactions(),
      { id: "account-direction-out-1", kind: "Expense", amount: 100, date: "2026-01-01", title: "Grocery purchase", category: "Groceries", accountId: "acc-bank-1" },
      { id: "account-direction-in-1", kind: "Income", amount: 200, date: "2026-01-02", title: "Freelance payment", category: "Freelance", accountId: "acc-bank-1" },
      { id: "account-direction-out-2", kind: "Expense", amount: 300, date: "2026-01-03", title: "Electricity bill", category: "Utilities", accountId: "acc-bank-1" },
      { id: "account-direction-in-2", kind: "Income", amount: 400, date: "2026-01-04", title: "Refund received", category: "Other Income", accountId: "acc-bank-1" },
    ]);
    render(<TransactionsWorkspace mode="accounts" />);
    const bankCard = screen.getByText("Primary savings").closest("article") as HTMLElement;
    fireEvent.click(within(bankCard).getByRole("button", { name: "Details" }));
    const activity = within(bankCard).getByRole("heading", { name: "Recent account activity" }).closest(".tw-detail-history") as HTMLElement;
    const direction = within(activity).getByRole("combobox", { name: "Filter account activity by direction" });
    fireEvent.click(within(activity).getByRole("button", { name: "Show all activity (6)" }));
    fireEvent.change(direction, { target: { value: "inflow" } });
    expect(within(activity).getByText("3 of 6 linked money movements match")).toBeInTheDocument();
    expect(within(activity).getByText(/Freelance payment/)).toBeInTheDocument();
    expect(within(activity).getByText(/Refund received/)).toBeInTheDocument();
    expect(within(activity).queryByText(/Grocery purchase/)).not.toBeInTheDocument();
    fireEvent.change(within(activity).getByRole("searchbox", { name: "Search account activity" }), { target: { value: "refund" } });
    expect(within(activity).getByText("1 of 6 linked money movements match")).toBeInTheDocument();
    expect(within(activity).getByText(/Refund received/)).toBeInTheDocument();
    fireEvent.change(direction, { target: { value: "outflow" } });
    expect(within(activity).getByText("No matching account activity.")).toBeInTheDocument();
    fireEvent.change(direction, { target: { value: "all" } });
    expect(within(activity).getByText(/Refund received/)).toBeInTheDocument();
  });

  it("searches expanded account activity by description, date and movement type", () => {
    setSharedTransactions([
      ...getSharedTransactions(),
      { id: "account-search-older-1", kind: "Expense", amount: 100, date: "2026-01-01", title: "Grocery purchase", category: "Groceries", accountId: "acc-bank-1" },
      { id: "account-search-older-2", kind: "Income", amount: 200, date: "2026-01-02", title: "Freelance payment", category: "Freelance", accountId: "acc-bank-1" },
      { id: "account-search-older-3", kind: "Expense", amount: 300, date: "2026-01-03", title: "Electricity bill", category: "Utilities", paymentMode: "Account", notes: "Monthly electricity payment", accountId: "acc-bank-1" },
      { id: "account-search-older-4", kind: "Expense", amount: 400, date: "2026-01-04", title: "Fuel payment", category: "Transport", accountId: "acc-bank-1" },
    ]);
    render(<TransactionsWorkspace mode="accounts" />);
    const bankCard = screen.getByText("Primary savings").closest("article") as HTMLElement;
    fireEvent.click(within(bankCard).getByRole("button", { name: "Details" }));
    const activity = within(bankCard).getByRole("heading", { name: "Recent account activity" }).closest(".tw-detail-history") as HTMLElement;

    expect(within(activity).getByRole("searchbox", { name: "Search account activity" })).toBeInTheDocument();
    fireEvent.change(within(activity).getByRole("searchbox", { name: "Search account activity" }), { target: { value: "Electricity bill" } });
    expect(within(activity).getByText("1 of 6 linked money movements match")).toBeInTheDocument();
    expect(within(activity).getByText(/Electricity bill/)).toBeInTheDocument();
    expect(within(activity).queryByText(/Grocery purchase/)).not.toBeInTheDocument();
    fireEvent.click(within(activity).getByRole("button", { name: "Clear search" }));
    expect(within(activity).getByText("6 linked money movements · latest 5 shown")).toBeInTheDocument();
    fireEvent.change(within(activity).getByRole("searchbox", { name: "Search account activity" }), { target: { value: "2026-01-02" } });
    expect(within(activity).getByText(/Freelance payment/)).toBeInTheDocument();
    fireEvent.change(within(activity).getByRole("searchbox", { name: "Search account activity" }), { target: { value: "Electricity bill" } });
    fireEvent.click(within(activity).getByRole("button", { name: "Details for Electricity bill 2026-01-03" }));
    expect(within(activity).getByText(/Utilities · Payment mode: Account · Notes: Monthly electricity payment/)).toBeInTheDocument();
    expect(within(activity).getByRole("button", { name: "Details for Electricity bill 2026-01-03" })).toHaveAttribute("aria-expanded", "true");
  });

  it("requires explicit confirmation before saving an expense that makes today's balance negative", () => {
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: /Add transaction/i }));
    fireEvent.change(screen.getByLabelText("Amount (₹)"), { target: { value: "250000" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Large purchase" } });
    fireEvent.click(screen.getByRole("button", { name: "Save transaction" }));
    expect(screen.getByRole("alert")).toHaveTextContent("This transaction will make the account balance negative");
    expect(screen.getByText("₹2,34,500")).toBeInTheDocument();
    expect(screen.getByText("-₹15,500")).toBeInTheDocument();
    expect(screen.queryByText("Large purchase")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm and save anyway" }));
    expect(screen.getByText("Large purchase")).toBeInTheDocument();
  });

  it("lets the user go back from a negative-balance confirmation without saving", () => {
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: /Add transaction/i }));
    fireEvent.change(screen.getByLabelText("Amount (₹)"), { target: { value: "250000" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Do not save" } });
    fireEvent.click(screen.getByRole("button", { name: "Save transaction" }));
    fireEvent.click(screen.getByRole("button", { name: "Go back" }));
    expect(screen.getByRole("heading", { name: "New transaction" })).toBeInTheDocument();
    expect(screen.queryByText("Do not save")).not.toBeInTheDocument();
  });

  it("uses recorded future income when assessing a later future-dated expense", () => {
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: /Add transaction/i }));
    fireEvent.change(screen.getAllByLabelText("Type")[0], { target: { value: "Income" } });
    fireEvent.change(screen.getByLabelText("Amount (₹)"), { target: { value: "100000" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Future salary" } });
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2027-01-05" } });
    fireEvent.click(screen.getByRole("button", { name: "Save transaction" }));
    expect(screen.getByText("Future salary")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Add transaction/i }));
    fireEvent.change(screen.getByLabelText("Amount (₹)"), { target: { value: "250000" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Future expense" } });
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2027-01-10" } });
    fireEvent.click(screen.getByRole("button", { name: "Save transaction" }));
    expect(screen.getByText("Future expense")).toBeInTheDocument();
    expect(screen.queryByText("This transaction will make the account balance negative")).not.toBeInTheDocument();
  });

  it("does not count future income dated after a future expense", () => {
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: /Add transaction/i }));
    fireEvent.change(screen.getAllByLabelText("Type")[0], { target: { value: "Income" } });
    fireEvent.change(screen.getByLabelText("Amount (₹)"), { target: { value: "100000" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Later salary" } });
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2027-01-05" } });
    fireEvent.click(screen.getByRole("button", { name: "Save transaction" }));

    fireEvent.click(screen.getByRole("button", { name: /Add transaction/i }));
    fireEvent.change(screen.getByLabelText("Amount (₹)"), { target: { value: "250000" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Earlier expense" } });
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2027-01-03" } });
    fireEvent.click(screen.getByRole("button", { name: "Save transaction" }));
    expect(screen.getByRole("alert")).toHaveTextContent("This transaction will make the account balance negative");
    expect(screen.queryByText("Earlier expense")).not.toBeInTheDocument();
  });

  it("reassesses an edited transaction without counting its previous version", () => {
    render(<TransactionsWorkspace mode="activity" />);
    const row = screen.getByText("Household expenses").closest("article") as HTMLElement;
    fireEvent.click(within(row).getByRole("button", { name: "Edit Household expenses" }));
    fireEvent.change(screen.getByLabelText("Amount (₹)"), { target: { value: "260000" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Revised household expenses" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(screen.getByRole("alert")).toHaveTextContent("This transaction will make the account balance negative");
    expect(screen.getByText("-₹10,000")).toBeInTheDocument();
    expect(screen.getByText("Household expenses")).toBeInTheDocument();
    expect(screen.queryByText("Revised household expenses")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm and save anyway" }));
    expect(screen.getByText("Revised household expenses")).toBeInTheDocument();
    expect(screen.queryByText("Household expenses")).not.toBeInTheDocument();
  });


  it("routes malformed relevant prior history to review instead of guessing a balance", () => {
    setSharedTransactions(getSharedTransactions().map((transaction) => transaction.id === "tx-1"
      ? { ...transaction, date: "not-a-date" }
      : transaction));
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: /Add transaction/i }));
    fireEvent.change(screen.getByLabelText("Amount (₹)"), { target: { value: "100" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Needs review" } });
    fireEvent.click(screen.getByRole("button", { name: "Save transaction" }));
    expect(screen.getByRole("alert")).toHaveTextContent("The balance cannot be checked safely");
    expect(screen.queryByText("Needs review")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Confirm and save anyway" })).not.toBeInTheDocument();
  });


  it("requires confirmation for an overdrawn transfer and shows the destination projection", () => {
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: /Add transaction/i }));
    fireEvent.change(screen.getAllByLabelText("Type")[0], { target: { value: "Transfer" } });
    fireEvent.change(screen.getByLabelText("Amount (₹)"), { target: { value: "250000" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Large transfer" } });
    fireEvent.click(screen.getByRole("button", { name: "Save transaction" }));
    expect(screen.getByRole("alert")).toHaveTextContent("This transaction will make the account balance negative");
    expect(screen.getByText("Projected destination balance")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirm and save anyway" })).toBeInTheDocument();
  });


  it("retains a historical Cash review wallet reference in the account deletion guard", () => {
    const wallet = getWorkspaceSnapshot().accounts.find((item) => item.type === "Cash")!;
    const transaction = { id: "cash-review-reference", kind: "Expense", amount: 50, date: "2026-12-01", title: "Historical cash reference", category: "Other Expenses", accountId: null, paymentMode: "Cash" };
    setSharedTransactions([...getSharedTransactions(), transaction]);
    reviewHistoricalCashEntry({ key: "transaction:cash-review-reference", decision: "link", walletId: wallet.id, balanceTreatment: "exclude" });
    setSharedTransactions(getSharedTransactions().filter((item) => item.id !== transaction.id));
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<TransactionsWorkspace mode="accounts" />);
    const cashCard = screen.getAllByText("Cash Wallet").map((item) => item.closest(".tw-account-card")).find(Boolean) as HTMLElement;
    fireEvent.click(within(cashCard).getByRole("button", { name: "Delete" }));
    expect(confirm).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Historical Cash review wallet");
    confirm.mockRestore();
  });

  it("opens a missing-account finding without silently assigning an account", () => {
    const broken = { id: "health-missing-account", kind: "Expense", amount: 250, date: "2026-11-15", title: "Legacy expense", category: "Other Expenses", accountId: null, paymentMode: "Account" };
    setSharedTransactions([...getSharedTransactions(), broken]);
    render(<TransactionsWorkspace mode="activity" focusTransactionId={broken.id} onFocusHandled={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Edit transaction" })).toBeInTheDocument();
    expect(screen.getByText(/No account has been assigned automatically/)).toBeInTheDocument();
    const account = screen.getByLabelText("Account");
    expect(account).toHaveValue("");
    fireEvent.change(account, { target: { value: "acc-bank-1" } });
    expect(account).toHaveValue("acc-bank-1");
  });


  it("blocks account deletion for every live Lending, Pool, Cash-adjustment and reconciliation reference family", () => {
    const cases: { label: string; setup: (accountId: string) => void }[] = [
      { label: "Lending loan funding account", setup: (accountId) => setSharedLendingRecords({ lendingLoans: [{ id: "loan-delete-guard", borrower: "Synthetic", principal: 100, date: "2026-12-01", paymentMode: "Account", accountId, repayments: [] }] }) },
      { label: "Lending repayment destination account", setup: (accountId) => setSharedLendingRecords({ lendingLoans: [{ id: "loan-repayment-guard", borrower: "Synthetic", principal: 100, date: "2026-12-01", paymentMode: "Lending Pool", repayments: [{ id: "repayment-delete-guard", principal: 10, interest: 0, date: "2026-12-02", paymentMode: "Account", accountId }] }] }) },
      { label: "Lending Pool account funding source", setup: (accountId) => setSharedLendingRecords({ lendingPoolFunds: [{ id: "pool-delete-guard", amount: 100, date: "2026-12-01", sourceMode: "Account", accountId, balanceAffecting: true }] }) },
      { label: "Physical Cash adjustment", setup: (accountId) => setSharedCashAdjustments([{ id: "cash-delete-guard", accountId, date: "2026-12-01", direction: "increase", amount: 10, reason: "Synthetic test" }]) },
      { label: "Account reconciliation snapshot", setup: (accountId) => setSharedReconciliations([{ id: "reconciliation-delete-guard", accountId, date: "2026-12-01", actualBalance: 10, appBalance: 10, difference: 0 }]) },
    ];
    for (const item of cases) {
      cleanup();
      resetTransactionWorkspaceStore();
      const target = { id: "guard-account", name: "Guard target", institution: "Other", type: "Savings" as const, openingBalance: 0, openingDate: "2026-01-01", purpose: "General", notes: "" };
      setSharedAccounts([...getWorkspaceSnapshot().accounts, target]);
      item.setup(target.id);
      const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
      render(<TransactionsWorkspace mode="accounts" />);
      const card = screen.getByText("Guard target").closest("article") as HTMLElement;
      fireEvent.click(within(card).getByRole("button", { name: "Delete" }));
      expect(confirm, item.label).not.toHaveBeenCalled();
      expect(screen.getByRole("alert"), item.label).toHaveTextContent(item.label);
      expect(screen.getByText("Guard target")).toBeInTheDocument();
      confirm.mockRestore();
    }
  });

  it("saves a split expense as one transaction with category allocations", () => {
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.click(screen.getByRole("button", { name: /Add transaction/i }));
    fireEvent.change(screen.getByLabelText("Amount (₹)"), { target: { value: "5000" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Split supermarket bill" } });
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2026-12-26" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Split this expense across categories" }));
    fireEvent.change(screen.getByLabelText("Split category 1"), { target: { value: "Groceries" } });
    fireEvent.change(screen.getByLabelText("Split category 2"), { target: { value: "Shopping" } });
    fireEvent.change(screen.getByLabelText("Split amount 1"), { target: { value: "3000" } });
    fireEvent.change(screen.getByLabelText("Split amount 2"), { target: { value: "1200" } });
    fireEvent.click(screen.getByRole("button", { name: "Add category" }));
    fireEvent.change(screen.getByLabelText("Split category 3"), { target: { value: "Food & Dining" } });
    fireEvent.change(screen.getByLabelText("Split amount 3"), { target: { value: "800" } });
    fireEvent.click(screen.getByRole("button", { name: "Save transaction" }));

    const saved = getSharedTransactions().find((transaction) => transaction.title === "Split supermarket bill");
    expect(saved).toMatchObject({
      kind: "Expense",
      amount: 5000,
      allocations: [
        { category: "Groceries", amount: 3000 },
        { category: "Shopping", amount: 1200 },
        { category: "Food & Dining", amount: 800 },
      ],
    });
    expect(getSharedTransactions().filter((transaction) => transaction.title === "Split supermarket bill")).toHaveLength(1);
  });

  it("preserves split allocations and transaction identity when editing, then duplicates them into a new draft", () => {
    const split = {
      id: "split-lifecycle-original",
      kind: "Expense",
      amount: 5000,
      date: "2026-12-24",
      title: "Split supermarket bill",
      category: "",
      accountId: "acc-bank-1",
      allocations: [
        { category: "Groceries", amount: 3000 },
        { category: "Household Supplies", amount: 2000 },
      ],
    };
    setSharedTransactions([...getSharedTransactions(), split]);
    render(<TransactionsWorkspace mode="activity" />);

    const originalRow = screen.getByText("Split supermarket bill").closest("article") as HTMLElement;
    fireEvent.click(within(originalRow).getByRole("button", { name: "Edit Split supermarket bill" }));
    expect(screen.getByRole("checkbox", { name: "Split this expense across categories" })).toBeChecked();
    expect(screen.getByLabelText("Split category 1")).toHaveValue("Groceries");
    expect(screen.getByLabelText("Split amount 1")).toHaveValue(3000);
    expect(screen.getByLabelText("Split category 2")).toHaveValue("Household Supplies");
    expect(screen.getByLabelText("Split amount 2")).toHaveValue(2000);

    fireEvent.change(screen.getByLabelText("Split amount 1"), { target: { value: "3100" } });
    fireEvent.change(screen.getByLabelText("Split amount 2"), { target: { value: "1900" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    const edited = getSharedTransactions().find((item) => item.id === split.id);
    expect(edited).toMatchObject({
      id: split.id,
      amount: 5000,
      allocations: [
        { category: "Groceries", amount: 3100 },
        { category: "Household Supplies", amount: 1900 },
      ],
    });

    const editedRow = screen.getByText("Split supermarket bill").closest("article") as HTMLElement;
    fireEvent.click(within(editedRow).getByRole("button", { name: "Duplicate Split supermarket bill" }));
    expect(screen.getByRole("checkbox", { name: "Split this expense across categories" })).toBeChecked();
    expect(screen.getByLabelText("Split category 1")).toHaveValue("Groceries");
    expect(screen.getByLabelText("Split amount 1")).toHaveValue(3100);
    expect(screen.getByLabelText("Split category 2")).toHaveValue("Household Supplies");
    expect(screen.getByLabelText("Split amount 2")).toHaveValue(1900);
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Second supermarket bill" } });
    fireEvent.click(screen.getByRole("button", { name: "Save transaction" }));

    const duplicate = getSharedTransactions().find((item) => item.title === "Second supermarket bill");
    expect(duplicate).toMatchObject({
      kind: "Expense",
      amount: 5000,
      allocations: [
        { category: "Groceries", amount: 3100 },
        { category: "Household Supplies", amount: 1900 },
      ],
    });
    expect(duplicate?.id).not.toBe(split.id);
    expect(getSharedTransactions().find((item) => item.id === split.id)?.title).toBe("Split supermarket bill");
  });

  it("shows split allocations in Activity and Account Details while posting the parent amount only once", () => {
    const split = {
      id: "split-cross-surface",
      kind: "Expense",
      amount: 5000,
      date: "2026-12-24",
      title: "Split supermarket bill",
      category: "",
      accountId: "acc-bank-1",
      allocations: [
        { category: "Groceries", amount: 3000 },
        { category: "Household Supplies", amount: 2000 },
      ],
    };
    setSharedTransactions([...getSharedTransactions(), split]);

    render(<TransactionsWorkspace mode="accounts" />);
    const overview = screen.getByRole("region", { name: "Account balance overview" });
    expect(within(overview).getByText("₹2,29,500")).toBeInTheDocument();

    const bankCard = screen.getByText("Primary savings").closest("article") as HTMLElement;
    fireEvent.click(within(bankCard).getByRole("button", { name: "Details" }));
    fireEvent.click(within(bankCard).getByRole("button", { name: "Details for Split supermarket bill 2026-12-24" }));
    expect(within(bankCard).getByText(/Groceries/)).toBeInTheDocument();
    expect(within(bankCard).getByText(/Household Supplies/)).toBeInTheDocument();

    cleanup();
    render(<TransactionsWorkspace mode="activity" />);
    const activityRow = screen.getByText("Split supermarket bill").closest("article") as HTMLElement;
    expect(within(activityRow).getByText(/Split · 2 categories/)).toBeInTheDocument();
    fireEvent.click(within(activityRow).getByRole("button", { name: "Details for Split supermarket bill" }));
    expect(within(activityRow).getByText("Category breakdown")).toBeInTheDocument();
    expect(within(activityRow).getByText("Groceries · ₹3,000")).toBeInTheDocument();
    expect(within(activityRow).getByText("Household Supplies · ₹2,000")).toBeInTheDocument();
    expect(getSharedTransactions().filter((item) => item.id === split.id)).toHaveLength(1);
  });


  it("keeps Account Overview, Account Details, reconciliation and Activity aligned for mixed ledger, Lending, Pool and Cash movements", () => {
    const bankId = "acc-bank-1";
    const cashId = getWorkspaceSnapshot().accounts.find((account) => account.type === "Cash")!.id;
    setSharedTransactions([...getSharedTransactions(),
      { id: "cross-surface-expense", kind: "Expense", amount: 100, date: "2026-12-20", title: "Cross-surface test expense", category: "Bills", accountId: bankId },
      { id: "cross-surface-interest", kind: "Income", amount: 50, date: "2026-12-22", title: "Interest from Cross-surface borrower", category: "Interest Received", accountId: bankId, lendingLoanId: "cross-surface-loan", lendingRepaymentId: "cross-surface-repayment", systemManaged: true, linkedRecordType: "lending" },
    ]);
    setSharedCashAdjustments([{ id: "cross-surface-cash-adjustment", accountId: cashId, date: "2026-12-20", direction: "increase", amount: 200, reason: "Cross-surface cash count" }]);
    setSharedLendingRecords({
      lendingLoans: [{
        id: "cross-surface-loan", borrower: "Cross-surface borrower", principal: 1000,
        date: "2026-12-21", accountId: bankId, paymentMode: "Account", balanceAffecting: true,
        repayments: [{
          id: "cross-surface-repayment", principal: 300, interest: 50, interestDue: 0,
          date: "2026-12-22", accountId: bankId, paymentMode: "Account", balanceAffecting: true,
        }],
      }],
      lendingPoolFunds: [{
        id: "cross-surface-pool-fund", amount: 500, date: "2026-12-23",
        sourceMode: "Account", accountId: bankId, balanceAffecting: true,
      }],
    });

    // Baseline Primary savings is ₹2,34,500. Ordinary expense, principal lent,
    // principal repaid, linked interest and Pool funding net to ₹2,33,250.
    render(<TransactionsWorkspace mode="accounts" />);
    const bankCard = screen.getByText("Primary savings").closest("article") as HTMLElement;
    expect(within(bankCard).getByText("₹2,33,250")).toBeInTheDocument();
    fireEvent.click(within(bankCard).getByRole("button", { name: "Details" }));
    expect(within(bankCard).getByText("Principal lent")).toBeInTheDocument();
    expect(within(bankCard).getByText("Principal repaid")).toBeInTheDocument();
    expect(within(bankCard).getByText("Pool funding")).toBeInTheDocument();
    expect(within(bankCard).getByText(/Principal lent to Cross-surface borrower/)).toBeInTheDocument();
    expect(within(bankCard).getByText(/Principal repaid by Cross-surface borrower/)).toBeInTheDocument();
    expect(within(bankCard).getByText(/Funds added to Lending Pool/)).toBeInTheDocument();

    fireEvent.click(within(bankCard).getByRole("button", { name: "Reconcile balance" }));
    fireEvent.change(within(bankCard).getByLabelText("Actual closing balance (₹)"), { target: { value: "233250" } });
    expect(bankCard.querySelector(".tw-reconcile-preview")).toHaveTextContent("App balance: ₹2,33,250");
    fireEvent.click(within(bankCard).getByRole("button", { name: "Save reconciliation" }));
    expect(within(bankCard).getByText(/Actual ₹2,33,250 · App ₹2,33,250/)).toBeInTheDocument();
    expect(within(bankCard).getAllByText("₹2,33,250").length).toBeGreaterThan(1);

    const cashCard = screen.getAllByText("Cash Wallet").map((item) => item.closest(".tw-account-card")).find(Boolean) as HTMLElement;
    expect(within(cashCard).getByText("₹8,850")).toBeInTheDocument();

    cleanup();
    render(<TransactionsWorkspace mode="activity" />);
    expect(screen.getByText("Cross-surface test expense")).toBeInTheDocument();
    expect(screen.getByText("Interest from Cross-surface borrower")).toBeInTheDocument();
    expect(screen.getByText(/Principal lent to Cross-surface borrower/)).toBeInTheDocument();
    expect(screen.getByText(/Principal repaid by Cross-surface borrower/)).toBeInTheDocument();
    expect(screen.getByText(/Funds added to Lending Pool/)).toBeInTheDocument();
    expect(screen.getAllByText("Interest from Cross-surface borrower")).toHaveLength(1);
  });

});