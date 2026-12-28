import { describe, expect, it } from "vitest";
import { findAccountReferences } from "./account-references";

describe("FM-01E account reference registry", () => {
  it("discovers direct, nested and conditional account dependencies", () => {
    const refs = findAccountReferences("cash-1", {
      transactions: [
        { id: "t-source", accountId: "cash-1" },
        { id: "t-destination", accountId: "bank-1", toAccountId: "cash-1" },
        { id: "t-unlinked" },
      ],
      cashAdjustments: [{ id: "adj-1", accountId: "cash-1" }],
      reconciliations: [{ id: "rec-1", accountId: "cash-1" }],
      lendingLoans: [
        { id: "loan-1", accountId: "bank-1", repayments: [{ id: "repay-1", accountId: "cash-1" }] },
        { id: "loan-2", accountId: "cash-1", repayments: [] },
      ],
      lendingPoolFunds: [
        { id: "pool-account", sourceMode: "Account", accountId: "cash-1" },
        { id: "pool-cash", sourceMode: "Cash", accountId: "cash-1" },
      ],
      recurringTemplates: [{ id: "recurring-1", accountId: "cash-1" }],
      recurringOccurrences: [{ id: "occurrence-1", accountId: "cash-1" }],
      paymentCommitments: [{ id: "commitment-1", accountId: "cash-1" }],
      cashLegacyReviews: [{ id: "review-1", walletId: "cash-1" }],
    });
    expect(refs.map((item) => [item.collection, item.recordId, item.field])).toEqual([
      ["transactions", "t-source", "accountId"],
      ["transactions", "t-destination", "toAccountId"],
      ["cashAdjustments", "adj-1", "accountId"],
      ["reconciliations", "rec-1", "accountId"],
      ["lendingLoans", "loan-1 / repay-1", "repayments[].accountId"],
      ["lendingLoans", "loan-2", "accountId"],
      ["lendingPoolFunds", "pool-account", "accountId"],
      ["recurringTemplates", "recurring-1", "accountId"],
      ["recurringOccurrences", "occurrence-1", "accountId"],
      ["paymentCommitments", "commitment-1", "accountId"],
      ["cashLegacyReviews", "review-1", "walletId"],
    ]);
  });

  it("does not count Cash-sourced Pool movements or unrelated references", () => {
    expect(findAccountReferences("bank-1", {
      lendingPoolFunds: [{ id: "pool-cash", sourceMode: "Cash", accountId: "bank-1" }],
      transactions: [{ id: "other", accountId: "cash-1", toAccountId: "cash-2" }],
    })).toEqual([]);
  });

  it("returns no references for an empty account identifier", () => {
    expect(findAccountReferences("", { transactions: [{ id: "t1", accountId: "" }] })).toEqual([]);
  });

  it("uses stable readable fallbacks when historical records have no ID", () => {
    expect(findAccountReferences("a1", { transactions: [{ accountId: "a1" }] })).toEqual([
      expect.objectContaining({ recordId: "transaction #1", field: "accountId" }),
    ]);
  });
});
