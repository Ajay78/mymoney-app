import { isDateOnly } from "../domain/dates";

export type AccountType = "Savings" | "Current" | "Cash" | "Investment";
export type TransactionKind = "Income" | "Expense" | "Investment" | "Transfer";
export type PaymentMode = "Account" | "Cash";
export interface Account {
  id: string;
  name: string;
  institution: string;
  type: AccountType;
  openingBalance: number;
  openingDate: string;
  purpose: string;
  notes?: string;
}
export interface Transaction {
  id: string;
  kind: TransactionKind;
  amount: number;
  date: string;
  title: string;
  category: string;
  accountId: string;
  toAccountId?: string;
  paymentMode?: PaymentMode;
  notes?: string;
  systemManaged?: boolean;
  linkedRecordType?: "lending" | "recurring" | "liability";
  cashBalanceTreatment?: "include" | "exclude" | string;
  recurringTemplateId?: string;
  recurringDueDate?: string;
  lendingLoanId?: string;
  lendingRepaymentId?: string;
}
export const sampleAccounts: Account[] = [
  { id: "acc-bank-1", name: "Primary savings", institution: "HDFC", type: "Savings", openingBalance: 200000, openingDate: "2026-01-01", purpose: "Salary and household" },
  { id: "acc-cash-1", name: "Cash Wallet", institution: "Cash", type: "Cash", openingBalance: 8650, openingDate: "2026-01-01", purpose: "Physical cash" },
];
export const sampleTransactions: Transaction[] = [
  { id: "tx-1", kind: "Income", amount: 50000, date: "2026-12-01", title: "Sample salary credit", category: "Salary", accountId: "acc-bank-1" },
  { id: "tx-2", kind: "Expense", amount: 15500, date: "2026-12-03", title: "Household expenses", category: "Household", accountId: "acc-bank-1" },
];
export function accountBalance(account: Account, transactions: Transaction[]): number {
  return transactions.filter((transaction) => transaction.date >= account.openingDate).reduce((balance, transaction) => {
    if (transaction.kind === "Transfer") {
      if (transaction.accountId === account.id) return balance - transaction.amount;
      if (transaction.toAccountId === account.id) return balance + transaction.amount;
      return balance;
    }
    if (transaction.accountId !== account.id) return balance;
    return transaction.kind === "Income" ? balance + transaction.amount : balance - transaction.amount;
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
  if (!Number.isFinite(input.amount) || input.amount <= 0) throw new Error("Enter an amount greater than zero.");
  if (!isDateOnly(input.date) || !input.title.trim()) throw new Error("Enter a valid date and description.");
  const source = accounts.find((account) => account.id === input.accountId);
  if (!source) throw new Error("Choose a valid source account.");
  if (input.date < source.openingDate) throw new Error("Transaction date cannot be before the source account opening date.");
  const paymentMode = input.kind === "Income" || input.kind === "Expense" ? input.paymentMode ?? "Account" : "Account";
  if (input.kind !== "Transfer" && paymentMode === "Cash" && source.type !== "Cash") throw new Error("Choose a Cash Wallet for Cash transactions.");
  if (input.kind !== "Transfer" && paymentMode === "Account" && source.type === "Cash") throw new Error("Choose a bank or other account for Account transactions.");
  let destination: Account | undefined;
  if (input.kind === "Transfer") {
    if (!input.toAccountId || input.toAccountId === input.accountId) throw new Error("Choose a different destination account.");
    destination = accounts.find((account) => account.id === input.toAccountId);
    if (!destination) throw new Error("Choose a valid destination account.");
    if (input.date < destination.openingDate) throw new Error("Transfer date cannot be before the destination account opening date.");
  }
  const isOutgoing = input.kind === "Expense" || input.kind === "Investment" || input.kind === "Transfer";
  if (isOutgoing && !allowNegativeBalance) {
    const available = accountBalanceOnDate(source, existingTransactions, input.date);
    if (input.amount > available) {
      throw new Error(`Insufficient balance in ${source.name}. Available: ₹${available.toLocaleString("en-IN")}; required: ₹${input.amount.toLocaleString("en-IN")}.`);
    }
  }
  return { ...input, paymentMode, title: input.title.trim(), category: input.category.trim() || "Uncategorised", id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 8)}` };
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
  if (existing.systemManaged || existing.linkedRecordType) {
    throw new Error("This transaction is managed by a linked feature and cannot be edited here.");
  }
  const updated = createTransaction(input, accounts, transactions.filter((transaction) => transaction.id !== transactionId), allowNegativeBalance);
  return transactions.map((transaction) => transaction.id === transactionId
    ? { ...updated, id: existing.id, systemManaged: existing.systemManaged, linkedRecordType: existing.linkedRecordType, ...(existing.cashBalanceTreatment !== undefined ? { cashBalanceTreatment: existing.cashBalanceTreatment } : {}) }
    : transaction);
}

export function deleteTransaction(transactionId: string, transactions: Transaction[]): Transaction[] {
  const existing = transactions.find((transaction) => transaction.id === transactionId);
  if (!existing) throw new Error("This transaction could not be found. Refresh the activity list and try again.");
  if (existing.systemManaged || existing.linkedRecordType) {
    throw new Error("This transaction is managed by a linked feature and cannot be deleted here.");
  }
  return transactions.filter((transaction) => transaction.id !== transactionId);
}
