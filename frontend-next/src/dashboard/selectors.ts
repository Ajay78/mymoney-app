import { assertDateOnly, isDateOnly, type DateOnly } from "../domain/dates";
import { addMinorUnits, assertMinorUnits, rupeesToMinorUnits, sumMinorUnits, type MinorUnits } from "../domain/money";
import { adaptLegacyAccount, adaptLegacyCashAdjustment, adaptLegacyTransaction } from "../domain/records";
import {
  adaptLegacyLendingLoan, adaptLegacyLendingPoolAdjustment, adaptLegacyLendingPoolFund,
  adaptLegacyLendingPoolOpening, deriveLendingPoolProjection,
} from "../domain/lending-pool-postings";
import type { WorkspaceSnapshot } from "../transactions/store";
import { calculateHoldingPosition } from "../domain/investments";
import { calculateGoalLedgerSummary, type GoalActivityEntry } from "../domain/goal-ledger";

export type DashboardPeriod = "This month" | "Previous month" | "Overall";
export type DashboardActivity = Readonly<{
  id: string; title: string; detail: string; date: DateOnly; amountMinor: MinorUnits;
  tone: "positive" | "negative" | "investment" | "transfer" | "lending";
}>;
export type DashboardAccountBalance = Readonly<{
  id: string; name: string; type: string; balanceMinor: MinorUnits;
}>;
export type DashboardModel = Readonly<{
  asOfDate: DateOnly;
  period: DashboardPeriod;
  totals: Readonly<{ incomeMinor: MinorUnits; expensesMinor: MinorUnits; investmentsMinor: MinorUnits; surplusMinor: MinorUnits }>;
  accounts: readonly DashboardAccountBalance[];
  bankBalanceMinor: MinorUnits;
  cashBalanceMinor: MinorUnits;
  investmentAccountBalanceMinor: MinorUnits;
  portfolioValueMinor: MinorUnits;
  upcomingPayments: readonly Readonly<{ id: string; name: string; dueDate: DateOnly; amountMinor: MinorUnits; kind: string; overdue: boolean }>[];
  goals: readonly Readonly<{ id: string; name: string; saved: number; target: number; percentComplete: number; planStatus: string }>[];
  trackedAccountTotalMinor: MinorUnits;
  poolBalanceMinor: MinorUnits | null;
  recentActivity: readonly DashboardActivity[];
  projectionIssueCount: number;
  hasAccounts: boolean;
  hasActivity: boolean;
}>;

const zero = () => assertMinorUnits(0);
function safeMoney(value: unknown): MinorUnits | null {
  try {
    if (typeof value !== "number" && typeof value !== "string") return null;
    return rupeesToMinorUnits(value);
  } catch { return null; }
}
function monthKey(date: DateOnly): string { return date.slice(0, 7); }
function previousMonthKey(today: DateOnly): string {
  const [year, month] = today.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 2, 1));
  return date.toISOString().slice(0, 7);
}
function inPeriod(date: DateOnly, period: DashboardPeriod, today: DateOnly): boolean {
  if (date > today) return false;
  if (period === "Overall") return true;
  return monthKey(date) === (period === "This month" ? monthKey(today) : previousMonthKey(today));
}
function signedAmount(amount: MinorUnits, positive: boolean): MinorUnits {
  return positive ? amount : assertMinorUnits(-amount);
}
function dateText(value: unknown): DateOnly | null { return isDateOnly(value) ? value : null; }

/** Build the Dashboard read model exclusively from canonical workspace records. */
export function selectDashboardModel(
  workspace: WorkspaceSnapshot,
  period: DashboardPeriod,
  asOfDate: DateOnly,
): DashboardModel {
  const date = assertDateOnly(asOfDate);
  const accountAdapters = workspace.accounts.map((account) => adaptLegacyAccount({
    id: account.id, name: account.name, bank: account.institution, type: account.type,
    opening: account.openingBalance, openingDate: account.openingDate,
    purpose: account.purpose, ...(account.notes !== undefined ? { notes: account.notes } : {}),
  }));
  const transactionAdapters = workspace.transactions.map((transaction) => adaptLegacyTransaction(transaction));
  const cashAdapters = workspace.cashAdjustments.map((adjustment) => adaptLegacyCashAdjustment(adjustment));
  const loanAdapters = workspace.lendingLoans.map((loan) => adaptLegacyLendingLoan(loan));
  const fundAdapters = workspace.lendingPoolFunds.map((fund) => adaptLegacyLendingPoolFund(fund));
  const adjustmentAdapters = workspace.lendingPoolAdjustments.map((adjustment) => adaptLegacyLendingPoolAdjustment(adjustment));
  const openingAdapter = workspace.lendingPoolOpeningBalance
    ? adaptLegacyLendingPoolOpening(workspace.lendingPoolOpeningBalance) : null;
  const adapterIssues = [
    ...accountAdapters.flatMap((item) => item.issues.map((issue) => ({ recordType: "account", recordId: item.value.id, ...issue }))),
    ...transactionAdapters.flatMap((item) => item.issues.map((issue) => ({ recordType: "transaction", recordId: item.value.id, ...issue }))),
    ...cashAdapters.flatMap((item) => item.issues.map((issue) => ({ recordType: "cash-adjustment", recordId: item.value.id, ...issue }))),
    ...loanAdapters.flatMap((item) => item.issues),
    ...fundAdapters.flatMap((item) => item.issues),
    ...adjustmentAdapters.flatMap((item) => item.issues),
    ...(openingAdapter?.issues ?? []),
  ];
  const projection = deriveLendingPoolProjection({
    accounts: accountAdapters.map((item) => item.value),
    transactions: transactionAdapters.map((item) => item.value),
    cashAdjustments: cashAdapters.map((item) => item.value),
    loans: loanAdapters.map((item) => item.value),
    poolFunds: fundAdapters.map((item) => item.value),
    poolAdjustments: adjustmentAdapters.map((item) => item.value),
    poolOpening: openingAdapter?.value ?? null,
    asOfDate: date,
    adapterIssues,
  });
  const projectionByAccount = new Map(projection.accountProjection.accounts.map((item) => [item.accountId, item]));
  const accounts = workspace.accounts.map((account) => ({
    id: account.id, name: account.name, type: account.type,
    balanceMinor: projectionByAccount.get(account.id)?.breakdown.calculatedMinor ?? zero(),
  }));
  const bankBalanceMinor = sumMinorUnits(accounts.filter((account) => account.type === "Savings" || account.type === "Current").map((account) => account.balanceMinor));
  const cashBalanceMinor = sumMinorUnits(accounts.filter((account) => account.type === "Cash").map((account) => account.balanceMinor));
  const investmentAccountBalanceMinor = sumMinorUnits(accounts.filter((account) => account.type === "Investment").map((account) => account.balanceMinor));
  const trackedAccountTotalMinor = sumMinorUnits(accounts.map((account) => account.balanceMinor));
  const portfolioValueMinor = sumMinorUnits(workspace.investmentHoldings.filter((holding) => !holding.archived).map((holding) =>
    calculateHoldingPosition(holding, workspace.investmentValuations, workspace.investmentContributions, workspace.investmentBasisAdjustments).currentValuePaise));
  const goalEntries = workspace.goalEntries as unknown as GoalActivityEntry[];
  const goals = workspace.goals.flatMap((goal) => {
    try {
      const summary = calculateGoalLedgerSummary(goal, goalEntries, date);
      return [{ id: goal.id, name: String(goal.name ?? "Savings goal"), saved: summary.saved, target: summary.target, percentComplete: summary.percentComplete, planStatus: summary.planStatus }];
    } catch { return []; }
  });
  const upcomingPayments: { id: string; name: string; dueDate: DateOnly; amountMinor: MinorUnits; kind: string; overdue: boolean }[] = [];
  for (const item of workspace.paymentCommitments) {
    const dueDate = dateText(item.dueDate);
    const total = safeMoney(item.amount);
    const paid = safeMoney(item.paidAmount ?? 0) ?? zero();
    if (!dueDate || total === null || total <= paid || item.status === "paid") continue;
    upcomingPayments.push({ id: item.id, name: String(item.name ?? "Planned payment"), dueDate, amountMinor: assertMinorUnits(total - paid), kind: "Payment", overdue: dueDate < date });
  }
  const occurrenceTemplates = new Set<string>();
  for (const item of workspace.recurringOccurrences) {
    const dueDate = dateText(item.dueDate);
    const total = safeMoney(item.amount);
    const paid = safeMoney(item.paidAmount ?? 0) ?? zero();
    if (!dueDate || total === null || total <= paid || item.status === "paid" || item.status === "missed") continue;
    const templateId = String(item.templateId ?? "");
    if (templateId) occurrenceTemplates.add(templateId);
    upcomingPayments.push({ id: item.id, name: String(item.name ?? "Recurring payment"), dueDate, amountMinor: assertMinorUnits(total - paid), kind: String(item.kind ?? "Recurring"), overdue: dueDate < date });
  }
  for (const item of workspace.recurringTemplates) {
    const dueDate = dateText(item.nextDueDate);
    const total = safeMoney(item.amount);
    if (item.active === false || !dueDate || total === null || total <= 0 || occurrenceTemplates.has(item.id)) continue;
    upcomingPayments.push({ id: `template-${item.id}`, name: String(item.name ?? "Recurring payment"), dueDate, amountMinor: total, kind: String(item.kind ?? "Recurring"), overdue: dueDate < date });
  }
  upcomingPayments.sort((left, right) => left.dueDate.localeCompare(right.dueDate) || left.name.localeCompare(right.name));

  const periodAmounts = workspace.transactions.reduce((totals, transaction) => {
    const effectiveDate = dateText(transaction.date);
    if (!effectiveDate || !inPeriod(effectiveDate, period, date)) return totals;
    const amount = safeMoney(transaction.amount);
    if (amount === null || amount <= 0) return totals;
    if (transaction.kind === "Income") totals.incomeMinor = addMinorUnits(totals.incomeMinor, amount);
    else if (transaction.kind === "Expense") totals.expensesMinor = addMinorUnits(totals.expensesMinor, amount);
    else if (transaction.kind === "Investment") totals.investmentsMinor = addMinorUnits(totals.investmentsMinor, amount);
    return totals;
  }, { incomeMinor: zero(), expensesMinor: zero(), investmentsMinor: zero() });
  const surplusMinor = assertMinorUnits(periodAmounts.incomeMinor - periodAmounts.expensesMinor - periodAmounts.investmentsMinor);
  const hasPoolData = workspace.lendingPoolFunds.length > 0 || workspace.lendingPoolAdjustments.length > 0
    || workspace.lendingPoolOpeningBalance !== null
    || workspace.lendingLoans.some((loan) => loan.paymentMode === "Lending Pool" || (Array.isArray(loan.repayments) && loan.repayments.some((item) => typeof item === "object" && item !== null && (item as Record<string, unknown>).paymentMode === "Lending Pool")));

  const accountNames = new Map(workspace.accounts.map((account) => [account.id, account.name]));
  const recentActivity: DashboardActivity[] = [];
  for (const transaction of workspace.transactions) {
    const effectiveDate = dateText(transaction.date);
    const amount = safeMoney(transaction.amount);
    if (!effectiveDate || effectiveDate > date || amount === null || amount <= 0) continue;
    const sourceName = accountNames.get(transaction.accountId ?? "") ?? (transaction.paymentMode === "Cash" ? "Cash (legacy)" : "Account unavailable");
    if (transaction.kind === "Transfer") {
      const destination = accountNames.get(transaction.toAccountId ?? "") ?? "Destination unavailable";
      recentActivity.push({ id: transaction.id, title: transaction.title, detail: `Transfer · ${sourceName} → ${destination}`, date: effectiveDate, amountMinor: amount, tone: "transfer" });
    } else {
      const positive = transaction.kind === "Income";
      recentActivity.push({
        id: transaction.id, title: transaction.title,
        detail: `${transaction.kind} · ${sourceName}`, date: effectiveDate,
        amountMinor: signedAmount(amount, positive),
        tone: transaction.kind === "Income" ? "positive" : transaction.kind === "Investment" ? "investment" : "negative",
      });
    }
  }
  for (const loan of workspace.lendingLoans) {
    const loanDate = dateText(loan.date);
    const principal = safeMoney(loan.principal);
    if (loanDate && loanDate <= date && principal !== null && principal > 0) {
      const borrower = typeof loan.borrower === "string" && loan.borrower.trim() ? loan.borrower : "Borrower";
      const source = loan.paymentMode === "Lending Pool" ? "Lending Pool" : accountNames.get(String(loan.accountId ?? "")) ?? String(loan.paymentMode ?? "Account");
      recentActivity.push({ id: `loan-${loan.id}`, title: `Lent to ${borrower}`, detail: `Personal Lending · ${source}`, date: loanDate, amountMinor: assertMinorUnits(-principal), tone: "lending" });
    }
    const repayments = Array.isArray(loan.repayments) ? loan.repayments as Record<string, unknown>[] : [];
    for (const repayment of repayments) {
      const repaymentDate = dateText(repayment.date);
      const repaymentPrincipal = safeMoney(repayment.principal);
      if (!repaymentDate || repaymentDate > date || repaymentPrincipal === null || repaymentPrincipal <= 0) continue;
      const borrower = typeof loan.borrower === "string" && loan.borrower.trim() ? loan.borrower : "Borrower";
      recentActivity.push({ id: `repayment-${String(repayment.id ?? "")}`, title: `Principal received from ${borrower}`, detail: "Personal Lending · Principal repayment", date: repaymentDate, amountMinor: repaymentPrincipal, tone: "positive" });
    }
  }
  recentActivity.sort((left, right) => right.date.localeCompare(left.date) || right.id.localeCompare(left.id));

  return {
    asOfDate: date, period,
    totals: { ...periodAmounts, surplusMinor },
    accounts, bankBalanceMinor, cashBalanceMinor, investmentAccountBalanceMinor,
    trackedAccountTotalMinor, portfolioValueMinor, upcomingPayments: upcomingPayments.slice(0, 50), goals, poolBalanceMinor: hasPoolData ? projection.poolBalanceMinor : null,
    recentActivity: recentActivity.slice(0, 10),
    projectionIssueCount: projection.accountProjection.issues.length + projection.issues.length,
    hasAccounts: accounts.length > 0,
    hasActivity: recentActivity.length > 0,
  };
}


export type DashboardMonthFlow = Readonly<{
  month: string;
  incomeMinor: MinorUnits;
  expensesMinor: MinorUnits;
  isPartial: boolean;
}>;

export type DashboardExpenseCategory = Readonly<{
  category: string;
  amountMinor: MinorUnits;
}>;

function monthStartOffset(asOfDate: DateOnly, offset: number): string {
  const [year, month] = asOfDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1 + offset, 1)).toISOString().slice(0, 7);
}

/** Six calendar months ending in the current month, built from dated canonical transactions only. */
export function selectDashboardSixMonthFlow(
  workspace: WorkspaceSnapshot,
  asOfDate: DateOnly,
): readonly DashboardMonthFlow[] {
  const date = assertDateOnly(asOfDate);
  const months = Array.from({ length: 6 }, (_, index) => monthStartOffset(date, index - 5));
  const totals = new Map(months.map((month) => [month, { incomeMinor: zero(), expensesMinor: zero() }]));
  for (const transaction of workspace.transactions) {
    const effectiveDate = dateText(transaction.date);
    if (!effectiveDate || effectiveDate > date) continue;
    const bucket = totals.get(monthKey(effectiveDate));
    if (!bucket) continue;
    const amount = safeMoney(transaction.amount);
    if (amount === null || amount <= 0) continue;
    if (transaction.kind === "Income") bucket.incomeMinor = addMinorUnits(bucket.incomeMinor, amount);
    else if (transaction.kind === "Expense") bucket.expensesMinor = addMinorUnits(bucket.expensesMinor, amount);
  }
  const currentMonth = monthKey(date);
  return months.map((month) => ({
    month,
    incomeMinor: totals.get(month)!.incomeMinor,
    expensesMinor: totals.get(month)!.expensesMinor,
    isPartial: month === currentMonth,
  }));
}

/** Expense categories for the selected Dashboard period; blank categories are retained as Uncategorised. */
export function selectDashboardExpenseCategories(
  workspace: WorkspaceSnapshot,
  period: DashboardPeriod,
  asOfDate: DateOnly,
): readonly DashboardExpenseCategory[] {
  const date = assertDateOnly(asOfDate);
  const totals = new Map<string, MinorUnits>();
  for (const transaction of workspace.transactions) {
    const effectiveDate = dateText(transaction.date);
    if (transaction.kind !== "Expense" || !effectiveDate || !inPeriod(effectiveDate, period, date)) continue;
    const amount = safeMoney(transaction.amount);
    if (amount === null || amount <= 0) continue;
    const allocations = Array.isArray(transaction.allocations) && transaction.allocations.length
      ? transaction.allocations : [{ category: transaction.category, amount: transaction.amount }];
    for (const allocation of allocations) {
      const allocated = safeMoney(allocation.amount);
      if (allocated === null || allocated <= 0) continue;
      const category = typeof allocation.category === "string" && allocation.category.trim()
        ? allocation.category.trim() : "Uncategorised";
      totals.set(category, addMinorUnits(totals.get(category) ?? zero(), allocated));
    }
  }
  return [...totals.entries()]
    .map(([category, amountMinor]) => ({ category, amountMinor }))
    .sort((left, right) => right.amountMinor - left.amountMinor || left.category.localeCompare(right.category));
}
