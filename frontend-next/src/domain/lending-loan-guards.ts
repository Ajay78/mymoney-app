export type LendingLoanDeletionCandidate = {
  id: string;
  repayments?: readonly { id?: unknown }[];
};

export type LendingLoanLinkedRecord = {
  lendingLoanId?: unknown;
  lendingRepaymentId?: unknown;
};

/** Returns a user-readable reason when a loan has dependent records that make deletion unsafe. */
export function lendingLoanDeletionBlockReason(
  loan: LendingLoanDeletionCandidate,
  linkedRecords: readonly LendingLoanLinkedRecord[],
): string | null {
  if ((loan.repayments?.length ?? 0) > 0) {
    return "This loan has repayment history. Delete or correct the repayments through their own review flow first.";
  }
  const loanId = String(loan.id);
  const linked = linkedRecords.some(record => String(record.lendingLoanId ?? "") === loanId);
  if (linked) {
    return "This loan still has linked transaction records. Review those links before deleting the loan.";
  }
  return null;
}
