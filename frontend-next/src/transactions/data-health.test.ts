import { describe, expect, it } from "vitest";
import { buildTransactionDuplicateCandidates, deriveDataHealth, duplicatePairReviewKey } from "./data-health";
import type { Account, Transaction } from "./ledger";
import type { WorkspaceSnapshot } from "./store";

const accounts: Account[] = [
  { id: "bank-1", name: "Main", institution: "HDFC", type: "Savings", openingBalance: 1000, openingDate: "2026-01-01", purpose: "General" },
];
const tx = (patch: Partial<Transaction> = {}): Transaction => ({
  id: "tx-1", kind: "Expense", amount: 100, date: "2026-12-01", title: "Groceries",
  category: "Food", accountId: "bank-1", paymentMode: "Account", ...patch,
});
const snapshot = (patch: Partial<WorkspaceSnapshot> = {}): WorkspaceSnapshot => ({
  accounts, transactions: [], cashAdjustments: [], reconciliations: [], auditLog: [], cashLegacyReviews: [],
  duplicateReviews: [], dataHealthReviews: [], lendingLoans: [], lendingPoolFunds: [],
  lendingPoolAdjustments: [], lendingPoolOpeningBalance: null, lendingPoolReconciliations: [], ...patch,
});

describe("FM-01E Data Health analyzer", () => {
  it("flags malformed transaction amounts, dates and account references without changing records", () => {
    const bad = tx({ id: "bad", amount: 0, date: "2026-02-30", accountId: "missing" });
    const result = deriveDataHealth(snapshot({ transactions: [bad] }), "2026-12-25");
    expect(result.findings.map(x => x.title)).toEqual(expect.arrayContaining([
      "Invalid transaction amount", "Missing or invalid transaction date", "Transaction account not found",
    ]));
    expect(bad).toEqual(tx({ id: "bad", amount: 0, date: "2026-02-30", accountId: "missing" }));
  });

  it("flags transfer destination references that no longer resolve", () => {
    const transfer = tx({ kind: "Transfer", toAccountId: "missing" });
    const result = deriveDataHealth(snapshot({ transactions: [transfer] }), "2026-12-25");
    expect(result.findings.some(x => x.title === "Transfer destination not found" && x.target?.type === "transaction")).toBe(true);
  });

  it("matches the legacy duplicate thresholds and persists Keep both by stable pair key", () => {
    const a = tx({ id: "a", title: "Grocery store", amount: 1000, date: "2026-12-01" });
    const b = tx({ id: "b", title: "Grocery store", amount: 1005, date: "2026-12-03" });
    const candidate = buildTransactionDuplicateCandidates([a, b])[0];
    expect(candidate?.score).toBeGreaterThanOrEqual(65);
    expect(candidate?.key).toBe(duplicatePairReviewKey(a, b));
    expect(buildTransactionDuplicateCandidates([a, b], [{ pairKey: candidate.key, status: "intentional" }])).toHaveLength(0);
  });

  it("does not compare linked Lending interest transactions as ordinary duplicate candidates", () => {
    const a = tx({ id: "a", lendingLoanId: "loan-1", lendingRepaymentId: "rep-1" });
    const b = tx({ id: "b", lendingLoanId: "loan-1", lendingRepaymentId: "rep-2" });
    expect(buildTransactionDuplicateCandidates([a, b])).toHaveLength(0);
  });

  it("flags over-repayment, repayment dates before lending and interest-link mismatches", () => {
    const loan = {
      id: "loan-1", borrower: "Synthetic borrower", principal: 100, date: "2026-12-10",
      paymentMode: "Account", accountId: "bank-1",
      repayments: [
        { id: "rep-1", principal: 120, interest: 10, date: "2026-12-09", paymentMode: "Account", accountId: "bank-1" },
      ],
    };
    const result = deriveDataHealth(snapshot({ lendingLoans: [loan] }), "2026-12-25");
    expect(result.findings.map(x => x.title)).toEqual(expect.arrayContaining([
      "Principal repayments exceed loan amount", "Repayment predates the loan", "Interest-income link needs review",
    ]));
    expect(result.findings.some(x => x.target?.type === "repayment" && x.target.repaymentId === "rep-1")).toBe(true);
  });

  it("flags duplicate repayment IDs across loans and invalid repayment values", () => {
    const loans = [
      { id: "loan-1", borrower: "A", principal: 100, date: "2026-12-01", repayments: [{ id: "same", principal: -1, interest: 0, date: "2026-12-02" }] },
      { id: "loan-2", borrower: "B", principal: 100, date: "2026-12-01", repayments: [{ id: "same", principal: 1, interest: 0, date: "2026-12-02" }] },
    ];
    const result = deriveDataHealth(snapshot({ lendingLoans: loans }), "2026-12-25");
    expect(result.findings.map(x => x.title)).toEqual(expect.arrayContaining(["Missing or duplicate repayment ID", "Invalid repayment amounts"]));
  });
});
