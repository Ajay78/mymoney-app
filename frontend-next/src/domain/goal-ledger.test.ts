import { describe, expect, it } from "vitest";
import { calculateGoalLedgerBalance, calculateGoalLedgerSummary, validateGoalLedger, type GoalActivityEntry } from "./goal-ledger";

const goal = (overrides: Record<string, unknown> = {}) => ({
  id: "goal-1", target: 100000, saved: 30000, ledgerOpeningBalance: 30000, ledgerStartDate: "2026-12-01",
  monthlyContribution: 5000, planStartDate: "2026-12-01", planStartSaved: 30000, targetDate: "2027-02-01", ...overrides,
});
const entry = (overrides: Partial<GoalActivityEntry> = {}): GoalActivityEntry => ({
  id: "entry-1", goalId: "goal-1", kind: "contribution", amount: 2000, date: "2026-12-10", source: "manual", ...overrides,
});

describe("Goals v2 ledger and dated monthly plan", () => {
  it("carries the opening balance forward and includes contributions between monthly plan dates", () => {
    const rows = [entry(), entry({ id: "entry-2", amount: 4000, date: "2026-12-20" })];
    const summary = calculateGoalLedgerSummary(goal(), rows, "2026-12-26");
    expect(summary).toMatchObject({ saved: 36000, expectedSaved: 30000, varianceFromPlan: 6000, remaining: 64000, percentComplete: 36, nextContributionDate: "2027-01-01", requiredContributionCount: 2, requiredMonthly: 32000 });
  });

  it("increments expected savings only when the anchored monthly due date arrives", () => {
    const anchored = goal({ ledgerStartDate: "2026-01-31", ledgerOpeningBalance: 10000, saved: 10000, planStartDate: "2026-01-31", planStartSaved: 10000, monthlyContribution: 1000, targetDate: "2026-04-30" });
    expect(calculateGoalLedgerSummary(anchored, [], "2026-02-27").expectedSaved).toBe(10000);
    expect(calculateGoalLedgerSummary(anchored, [], "2026-02-28").expectedSaved).toBe(11000);
    expect(calculateGoalLedgerSummary(anchored, [], "2026-03-31").expectedSaved).toBe(12000);
  });

  it("keeps withdrawals and adjustments in the dated running balance", () => {
    const rows = [
      entry({ id: "c1", amount: 5000, date: "2026-12-05" }),
      entry({ id: "w1", kind: "withdrawal", amount: 2000, date: "2026-12-10" }),
      entry({ id: "a1", kind: "adjustment-increase", amount: 500, date: "2026-12-12" }),
      entry({ id: "a2", kind: "adjustment-decrease", amount: 1000, date: "2026-12-14" }),
    ];
    expect(calculateGoalLedgerBalance(goal(), rows, "2026-12-26")).toBe(32500);
    expect(() => validateGoalLedger(goal(), rows)).not.toThrow();
  });

  it("checks same-day contributions and withdrawals as one dated net movement", () => {
    const rows = [
      entry({ id: "same-day-withdrawal", kind: "withdrawal", amount: 35000, date: "2026-12-10" }),
      entry({ id: "same-day-contribution", kind: "contribution", amount: 5000, date: "2026-12-10" }),
    ];
    expect(() => validateGoalLedger(goal(), rows)).not.toThrow();
    expect(calculateGoalLedgerBalance(goal(), rows, "2026-12-26")).toBe(0);
  });

  it("rejects a withdrawal that makes the dated goal balance negative", () => {
    const rows = [entry({ id: "w1", kind: "withdrawal", amount: 31000, date: "2026-12-05" })];
    expect(() => validateGoalLedger(goal(), rows)).toThrow(/negative/);
  });

  it("recalculates safely when an earlier entry is edited or removed", () => {
    const rows = [entry({ id: "one", amount: 5000 }), entry({ id: "two", amount: 4000, date: "2026-12-20" })];
    expect(calculateGoalLedgerBalance(goal(), rows, "2026-12-26")).toBe(39000);
    expect(calculateGoalLedgerBalance(goal(), rows.filter(item => item.id !== "one"), "2026-12-26")).toBe(34000);
  });

  it("uses the remaining anchored due dates for deadline contribution calculations", () => {
    const summary = calculateGoalLedgerSummary(goal({ targetDate: "2027-01-01" }), [], "2026-12-26");
    expect(summary.requiredContributionCount).toBe(1);
    expect(summary.requiredMonthly).toBe(70000);
    const tooSoon = calculateGoalLedgerSummary(goal({ targetDate: "2026-12-31" }), [], "2026-12-26");
    expect(tooSoon.requiredContributionCount).toBe(0);
    expect(tooSoon.requiredMonthly).toBeNull();
  });

  it("projects completion onto the actual next monthly due date", () => {
    const summary = calculateGoalLedgerSummary(goal({ target: 40000, targetDate: undefined }), [], "2026-12-26");
    expect(summary.projectedCompletion).toBe("2027-02-01");
  });

  it("caps visual progress but retains over-target saved balances", () => {
    const summary = calculateGoalLedgerSummary(goal({ target: 100, saved: 150, ledgerOpeningBalance: 150, monthlyContribution: 0 }), [], "2026-12-26");
    expect(summary).toMatchObject({ saved: 150, remaining: 0, percentComplete: 100, planStatus: "completed" });
  });

  it("treats a goal already at target as complete today", () => {
    expect(calculateGoalLedgerSummary(goal({ saved: 100000, ledgerOpeningBalance: 100000 }), [], "2026-12-26").projectedCompletion).toBe("2026-12-26");
  });
});
