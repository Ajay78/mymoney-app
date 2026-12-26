import { describe, expect, it } from "vitest";
import { createFullTestSnapshot } from "./test-fixtures";
import { deriveLendingActivityEvents } from "./lending-activity";

describe("Lending Activity events", () => {
  it("shows only account/Cash principal movements and excludes Lending Pool and linked interest", () => {
    const snapshot = createFullTestSnapshot();
    snapshot.lendingLoans = snapshot.lendingLoans.map(loan => loan.id === "test-loan-active"
      ? { ...loan, repayments: (loan.repayments as Array<Record<string, unknown>>).map(repayment => repayment.id === "test-repay-2" ? { ...repayment, accountId: "test-acc-cash", cashBalanceTreatment: "include" } : repayment) } : loan);
    const events = deriveLendingActivityEvents(snapshot, "2026-12-31");
    expect(events.map(event => [event.sourceRecordId, event.accountId, event.direction, event.amount])).toEqual([
      ["test-ajay-partial", "test-acc-axis", "inflow", 23000],
      ["test-repay-2", "test-acc-cash", "inflow", 2000],
      ["test-loan-ajay-main", "test-acc-hdfc", "outflow", 50000],
      ["test-repay-1", "test-acc-axis", "inflow", 3000],
      ["test-loan-neha-credit", "test-acc-axis", "outflow", 8000],
      ["test-pool-fund-account", "test-acc-hdfc", "outflow", 10000],
      ["test-loan-active", "test-acc-hdfc", "outflow", 12000],
      ["test-repay-settled", "test-acc-hdfc", "inflow", 2500],
      ["test-loan-settled", "test-acc-axis", "outflow", 2500],
    ]);
    expect(events.some(event => event.sourceRecordId === "test-loan-pool" || event.sourceRecordId === "test-repay-pool")).toBe(false);
    expect(events.some(event => event.sourceRecordId === "test-pool-fund-account")).toBe(true);
    expect(events.some(event => event.title.includes("Interest"))).toBe(false);
  });

  it("respects historical non-balance-affecting flags and the requested as-of date", () => {
    const snapshot = createFullTestSnapshot();
    snapshot.lendingLoans = snapshot.lendingLoans.map(loan => loan.id === "test-loan-active"
      ? { ...loan, repayments: (loan.repayments as Array<Record<string, unknown>>).map(repayment => repayment.id === "test-repay-1" ? { ...repayment, balanceAffecting: false } : repayment) } : loan);
    const events = deriveLendingActivityEvents(snapshot, "2026-12-05");
    expect(events.some(event => event.sourceRecordId === "test-loan-active")).toBe(true);
    expect(events.some(event => event.sourceRecordId === "test-repay-1")).toBe(false);
    expect(events.some(event => event.sourceRecordId === "test-repay-2")).toBe(false);
    expect(events.every(event => event.date <= "2026-12-05")).toBe(true);
  });
});
