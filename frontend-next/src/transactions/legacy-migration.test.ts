import { describe, expect, it } from "vitest";
import { convertLegacyBackup } from "./legacy-migration";

const fixture = () => ({
  _backupUpdatedAt: "2026-12-16T07:59:37.414Z",
  accounts: [{ id: "a1", name: "Main", bank: "HDFC", type: "Savings", opening: 1000, openingDate: "2026-01-01", purpose: "Household" }],
  transactions: [{ id: "t1", kind: "Expense", amount: 10.25, date: "2026-12-01", title: "Groceries", category: "Food", accountId: "a1" }],
  assets: [{ id: "as1", name: "Home", category: "Property", value: 100000 }],
  liabilities: [{ id: "l1", name: "Home loan", kind: "Home loan", amount: 500000, rate: 10.85, emi: 5000, remainingMonths: 120, monthlyExtra: 0, annualExtra: 0, balanceHistory: [{ date: "2026-12-01", amount: 500000 }] }],
  budgets: [{ id: "b1", month: "2026-12", category: "Food", amount: 5000 }],
  goals: [{ id: "g1", name: "Emergency", target: 100000, saved: 1000 }],
  investments: [{ id: "i1", name: "Index fund", type: "Mutual Funds", invested: 10000, value: 11000 }],
  recurringTemplates: [{ id: "rt1", name: "Internet", title: "Internet", amount: 900, kind: "Expense", category: "Bills", accountId: "a1", frequency: "monthly", nextDue: "2027-01-05" }],
  recurringOccurrences: [{ id: "ro1", templateId: "rt1", dueDate: "2026-12-05", amount: 900, status: "paid", transactionId: "t1" }],
  paymentCommitments: [{ id: "p1", name: "Insurance", amount: 1000, dueDate: "2027-01-01", accountId: "a1", transactionId: "t1" }],
  lendingLoans: [], accountReconciliations: [], cashAdjustments: [], cashLegacyReviews: [],
  duplicateReviews: [], dataHealthReviews: [], auditLog: [], recurring: [],
  lendingPoolFunds: [], lendingPoolAdjustments: [],

  it("projects a linked account repayment interest exactly once", () => {
    const source = fixture();
    source.lendingLoans = [{
      id: "loan1", borrower: "Synthetic borrower", principal: 1000, date: "2026-11-01",
      monthlyInterestRate: 3, accountId: "a1", paymentMode: "Account", balanceAffecting: true,
      repayments: [{
        id: "rep1", principal: 0, interest: 20, interestDue: 0, date: "2026-12-01",
        accountId: "a1", paymentMode: "Account", balanceAffecting: true, cashBalanceTreatment: "include",
      }],
    }] as never;
    source.transactions.push({
      id: "interest1", kind: "Income", amount: 20, date: "2026-12-01", title: "Interest received",
      category: "Lending", accountId: "a1", lendingLoanId: "loan1", lendingRepaymentId: "rep1",
      cashBalanceTreatment: "include",
    });
    const result = convertLegacyBackup(source);
    expect(result.issues.filter(x => x.collection === "financialProjection")).toEqual([]);
    expect(result.financialProjection?.accountBalances).toEqual([{ accountId: "a1", name: "Main", calculatedMinor: 975 }]);
    expect(result.financialProjection?.accountPostingCount).toBe(1);
  });

  it("blocks a second linked income record for the same repayment", () => {
    const source = fixture();
    source.lendingLoans = [{
      id: "loan1", borrower: "Synthetic borrower", principal: 1000, date: "2026-11-01",
      monthlyInterestRate: 3, accountId: "a1", paymentMode: "Account", balanceAffecting: true,
      repayments: [{
        id: "rep1", principal: 0, interest: 20, interestDue: 0, date: "2026-12-01",
        accountId: "a1", paymentMode: "Account", balanceAffecting: true, cashBalanceTreatment: "include",
      }],
    }] as never;
    for (const id of ["interest1", "interest2"]) source.transactions.push({
      id, kind: "Income", amount: 20, date: "2026-12-01", title: "Interest received",
      category: "Lending", accountId: "a1", lendingLoanId: "loan1", lendingRepaymentId: "rep1",
      cashBalanceTreatment: "include",
    });
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.code === "duplicate-linked-interest")).toBe(true);
  });

});

describe("FM-01K deterministic legacy migration candidate", () => {
  it("maps all represented collections without creating financial postings or inferred history", () => {
    const result = convertLegacyBackup(fixture());
    expect(result.canImport).toBe(false);
    expect(result.issues.filter(x => x.severity === "error")).toEqual([]);
    expect(result.candidate?.accounts[0]).toMatchObject({ institution: "HDFC", openingBalance: 1000 });
    expect(result.candidate?.transactions[0]).toMatchObject({ id: "t1", amount: 10.25, accountId: "a1" });
    expect(result.candidate?.manualAssets[0]).toMatchObject({ valuePaise: 10000000, valuationDate: null });
    expect(result.candidate?.liabilities[0]).toMatchObject({ annualRateBasisPoints: 1085, outstandingPaise: 50000000 });
    expect(result.candidate?.investmentHoldings[0]).toMatchObject({ type: "Mutual Fund", openingInvestedPaise: 1000000, openingValuePaise: 1100000, openingValuationDate: null });
    expect(result.financialProjection?.asOfDate).toBe("2026-12-01");
    expect(result.financialProjection?.accountBalances).toEqual([{ accountId: "a1", name: "Main", calculatedMinor: 98975 }]);
    expect(result.candidate?.goalEntries).toEqual([]);
    expect(result.candidate?.investmentContributions).toEqual([]);
    expect(result.candidate?.investmentValuations).toEqual([]);
  });

  it("uses stable IDs for old recurring rows and cash review decisions without IDs", () => {
    const source = fixture();
    source.recurring = [{ title: "Old reminder", amount: 50, accountId: "a1", nextDate: "2027-01-05" }] as never;
    source.cashLegacyReviews = [{ key: "transaction:t-old", status: "linked", walletId: "a1", balanceTreatment: "exclude", reviewedAt: "2026-12-01T00:00:00.000Z" }] as never;
    const first = convertLegacyBackup(source);
    const second = convertLegacyBackup(source);
    expect(first.candidate?.recurringTemplates.find(x => x.title === "Old reminder")?.id).toBe("legacy-recurring-0");
    expect(first.candidate?.cashLegacyReviews[0].id).toBe("legacy-cash-review:transaction:t-old");
    expect(first.candidate?.recurringTemplates).toEqual(second.candidate?.recurringTemplates);
    expect(first.candidate?.cashLegacyReviews).toEqual(second.candidate?.cashLegacyReviews);
  });

  it("blocks dangling references and keeps the original source archive", () => {
    const source = fixture();
    source.transactions[0].accountId = "missing";
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.code === "dangling-reference")).toBe(true);
    expect(result.sourceArchive).toEqual(source);
  });

  it("rejects unknown investment and liability categories instead of guessing", () => {
    const source = fixture();
    source.investments[0].type = "Crypto";
    source.liabilities[0].kind = "Unknown loan";
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.code === "unsupported-investment-type")).toBe(true);
    expect(result.issues.some(x => x.code === "unsupported-liability-type")).toBe(true);
  });

  it("rejects sub-paise precision rather than rounding", () => {
    const source = fixture();
    source.transactions[0].amount = 1.001;
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.collection === "transactions" && x.code === "invalid")).toBe(true);
  });

  it("quarantines unknown audit entity types while preserving the full source", () => {
    const source = fixture();
    source.auditLog = [{ id: "au1", timestamp: "2026-12-01T00:00:00.000Z", action: "create", entityType: "future_entity", entityId: "x", label: "Future", before: null, after: {} }] as never;
    const result = convertLegacyBackup(source);
    expect(result.candidate?.auditLog).toEqual([]);
    expect(result.issues.some(x => x.code === "quarantined-audit-event")).toBe(true);
    expect(result.sourceArchive.auditLog).toEqual(source.auditLog);
  });
});
