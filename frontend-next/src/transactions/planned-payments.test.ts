// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { accountBalance } from "./ledger";
import {
  getWorkspaceSnapshot,
  markRecurringOccurrenceMissed,
  recordPlannedPayment,
  removePlannedPayment,
  resetTransactionWorkspaceStore,
  setSharedPlanningRecords,
} from "./store";

describe("FM-01F linked planned payments", () => {
  beforeEach(() => resetTransactionWorkspaceStore());

  it("records partial commitment payments once and reverses them atomically", () => {
    setSharedPlanningRecords({
      paymentCommitments: [{ id: "bill-1", name: "Electricity", amount: 1000, dueDate: "2026-12-31", status: "pending" }],
    });
    const request = { target: "commitment" as const, recordId: "bill-1", paymentId: "bill-payment-1", amount: 400, date: "2026-12-26", accountId: "acc-bank-1" };
    const first = recordPlannedPayment(request);
    const duplicate = recordPlannedPayment(request);
    expect(duplicate.id).toBe(first.id);
    expect(getWorkspaceSnapshot().transactions.filter(item => item.plannedPaymentId === request.paymentId)).toHaveLength(1);
    recordPlannedPayment({ ...request, paymentId: "bill-payment-2", amount: 600 });
    let snapshot = getWorkspaceSnapshot();
    expect(snapshot.paymentCommitments[0]).toMatchObject({ paidAmount: 1000, status: "paid" });
    expect(snapshot.transactions.filter(item => item.paymentCommitmentId === "bill-1")).toHaveLength(2);
    expect(accountBalance(snapshot.accounts[0], snapshot.transactions)).toBe(233500);

    removePlannedPayment("bill-payment-1");
    snapshot = getWorkspaceSnapshot();
    expect(snapshot.paymentCommitments[0]).toMatchObject({ paidAmount: 600, status: "partial" });
    expect(snapshot.transactions.filter(item => item.paymentCommitmentId === "bill-1")).toHaveLength(1);
    expect(accountBalance(snapshot.accounts[0], snapshot.transactions)).toBe(233900);
  });

  it("marks only due unpaid occurrences missed without posting a transaction", () => {
    setSharedPlanningRecords({
      recurringOccurrences: [{ id: "phone::2026-12-01", templateId: "phone", name: "Phone bill", kind: "Expense", amount: 500, dueDate: "2026-12-01", status: "upcoming", payments: [], transactionIds: [] }],
    });
    const before = getWorkspaceSnapshot().transactions;
    markRecurringOccurrenceMissed("phone::2026-12-01", "2026-12-26");
    expect(getWorkspaceSnapshot().recurringOccurrences[0]).toMatchObject({ status: "missed", missedAt: "2026-12-26" });
    expect(getWorkspaceSnapshot().transactions).toEqual(before);
    expect(() => markRecurringOccurrenceMissed("missing", "2026-12-26")).toThrow(/could not be found/);
  });

  it("tracks partial recurring payments and rejects overpayment", () => {
    setSharedPlanningRecords({
      recurringOccurrences: [{ id: "rent::2026-12-01", templateId: "rent", name: "Rent", kind: "Expense", amount: 10000, dueDate: "2026-12-01", status: "upcoming", payments: [], transactionIds: [] }],
    });
    const request = { target: "occurrence" as const, recordId: "rent::2026-12-01", paymentId: "rent-payment-1", amount: 2500, date: "2026-12-26", accountId: "acc-bank-1" };
    recordPlannedPayment(request);
    expect(getWorkspaceSnapshot().recurringOccurrences[0]).toMatchObject({ paidAmount: 2500, status: "partial" });
    expect(() => recordPlannedPayment({ ...request, paymentId: "rent-payment-over", amount: 8000 })).toThrow(/remaining amount/);
    removePlannedPayment("rent-payment-1");
    expect(getWorkspaceSnapshot().recurringOccurrences[0]).toMatchObject({ paidAmount: 0, status: "upcoming", transactionIds: [] });
  });
});
