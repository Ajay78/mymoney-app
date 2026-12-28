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
  lendingPoolAdjustments: [], lendingPoolOpeningBalance: null, lendingPoolReconciliations: [], budgets: [], goals: [], goalEntries: [], recurringTemplates: [], recurringOccurrences: [], paymentCommitments: [], investmentHoldings: [], investmentValuations: [], investmentContributions: [], investmentBasisAdjustments: [], liabilities: [], manualAssets: [], brokerCashAccountIds: [], ...patch,
});

describe("FM-01E Data Health analyzer", () => {
  it("checks cross-module references across planning, recurring, investments, liabilities and audit history", () => {
    const base = snapshot({
      budgets: [{ id: "budget-1", month: "2026-13", category: "Food", amount: -10 }],
      goals: [{ id: "goal-1", name: "Trip" }],
      goalEntries: [{ id: "entry-1", goalId: "missing-goal", date: "bad-date", transactionId: "missing-tx" }],
      recurringTemplates: [{ id: "template-1", title: "Rent" }],
      recurringOccurrences: [{ id: "occurrence-1", templateId: "missing-template", transactionId: "missing-tx" }],
      paymentCommitments: [{ id: "commitment-1", dueDate: "2026-02-30", amount: -1 }],
      investmentHoldings: [{ id: "holding-1", name: "Fund", type: "Mutual Fund", openingInvestedPaise: 0 as never, openingValuePaise: 0 as never, openingValuationDate: null }],
      investmentValuations: [{ id: "valuation-1", holdingId: "missing-holding", effectiveDate: "bad-date", createdAt: "2026-12-01T00:00:00Z", valuePaise: -1 as never }],
      investmentContributions: [{ id: "contribution-1", holdingId: "missing-holding", transactionId: "missing-tx", date: "bad-date", createdAt: "2026-12-01T00:00:00Z", amountPaise: 100 as never }],
      liabilities: [{ id: "liability-1", name: "Loan", type: "Home loan" as const, outstandingPaise: -1 as never, annualRateBasisPoints: 1000, emiPaise: 100 as never, monthlyExtraPaise: 0 as never, annualExtraPaise: 0 as never, remainingMonths: 10, balanceHistory: [] }],
      manualAssets: [{ id: "asset-1", name: "Property", category: "Property", valuePaise: -1 as never, valuationDate: "bad-date" }],
      auditLog: [{ id: "audit-1", timestamp: "bad-date", action: "unknown" as never, entityType: "account", entityId: "", label: "Broken audit", before: null, after: null }],
    });
    const result = deriveDataHealth(base, "2026-12-25");
    expect(result.findings.map(item => item.group)).toEqual(expect.arrayContaining([
      "Planning", "Payments & Recurring", "Investments & Wealth", "Audit History",
    ]));
    expect(result.findings.map(item => item.title)).toEqual(expect.arrayContaining([
      "Invalid budget month", "Goal activity has no matching goal", "Payment occurrence has no matching template",
      "Missing or invalid payment due date", "Valuation has no matching holding", "Contribution transaction link needs review",
      "Invalid liability balance", "Invalid manual asset value", "Audit event timestamp is invalid",
    ]));
    expect(result.findings.every(item => item.target !== null)).toBe(true);
  });

  it("preserves recurring and one-time payment health checks, including overdue and paused reminders", () => {
    const base = snapshot({
      paymentCommitments: [
        { id: "payment-overdue", name: "Bill", amount: 100, dueDate: "2026-12-01", accountId: "bank-1", status: "pending" },
        { id: "payment-paid", name: "Paid bill", amount: 100, dueDate: "2026-12-02", accountId: "bank-1", status: "paid", transactionId: "missing" },
      ],
      recurringTemplates: [
        { id: "recurring-paused", name: "Subscription", amount: 50, nextDue: "2026-12-01", frequency: "monthly", accountId: "bank-1", active: false },
      ],
    });
    const result = deriveDataHealth(base, "2026-12-25");
    expect(result.findings.map(item => item.title)).toEqual(expect.arrayContaining([
      "Overdue one-time payment", "Paid payment has no linked transaction", "Paused recurring reminder",
    ]));
    expect(result.findings.filter(item => item.severity === "reminder")).toHaveLength(2);
  });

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

  it("matches the legacy duplicate score boundary and excludes pairs just outside its amount/date limits", () => {
    const a = tx({ id: "legacy-boundary-a", amount: 100, date: "2026-12-01", title: "", category: "" });
    const atThreshold = tx({ id: "legacy-boundary-b", amount: 101, date: "2026-12-04", title: "", category: "" });
    expect(buildTransactionDuplicateCandidates([a, atThreshold])).toMatchObject([{ score: 65 }]);
    const outsideDate = { ...atThreshold, id: "legacy-outside-date", date: "2026-12-05" };
    expect(buildTransactionDuplicateCandidates([a, outsideDate])).toHaveLength(0);
    const outsideAmount = { ...atThreshold, id: "legacy-outside-amount", amount: 101.02, date: "2026-12-01" };
    expect(buildTransactionDuplicateCandidates([a, outsideAmount])).toHaveLength(0);
  });

  it("preserves legacy title normalization, token similarity, category scoring and transfer destination matching", () => {
    const a = tx({ id: "legacy-score-a", amount: 1000, date: "2026-12-01", title: "Grocery Store Purchase", category: "Food & Grocery" });
    const similar = tx({ id: "legacy-score-b", amount: 1000, date: "2026-12-01", title: "Grocery Store", category: "Food & Grocery" });
    expect(buildTransactionDuplicateCandidates([a, similar])[0]).toMatchObject({ score: 100, reasons: expect.arrayContaining(["Similar descriptions"]) });
    const transferA = tx({ id: "transfer-a", kind: "Transfer", amount: 100, date: "2026-12-01", toAccountId: "bank-2", title: "", category: "" });
    const transferB = tx({ id: "transfer-b", kind: "Transfer", amount: 100, date: "2026-12-01", toAccountId: "bank-3", title: "", category: "" });
    expect(buildTransactionDuplicateCandidates([transferA, transferB])).toHaveLength(0);
  });

  it("retains the legacy maximum of 100 duplicate candidates", () => {
    const rows = Array.from({ length: 15 }, (_, index) => tx({
      id: "legacy-cap-" + index, amount: 500, date: "2026-12-01", title: "", category: "",
    }));
    expect(buildTransactionDuplicateCandidates(rows)).toHaveLength(100);
  });

});