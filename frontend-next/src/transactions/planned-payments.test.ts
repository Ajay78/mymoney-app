// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { accountBalance } from "./ledger";
import {
  getWorkspaceSnapshot,
  linkExistingRecurringInvestment,
  markRecurringOccurrenceMissed,
  recordPlannedPayment,
  removePlannedPayment,
  resetTransactionWorkspaceStore,
  setSharedPlanningRecords,
  setSharedTransactions,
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
    expect(duplicate?.id).toBe(first?.id);
    expect(getWorkspaceSnapshot().transactions.filter(item => item.plannedPaymentId === request.paymentId)).toHaveLength(1);
    recordPlannedPayment({ ...request, paymentId: "bill-payment-2", amount: 600 });
    let snapshot = getWorkspaceSnapshot();
    expect(snapshot.paymentCommitments[0]).toMatchObject({ paidAmount: 1000, status: "paid", paidDate: "2026-12-26" });
    expect(snapshot.transactions.filter(item => item.paymentCommitmentId === "bill-1")).toHaveLength(2);
    expect(accountBalance(snapshot.accounts[0], snapshot.transactions)).toBe(233500);

    removePlannedPayment("bill-payment-1");
    snapshot = getWorkspaceSnapshot();
    expect(snapshot.paymentCommitments[0]).toMatchObject({ paidAmount: 600, status: "partial" });
    expect(snapshot.paymentCommitments[0].paidDate).toBeUndefined();
    expect(snapshot.transactions.filter(item => item.paymentCommitmentId === "bill-1")).toHaveLength(1);
    expect(accountBalance(snapshot.accounts[0], snapshot.transactions)).toBe(233900);
  });

  it("rejects generic Activity deletion while a linked payment remains in payment history", () => {
    setSharedPlanningRecords({
      paymentCommitments: [{ id: "guarded-bill", name: "Insurance", amount: 1000, dueDate: "2026-12-31", status: "pending" }],
    });
    const tx = recordPlannedPayment({
      target: "commitment", recordId: "guarded-bill", paymentId: "guarded-payment-1",
      amount: 400, date: "2026-12-29", accountId: "acc-bank-1",
    });
    expect(tx).not.toBeNull();
    expect(() => setSharedTransactions(getWorkspaceSnapshot().transactions.filter(item => item.id !== tx!.id)))
      .toThrow(/Use Undo or Unlink from Payments & Recurring/);
    expect(getWorkspaceSnapshot().transactions.some(item => item.id === tx!.id)).toBe(true);
    expect(getWorkspaceSnapshot().paymentCommitments[0].paidAmount).toBe(400);
  });

  it("rejects direct edits to a system-managed payment transaction", () => {
    setSharedPlanningRecords({
      paymentCommitments: [{ id: "guarded-bill", name: "Insurance", amount: 1000, dueDate: "2026-12-31", status: "pending" }],
    });
    const tx = recordPlannedPayment({
      target: "commitment", recordId: "guarded-bill", paymentId: "guarded-payment-1",
      amount: 400, date: "2026-12-29", accountId: "acc-bank-1",
    });
    expect(tx).not.toBeNull();
    const current = getWorkspaceSnapshot().transactions;
    expect(() => setSharedTransactions(current.map(item => item.id === tx!.id ? { ...item, amount: 450 } : item)))
      .toThrow(/cannot be edited directly in Activity/);
    expect(getWorkspaceSnapshot().transactions.find(item => item.id === tx!.id)?.amount).toBe(400);
  });

  it("rejects a payment-history row whose reference does not match its Activity transaction", () => {
    setSharedPlanningRecords({
      paymentCommitments: [{ id: "guarded-bill", name: "Insurance", amount: 1000, dueDate: "2026-12-31", status: "pending" }],
    });
    const tx = recordPlannedPayment({
      target: "commitment", recordId: "guarded-bill", paymentId: "guarded-payment-1",
      amount: 400, date: "2026-12-29", accountId: "acc-bank-1",
    });
    expect(tx).not.toBeNull();
    const current = getWorkspaceSnapshot().paymentCommitments[0];
    expect(() => setSharedPlanningRecords({
      paymentCommitments: [{ ...current, payments: [{ paymentId: "wrong-reference", transactionId: tx!.id, amount: 400, date: "2026-12-29", source: "account" }] }],
    })).toThrow(/does not match its linked Activity transaction/);
    expect(getWorkspaceSnapshot().paymentCommitments[0].payments).toHaveLength(1);
  });

  it("links an existing SIP investment without creating a duplicate or changing its balance", () => {
    const original = { id: "sip-existing", kind: "Investment", amount: 5000, date: "2026-12-20", title: "Monthly SIP", category: "Mutual Funds / SIP", accountId: "acc-bank-1" };
    setSharedTransactions([...getWorkspaceSnapshot().transactions, original]);
    setSharedPlanningRecords({
      recurringOccurrences: [{ id: "sip::2026-12-20", templateId: "sip", name: "Monthly SIP", kind: "Investment", amount: 5000, dueDate: "2026-12-20", status: "upcoming", payments: [], transactionIds: [] }],
    });
    const before = accountBalance(getWorkspaceSnapshot().accounts[0], getWorkspaceSnapshot().transactions);
    const linked = linkExistingRecurringInvestment("sip::2026-12-20", "sip-existing", "sip-link-1");
    expect(linked).toMatchObject({ id: "sip-existing", systemManaged: true, linkedRecordType: "planned-payment", recurringOccurrenceId: "sip::2026-12-20" });
    expect(getWorkspaceSnapshot().transactions.filter(item => item.id === "sip-existing")).toHaveLength(1);
    expect(getWorkspaceSnapshot().recurringOccurrences[0]).toMatchObject({ paidAmount: 5000, status: "paid", transactionIds: ["sip-existing"] });
    expect(accountBalance(getWorkspaceSnapshot().accounts[0], getWorkspaceSnapshot().transactions)).toBe(before);
    expect(linkExistingRecurringInvestment("sip::2026-12-20", "sip-existing", "sip-link-1").id).toBe("sip-existing");
    removePlannedPayment("sip-link-1");
    expect(getWorkspaceSnapshot().transactions.find(item => item.id === "sip-existing")).toMatchObject({ kind: "Investment", amount: 5000 });
    expect(getWorkspaceSnapshot().transactions.find(item => item.id === "sip-existing")?.plannedPaymentId).toBeUndefined();
    expect(getWorkspaceSnapshot().recurringOccurrences[0]).toMatchObject({ paidAmount: 0, status: "upcoming", transactionIds: [] });
    expect(accountBalance(getWorkspaceSnapshot().accounts[0], getWorkspaceSnapshot().transactions)).toBe(before);
  });

  it("records an externally paid commitment without debiting its funding account and can reverse it", () => {
    setSharedPlanningRecords({
      paymentCommitments: [{ id: "insurance", name: "Health insurance", amount: 7300, dueDate: "2026-12-30", accountId: "acc-bank-1", status: "pending" }],
    });
    const before = getWorkspaceSnapshot();
    const beforeBalance = accountBalance(before.accounts[0], before.transactions);
    const request = { target: "commitment" as const, recordId: "insurance", paymentId: "insurance-card-payment-1", amount: 7300, date: "2026-12-29", paymentSource: "external" as const };
    expect(recordPlannedPayment(request)).toBeNull();
    expect(recordPlannedPayment(request)).toBeNull();
    let snapshot = getWorkspaceSnapshot();
    expect(snapshot.transactions).toEqual(before.transactions);
    expect(accountBalance(snapshot.accounts[0], snapshot.transactions)).toBe(beforeBalance);
    expect(snapshot.paymentCommitments[0]).toMatchObject({
      paidAmount: 7300, status: "paid",
      payments: [{ paymentId: "insurance-card-payment-1", amount: 7300, date: "2026-12-29", source: "external" }],
    });
    removePlannedPayment("insurance-card-payment-1");
    snapshot = getWorkspaceSnapshot();
    expect(snapshot.paymentCommitments[0]).toMatchObject({ paidAmount: 0, status: "upcoming", payments: [] });
    expect(snapshot.transactions).toEqual(before.transactions);
    expect(accountBalance(snapshot.accounts[0], snapshot.transactions)).toBe(beforeBalance);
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
