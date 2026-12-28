import { describe, expect, it } from "vitest";
import {
  adaptLegacyAccount,
  adaptLegacyCashAdjustment,
  adaptLegacyReconciliation,
  adaptLegacyTransaction,
} from "./records";
import {
  validateAccountRecord,
  validateCashAdjustmentRecord,
  validateReconciliationRecord,
  validateTransactionRecord,
} from "./validation";

describe("FM-01E D2 pure domain record validation", () => {
  it("accepts a valid account with an intentionally blank optional opening date", () => {
    const account = adaptLegacyAccount({
      id: "a1", bank: "Bank", name: "Savings", type: "Savings",
      purpose: "Household", opening: 100, openingDate: "",
    }).value;
    expect(validateAccountRecord(account)).toEqual([]);
  });

  it("requires a positive, exactly representable transaction amount and valid date", () => {
    const transaction = adaptLegacyTransaction({
      id: "t1", kind: "Expense", amount: 0, date: "2026-02-30",
      title: "Groceries", category: "Food", accountId: "a1",
    }).value;
    expect(validateTransactionRecord(transaction).map(x => x.field)).toEqual(
      expect.arrayContaining(["amountMinor", "effectiveDate"]),
    );
  });

  it("requires distinct source and destination accounts for transfers", () => {
    const transaction = adaptLegacyTransaction({
      id: "t2", kind: "Transfer", amount: 10, date: "2026-12-24",
      title: "Move money", category: "Transfer", accountId: "a1", toAccountId: "a1",
    }).value;
    expect(validateTransactionRecord(transaction)).toContainEqual(expect.objectContaining({
      field: "toAccountId", code: "invalid", severity: "error",
    }));
  });

  it("preserves historical unlinked transactions as warnings, not destructive errors", () => {
    const transaction = adaptLegacyTransaction({
      id: "old-cash", kind: "Expense", amount: 10, date: "2026-01-01",
      title: "Old cash expense", category: "Cash",
    }).value;
    expect(validateTransactionRecord(transaction)).toContainEqual(expect.objectContaining({
      field: "accountId", code: "missing-reference", severity: "warning",
    }));
  });

  it("keeps unknown transaction kinds reviewable without silently reclassifying them", () => {
    const transaction = adaptLegacyTransaction({
      id: "future-kind", kind: "LegacySpecial", amount: 10, date: "2026-12-24",
      title: "Legacy item", category: "Other", accountId: "a1",
    }).value;
    expect(validateTransactionRecord(transaction)).toContainEqual(expect.objectContaining({
      field: "kind", code: "unsupported", severity: "warning",
    }));
    expect(transaction.kind).toBe("LegacySpecial");
  });

  it("validates Cash adjustment direction, positive amount and reason", () => {
    const adjustment = adaptLegacyCashAdjustment({
      id: "c1", accountId: "cash", date: "2026-12-01",
      direction: "sideways", amount: -1, reason: "",
    }).value;
    expect(validateCashAdjustmentRecord(adjustment).map(x => x.field)).toEqual(
      expect.arrayContaining(["direction", "amountMinor", "reason"]),
    );
  });

  it("requires reconciliation snapshot values but does not rewrite its stored difference", () => {
    const reconciliation = adaptLegacyReconciliation({
      id: "r1", accountId: "a1", statementDate: "2026-12-01",
      actualBalance: 90, appBalance: 100, difference: -7,
    }).value;
    expect(validateReconciliationRecord(reconciliation)).toEqual([]);
    expect(reconciliation.differenceMinor).toBe(-700);
  });
});
