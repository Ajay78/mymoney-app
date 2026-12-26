import { describe, expect, it } from "vitest";
import { findAccountReferences } from "../domain/account-references";
import { createFullTestSnapshot } from "./test-fixtures";

describe("FM-01E deterministic synthetic workspace", () => {
  it("covers the primary modules and legacy edge cases with stable fixture IDs", () => {
    const data = createFullTestSnapshot();
    expect(data.accounts).toHaveLength(6);
    expect(data.transactions).toHaveLength(38);
    expect(data.cashLegacyReviews).toEqual([]);
    expect(data.lendingLoans.find((loan) => loan.id === "test-loan-active")?.repayments).toContainEqual(expect.objectContaining({ id: "test-repay-2", accountId: null, paymentMode: "Cash" }));
    expect(data.lendingLoans).toHaveLength(6);
    expect(data.cashAdjustments).toHaveLength(2);
    expect(data.reconciliations).toHaveLength(1);
    expect(data.lendingPoolFunds).toHaveLength(2);
    expect(data.lendingPoolAdjustments).toHaveLength(1);
    expect(data.lendingPoolOpeningBalance?.id).toBe("test-pool-opening");
    expect(data.lendingPoolReconciliations).toHaveLength(1);
    expect(data.accounts.find((item) => item.id === "test-acc-no-date")?.openingDate).toBeNull();
    expect(data.transactions.find((item) => item.id === "test-tx-null-link")?.accountId).toBeNull();
    expect(data.transactions.find((item) => item.id === "test-tx-unknown-kind")?.kind).toBe("LegacyAdjustment");
    expect(data.investmentHoldings.map(item => item.type)).toEqual(["Mutual Fund", "EPF/PPF", "Stocks"]);
    expect(data.investmentValuations).toHaveLength(3);
    expect(data.investmentContributions.map(item => item.transactionId)).toEqual(["test-tx-investment", "test-tx-ppf-may", "test-tx-stocks-sep"]);
  });

  it("contains account references for transaction legs, nested repayments and account-funded pool records", () => {
    const data = createFullTestSnapshot();
    const hdfcRefs = findAccountReferences("test-acc-hdfc", data);
    expect(hdfcRefs.some((item) => item.recordId === "test-tx-transfer" && item.field === "accountId")).toBe(true);
    expect(hdfcRefs.some((item) => item.recordId === "test-loan-active" && item.field === "accountId")).toBe(true);
    expect(hdfcRefs.some((item) => item.recordId === "test-pool-fund-account")).toBe(true);
    const axisRefs = findAccountReferences("test-acc-axis", data);
    expect(axisRefs.some((item) => item.recordId === "test-tx-transfer" && item.field === "toAccountId")).toBe(true);
    expect(axisRefs.some((item) => item.recordId === "test-loan-active / test-repay-1" && item.field === "repayments[].accountId")).toBe(true);
  });

  it("keeps an intentionally unreferenced account available for the deletion-allowed path", () => {
    const data = createFullTestSnapshot();
    expect(findAccountReferences("test-acc-delete-safe", data)).toEqual([]);
  });

  it("returns a fresh, deterministic snapshot on every reset", () => {
    const first = createFullTestSnapshot();
    first.accounts[0].name = "Changed during test";
    const second = createFullTestSnapshot();
    expect(second.accounts[0].name).toBe("HDFC Salary");
    expect(second.accounts[0].id).toBe("test-acc-hdfc");
  });
});
