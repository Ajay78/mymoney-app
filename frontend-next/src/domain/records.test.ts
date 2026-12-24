import { describe, expect, it } from "vitest";
import {
  adaptLegacyAccount, adaptLegacyCashAdjustment, adaptLegacyReconciliation, adaptLegacyTransaction,
  restoreLegacyAccount, restoreLegacyCashAdjustment, restoreLegacyReconciliation, restoreLegacyTransaction,
} from "./records";

describe("FM-01E D2 legacy record contracts", () => {
  it("maps account bank/opening and preserves blank opening date, optional notes and unknown fields", () => {
    const raw = { id: "a1", bank: "Custom Bank", name: "Main", type: "Savings", purpose: "Household", opening: 123.45, openingDate: "", extraLegacy: { keep: true } };
    const adapted = adaptLegacyAccount(raw);
    expect(adapted.value).toMatchObject({ institution: "Custom Bank", openingDate: null });
    expect(adapted.value.notes).toBeUndefined();
    expect(adapted.value.openingBalanceMinor).toBe(12345);
    expect(restoreLegacyAccount(adapted.value)).toEqual(raw);
  });
  it("preserves absent and empty optional account notes distinctly", () => {
    const absent = adaptLegacyAccount({ id: "a", bank: "B", name: "N", type: "Savings", purpose: "", opening: 0, openingDate: "" });
    const empty = adaptLegacyAccount({ id: "a", bank: "B", name: "N", type: "Savings", purpose: "", opening: 0, openingDate: "", notes: "" });
    expect(restoreLegacyAccount(absent.value)).not.toHaveProperty("notes");
    expect(restoreLegacyAccount(empty.value)).toHaveProperty("notes", "");
  });
  it("retains historical Cash and linked Lending/Recurring transaction metadata", () => {
    const raw = { id: "t1", kind: "Income", amount: 12.34, date: "2026-12-24", title: "Interest", category: "Interest", cashBalanceTreatment: "include", lendingLoanId: "l1", lendingRepaymentId: "r1", recurringTemplateId: "rt1", recurringDueDate: "2026-12-20", futureUnknown: 9 };
    const adapted = adaptLegacyTransaction(raw);
    expect(adapted.value).toMatchObject({ amountMinor: 1234, cashBalanceTreatment: "include", lendingLoanId: "l1", lendingRepaymentId: "r1", recurringTemplateId: "rt1", recurringDueDate: "2026-12-20" });
    expect(restoreLegacyTransaction(adapted.value)).toEqual(raw);
  });
  it("preserves a historical unlinked Cash transaction without inventing accountId", () => {
    const raw = { id: "t2", kind: "Expense", amount: 10, date: "2026-01-01", title: "Old cash", category: "Cash" };
    const result = adaptLegacyTransaction(raw);
    expect(result.value.accountId).toBeUndefined();
    expect(restoreLegacyTransaction(result.value)).toEqual(raw);
  });
  it("reports malformed amount/date without coercing or overwriting original values", () => {
    const raw = { id: "t3", kind: "Expense", amount: "1.001", date: "2026-02-30", title: "Bad", category: "Other" };
    const result = adaptLegacyTransaction(raw);
    expect(result.issues.map(issue => issue.field)).toEqual(expect.arrayContaining(["amount", "date"]));
    expect(restoreLegacyTransaction(result.value)).toEqual(raw);
  });
  it("round-trips Cash adjustments and preserves unrecognised properties", () => {
    const raw = { id: "c1", accountId: "cash", date: "2026-12-01", direction: "increase", amount: 50.25, reason: "Count", extension: "retain" };
    expect(restoreLegacyCashAdjustment(adaptLegacyCashAdjustment(raw).value)).toEqual(raw);
  });
  it("round-trips reconciliation snapshots without converting them into postings", () => {
    const raw = { id: "r1", accountId: "a1", statementDate: "2026-12-01", actualBalance: 90.1, appBalance: 100, difference: -9.9, createdAt: "2026-12-01T10:00:00.000Z", memo: "snapshot" };
    const result = adaptLegacyReconciliation(raw);
    expect(result.value.actualBalanceMinor).toBe(9010);
    expect(restoreLegacyReconciliation(result.value)).toEqual(raw);
  });
  it("keeps invalid account amounts available for review and round-trip recovery", () => {
    const raw = { id: "a2", bank: "B", name: "N", type: "Savings", purpose: "", opening: 1.001, openingDate: "" };
    const result = adaptLegacyAccount(raw);
    expect(result.value.openingBalanceMinor).toBeNull();
    expect(result.issues).toHaveLength(1);
    expect(restoreLegacyAccount(result.value)).toEqual(raw);
  });
});
