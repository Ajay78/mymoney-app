import { isDateOnly } from "../domain/dates";

export type AccountType = "Savings" | "Current" | "Cash" | "Investment";
export type TransactionKind = "Income" | "Expense" | "Investment" | "Transfer";
export type PaymentMode = "Account" | "Cash";

/** Legacy-compatible workspace shapes. Unknown source fields survive typed edits. */
export interface Account {
  id: string; name: string; institution: string; type: string;
  openingBalance: number; openingDate: string | null; purpose: string; notes?: string;
}
export type CategoryAllocation = { category: string; amount: number };
export interface Transaction {
  id: string; kind: string; amount: number; date: string; title: string; category: string;
  allocations?: CategoryAllocation[];
  accountId?: string | null; toAccountId?: string | null; paymentMode?: PaymentMode | string;
  notes?: string; systemManaged?: boolean; linkedRecordType?: "lending" | "recurring" | "liability" | "planned-payment";
  cashBalanceTreatment?: "include" | "exclude" | string; recurringTemplateId?: string;
  recurringDueDate?: string; lendingLoanId?: string; lendingRepaymentId?: string;
  plannedPaymentId?: string; paymentCommitmentId?: string; recurringOccurrenceId?: string; linkedExistingTransaction?: boolean;
}
export const sampleAccounts: Account[] = [
  { id: "acc-bank-1", name: "Primary savings", institution: "HDFC", type: "Savings", openingBalance: 200000, openingDate: "2026-01-01", purpose: "Salary and household" },
  { id: "acc-cash-1", name: "Cash Wallet", institution: "Cash", type: "Cash", openingBalance: 8650, openingDate: "2026-01-01", purpose: "Physical cash" },
];
export const sampleTransactions: Transaction[] = [
  { id: "tx-1", kind: "Income", amount: 50000, date: "2026-12-01", title: "Sample salary credit", category: "Salary", accountId: "acc-bank-1" },
  { id: "tx-2", kind: "Expense", amount: 15500, date: "2026-12-03", title: "Household expenses", category: "Household", accountId: "acc-bank-1" },
];
const SUPPORTED_KINDS = new Set<string>(["Income", "Expense", "Investment", "Transfer"]);
const SUPPORTED_ACCOUNT_TYPES = new Set(["Savings", "Current", "Cash", "Investment"]);

export function accountBalance(account: Account, transactions: Transaction[]): number {
  // A blank/invalid opening date cannot safely establish when postings begin.
  if (!account.openingDate || !isDateOnly(account.openingDate)) return account.openingBalance;
  return transactions.filter((transaction) => transaction.date >= account.openingDate!).reduce((balance, transaction) => {
    if (transaction.kind === "Transfer") {
      if (transaction.accountId === account.id) return balance - transaction.amount;
      if (transaction.toAccountId === account.id) return balance + transaction.amount;
      return balance;
    }
    if (transaction.accountId !== account.id) return balance;
    if (transaction.kind === "Income") return balance + transaction.amount;
    if (transaction.kind === "Expense" || transaction.kind === "Investment") return balance - transaction.amount;
    // Unknown historical kinds remain reviewable and are never guessed as postings.
    return balance;
  }, account.openingBalance);
}
export function totalAccountBalances(accounts: Account[], transactions: Transaction[]): number {
  return accounts.reduce((total, account) => total + accountBalance(account, transactions), 0);
}
function accountBalanceOnDate(account: Account, transactions: Transaction[], date: string): number {
  return accountBalance(account, transactions.filter((transaction) => transaction.date <= date));
}

export function createTransaction(
  input: Omit<Transaction, "id">,
  accounts: Account[],
  existingTransactions: Transaction[] = [],
  allowNegativeBalance = false,
): Transaction {
  if (!SUPPORTED_KINDS.has(input.kind)) throw new Error("This historical transaction type is read-only until its behaviour is reviewed.");
  if (!Number.isFinite(input.amount) || input.amount <= 0) throw new Error("Enter an amount greater than zero.");
  if (input.allocations !== undefined) {
    if (input.kind !== "Expense") throw new Error("Category allocations are available for expenses only.");
    if (Math.abs(input.amount * 100 - Math.round(input.amount * 100)) > 1e-7) throw new Error("Split expense totals must have at most two decimal places.");
    if (!Array.isArray(input.allocations) || input.allocations.length < 2) throw new Error("A split expense needs at least two category allocations.");
    let allocatedMinor = 0;
    for (const allocation of input.allocations) {
      if (!allocation || typeof allocation.category !== "string" || !allocation.category.trim()
        || !Number.isFinite(allocation.amount) || allocation.amount <= 0
        || Math.abs(allocation.amount * 100 - Math.round(allocation.amount * 100)) > 1e-7) {
        throw new Error("Each split allocation needs a category and a positive amount with up to two decimal places.");
      }
      allocatedMinor += Math.round(allocation.amount * 100);
    }
    const allocationCategories = input.allocations.map((item) => item.category.trim().toLocaleLowerCase());
    if (new Set(allocationCategories).size !== allocationCategories.length) {
      throw new Error("Use each category only once in a split. Combine amounts for the same category.");
    }
    if (allocatedMinor !== Math.round(input.amount * 100)) {
      throw new Error("Category allocations must add up exactly to the expense amount.");
    }
  }
  if (!isDateOnly(input.date) || !input.title.trim()) throw new Error("Enter a valid date and description.");
  const source = accounts.find((account) => account.id === input.accountId);
  if (!source) throw new Error("Choose a valid source account.");
  if (!SUPPORTED_ACCOUNT_TYPES.has(source.type)) throw new Error("This account type needs review before it can be used for a new transaction.");
  if (!source.openingDate || !isDateOnly(source.openingDate)) throw new Error("This account's opening date needs review before recording a transaction.");
  if (input.date < source.openingDate) throw new Error("Transaction date cannot be before the source account opening date.");
  const paymentMode = input.kind === "Income" || input.kind === "Expense" ? input.paymentMode ?? "Account" : "Account";
  if (input.kind !== "Transfer" && paymentMode === "Cash" && source.type !== "Cash") throw new Error("Choose a Cash Wallet for Cash transactions.");
  if (input.kind !== "Transfer" && paymentMode === "Account" && source.type === "Cash") throw new Error("Choose a bank or other account for Account transactions.");
  let destination: Account | undefined;
  if (input.kind === "Transfer") {
    if (!input.toAccountId || input.toAccountId === input.accountId) throw new Error("Choose a different destination account.");
    destination = accounts.find((account) => account.id === input.toAccountId);
    if (!destination) throw new Error("Choose a valid destination account.");
    if (!SUPPORTED_ACCOUNT_TYPES.has(destination.type)) throw new Error("The destination account type needs review before it can be used.");
    if (!destination.openingDate || !isDateOnly(destination.openingDate)) throw new Error("The destination account's opening date needs review before recording a transfer.");
    if (input.date < destination.openingDate) throw new Error("Transfer date cannot be before the destination account opening date.");
  }
  const isOutgoing = input.kind === "Expense" || input.kind === "Investment" || input.kind === "Transfer";
  if (isOutgoing && !allowNegativeBalance) {
    const available = accountBalanceOnDate(source, existingTransactions, input.date);
    if (input.amount > available) throw new Error(`Insufficient balance in ${source.name}. Available: ₹${available.toLocaleString("en-IN")}; required: ₹${input.amount.toLocaleString("en-IN")}.`);
  }
  return { ...input, allocations: input.allocations?.map((item) => ({ category: item.category.trim(), amount: item.amount })), paymentMode, title: input.title.trim(), category: input.allocations?.[0]?.category.trim() || input.category.trim() || "Uncategorised", id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 8)}` };
}

export function updateTransaction(
  transactionId: string,
  input: Omit<Transaction, "id" | "systemManaged" | "linkedRecordType">,
  accounts: Account[],
  transactions: Transaction[],
  allowNegativeBalance = false,
): Transaction[] {
  const existing = transactions.find((transaction) => transaction.id === transactionId);
  if (!existing) throw new Error("This transaction could not be found. Refresh the activity list and try again.");
  if (existing.systemManaged || existing.linkedRecordType) throw new Error("This transaction is managed by a linked feature and cannot be edited here.");
  const updated = createTransaction(input, accounts, transactions.filter((transaction) => transaction.id !== transactionId), allowNegativeBalance);
  return transactions.map((transaction) => transaction.id === transactionId
    ? { ...existing, ...updated, id: existing.id, systemManaged: existing.systemManaged, linkedRecordType: existing.linkedRecordType }
    : transaction);
}

export function deleteTransaction(transactionId: string, transactions: Transaction[]): Transaction[] {
  const existing = transactions.find((transaction) => transaction.id === transactionId);
  if (!existing) throw new Error("This transaction could not be found. Refresh the activity list and try again.");
  if (existing.systemManaged || existing.linkedRecordType) throw new Error("This transaction is managed by a linked feature and cannot be deleted here.");
  return transactions.filter((transaction) => transaction.id !== transactionId);
}
