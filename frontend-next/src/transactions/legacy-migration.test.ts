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
});

describe("FM-01K deterministic legacy migration candidate", () => {
  it("treats the Next-only Lending Pool reconciliation collection as empty when absent in a legacy backup", () => {
    const source = fixture();
    delete (source as Record<string, unknown>).lendingPoolReconciliations;
    const result = convertLegacyBackup(source);
    expect(result.candidate).not.toBeNull();
    expect(result.candidate?.lendingPoolReconciliations).toEqual([]);
    expect(result.issues.some(x => x.collection === "lendingPoolReconciliations" && x.code === "missing-collection")).toBe(false);
  });

  it("maps represented collections without inventing financial history", () => {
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

  it("blocks duplicate explicit IDs within the legacy recurring collection", () => {
    const source = fixture();
    source.recurring = [
      { id: "legacy-dup", title: "Reminder A", amount: 10, accountId: "a1", nextDate: "2027-01-05" },
      { id: "legacy-dup", title: "Reminder B", amount: 20, accountId: "a1", nextDate: "2027-01-06" },
    ] as never;
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.collection === "recurring" && x.code === "duplicate-normalized-id")).toBe(true);
  });

  it("uses stable IDs for old recurring rows and Cash review decisions without IDs", () => {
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

  it("validates every transactionIds entry on a recurring occurrence", () => {
    const source = fixture();
    source.recurringOccurrences[0] = { ...source.recurringOccurrences[0], transactionId: undefined, transactionIds: ["t1", "missing-tx"] } as never;
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.collection === "recurringOccurrences" && x.code === "dangling-reference")).toBe(true);
  });

  it("accepts a valid recurring occurrence transactionIds array", () => {
    const source = fixture();
    source.recurringOccurrences[0] = { ...source.recurringOccurrences[0], transactionId: undefined, transactionIds: ["t1"] } as never;
    const result = convertLegacyBackup(source);
    expect(result.issues.filter(x => x.severity === "error")).toEqual([]);
    expect(result.candidate?.recurringOccurrences).toHaveLength(1);
  });

  it("blocks duplicate Cash review keys", () => {
    const source = fixture();
    source.cashLegacyReviews = [
      { key: "transaction:t1", status: "linked", reviewedAt: "2026-12-01T00:00:00.000Z" },
      { key: "transaction:t1", status: "left_unlinked", reviewedAt: "2026-12-02T00:00:00.000Z" },
    ] as never;
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.code === "duplicate-review-key")).toBe(true);
  });

  it("blocks generated Cash review IDs that collide with explicit IDs", () => {
    const source = fixture();
    source.cashLegacyReviews = [
      { key: "transaction:t1", status: "linked", reviewedAt: "2026-12-01T00:00:00.000Z" },
      { id: "legacy-cash-review:transaction:t1", key: "transaction:t2", status: "left_unlinked", reviewedAt: "2026-12-02T00:00:00.000Z" },
    ] as never;
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.code === "generated-id-collision")).toBe(true);
  });

  it("blocks duplicate explicit Cash review IDs", () => {
    const source = fixture();
    source.cashLegacyReviews = [
      { id: "cash-review-1", key: "transaction:t1", status: "linked", reviewedAt: "2026-12-01T00:00:00.000Z" },
      { id: "cash-review-1", key: "transaction:t2", status: "left_unlinked", reviewedAt: "2026-12-02T00:00:00.000Z" },
    ] as never;
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.collection === "cashLegacyReviews" && x.code === "duplicate-id")).toBe(true);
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
    } as never);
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
    } as never);
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.code === "duplicate-linked-interest")).toBe(true);
  });

  it("pairs Lending Pool funding, lending, repayment, interest and adjustments once", () => {
    const source = fixture();
    source.accounts[0].opening = 10000;
    source.lendingPoolFunds = [{
      id: "fund1", amount: 5000, date: "2026-12-02", sourceMode: "Account",
      accountId: "a1", balanceAffecting: true,
    }] as never;
    source.lendingLoans = [{
      id: "pool-loan1", borrower: "Synthetic borrower", principal: 2000, date: "2026-12-03",
      monthlyInterestRate: 3, paymentMode: "Lending Pool", balanceAffecting: true,
      repayments: [{
        id: "pool-repay1", principal: 1000, interest: 100, interestDue: 0,
        date: "2026-12-04", paymentMode: "Lending Pool", balanceAffecting: true,
      }],
    }] as never;
    source.transactions.push({
      id: "pool-interest1", kind: "Income", amount: 100, date: "2026-12-04",
      title: "Pool interest", category: "Lending", lendingLoanId: "pool-loan1",
      lendingRepaymentId: "pool-repay1",
    } as never);
    source.lendingPoolAdjustments = [
      { id: "adj-in", amount: 50, date: "2026-12-05", direction: "increase" },
      { id: "adj-out", amount: 25, date: "2026-12-06", direction: "decrease" },
    ] as never;

    const result = convertLegacyBackup(source);
    expect(result.issues.filter(x => x.collection === "financialProjection")).toEqual([]);
    expect(result.financialProjection?.poolBalanceMinor).toBe(412500);
    expect(result.financialProjection?.poolPostingCount).toBe(6);
    expect(result.financialProjection?.accountPostingCount).toBe(1);
    expect(result.financialProjection?.accountBalances).toEqual([
      { accountId: "a1", name: "Main", calculatedMinor: 498975 },
    ]);
    expect(result.candidate?.lendingLoans).toHaveLength(1);
    expect(result.candidate?.lendingPoolFunds).toHaveLength(1);
    expect(result.candidate?.lendingPoolAdjustments).toHaveLength(2);
  });

  it("honours historical Cash include/exclude decisions around wallet opening", () => {
    const source = fixture();
    source.accounts.push({
      id: "cash1", name: "Cash Wallet", bank: "Cash", type: "Cash",
      opening: 500, openingDate: "2026-12-01", purpose: "Cash",
    });
    source.transactions.push(
      {
        id: "cash-before-include", kind: "Income", amount: 25, date: "2026-11-30",
        title: "Historical cash receipt", category: "Other", accountId: "cash1",
        cashBalanceTreatment: "include",
      } as never,
      {
        id: "cash-before-exclude", kind: "Expense", amount: 10, date: "2026-11-29",
        title: "Historical cash expense", category: "Other", accountId: "cash1",
        cashBalanceTreatment: "exclude",
      } as never,
      {
        id: "later-event", kind: "Income", amount: 1, date: "2026-12-05",
        title: "Later event", category: "Other", accountId: "a1",
      },
    );
    const result = convertLegacyBackup(source);
    expect(result.issues.filter(x => x.collection === "financialProjection")).toEqual([]);
    expect(result.financialProjection?.accountBalances.find(x => x.accountId === "cash1"))
      .toEqual({ accountId: "cash1", name: "Cash Wallet", calculatedMinor: 52500 });
  });


  it("rejects a repayment linked through the wrong parent loan", () => {
    const source = fixture();
    source.lendingLoans = [
      {
        id: "loan-a", borrower: "Synthetic A", principal: 1000, date: "2026-11-01",
        paymentMode: "Lending Pool", balanceAffecting: true,
        repayments: [],
      },
      {
        id: "loan-b", borrower: "Synthetic B", principal: 1000, date: "2026-11-01",
        paymentMode: "Lending Pool", balanceAffecting: true,
        repayments: [{
          id: "rep-b", principal: 0, interest: 20, interestDue: 0, date: "2026-12-01",
          paymentMode: "Lending Pool", balanceAffecting: true,
        }],
      },
    ] as never;
    source.transactions.push({
      id: "wrong-parent-link", kind: "Income", amount: 20, date: "2026-12-01",
      title: "Synthetic linked interest", category: "Lending",
      lendingLoanId: "loan-a", lendingRepaymentId: "rep-b",
    } as never);
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.code === "invalid-lending-link")).toBe(true);
  });

  it("blocks duplicate duplicate-review pairs even when pair order is reversed", () => {
    const source = fixture();
    source.transactions.push({ id: "t2", kind: "Expense", amount: 5, date: "2026-12-02", title: "Other", category: "Other", accountId: "a1" });
    source.duplicateReviews = [
      { id: "dup-a", pairKey: "t1|t2", status: "intentional", reviewedAt: "2026-12-03T00:00:00.000Z" },
      { id: "dup-b", pairKey: "t2|t1", status: "intentional", reviewedAt: "2026-12-04T00:00:00.000Z" },
    ] as never;
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.code === "duplicate-review-pair")).toBe(true);
  });

  it("blocks duplicate-review decisions when either transaction in the pair is missing", () => {
    const source = fixture();
    source.duplicateReviews = [{ id: "dup1", pairKey: "t1|missing-tx", status: "intentional", reviewedAt: "2026-12-01T00:00:00.000Z" }] as never;
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.code === "unresolved-review-pair")).toBe(true);
  });

  it("blocks Data Health review targets that do not resolve to migrated records", () => {
    const source = fixture();
    source.dataHealthReviews = [{
      key: "review-1", status: "expected", group: "Transactions", title: "Historical review",
      detail: "Synthetic fixture", target: { collection: "transactions", recordId: "missing-tx" },
      reviewedAt: "2026-12-01T00:00:00.000Z",
    }] as never;
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    const diagnostic = result.issues.find(x => x.code === "unresolved-review-target");
    expect(diagnostic).toBeDefined();
    expect(diagnostic?.recordId).toBe("review-1");
    expect(diagnostic?.message).toContain('"collection":"transactions","recordId":"missing-tx"');
    expect(diagnostic?.message).not.toContain("Synthetic fixture");
  });

  it("retains valid historical review references when their source records exist", () => {
    const source = fixture();
    source.transactions.push({
      id: "t2", kind: "Expense", amount: 2, date: "2026-12-02", title: "Transport",
      category: "Travel", accountId: "a1",
    });
    source.duplicateReviews = [{ id: "dup1", pairKey: "t1|t2", status: "intentional", reviewedAt: "2026-12-03T00:00:00.000Z" }] as never;
    source.dataHealthReviews = [{
      key: "review-1", status: "expected", group: "Transactions", title: "Historical review",
      detail: "Synthetic fixture", target: { collection: "transactions", recordId: "t2" },
      reviewedAt: "2026-12-03T00:00:00.000Z",
    }] as never;
    const result = convertLegacyBackup(source);
    expect(result.issues.filter(x => x.severity === "error")).toEqual([]);
    expect(result.candidate?.duplicateReviews).toHaveLength(1);
    expect(result.candidate?.dataHealthReviews).toHaveLength(1);
  });


  it("preserves Lending Pool opening balance and reconciliations as observations", () => {
    const source = fixture() as ReturnType<typeof fixture> & Record<string, unknown>;
    source.lendingPoolOpeningBalance = {
      id: "pool-opening-1", amount: 3000, date: "2026-12-01",
      note: "Synthetic opening", createdAt: "2026-12-01T00:00:00.000Z",
    };
    source.lendingPoolReconciliations = [{
      id: "pool-recon-1", date: "2026-12-10", countedBalance: 3100,
      calculatedBalance: 3000, difference: 100, note: "Synthetic observation",
      createdAt: "2026-12-10T00:00:00.000Z",
    }];
    const result = convertLegacyBackup(source);
    expect(result.issues.filter(x => x.severity === "error")).toEqual([]);
    expect(result.candidate?.lendingPoolOpeningBalance).toMatchObject({ id: "pool-opening-1", amount: 3000, date: "2026-12-01" });
    expect(result.candidate?.lendingPoolReconciliations).toHaveLength(1);
    expect(result.candidate?.lendingPoolReconciliations[0]).toMatchObject({ id: "pool-recon-1", countedBalance: 3100, calculatedBalance: 3000, difference: 100 });
    expect(result.financialProjection?.poolBalanceMinor).toBe(300000);
    expect(result.financialProjection?.poolPostingCount).toBe(0);
  });

  it("blocks duplicate Data Health review keys", () => {
    const source = fixture();
    source.dataHealthReviews = [
      { key: "same-review", status: "expected", group: "Transactions", title: "First", detail: "Synthetic", reviewedAt: "2026-12-01T00:00:00.000Z" },
      { key: "same-review", status: "dismissed", group: "Transactions", title: "Second", detail: "Synthetic", reviewedAt: "2026-12-02T00:00:00.000Z" },
    ] as never;
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.collection === "dataHealthReviews" && x.code === "duplicate-review-key")).toBe(true);
  });

  it("blocks conflicting singular and plural recurring occurrence transaction links", () => {
    const source = fixture();
    source.recurringOccurrences[0] = { ...source.recurringOccurrences[0], transactionId: "t1", transactionIds: [] } as never;
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.code === "conflicting-transaction-link-aliases")).toBe(true);
  });

  it("rejects malformed singular recurring occurrence transaction IDs", () => {
    const source = fixture();
    source.recurringOccurrences[0] = { ...source.recurringOccurrences[0], transactionId: 42 } as never;
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.code === "invalid-singular-transaction-link")).toBe(true);
  });

  it("blocks paid commitments that lost their existing transaction link", () => {
    const source = fixture();
    source.paymentCommitments[0] = { ...source.paymentCommitments[0], status: "paid", transactionId: "" } as never;
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.code === "missing-paid-commitment-transaction")).toBe(true);
  });

  it("rejects malformed and dangling optional transaction and liability links", () => {
    const source = fixture();
    source.transactions[0] = { ...source.transactions[0], recurringTemplateId: 77 } as never;
    source.liabilities[0] = { ...source.liabilities[0], recurringTemplateId: "missing-template" } as never;
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.filter(x => x.code === "dangling-reference").length).toBeGreaterThanOrEqual(2);
  });

  it("blocks non-reciprocal liability and recurring-template links", () => {
    const source = fixture();
    source.liabilities[0] = { ...source.liabilities[0], recurringTemplateId: "rt1" } as never;
    source.recurringTemplates[0] = { ...source.recurringTemplates[0], liabilityId: "another-liability" } as never;
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.code === "non-reciprocal-recurring-link")).toBe(true);
  });

  it("blocks a recurring template linked from multiple liabilities", () => {
    const source = fixture();
    source.liabilities.push({ ...source.liabilities[0], id: "l2", recurringTemplateId: "rt1" } as never);
    source.liabilities[0] = { ...source.liabilities[0], recurringTemplateId: "rt1" } as never;
    source.recurringTemplates[0] = { ...source.recurringTemplates[0], liabilityId: "l1" } as never;
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.code === "duplicate-recurring-template-owner")).toBe(true);
  });

  it("does not invent a zero liability rate or zero remaining term when source fields are absent", () => {
    const source = fixture();
    const liability = source.liabilities[0] as Record<string, unknown>;
    delete liability.rate;
    delete liability.remainingMonths;
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.code === "invalid-rate" && x.field === "rate")).toBe(true);
    expect(result.issues.some(x => x.code === "invalid-remaining-months")).toBe(true);
  });

  it("rejects malformed lending rates and fractional interest months outside half-month steps", () => {
    const source = fixture();
    source.lendingLoans = [{
      id: "loan-rate", borrower: "Synthetic", principal: 100, date: "2026-11-01",
      monthlyInterestRate: -1, paymentMode: "Lending Pool",
      repayments: [{ id: "rep-months", principal: 0, interest: 10, interestDue: 0, date: "2026-12-01", interestMonths: 1.25, paymentMode: "Lending Pool" }],
    }] as never;
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.code === "invalid-monthly-interest-rate")).toBe(true);
    expect(result.issues.some(x => x.code === "invalid-interest-months")).toBe(true);
  });

  it("rejects negative non-negative financial amounts across assets, liabilities, investments and plans", () => {
    const source = fixture();
    source.assets[0] = { ...source.assets[0], value: -1 } as never;
    source.liabilities[0] = { ...source.liabilities[0], amount: -1 } as never;
    source.investments[0] = { ...source.investments[0], invested: -1 } as never;
    source.goals[0] = { ...source.goals[0], saved: -1 } as never;
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.filter(x => x.code === "negative-money").length).toBeGreaterThanOrEqual(4);
  });

  it("rejects negative nested repayment and Pool movement amounts", () => {
    const source = fixture();
    source.lendingLoans = [{
      id: "loan-negative", borrower: "Synthetic", principal: 100, date: "2026-11-01",
      paymentMode: "Lending Pool", repayments: [{ id: "rep-negative", principal: -1, interest: -1, interestDue: 0, date: "2026-12-01", paymentMode: "Lending Pool" }],
    }] as never;
    source.lendingPoolFunds = [{
      id: "fund-negative", amount: -1, date: "2026-12-01", sourceMode: "Account", accountId: "a1",
    }] as never;
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.filter(x => x.code === "negative-money").length).toBeGreaterThanOrEqual(3);
  });

  it("rejects negative and duplicate historical liability balance snapshots", () => {
    const source = fixture();
    source.liabilities[0] = {
      ...source.liabilities[0],
      balanceHistory: [
        { id: "same", date: "2026-11-01", amount: 100 },
        { id: "same", date: "2026-12-01", amount: -1 },
      ],
    } as never;
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.code === "duplicate-balance-snapshot-id")).toBe(true);
    expect(result.issues.some(x => x.code === "negative-balance-snapshot")).toBe(true);
  });

  it("recognises the legacy Lending Pool opening balance audit entity alias", () => {
    const source = fixture();
    source.auditLog = [{
      id: "pool-audit-1", timestamp: "2026-12-01T00:00:00.000Z", action: "create",
      entityType: "lending_pool_opening_balance", entityId: "pool-opening-1",
      label: "Lending Pool opening balance", before: null, after: {},
    }] as never;
    const result = convertLegacyBackup(source);
    expect(result.issues.some(x => x.code === "quarantined-audit-event")).toBe(false);
    expect(result.candidate?.auditLog[0]).toMatchObject({ entityType: "lending-pool-opening", entityId: "pool-opening-1" });
  });


  it("preserves Data Health decisions targeting nested lending repayments", () => {
    const source = fixture();
    source.lendingLoans = [{
      id: "loan-review", borrower: "Synthetic", principal: 0, date: "2026-11-01",
      paymentMode: "Cash", balanceAffecting: false,
      repayments: [{ id: "repayment-review", principal: 0, interest: 0, date: "2026-12-01", paymentMode: "Cash", balanceAffecting: false }],
    }] as never;
    source.dataHealthReviews = [{
      key: "review-repayment", status: "expected", group: "lending", title: "Historical repayment review",
      detail: "Synthetic decision", reviewedAt: "2026-12-01T00:00:00.000Z",
      target: { type: "repayment", loanId: "loan-review", repaymentId: "repayment-review" },
    }] as never;
    const result = convertLegacyBackup(source);
    expect(result.issues.some(x => x.collection === "dataHealthReviews" && x.code === "unresolved-review-target")).toBe(false);
    expect(result.candidate?.dataHealthReviews).toHaveLength(1);
    expect(result.candidate?.dataHealthReviews[0].target).toEqual({
      type: "repayment", loanId: "loan-review", repaymentId: "repayment-review",
    });
  });

  it("rejects a repayment review whose repayment belongs to a different loan", () => {
    const source = fixture();
    source.lendingLoans = [{
      id: "loan-review", borrower: "Synthetic", principal: 0, date: "2026-11-01",
      paymentMode: "Cash", balanceAffecting: false,
      repayments: [{ id: "repayment-review", principal: 0, interest: 0, date: "2026-12-01", paymentMode: "Cash", balanceAffecting: false }],
    }] as never;
    source.dataHealthReviews = [{
      key: "review-repayment", status: "expected", group: "lending", title: "Historical repayment review",
      detail: "Synthetic decision", reviewedAt: "2026-12-01T00:00:00.000Z",
      target: { type: "repayment", loanId: "wrong-loan", repaymentId: "repayment-review" },
    }] as never;
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.collection === "dataHealthReviews" && x.code === "unresolved-review-target")).toBe(true);
  });


  it("preserves valid Data Health section navigation targets", () => {
    const source = fixture();
    source.dataHealthReviews = [{
      key: "review-section", status: "expected", group: "Accounts", title: "Historical account review",
      detail: "Previously reviewed section-level finding", reviewedAt: "2026-12-01T00:00:00.000Z",
      target: { type: "section", section: "accounts" },
    }] as never;
    const result = convertLegacyBackup(source);
    expect(result.issues.some(x => x.collection === "dataHealthReviews" && x.code === "unresolved-review-target")).toBe(false);
    expect(result.candidate?.dataHealthReviews).toHaveLength(1);
    expect(result.candidate?.dataHealthReviews[0].target).toEqual({ type: "section", section: "accounts" });
  });

  it("rejects unsupported Data Health section targets", () => {
    const source = fixture();
    source.dataHealthReviews = [{
      key: "review-section", status: "expected", group: "Accounts", title: "Historical account review",
      detail: "Invalid navigation target", reviewedAt: "2026-12-01T00:00:00.000Z",
      target: { type: "section", section: "unknown-section" },
    }] as never;
    const result = convertLegacyBackup(source);
    expect(result.candidate).toBeNull();
    expect(result.issues.some(x => x.collection === "dataHealthReviews" && x.code === "unresolved-review-target")).toBe(true);
  });


  it("preserves a Data Health finding for a loan that no longer exists, without a dangling target", () => {
    const source = fixture();
    source.dataHealthReviews = [{
      key: "legacy-missing-loan", status: "expected", group: "Personal Lending",
      title: "Loan account not found", detail: "Historical missing-loan finding",
      reviewedAt: "2026-12-28T00:00:00.000Z",
      target: { type: "loan", id: "mxq9mvo062zdo" },
    }] as never;
    const result = convertLegacyBackup(source);
    expect(result.issues.filter(x => x.severity === "error")).toEqual([]);
    expect(result.candidate?.dataHealthReviews).toHaveLength(1);
    expect(result.candidate?.dataHealthReviews[0].target).toBeNull();
    expect((result.sourceArchive.dataHealthReviews as Array<Record<string, unknown>>)[0].target)
      .toEqual({ type: "loan", id: "mxq9mvo062zdo" });
  });

});

// All financial projection fixtures above use synthetic source records only.
