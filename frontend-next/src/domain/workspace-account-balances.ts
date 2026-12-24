import { adaptLegacyAccount, adaptLegacyCashAdjustment, adaptLegacyTransaction } from "./records";
import { adaptLegacyLendingLoan, adaptLegacyLendingPoolAdjustment, adaptLegacyLendingPoolFund, adaptLegacyLendingPoolOpening, deriveLendingPoolProjection } from "./lending-pool-postings";
import { isDateOnly, type DateOnly } from "./dates";
import { minorUnitsToRupeeNumber } from "./money";

export type AccountBalanceReadIssue = Readonly<{
  source: "account" | "transaction" | "cash-adjustment" | "lending" | "pool";
  recordId: string;
  message: string;
}>;

export type AccountBalanceReadModel = Readonly<{
  asOfDate: DateOnly;
  balances: ReadonlyMap<string, number>;
  poolBalance: number | null;
  issues: readonly AccountBalanceReadIssue[];
}>;

/**
 * The single workspace-facing balance selector.
 *
 * Adapts the existing rupee-denominated workspace records into the D2 domain,
 * then composes the D3 ordinary-account and Lending/Pool projections. It is
 * deliberately read-only: no source records, stored postings, or snapshots
 * are changed. Reconciliation records are not inputs.
 */
export function deriveWorkspaceAccountBalances(args: {
  accounts: readonly Record<string, unknown>[];
  transactions: readonly Record<string, unknown>[];
  cashAdjustments: readonly Record<string, unknown>[];
  lendingLoans: readonly Record<string, unknown>[];
  lendingPoolFunds: readonly Record<string, unknown>[];
  lendingPoolAdjustments: readonly Record<string, unknown>[];
  lendingPoolOpeningBalance?: Record<string, unknown> | null;
  asOfDate: string;
}): AccountBalanceReadModel {
  if (!isDateOnly(args.asOfDate)) throw new TypeError("A valid YYYY-MM-DD balance date is required.");
  const asOfDate = args.asOfDate as DateOnly;
  const issues: AccountBalanceReadIssue[] = [];
  const adapt = <T extends { id: string }>(items: readonly Record<string, unknown>[], source: AccountBalanceReadIssue["source"], fn: (item: unknown) => { value: T; issues: readonly { message: string }[] }) =>
    items.map((item) => {
      const result = fn(item);
      result.issues.forEach((issue) => issues.push({ source, recordId: result.value.id, message: issue.message }));
      return result.value;
    });

  const accounts = adapt(args.accounts.map((item) => ({
    ...item,
    bank: item.bank ?? item.institution,
    opening: item.opening ?? item.openingBalance,
    type: item.type ?? item.accountType,
  })), "account", adaptLegacyAccount);
  const transactions = adapt(args.transactions, "transaction", adaptLegacyTransaction);
  const cashAdjustments = adapt(args.cashAdjustments, "cash-adjustment", adaptLegacyCashAdjustment);
  const loans = adapt(args.lendingLoans, "lending", adaptLegacyLendingLoan);
  const poolFunds = adapt(args.lendingPoolFunds, "pool", adaptLegacyLendingPoolFund);
  const poolAdjustments = adapt(args.lendingPoolAdjustments, "pool", adaptLegacyLendingPoolAdjustment);
  const poolOpening = args.lendingPoolOpeningBalance
    ? adaptLegacyLendingPoolOpening(args.lendingPoolOpeningBalance)
    : null;
  if (poolOpening) poolOpening.issues.forEach((issue) => issues.push({ source: "pool", recordId: "opening", message: issue.message }));

  const projection = deriveLendingPoolProjection({
    accounts, transactions, cashAdjustments, loans, poolFunds, poolAdjustments,
    poolOpening: poolOpening?.value ?? null, asOfDate,
    adapterIssues: [
      ...args.lendingLoans.flatMap((item) => adaptLegacyLendingLoan(item).issues),
      ...args.lendingPoolFunds.flatMap((item) => adaptLegacyLendingPoolFund(item).issues),
      ...args.lendingPoolAdjustments.flatMap((item) => adaptLegacyLendingPoolAdjustment(item).issues),
      ...(poolOpening?.issues ?? []),
    ],
  });

  projection.accountProjection.issues.forEach((issue) => issues.push({
    source: issue.sourceRecordType === "account" ? "account" : issue.sourceRecordType === "cash-adjustment" ? "cash-adjustment" : "transaction",
    recordId: issue.sourceRecordId, message: issue.message,
  }));
  projection.issues.forEach((issue) => issues.push({
    source: issue.sourceRecordType.includes("pool") || issue.sourceRecordType === "pool" ? "pool" : "lending",
    recordId: issue.sourceRecordId, message: issue.message,
  }));

  const balances = new Map<string, number>();
  for (const account of projection.accountProjection.accounts) {
    balances.set(account.accountId, minorUnitsToRupeeNumber(account.breakdown.calculatedMinor));
  }
  return {
    asOfDate, balances,
    poolBalance: projection.poolBalanceMinor === null ? null : minorUnitsToRupeeNumber(projection.poolBalanceMinor),
    issues,
  };
}
