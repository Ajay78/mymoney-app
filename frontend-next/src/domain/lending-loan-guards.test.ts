import { describe, expect, it } from "vitest";
import { lendingLoanDeletionBlockReason } from "./lending-loan-guards";

describe("guarded lending loan deletion", () => {
  it("allows deletion only when no repayments or linked transactions exist", () => {
    expect(lendingLoanDeletionBlockReason({ id: "loan-1", repayments: [] }, [])).toBeNull();
  });

  it("blocks loans with repayment history", () => {
    expect(lendingLoanDeletionBlockReason({ id: "loan-1", repayments: [{ id: "rep-1" }] }, [])).toMatch(/repayment history/i);
  });

  it("blocks orphaned linked transactions even when the loan has no repayments", () => {
    expect(lendingLoanDeletionBlockReason(
      { id: "loan-1", repayments: [] },
      [{ lendingLoanId: "loan-1" }],
    )).toMatch(/linked transaction/i);
  });

  it("does not block unrelated lending transactions", () => {
    expect(lendingLoanDeletionBlockReason(
      { id: "loan-1", repayments: [] },
      [{ lendingLoanId: "loan-2" }],
    )).toBeNull();
  });
});
