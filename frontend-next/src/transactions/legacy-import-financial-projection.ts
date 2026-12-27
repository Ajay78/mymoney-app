import {
  adaptLegacyAccount, adaptLegacyCashAdjustment, adaptLegacyTransaction,
} from "../domain/records";
import {
  adaptLegacyLendingLoan, adaptLegacyLendingPoolAdjustment,
  adaptLegacyLendingPoolFund, adaptLegacyLendingPoolOpening,
  deriveLendingPoolProjection,
} from "../domain/lending-pool-postings";
import type { DateOnly } from "../domain/dates";
import type { WorkspaceSnapshot } from "./store";
import type { LegacyFinancialProjection } from "./legacy-migration";

function latestDate(values: readonly (string | null | undefined)[]): DateOnly {
  const dates = values.filter((value): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)).sort();
  if (!dates.length) throw new Error("The workspace has no valid dated financial activity to establish a projection date.");
  return dates[dates.length - 1] as DateOnly;
}

/**
 * Rebuilds the exact migration projection from a workspace snapshot using the
 * canonical account and Lending Pool domain posting functions. No balances
 * are inferred from UI totals or copied from the candidate's earlier preview.
 */
export function deriveWorkspaceFinancialProjection(snapshot: WorkspaceSnapshot): LegacyFinancialProjection {
  const accountResults = snapshot.accounts.map(account => adaptLegacyAccount({
    ...account, bank: account.institution, opening: account.openingBalance,
  }));
  const transactionResults = snapshot.transactions.map(adaptLegacyTransaction);
  const cashResults = snapshot.cashAdjustments.map(adaptLegacyCashAdjustment);
  const loanResults = snapshot.lendingLoans.map(adaptLegacyLendingLoan);
  const fundResults = snapshot.lendingPoolFunds.map(adaptLegacyLendingPoolFund);
  const adjustmentResults = snapshot.lendingPoolAdjustments.map(adaptLegacyLendingPoolAdjustment);
  const openingResult = snapshot.lendingPoolOpeningBalance
    ? adaptLegacyLendingPoolOpening(snapshot.lendingPoolOpeningBalance) : null;

  const adapterIssues = [
    ...loanResults.flatMap(result => result.issues),
    ...fundResults.flatMap(result => result.issues),
    ...adjustmentResults.flatMap(result => result.issues),
    ...(openingResult?.issues ?? []),
  ];
  const asOfDate = latestDate([
    ...transactionResults.map(result => result.value.effectiveDate),
    ...cashResults.map(result => result.value.effectiveDate),
    ...loanResults.flatMap(result => [result.value.effectiveDate, ...result.value.repayments.map(row => row.effectiveDate)]),
    ...fundResults.map(result => result.value.effectiveDate),
    ...adjustmentResults.map(result => result.value.effectiveDate),
    ...(openingResult ? [openingResult.value.effectiveDate] : []),
  ]);
  const projection = deriveLendingPoolProjection({
    accounts: accountResults.map(result => result.value),
    transactions: transactionResults.map(result => result.value),
    cashAdjustments: cashResults.map(result => result.value),
    loans: loanResults.map(result => result.value),
    poolFunds: fundResults.map(result => result.value),
    poolAdjustments: adjustmentResults.map(result => result.value),
    poolOpening: openingResult?.value ?? null,
    asOfDate,
    adapterIssues,
  });
  const issues = [
    ...accountResults.flatMap(result => result.issues.map(item => `account:${item.field}:${item.message}`)),
    ...transactionResults.flatMap(result => result.issues.map(item => `transaction:${item.field}:${item.message}`)),
    ...cashResults.flatMap(result => result.issues.map(item => `cash-adjustment:${item.field}:${item.message}`)),
    ...projection.accountProjection.issues.map(item => item.message),
    ...projection.issues.map(item => item.message),
  ].sort();
  return {
    asOfDate,
    accountPostingCount: projection.accountPostings.length,
    poolPostingCount: projection.poolPostings.length,
    poolBalanceMinor: projection.poolBalanceMinor,
    accountBalances: projection.accountProjection.accounts.map(account => ({
      accountId: account.accountId,
      name: snapshot.accounts.find(row => row.id === account.accountId)?.name ?? account.accountId,
      calculatedMinor: account.breakdown.calculatedMinor,
    })).sort((a, b) => a.accountId.localeCompare(b.accountId)),
    issues,
  };
}

import { reconcileLegacyImport, type LegacyImportReconciliation } from "./legacy-import-reconciliation";

export type WorkspaceSnapshotReconciliationInput = Omit<
  Parameters<typeof reconcileLegacyImport>[0],
  "candidateFinancialProjection" | "remoteFinancialProjection"
>;

/** Calculates both sides from their own snapshots, then runs the full read-back verifier. */
export async function reconcileWorkspaceSnapshots(
  args: WorkspaceSnapshotReconciliationInput
): Promise<LegacyImportReconciliation> {
  const candidateFinancialProjection = deriveWorkspaceFinancialProjection(args.candidate);
  const remoteFinancialProjection = deriveWorkspaceFinancialProjection(args.remote);
  return reconcileLegacyImport({
    ...args,
    candidateFinancialProjection,
    remoteFinancialProjection,
  });
}
