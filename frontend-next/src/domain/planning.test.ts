import { describe, expect, it } from "vitest";
import { advanceRecurringDate, budgetActual, budgetPerformance, generateRecurringOccurrences, recurringOccurrencePaymentState, savingsGoalProgress } from "./planning";
import type { Transaction } from "../transactions/ledger";

const tx = (overrides: Partial<Transaction>): Transaction => ({ id: "t", kind: "Expense", amount: 100, date: "2026-12-10", title: "Test", category: "Household", accountId: "a", ...overrides });

describe("FM-01F planning domain", () => {
  it("counts only expenses and keeps overall split receipts to one parent amount", () => {
    const rows = [tx({ amount: 100, category: "Groceries", allocations: [{ category: "Groceries", amount: 60 }, { category: "Home", amount: 40 }] }), tx({ id: "income", kind: "Income", amount: 500 }), tx({ id: "investment", kind: "Investment", amount: 200 }), tx({ id: "transfer", kind: "Transfer", amount: 75 }), tx({ id: "other-month", date: "2026-11-30" })];
    expect(budgetActual(rows, "2026-12", "__overall__")).toBe(100);
    expect(budgetActual(rows, "2026-12", "Groceries")).toBe(60);
    expect(budgetActual(rows, "2026-12", "Home")).toBe(40);
    expect(budgetActual(rows, "2026-12", "Household")).toBe(0);
  });
  it("falls back to the parent category for ordinary expenses and uses exact month boundaries", () => {
    expect(budgetActual([tx({ date: "2026-12-31", amount: 250 }), tx({ id: "next", date: "2027-01-01", amount: 900 })], "2026-12", "Household")).toBe(250);
  });
  it("excludes future-dated expenses from budget actuals when an as-of date is supplied", () => {
    const rows = [tx({ id: "past", amount: 200, date: "2026-12-20" }), tx({ id: "future", amount: 900, date: "2026-12-31" })];
    expect(budgetActual(rows, "2026-12", "__overall__", "2026-12-30")).toBe(200);
    expect(budgetActual(rows, "2026-12", "__overall__", "2027-01-01")).toBe(1100);
  });
  it("distinguishes the 80% warning, exact limit and spending above the limit", () => {
    expect(budgetPerformance(80, 100).status).toBe("near-limit");
    expect(budgetPerformance(100, 100).status).toBe("limit-reached");
    expect(budgetPerformance(101, 100).status).toBe("over-budget");
    expect(budgetPerformance(101, 100).remaining).toBe(-1);
    expect(budgetPerformance(20, null).status).toBe("no-limit");
  });
  it("calculates manual goal progress and a clearly estimated completion date", () => {
    expect(savingsGoalProgress({ target: 1000, saved: 300, targetDate: "2027-06-30", monthlyContribution: 100, planStartDate: "2026-12-01", planStartSaved: 100 }, "2027-02-01")).toMatchObject({ percentComplete: 30, remaining: 700, requiredMonthly: 175, projectedCompletion: "2027-09-01", planStatus: "on-track", varianceFromPlan: 0 });
  });
  it("clamps recurring monthly, quarterly and yearly dates at month ends and handles leap years", () => {
    expect(advanceRecurringDate("2026-01-31", "monthly")).toBe("2026-02-28");
    expect(advanceRecurringDate("2024-01-31", "monthly")).toBe("2024-02-29");
    expect(advanceRecurringDate("2026-11-30", "quarterly")).toBe("2027-02-28");
    expect(advanceRecurringDate("2024-02-29", "yearly")).toBe("2025-02-28");
    expect(advanceRecurringDate("2026-12-25", "weekly")).toBe("2027-01-01");
  });
  it("generates exactly the selected number of quarterly payment dates", () => {
    const quarterly = { id: "insurance-quarterly", amount: 2500, nextDueDate: "2027-01-15", startDate: "2027-01-15", frequency: "quarterly" as const, endMode: "duration" as const, durationQuarters: 3 };
    expect(generateRecurringOccurrences(quarterly, "2028-01-15").map(item => item.dueDate)).toEqual(["2027-01-15", "2027-04-15", "2027-07-15"]);
  });
  it("generates exactly the selected number of weekly payment dates", () => {
    const weekly = { id: "weekly-rent", amount: 1000, nextDueDate: "2027-01-04", startDate: "2027-01-04", frequency: "weekly" as const, endMode: "duration" as const, durationWeeks: 4 };
    expect(generateRecurringOccurrences(weekly, "2027-03-01").map(item => item.dueDate)).toEqual(["2027-01-04", "2027-01-11", "2027-01-18", "2027-01-25"]);
  });
  it("generates exactly the selected number of yearly payment dates", () => {
    const yearly = { id: "yearly-insurance", amount: 12000, nextDueDate: "2027-02-28", startDate: "2027-02-28", frequency: "yearly" as const, endMode: "duration" as const, durationYears: 3 };
    expect(generateRecurringOccurrences(yearly, "2031-03-01").map(item => item.dueDate)).toEqual(["2027-02-28", "2028-02-28", "2029-02-28"]);
  });
  it("generates deterministic recurring occurrences without duplicates or transaction side effects", () => {
    const template = { id: "internet", amount: 999, nextDueDate: "2026-12-31", frequency: "monthly" as const };
    const first = generateRecurringOccurrences(template, "2027-03-31");
    expect(first.map(item => item.dueDate)).toEqual(["2026-12-31", "2027-01-31", "2027-02-28", "2027-03-28"]);
    expect(first[0]).toMatchObject({ id: "internet::2026-12-31", templateId: "internet", amount: 999, status: "upcoming", transactionIds: [] });
    expect(generateRecurringOccurrences(template, "2027-03-31", first.map(item => item.id))).toEqual([]);
    expect(generateRecurringOccurrences({ ...template, active: false }, "2027-03-31")).toEqual([]);
    expect(generateRecurringOccurrences({ ...template, endMode: "duration", durationMonths: 2 }, "2027-03-31").map(item => item.dueDate)).toEqual(["2026-12-31", "2027-01-31"]);
    expect(generateRecurringOccurrences({ ...template, endMode: "duration", durationMonths: 3 }, "2027-03-31").map(item => item.dueDate)).toEqual(["2026-12-31", "2027-01-31", "2027-02-28"]);
    expect(generateRecurringOccurrences({ ...template, frequency: "weekly", endMode: "duration", durationMonths: 1 }, "2027-02-28").map(item => item.dueDate)).toEqual(["2026-12-31", "2027-01-07", "2027-01-14", "2027-01-21", "2027-01-28"]);
    expect(generateRecurringOccurrences({ ...template, endMode: "date", endDate: "2027-02-28" }, "2027-03-31").map(item => item.dueDate)).toEqual(["2026-12-31", "2027-01-31", "2027-02-28"]);
    expect(() => generateRecurringOccurrences({ ...template, endMode: "duration", durationMonths: 0 }, "2027-03-31")).toThrow(/duration/);
  });
  it("derives partial and paid occurrence state from linked actual payments", () => {
    expect(recurringOccurrencePaymentState(100, [{ amount: 40 }, { amount: 35 }])).toMatchObject({ paidAmount: 75, remainingAmount: 25, status: "partial" });
    expect(recurringOccurrencePaymentState(100, [{ amount: 40 }, { amount: 60 }]).status).toBe("paid");
    expect(() => recurringOccurrencePaymentState(100, [{ amount: 101 }])).toThrow(/cannot exceed/);
  });
});
