import { describe, expect, it } from "vitest";
import {
  adaptLegacyBudget, adaptLegacyGoal, adaptLegacyPaymentCommitment, adaptLegacyRecurringOccurrence, adaptLegacyRecurringTemplate,
  restoreLegacyBudget, restoreLegacyGoal, restoreLegacyPaymentCommitment, restoreLegacyRecurringOccurrence, restoreLegacyRecurringTemplate,
} from "./planning-records";

describe("FM-01F lossless legacy planning adapters", () => {
  it("round-trips budget and goal fields while retaining unknown legacy properties", () => {
    const budget = { id: "b1", month: "2026-12", category: "Groceries", amount: 1200.5, customFlag: { keep: true } };
    expect(restoreLegacyBudget(adaptLegacyBudget(budget).value)).toEqual(budget);
    const goal = { id: "g1", name: "Emergency", target: 100000, saved: 25000, targetDate: "2027-12-31", monthlyContribution: 5000, planStartDate: "2026-12-01", planStartSaved: 25000, custom: "preserve" };
    expect(restoreLegacyGoal(adaptLegacyGoal(goal).value)).toEqual(goal);
  });
  it("round-trips recurring template and occurrence links without losing unknown fields", () => {
    const template = { id: "r1", name: "Internet", title: "Internet bill", amount: 900, kind: "Expense", category: "Utilities", accountId: "a1", frequency: "monthly", nextDue: "2027-01-05", startDate: "2026-01-05", endMode: "forever", durationMonths: null, endDate: "", notes: "", active: true, custom: 1 };
    expect(restoreLegacyRecurringTemplate(adaptLegacyRecurringTemplate(template).value)).toEqual(template);
    const occurrence = { id: "o1", templateId: "r1", dueDate: "2026-12-05", amount: 900, status: "partial", transactionId: "tx1", transactionIds: ["tx1"], paidAmount: 300, custom: true };
    expect(restoreLegacyRecurringOccurrence(adaptLegacyRecurringOccurrence(occurrence).value)).toEqual(occurrence);
  });
  it("round-trips payment commitments and linked transaction identity", () => {
    const commitment = { id: "p1", name: "Insurance", amount: 7300, dueDate: "2027-01-15", category: "Insurance", accountId: "a1", notes: "Quarterly", status: "paid", paidAt: "2027-01-14", transactionId: "tx-paid", custom: "kept" };
    expect(restoreLegacyPaymentCommitment(adaptLegacyPaymentCommitment(commitment).value)).toEqual(commitment);
  });
  it("preserves absent optional legacy fields instead of materialising defaults", () => {
    const template = { id: "r2", name: "Salary", title: "Salary", amount: 50000, kind: "Income", category: "Salary", accountId: "a1", frequency: "monthly", nextDue: "2027-01-01" };
    expect(restoreLegacyRecurringTemplate(adaptLegacyRecurringTemplate(template).value)).toEqual(template);
    const commitment = { id: "p2", name: "Rent", amount: 10000, dueDate: "2027-01-05", accountId: "a1" };
    expect(restoreLegacyPaymentCommitment(adaptLegacyPaymentCommitment(commitment).value)).toEqual(commitment);
    const occurrence = { id: "o2", templateId: "r2", dueDate: "2027-01-01", transactionId: "tx1" };
    expect(restoreLegacyRecurringOccurrence(adaptLegacyRecurringOccurrence(occurrence).value)).toEqual(occurrence);
    const withStatus = { ...occurrence, status: "partial" };
    expect(restoreLegacyRecurringOccurrence(adaptLegacyRecurringOccurrence(withStatus).value)).toEqual(withStatus);
  });
  it("reports malformed amounts and dates without discarding the original raw record", () => {
    const raw = { id: "b2", month: "2026-13", category: "Other", amount: 10.123, legacyExtra: "keep" };
    const adapted = adaptLegacyBudget(raw);
    expect(adapted.issues.map(issue => issue.field)).toEqual(["month", "amount"]);
    expect(restoreLegacyBudget(adapted.value)).toEqual(raw);
  });
});
