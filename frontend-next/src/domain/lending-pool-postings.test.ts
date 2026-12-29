import { describe, expect, it } from "vitest";
import { assertDateOnly } from "./dates";
import { adaptLegacyAccount, adaptLegacyTransaction } from "./records";
import {
  adaptLegacyLendingLoan, adaptLegacyLendingPoolFund, adaptLegacyLendingPoolAdjustment,
  adaptLegacyLendingPoolOpening, deriveLendingPoolProjection, canRemoveLendingPoolMovement,
} from "./lending-pool-postings";

const account = (id: string, type = "Savings", opening = 0, openingDate = "") =>
  adaptLegacyAccount({ id, name: id, bank: type === "Cash" ? "Cash" : "Bank", type, purpose: "", opening, openingDate }).value;
const tx = (id: string, amount: number, date: string, loanId: string, repaymentId: string, accountId?: string) =>
  adaptLegacyTransaction({ id, kind: "Income", amount, date, title: "Interest Received", category: "Interest Received",
    lendingLoanId: loanId, lendingRepaymentId: repaymentId, ...(accountId ? { accountId } : {}) }).value;
const loan = (value: unknown) => adaptLegacyLendingLoan(value);
const fund = (value: unknown) => adaptLegacyLendingPoolFund(value).value;
const adjustment = (value: unknown) => adaptLegacyLendingPoolAdjustment(value).value;
const day = (value: string) => assertDateOnly(value);

describe("FM-01E D3 Lending and Lending Pool pure projection", () => {
  it("projects account principal, repayment principal, linked interest once, and atomic Pool funding", () => {
    const loans = [
      loan({ id: "L1", principal: 1000, date: "2026-12-01", paymentMode: "Account", accountId: "a",
        repayments: [{ id: "R1", principal: 400, interest: 30, date: "2026-12-02", paymentMode: "Account", accountId: "a" }] }),
      loan({ id: "L2", principal: 50, date: "2026-12-03", paymentMode: "Lending Pool",
        repayments: [{ id: "R2", principal: 100, interest: 10, date: "2026-12-04", paymentMode: "Lending Pool" }] }),
    ];
    const result = deriveLendingPoolProjection({
      accounts: [account("a", "Savings", 10000)], transactions: [tx("interest-1", 30, "2026-12-02", "L1", "R1", "a")],
      cashAdjustments: [], loans: loans.map(x => x.value),
      poolFunds: [fund({ id: "F1", amount: 200, date: "2026-12-05", sourceMode: "Account", accountId: "a" }),
        fund({ id: "F2", amount: 50, date: "2026-12-06", sourceMode: "Cash" })],
      poolAdjustments: [adjustment({ id: "A1", amount: 20, date: "2026-12-07", direction: "increase" }),
        adjustment({ id: "A2", amount: 5, date: "2026-12-08", direction: "decrease" })],
      poolOpening: adaptLegacyLendingPoolOpening({ amount: 100, date: "2026-12-01" }).value, asOfDate: day("2026-12-31"),
    });
    expect(result.accountProjection.accounts[0].breakdown.calculatedMinor).toBe(923000);
    expect(result.accountPostings.map(x => x.component)).toEqual(["loan-principal", "repayment-principal", "pool-funding"]);
    expect(result.poolBalanceMinor).toBe(42500);
    expect(result.poolPostings.reduce((s, x) => s + x.amountMinor, 0)).toBe(32500);
    expect(result.issues).toEqual([]);
  });

  it("keeps Pool repayment interest in Pool and never credits an account", () => {
    const poolLoan = loan({ id: "L", principal: 100, date: "2026-12-01", paymentMode: "Lending Pool",
      repayments: [{ id: "R", principal: 20, interest: 5, date: "2026-12-02", paymentMode: "Lending Pool" }] }).value;
    const poolInterest = tx("pool-interest", 5, "2026-12-02", "L", "R");
    const result = deriveLendingPoolProjection({
      accounts: [account("a", "Savings", 1000)], transactions: [poolInterest], cashAdjustments: [],
      loans: [poolLoan], poolFunds: [], poolAdjustments: [], asOfDate: day("2026-12-31"),
    });
    expect(result.accountProjection.accounts[0].breakdown.calculatedMinor).toBe(100000);
    expect(result.poolBalanceMinor).toBe(-7500);
    expect(result.accountPostings).toEqual([]);
    expect(result.poolPostings.map(x => x.component)).toEqual(["principal-lent", "principal-repaid", "interest-received"]);
    expect(result.accountProjection.issues.map(x => x.code)).not.toContain("unlinked-transaction");
    expect(result.issues.map(x => x.code)).toContain("pool-negative-balance");
  });

  it("suppresses duplicate linked interest transactions rather than double counting", () => {
    const l = loan({ id: "L", principal: 100, date: "2026-12-01", paymentMode: "Account", accountId: "a",
      repayments: [{ id: "R", principal: 0, interest: 10, date: "2026-12-02", paymentMode: "Account", accountId: "a" }] }).value;
    const result = deriveLendingPoolProjection({
      accounts: [account("a", "Savings", 1000)],
      transactions: [tx("I1", 10, "2026-12-02", "L", "R", "a"), tx("I2", 10, "2026-12-02", "L", "R", "a")],
      cashAdjustments: [], loans: [l], poolFunds: [], poolAdjustments: [], asOfDate: day("2026-12-31"),
    });
    expect(result.accountProjection.accounts[0].breakdown.calculatedMinor).toBe(90000);
    expect(result.issues.map(x => x.code)).toContain("duplicate-linked-interest");
  });

  it("identifies the exact loan, repayment, transaction and mismatched fields for linked Income", () => {
    const l = loan({ id: "loan-diagnostic", principal: 100, date: "2026-12-01", paymentMode: "Account", accountId: "a",
      repayments: [{ id: "repayment-diagnostic", principal: 0, interest: 12, date: "2026-12-02", paymentMode: "Account", accountId: "a" }] }).value;
    const result = deriveLendingPoolProjection({
      accounts: [account("a", "Savings", 1000)],
      transactions: [tx("income-diagnostic", 15, "2026-12-03", "loan-diagnostic", "repayment-diagnostic", "a")],
      cashAdjustments: [], loans: [l], poolFunds: [], poolAdjustments: [], asOfDate: day("2026-12-31"),
    });
    const issue = result.issues.find(item => item.code === "invalid-linked-interest");
    expect(issue?.sourceRecordId).toBe("income-diagnostic");
    expect(issue?.message).toContain("loan loan-diagnostic");
    expect(issue?.message).toContain("repayment repayment-diagnostic");
    expect(issue?.message).toContain("amount");
    expect(issue?.message).toContain("date");
  });

  it("keeps explicitly link-only legacy Cash repayments out of the account projection even when linked to the Cash Wallet", () => {
    const l = loan({ id: "legacy-cash", principal: 100, date: "2026-08-14", paymentMode: "Cash", accountId: null,
      repayments: [{ id: "legacy-repayment", principal: 100, interest: 5, date: "2026-08-25",
        paymentMode: "Cash", accountId: "cash", balanceAffecting: false }] }).value;
    const result = deriveLendingPoolProjection({
      accounts: [account("cash", "Cash", 1000, "2026-12-10")],
      transactions: [tx("legacy-interest", 5, "2026-08-25", "legacy-cash", "legacy-repayment", "cash")],
      cashAdjustments: [], loans: [l], poolFunds: [], poolAdjustments: [], asOfDate: day("2026-12-31"),
    });
    expect(result.accountProjection.accounts[0].breakdown.calculatedMinor).toBe(100000);
    expect(result.accountPostings).toEqual([]);
    expect(result.issues.map(x => x.code)).not.toContain("invalid-linked-interest");
    expect(result.issues.map(x => x.code)).not.toContain("missing-account");
  });

  it("still reports a missing wallet link for a Cash loan created after the Cash Wallet opened", () => {
    const l = loan({ id: "new-cash-loan", principal: 20000, date: "2026-12-18", paymentMode: "Cash",
      accountId: null, repayments: [] }).value;
    const result = deriveLendingPoolProjection({
      accounts: [account("cash", "Cash", 1000, "2026-12-17")], transactions: [], cashAdjustments: [],
      loans: [l], poolFunds: [], poolAdjustments: [], asOfDate: day("2026-12-31"),
    });
    expect(result.issues.find(x => x.code === "missing-account")?.sourceRecordId).toBe("new-cash-loan");
  });

  it("keeps historical Cash loans without a wallet link out of the current Cash Wallet projection", () => {
    const l = loan({ id: "legacy-cash-loan", principal: 20000, date: "2026-08-14", paymentMode: "Cash",
      accountId: null, repayments: [] }).value;
    const result = deriveLendingPoolProjection({
      accounts: [account("cash", "Cash", 1000, "2026-12-10")], transactions: [], cashAdjustments: [],
      loans: [l], poolFunds: [], poolAdjustments: [], asOfDate: day("2026-12-31"),
    });
    expect(result.accountProjection.accounts[0].breakdown.calculatedMinor).toBe(100000);
    expect(result.accountPostings).toEqual([]);
    expect(result.issues.map(x => x.code)).not.toContain("missing-account");
  });

  it("identifies the exact loan when an Account/Cash-funded loan has no valid account", () => {
    const l = loan({ id: "loan-no-account", principal: 100, date: "2026-12-01", paymentMode: "Account", repayments: [] }).value;
    const result = deriveLendingPoolProjection({
      accounts: [account("a", "Savings", 1000)], transactions: [], cashAdjustments: [], loans: [l],
      poolFunds: [], poolAdjustments: [], asOfDate: day("2026-12-31"),
    });
    expect(result.issues.find(item => item.code === "missing-account")?.message).toContain("Loan loan-no-account");
  });

  it("preserves historical non-balance-affecting loans and Cash link-only repayments", () => {
    const l = loan({ id: "L", principal: 500, date: "2026-12-01", paymentMode: "Account", accountId: "cash", balanceAffecting: false,
      repayments: [{ id: "R", principal: 100, interest: 0, date: "2026-12-05", paymentMode: "Cash", accountId: "cash", cashBalanceTreatment: "exclude" }] }).value;
    const result = deriveLendingPoolProjection({
      accounts: [account("cash", "Cash", 1000, "2026-12-10")], transactions: [], cashAdjustments: [], loans: [l],
      poolFunds: [], poolAdjustments: [], asOfDate: day("2026-12-31"),
    });
    expect(result.accountProjection.accounts[0].breakdown.calculatedMinor).toBe(100000);
    expect(result.accountPostings).toEqual([]);
  });

  it("includes explicitly included historical Cash repayment only after wallet opening", () => {
    const l = loan({ id: "L", principal: 100, date: "2026-11-01", paymentMode: "Account", accountId: "cash",
      repayments: [{ id: "R", principal: 25, interest: 0, date: "2026-12-05", paymentMode: "Cash", accountId: "cash", cashBalanceTreatment: "include" }] }).value;
    const args = { accounts: [account("cash", "Cash", 1000, "2026-12-10")], transactions: [], cashAdjustments: [],
      loans: [l], poolFunds: [], poolAdjustments: [] };
    const before = deriveLendingPoolProjection({ ...args, asOfDate: day("2026-12-09") });
    const after = deriveLendingPoolProjection({ ...args, asOfDate: day("2026-12-10") });
    expect(before.accountProjection.accounts[0].breakdown.calculatedMinor).toBe(0);
    expect(after.accountProjection.accounts[0].breakdown.calculatedMinor).toBe(102500);
  });

  it("excludes legacy opening-fund duplicates when a dedicated Pool opening exists", () => {
    const result = deriveLendingPoolProjection({
      accounts: [], transactions: [], cashAdjustments: [], loans: [],
      poolFunds: [fund({ id: "opening-copy", amount: 300, date: "2026-12-11", sourceMode: "Opening balance" })],
      poolAdjustments: [], poolOpening: adaptLegacyLendingPoolOpening({ amount: 500, date: "2026-12-10" }).value,
      asOfDate: day("2026-12-31"),
    });
    expect(result.poolBalanceMinor).toBe(50000);
    expect(result.poolPostings).toEqual([]);
  });

  it("surfaces malformed source values without guessing amounts or dates", () => {
    const adapted = loan({ id: "bad", principal: "12.345", date: "2026-02-30", paymentMode: "Account", accountId: "a", repayments: [] });
    const result = deriveLendingPoolProjection({
      accounts: [account("a", "Savings", 100)], transactions: [], cashAdjustments: [], loans: [adapted.value],
      poolFunds: [], poolAdjustments: [], asOfDate: day("2026-12-31"), adapterIssues: adapted.issues,
    });
    expect(result.accountProjection.accounts[0].breakdown.calculatedMinor).toBe(10000);
    expect(result.accountPostings).toEqual([]);
    expect(result.issues.map(x => x.code)).toContain("invalid-source");
  });

  it("does not create a one-sided Pool credit when its account source is missing", () => {
    const result = deriveLendingPoolProjection({
      accounts: [account("a", "Savings", 500)], transactions: [], cashAdjustments: [], loans: [],
      poolFunds: [fund({ id: "F", amount: 100, date: "2026-12-01", sourceMode: "Account", accountId: "missing" })],
      poolAdjustments: [], asOfDate: day("2026-12-31"),
    });
    expect(result.accountProjection.accounts[0].breakdown.calculatedMinor).toBe(50000);
    expect(result.accountPostings).toEqual([]);
    expect(result.poolPostings).toEqual([]);
    expect(result.issues.map(x => x.code)).toContain("missing-account");
  });

  it("adds historical Pool movements on top of the dedicated opening balance", () => {
    const l = loan({ id: "L", principal: 100, date: "2026-12-05", paymentMode: "Lending Pool", repayments: [] }).value;
    const result = deriveLendingPoolProjection({
      accounts: [], transactions: [], cashAdjustments: [], loans: [l],
      poolFunds: [fund({ id: "F", amount: 50, date: "2026-12-06", sourceMode: "Cash" })],
      poolAdjustments: [adjustment({ id: "A", amount: 10, date: "2026-12-07", direction: "increase" })],
      poolOpening: adaptLegacyLendingPoolOpening({ amount: 500, date: "2026-12-10" }).value,
      asOfDate: day("2026-12-31"),
    });
    // ₹500 opening + ₹50 fund + ₹10 adjustment − ₹100 principal lent.
    expect(result.poolBalanceMinor).toBe(46000);
    expect(result.poolPostings.map(x => x.component)).toEqual(["principal-lent", "fund", "adjustment-increase"]);
  });

  it("adds a pre-existing Add Fund amount to the dedicated opening balance", () => {
    const result = deriveLendingPoolProjection({
      accounts: [], transactions: [], cashAdjustments: [], loans: [],
      poolFunds: [fund({ id: "F", amount: 20000, date: "2026-12-01", sourceMode: "Cash" })],
      poolAdjustments: [],
      poolOpening: adaptLegacyLendingPoolOpening({ amount: 15000, date: "2026-12-02" }).value,
      asOfDate: day("2026-12-31"),
    });
    expect(result.poolBalanceMinor).toBe(3500000);
    expect(result.poolPostings).toEqual([expect.objectContaining({ sourceRecordId: "F", amountMinor: 2000000 })]);
  });

  it("debits the linked Cash Wallet when Pool funds are added from Cash", () => {
    const result = deriveLendingPoolProjection({
      accounts: [account("wallet", "Cash", 1000, "2026-12-01")],
      transactions: [], cashAdjustments: [], loans: [],
      poolFunds: [fund({ id: "cash-fund", amount: 100, date: "2026-12-10", sourceMode: "Cash", accountId: "wallet" })],
      poolAdjustments: [], asOfDate: day("2026-12-31"),
    });
    expect(result.accountProjection.accounts[0].breakdown.calculatedMinor).toBe(90000);
    expect(result.accountPostings).toEqual([expect.objectContaining({
      accountId: "wallet", sourceRecordType: "pool-fund", component: "pool-funding", amountMinor: -10000,
    })]);
    expect(result.poolBalanceMinor).toBe(10000);
    expect(result.issues).toEqual([]);
  });

  it("guards deletion of pre-opening funding because opening balance is additive", () => {
    // ₹20,000 funding predates the ₹15,000 opening baseline, but both contribute.
    expect(canRemoveLendingPoolMovement(35000, 20000)).toBe(true);
    expect(canRemoveLendingPoolMovement(15000, 20000)).toBe(false);
  });

  it("blocks a Pool movement deletion when the resulting balance is negative or unavailable", () => {
    expect(canRemoveLendingPoolMovement(100, 100)).toBe(true);
    expect(canRemoveLendingPoolMovement(99.99, 100)).toBe(false);
    expect(canRemoveLendingPoolMovement(null, 1)).toBe(false);
  });

  it("keeps legacy unlinked own-cash Pool funds unlinked rather than guessing a Cash Wallet", () => {
    const result = deriveLendingPoolProjection({
      accounts: [account("wallet", "Cash", 1000, "2026-12-01")],
      transactions: [], cashAdjustments: [], loans: [],
      poolFunds: [fund({ id: "legacy-cash-fund", amount: 100, date: "2026-12-10", sourceMode: "Cash" })],
      poolAdjustments: [], asOfDate: day("2026-12-31"),
    });
    expect(result.accountProjection.accounts[0].breakdown.calculatedMinor).toBe(100000);
    expect(result.accountPostings).toEqual([]);
    expect(result.poolBalanceMinor).toBe(10000);
  });

  it("keeps historical loan principal in borrower records without posting to an account or the Lending Pool", () => {
    const historicalAccountLoan = loan({ id: "historical-account", principal: 25000, date: "2025-04-10",
      paymentMode: "Account", accountId: "bank", balanceAffecting: false, repayments: [] }).value;
    const historicalPoolLoan = loan({ id: "historical-pool", principal: 15000, date: "2025-05-12",
      paymentMode: "Lending Pool", balanceAffecting: false, repayments: [] }).value;
    const result = deriveLendingPoolProjection({
      accounts: [account("bank", "Savings", 50000)], transactions: [], cashAdjustments: [],
      loans: [historicalAccountLoan, historicalPoolLoan], poolFunds: [], poolAdjustments: [],
      poolOpening: adaptLegacyLendingPoolOpening({ amount: 10000, date: "2025-01-01" }).value,
      asOfDate: day("2026-12-31"),
    });
    expect(result.accountProjection.accounts[0].breakdown.calculatedMinor).toBe(5000000);
    expect(result.accountPostings).toEqual([]);
    expect(result.poolBalanceMinor).toBe(1000000);
    expect(result.poolPostings).toEqual([]);
    expect(result.issues).toEqual([]);
    expect(historicalAccountLoan.principalMinor).toBe(2500000);
    expect(historicalPoolLoan.principalMinor).toBe(1500000);
  });

  it("excludes repayments under a historical Pool loan even when the repayment flag is absent", () => {
    const historicalPoolLoan = loan({ id: "historical-pool-loan", principal: 15000, date: "2025-05-12",
      paymentMode: "Lending Pool", balanceAffecting: false,
      repayments: [{ id: "historical-pool-repayment", principal: 10000, interest: 600,
        date: "2025-08-12", paymentMode: "Lending Pool" }] }).value;
    const result = deriveLendingPoolProjection({
      accounts: [], transactions: [], cashAdjustments: [], loans: [historicalPoolLoan],
      poolFunds: [], poolAdjustments: [],
      poolOpening: adaptLegacyLendingPoolOpening({ amount: 20000, date: "2025-01-01" }).value,
      asOfDate: day("2026-12-31"),
    });
    expect(result.poolBalanceMinor).toBe(2000000);
    expect(result.poolPostings).toEqual([]);
    expect(result.issues).toEqual([]);
    expect(historicalPoolLoan.repayments[0].principalMinor).toBe(1000000);
  });

});
