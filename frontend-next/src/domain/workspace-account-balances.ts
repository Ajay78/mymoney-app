import { adaptLegacyAccount, adaptLegacyCashAdjustment, adaptLegacyTransaction } from "./records";
import { adaptLegacyLendingLoan, adaptLegacyLendingPoolAdjustment, adaptLegacyLendingPoolFund, adaptLegacyLendingPoolOpening, deriveLendingPoolProjection } from "./lending-pool-postings";
import { isDateOnly, type DateOnly } from "./dates";
import { addMinorUnits, assertMinorUnits, minorUnitsToRupeeNumber } from "./money";

export type AccountBalanceReadIssue = Readonly<{
  source: "account" | "transaction" | "cash-adjustment" | "lending" | "pool";
  recordId: string;
  accountId?: string;
  code?: string;
  field?: string;
  message: string;
}>;

export type AccountBalanceReadBreakdown = Readonly<{
  opening: number;
  income: number;
  outflows: number;
  transferIn: number;
  transferOut: number;
  lentPrincipal: number;
  repaidPrincipal: number;
  poolFunding: number;
  cashAdjustments: number;
  undated: number;
  calculated: number;
}>;

export type AccountBalanceReadModel = Readonly<{
  asOfDate: DateOnly;
  balances: ReadonlyMap<string, number>;
  breakdowns: ReadonlyMap<string, AccountBalanceReadBreakdown>;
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
  accounts: readonly object[];
  transactions: readonly object[];
  cashAdjustments: readonly object[];
  lendingLoans: readonly object[];
  lendingPoolFunds: readonly object[];
  lendingPoolAdjustments: readonly object[];
  lendingPoolOpeningBalance?: Record<string, unknown> | null;
  asOfDate: string;
}): AccountBalanceReadModel {
  if (!isDateOnly(args.asOfDate)) throw new TypeError("A valid YYYY-MM-DD balance date is required.");
  const asOfDate = args.asOfDate as DateOnly;
  const issues: AccountBalanceReadIssue[] = [];
  const adapt = <T extends { id: string }>(items: readonly object[], source: AccountBalanceReadIssue["source"], fn: (item: unknown) => { value: T; issues: readonly { message: string; code?: string; field?: string; recordId?: string }[] }) =>
    items.map((item) => {
      const result = fn(item);
      result.issues.forEach((issue) => issues.push({
        source, recordId: issue.recordId ?? result.value.id,
        ...(issue.code ? { code: issue.code } : {}),
        ...(issue.field ? { field: issue.field } : {}),
        message: issue.message,
      }));
      return result.value;
    });

  const accounts = adapt(args.accounts.map((item) => {
    const raw = item as Record<string, unknown>;
    return { ...raw, bank: raw.bank ?? raw.institution, opening: raw.opening ?? raw.openingBalance, type: raw.type ?? raw.accountType };
  }), "account", adaptLegacyAccount);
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
  });

  projection.accountProjection.issues.forEach((issue) => issues.push({
    source: issue.sourceRecordType === "account" ? "account" : issue.sourceRecordType === "cash-adjustment" ? "cash-adjustment" : "transaction",
    recordId: issue.sourceRecordId, ...(issue.accountId ? { accountId: issue.accountId } : {}),
    code: issue.code, message: issue.message,
  }));
  projection.issues.forEach((issue) => issues.push({
    source: issue.sourceRecordType.includes("pool") || issue.sourceRecordType === "pool" ? "pool" : "lending",
    recordId: issue.sourceRecordId, ...(issue.accountId ? { accountId: issue.accountId } : {}),
    code: issue.code, message: issue.message,
  }));

  const balances = new Map<string, number>();
  const breakdowns = new Map<string, AccountBalanceReadBreakdown>();
  for (const account of projection.accountProjection.accounts) {
    const extra = projection.accountPostings.filter((posting) => posting.accountId === account.accountId);
    const lentPrincipalMinor = extra.filter((posting) => posting.component === "loan-principal")
      .reduce((total, posting) => addMinorUnits(total, posting.amountMinor), assertMinorUnits(0));
    const repaidPrincipalMinor = extra.filter((posting) => posting.component === "repayment-principal")
      .reduce((total, posting) => addMinorUnits(total, posting.amountMinor), assertMinorUnits(0));
    const poolFundingMinor = extra.filter((posting) => posting.component === "pool-funding")
      .reduce((total, posting) => addMinorUnits(total, posting.amountMinor), assertMinorUnits(0));
    const rawAccount = args.accounts.find((item) => (item as Record<string, unknown>).id === account.accountId) as Record<string, unknown> | undefined;
    const rawAccountType = rawAccount?.type ?? rawAccount?.accountType;
    const openingDate = rawAccount?.openingDate;
    const cashInactive = rawAccountType === "Cash" && isDateOnly(openingDate)
      && asOfDate < openingDate;
    const undated = cashInactive ? 0 : [
      ...args.transactions.filter((item) => {
        const raw = item as Record<string, unknown>;
        return (raw.accountId === account.accountId || raw.toAccountId === account.accountId)
          && !isDateOnly(raw.date);
      }),
      ...args.cashAdjustments.filter((item) => {
        const raw = item as Record<string, unknown>;
        return raw.accountId === account.accountId && !isDateOnly(raw.date);
      }),
      ...args.lendingLoans.filter((item) => {
        const raw = item as Record<string, unknown>;
        return raw.accountId === account.accountId && raw.paymentMode !== "Lending Pool"
          && raw.balanceAffecting !== false && !isDateOnly(raw.date);
      }),
      ...args.lendingLoans.flatMap((item) => {
        const raw = item as Record<string, unknown>;
        const repayments = Array.isArray(raw.repayments) ? raw.repayments : [];
        return repayments.filter((repayment) => {
          const r = repayment as Record<string, unknown>;
          return r.accountId === account.accountId && r.paymentMode !== "Lending Pool"
            && r.balanceAffecting !== false && r.cashBalanceTreatment !== "exclude" && !isDateOnly(r.date);
        });
      }),
      ...args.lendingPoolFunds.filter((item) => {
        const raw = item as Record<string, unknown>;
        return (raw.sourceMode === "Account" || raw.sourceMode === "Cash")
          && raw.accountId === account.accountId && raw.balanceAffecting !== false && !isDateOnly(raw.date);
      }),
    ].length;
    const b = account.breakdown;
    const calculated = minorUnitsToRupeeNumber(b.calculatedMinor);
    balances.set(account.accountId, calculated);
    breakdowns.set(account.accountId, {
      opening: minorUnitsToRupeeNumber(b.openingMinor),
      income: minorUnitsToRupeeNumber(b.incomeMinor),
      outflows: minorUnitsToRupeeNumber(b.outflowsMinor),
      transferIn: minorUnitsToRupeeNumber(b.transferInMinor),
      transferOut: minorUnitsToRupeeNumber(b.transferOutMinor),
      lentPrincipal: minorUnitsToRupeeNumber(assertMinorUnits(-lentPrincipalMinor)),
      repaidPrincipal: minorUnitsToRupeeNumber(repaidPrincipalMinor),
      poolFunding: minorUnitsToRupeeNumber(assertMinorUnits(-poolFundingMinor)),
      cashAdjustments: minorUnitsToRupeeNumber(b.cashAdjustmentsMinor),
      undated,
      calculated,
    });
  }
  return {
    asOfDate, balances, breakdowns,
    poolBalance: projection.poolBalanceMinor === null ? null : minorUnitsToRupeeNumber(projection.poolBalanceMinor),
    issues,
  };
}
