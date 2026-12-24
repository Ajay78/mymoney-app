import { addMinorUnits, subtractMinorUnits, type MinorUnits } from "./money";
import { assertDateOnly } from "./dates";
import type { AccountRecord, CashAdjustmentRecord, TransactionRecord } from "./records";
import { deriveAccountPostings, type AccountProjectionIssue } from "./account-postings";

export type BalanceAssessmentStatus = "ready" | "confirmation-required" | "review-required" | "invalid";

export type BalanceAssessment = Readonly<{
  status: BalanceAssessmentStatus;
  transactionId: string;
  effectiveDate: TransactionRecord["effectiveDate"];
  sourceAccountId: string | null;
  destinationAccountId: string | null;
  candidateAmountMinor: MinorUnits | null;
  sourceBalanceBeforeMinor: MinorUnits | null;
  sourceBalanceAfterMinor: MinorUnits | null;
  destinationBalanceBeforeMinor: MinorUnits | null;
  destinationBalanceAfterMinor: MinorUnits | null;
  issues: readonly (AccountProjectionIssue | Readonly<{ code: "invalid-candidate" | "unsupported-kind" | "missing-source" | "missing-destination" | "same-account-transfer"; message: string }>)[];
}>;

/**
 * Assess an outgoing ordinary transaction against the date-effective account
 * projection. Existing same-day events are included as one date bucket. When
 * editing, every stored version with the candidate ID is excluded before the
 * candidate is assessed. Transfers are assessed as balanced, atomic legs.
 *
 * This function does not save, confirm, mutate or persist anything. The caller
 * must require explicit user confirmation when status is
 * "confirmation-required".
 */
export function assessOutgoingTransactionBalance(
  candidate: TransactionRecord,
  accounts: readonly AccountRecord[],
  existingTransactions: readonly TransactionRecord[],
  cashAdjustments: readonly CashAdjustmentRecord[],
): BalanceAssessment {
  const base = {
    transactionId: candidate.id,
    effectiveDate: candidate.effectiveDate,
    sourceAccountId: candidate.accountId ?? null,
    destinationAccountId: candidate.kind === "Transfer" ? candidate.toAccountId ?? null : null,
    candidateAmountMinor: candidate.amountMinor,
    sourceBalanceBeforeMinor: null as MinorUnits | null,
    sourceBalanceAfterMinor: null as MinorUnits | null,
    destinationBalanceBeforeMinor: null as MinorUnits | null,
    destinationBalanceAfterMinor: null as MinorUnits | null,
  };
  const invalid = (code: "invalid-candidate" | "unsupported-kind" | "missing-source" | "missing-destination" | "same-account-transfer", message: string): BalanceAssessment => ({
    ...base, status: "invalid", issues: [{ code, message }],
  });

  if (!["Expense", "Investment", "Transfer"].includes(candidate.kind)) {
    return invalid("unsupported-kind", "Balance assessment applies only to Expense, Investment and Transfer transactions.");
  }
  if (!candidate.id.trim() || candidate.amountMinor === null || !Number.isSafeInteger(candidate.amountMinor) || candidate.amountMinor <= 0
    || candidate.effectiveDate === null) {
    return invalid("invalid-candidate", "The candidate needs a valid ID, positive exact amount and valid effective date.");
  }
  try { assertDateOnly(candidate.effectiveDate); }
  catch { return invalid("invalid-candidate", "The candidate effective date is invalid."); }
  if (candidate.cashBalanceTreatment !== undefined
    && candidate.cashBalanceTreatment !== "include" && candidate.cashBalanceTreatment !== "exclude") {
    return invalid("invalid-candidate", "The candidate has an unrecognised historical Cash treatment; review it before assessing a balance.");
  }

  const sourceId = candidate.accountId;
  if (!sourceId) return invalid("missing-source", "An outgoing transaction requires a source account.");
  const source = accounts.find((account) => account.id === sourceId);
  if (!source) return invalid("missing-source", "The source account does not exist in the supplied workspace.");

  let destination: AccountRecord | undefined;
  if (candidate.kind === "Transfer") {
    if (!candidate.toAccountId) return invalid("missing-destination", "A transfer requires a destination account.");
    if (candidate.toAccountId === sourceId) return invalid("same-account-transfer", "Transfer source and destination must be different accounts.");
    destination = accounts.find((account) => account.id === candidate.toAccountId);
    if (!destination) return invalid("missing-destination", "The destination account does not exist in the supplied workspace.");
  }

  const existingWithoutCandidate = existingTransactions.filter((transaction) => transaction.id !== candidate.id);
  const projection = deriveAccountPostings(accounts, existingWithoutCandidate, cashAdjustments, candidate.effectiveDate);
  const sourceProjection = projection.accounts.find((item) => item.accountId === sourceId);
  const destinationProjection = destination
    ? projection.accounts.find((item) => item.accountId === destination.id)
    : undefined;
  if (!sourceProjection || (destination && !destinationProjection)) {
    return invalid("invalid-candidate", "The affected account projection could not be calculated.");
  }

  const relevantIds = new Set([sourceId, ...(destination ? [destination.id] : [])]);
  const existingById = new Map(existingWithoutCandidate.map((transaction) => [transaction.id, transaction]));
  const relevantIssues = projection.issues.filter((issue) => {
    if (issue.accountId) return relevantIds.has(issue.accountId);
    if (issue.sourceRecordType !== "transaction") return false;
    const affected = existingById.get(issue.sourceRecordId);
    return Boolean(affected && (
      (affected.accountId && relevantIds.has(affected.accountId))
      || (affected.toAccountId && relevantIds.has(affected.toAccountId))
    ));
  });
  if (relevantIssues.length) {
    return {
      ...base, status: "review-required",
      sourceBalanceBeforeMinor: sourceProjection.breakdown.calculatedMinor,
      destinationBalanceBeforeMinor: destinationProjection?.breakdown.calculatedMinor ?? null,
      issues: relevantIssues,
    };
  }

  const sourceBefore = sourceProjection.breakdown.calculatedMinor;
  const sourceAfter = subtractMinorUnits(sourceBefore, candidate.amountMinor);
  const destinationBefore = destinationProjection?.breakdown.calculatedMinor ?? null;
  const destinationAfter = destinationBefore === null
    ? null
    : addMinorUnits(destinationBefore, candidate.amountMinor);
  return {
    ...base,
    status: sourceAfter < 0 ? "confirmation-required" : "ready",
    sourceBalanceBeforeMinor: sourceBefore,
    sourceBalanceAfterMinor: sourceAfter,
    destinationBalanceBeforeMinor: destinationBefore,
    destinationBalanceAfterMinor: destinationAfter,
    issues: [],
  };
}
