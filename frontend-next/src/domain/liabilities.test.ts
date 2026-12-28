import { describe, expect, it } from "vitest";
import { assertMinorUnits } from "./money";
import {
  calculateMonthlyInterestPaise, deleteLiabilityAndClearLink, deleteRecurringTemplateAndClearLink,
  estimateLiabilityPayoff, projectLiabilityBalance, setLiabilityRecurringLink,
  upsertLiabilityBalanceSnapshot, type LiabilityRecord, type LiabilityTerms,
} from "./liabilities";

const terms = (overrides: Partial<LiabilityTerms> = {}): LiabilityTerms => ({
  outstandingPaise: assertMinorUnits(1_000_000),
  annualRateBasisPoints: 1200,
  emiPaise: assertMinorUnits(11_000),
  monthlyExtraPaise: assertMinorUnits(0),
  annualExtraPaise: assertMinorUnits(0),
  ...overrides,
});
const liability = (overrides: Partial<LiabilityRecord> = {}): LiabilityRecord => ({
  id: "loan-1", name: "Home loan", type: "Home loan",
  outstandingPaise: assertMinorUnits(100_000), annualRateBasisPoints: 1000,
  emiPaise: assertMinorUnits(10_000), monthlyExtraPaise: assertMinorUnits(0),
  annualExtraPaise: assertMinorUnits(0), remainingMonths: 120, balanceHistory: [],
  ...overrides,
});

describe("FM-01H H2 liability payoff parity", () => {
  it("rounds monthly interest to the nearest paise", () => {
    expect(calculateMonthlyInterestPaise(assertMinorUnits(1_000_000), 1200)).toBe(10_000);
    expect(calculateMonthlyInterestPaise(assertMinorUnits(50), 1200)).toBe(1);
  });

  it("charges interest before EMI and applies monthly extra with the regular payment", () => {
    const result = estimateLiabilityPayoff(terms());
    expect(result.valid).toBe(true);
    expect(result.months).toBe(241);
    expect(projectLiabilityBalance(terms(), 1)).toBe(999_000);
  });

  it("applies annual extra only after the regular payment on month 12", () => {
    const annual = terms({ outstandingPaise: assertMinorUnits(1300), annualRateBasisPoints: 0, emiPaise: assertMinorUnits(100), annualExtraPaise: assertMinorUnits(200) });
    expect(estimateLiabilityPayoff(annual)).toMatchObject({ valid: true, months: 12, interestPaise: 0 });
    expect(projectLiabilityBalance(annual, 11)).toBe(200);
    expect(projectLiabilityBalance(annual, 12)).toBe(0);
  });

  it("returns a clear non-estimable result when EMI cannot cover monthly interest", () => {
    expect(estimateLiabilityPayoff(terms({ emiPaise: assertMinorUnits(9999) }))).toEqual({ valid: false, months: null, interestPaise: null });
  });

  it("treats a zero outstanding balance as paid off and caps at 1,200 months", () => {
    expect(estimateLiabilityPayoff(terms({ outstandingPaise: assertMinorUnits(0), emiPaise: assertMinorUnits(0) }))).toMatchObject({ valid: true, months: 0, interestPaise: 0 });
    expect(() => projectLiabilityBalance(terms(), 1201)).toThrow(/1,200/);
  });
});

describe("FM-01H H2 dated liability balance observations", () => {
  it("replaces a same-day observation and preserves the other dates", () => {
    const history = upsertLiabilityBalanceSnapshot([
      { id: "s1", date: "2026-01-01", amountPaise: assertMinorUnits(10000) },
      { id: "s2", date: "2026-02-01", amountPaise: assertMinorUnits(9000) },
    ], { id: "s3", date: "2026-02-01", amountPaise: assertMinorUnits(8500) });
    expect(history).toHaveLength(2);
    expect(history[1]).toMatchObject({ id: "s3", amountPaise: 8500 });
  });

  it("rejects impossible dates, negative balances and out-of-order snapshots", () => {
    expect(() => upsertLiabilityBalanceSnapshot([], { id: "bad", date: "2026-02-30", amountPaise: assertMinorUnits(10) })).toThrow(/valid date/);
    expect(() => upsertLiabilityBalanceSnapshot([], { id: "negative", date: "2026-02-01", amountPaise: assertMinorUnits(-1) })).toThrow(/cannot be negative/);
    expect(() => upsertLiabilityBalanceSnapshot([{ id: "s1", date: "2026-02-02", amountPaise: assertMinorUnits(10) }], { id: "s0", date: "2026-02-01", amountPaise: assertMinorUnits(9) })).toThrow(/before the latest/);
  });
});

describe("FM-01H H2 recurring EMI relationship integrity", () => {
  const state = () => ({
    liabilities: [liability(), liability({ id: "loan-2", name: "Vehicle loan", recurringTemplateId: "emi-2" })],
    recurringTemplates: [
      { id: "emi-1", kind: "Expense" },
      { id: "emi-2", kind: "Expense", liabilityId: "loan-2" },
      { id: "income-1", kind: "Income" },
    ],
  });

  it("creates a reciprocal one-to-one link and reassigns without stale references", () => {
    const linked = setLiabilityRecurringLink(state(), "loan-1", "emi-2");
    expect(linked.liabilities.find(item => item.id === "loan-1")?.recurringTemplateId).toBe("emi-2");
    expect(linked.liabilities.find(item => item.id === "loan-2")?.recurringTemplateId).toBeUndefined();
    expect(linked.recurringTemplates.find(item => item.id === "emi-2")?.liabilityId).toBe("loan-1");
    expect(linked.recurringTemplates.find(item => item.id === "emi-1")?.liabilityId).toBeUndefined();
  });

  it("rejects non-Expense templates", () => {
    expect(() => setLiabilityRecurringLink(state(), "loan-1", "income-1")).toThrow(/Expense/);
  });

  it("deletes either side while preserving the other record", () => {
    const linked = setLiabilityRecurringLink(state(), "loan-1", "emi-1");
    const afterLiability = deleteLiabilityAndClearLink(linked, "loan-1");
    expect(afterLiability.liabilities.some(item => item.id === "loan-1")).toBe(false);
    expect(afterLiability.recurringTemplates.some(item => item.id === "emi-1")).toBe(true);
    expect(afterLiability.recurringTemplates.find(item => item.id === "emi-1")?.liabilityId).toBeUndefined();
    const afterTemplate = deleteRecurringTemplateAndClearLink(linked, "emi-1");
    expect(afterTemplate.liabilities.some(item => item.id === "loan-1")).toBe(true);
    expect(afterTemplate.liabilities.find(item => item.id === "loan-1")?.recurringTemplateId).toBeUndefined();
  });
});
