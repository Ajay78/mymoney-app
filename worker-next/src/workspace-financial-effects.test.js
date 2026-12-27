import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateFinancialEffects } from "./workspace-financial-effects.js";

const base = () => ({
  accounts: [
    { id: "bank", type: "Savings" },
    { id: "cash", type: "Cash" },
    { id: "broker", type: "Investment" }
  ],
  transactions: [],
  cashAdjustments: [],
  lendingLoans: [],
  lendingPoolFunds: [],
  lendingPoolAdjustments: [],
  investmentHoldings: [{ id: "holding" }],
  investmentContributions: [],
  recurringOccurrences: [],
  paymentCommitments: [],
  reconciliations: [],
  lendingPoolReconciliations: []
});
const issueCodes = data => validateFinancialEffects(data).map(issue => issue.code);

describe("workspace financial one-economic-effect validation", () => {
  it("accepts ordinary transfers as one paired movement between distinct accounts", () => {
    const d = base();
    d.transactions.push({ id: "move", kind: "Transfer", amount: 125, date: "2026-12-01", accountId: "bank", toAccountId: "cash" });
    assert.deepEqual(validateFinancialEffects(d), []);
  });

  it("rejects one-sided, self-directed and non-positive transfers", () => {
    const d = base();
    d.transactions.push(
      { id: "one-sided", kind: "Transfer", amount: 10, accountId: "bank" },
      { id: "self", kind: "Transfer", amount: 10, accountId: "bank", toAccountId: "bank" },
      { id: "zero", kind: "Transfer", amount: 0, accountId: "bank", toAccountId: "cash" }
    );
    const codes = issueCodes(d);
    assert.equal(codes.filter(code => code === "invalid_transfer_pair").length, 2);
    assert.ok(codes.includes("invalid_transfer_amount"));
  });

  it("accepts a bank-funded loan without creating a duplicate transaction", () => {
    const d = base();
    d.lendingLoans.push({ id: "loan", principal: 10000, date: "2026-11-01", paymentMode: "Account", accountId: "bank", balanceAffecting: true, repayments: [] });
    assert.deepEqual(validateFinancialEffects(d), []);
  });

  it("requires account and Cash loan sources to match the selected payment mode", () => {
    const d = base();
    d.lendingLoans.push(
      { id: "bad-cash", principal: 100, date: "2026-11-01", paymentMode: "Cash", accountId: "bank", repayments: [] },
      { id: "bad-account", principal: 100, date: "2026-11-01", paymentMode: "Account", accountId: "cash", repayments: [] }
    );
    const codes = issueCodes(d);
    assert.ok(codes.includes("loan_cash_account_mismatch"));
    assert.ok(codes.includes("loan_account_mode_mismatch"));
  });

  it("accepts account repayment principal plus exactly one matching interest Income", () => {
    const d = base();
    d.lendingLoans.push({ id: "loan", principal: 1000, date: "2026-11-01", paymentMode: "Account", accountId: "bank", repayments: [
      { id: "repay", principal: 300, interest: 30, date: "2026-12-01", paymentMode: "Account", accountId: "bank", balanceAffecting: true }
    ] });
    d.transactions.push({ id: "interest", kind: "Income", amount: 30, date: "2026-12-01", accountId: "bank", lendingLoanId: "loan", lendingRepaymentId: "repay", systemManaged: true, linkedRecordType: "lending" });
    assert.deepEqual(validateFinancialEffects(d), []);
  });

  it("rejects missing, duplicated and mismatched linked interest transactions", () => {
    const d = base();
    d.lendingLoans.push({ id: "loan", principal: 1000, date: "2026-11-01", paymentMode: "Account", accountId: "bank", repayments: [
      { id: "repay", principal: 300, interest: 30, date: "2026-12-01", paymentMode: "Account", accountId: "bank" }
    ] });
    assert.ok(issueCodes(d).includes("missing_lending_interest_transaction"));
    d.transactions.push(
      { id: "interest-a", kind: "Income", amount: 30, date: "2026-12-01", accountId: "bank", lendingLoanId: "loan", lendingRepaymentId: "repay" },
      { id: "interest-b", kind: "Income", amount: 30, date: "2026-12-01", accountId: "bank", lendingLoanId: "loan", lendingRepaymentId: "repay" }
    );
    assert.ok(issueCodes(d).includes("duplicate_lending_interest_transaction"));
  });

  it("keeps Lending Pool interest inside the Pool instead of also posting it to an account", () => {
    const d = base();
    d.lendingLoans.push({ id: "loan", principal: 1000, date: "2026-11-01", paymentMode: "Lending Pool", accountId: null, repayments: [
      { id: "repay", principal: 100, interest: 10, date: "2026-12-01", paymentMode: "Lending Pool", accountId: null }
    ] });
    d.transactions.push({ id: "bad-interest", kind: "Income", amount: 10, date: "2026-12-01", accountId: "bank", lendingLoanId: "loan", lendingRepaymentId: "repay" });
    assert.ok(issueCodes(d).includes("pool_interest_double_posting"));
  });

  it("rejects a Lending Pool loan or repayment that also names a bank/Cash account", () => {
    const d = base();
    d.lendingLoans.push({ id: "loan", principal: 1000, date: "2026-11-01", paymentMode: "Lending Pool", accountId: "bank", repayments: [
      { id: "repay", principal: 100, interest: 10, date: "2026-12-01", paymentMode: "Lending Pool", accountId: "bank" }
    ] });
    const codes = issueCodes(d);
    assert.ok(codes.includes("pool_loan_account_overlap"));
    assert.ok(codes.includes("pool_repayment_account_overlap"));
  });

  it("accepts a Pool repayment and linked interest record without an account posting", () => {
    const d = base();
    d.lendingPoolFunds.push({ id: "fund", amount: 1000, date: "2026-10-01", sourceMode: "Cash", accountId: null });
    d.lendingLoans.push({ id: "loan", principal: 1000, date: "2026-11-01", paymentMode: "Lending Pool", accountId: null, repayments: [
      { id: "repay", principal: 100, interest: 10, date: "2026-12-01", paymentMode: "Lending Pool", accountId: null }
    ] });
    d.transactions.push({ id: "interest", kind: "Income", amount: 10, date: "2026-12-01", accountId: null, lendingLoanId: "loan", lendingRepaymentId: "repay" });
    assert.deepEqual(validateFinancialEffects(d), []);
  });

  it("accepts a Pool funding source as one paired bank-to-Pool movement", () => {
    const d = base();
    d.lendingPoolFunds.push({ id: "fund", amount: 5000, date: "2026-11-01", sourceMode: "Account", accountId: "bank", balanceAffecting: true });
    assert.deepEqual(validateFinancialEffects(d), []);
  });

  it("rejects a Pool funding account that does not match its source mode", () => {
    const d = base();
    d.lendingPoolFunds.push({ id: "fund", amount: 5000, date: "2026-11-01", sourceMode: "Account", accountId: "cash" });
    assert.ok(issueCodes(d).includes("invalid_pool_account_source"));
  });

  it("accepts a contribution paired with one Investment transaction without creating another cash posting", () => {
    const d = base();
    d.transactions.push({ id: "sip", kind: "Investment", amount: 5000, date: "2026-12-01", accountId: "broker" });
    d.investmentContributions.push({ id: "contribution", holdingId: "holding", transactionId: "sip", amountPaise: 500000, date: "2026-12-01" });
    assert.deepEqual(validateFinancialEffects(d), []);
  });

  it("rejects a contribution whose transaction amount, date or kind differs", () => {
    const d = base();
    d.transactions.push({ id: "wrong", kind: "Expense", amount: 5000, date: "2026-12-02", accountId: "bank" });
    d.investmentContributions.push({ id: "contribution", holdingId: "holding", transactionId: "wrong", amountPaise: 500000, date: "2026-12-01" });
    assert.ok(issueCodes(d).includes("investment_contribution_mismatch"));
  });

  it("blocks a negative Lending Pool balance after all source events", () => {
    const d = base();
    d.lendingLoans.push({ id: "loan", principal: 1000, date: "2026-11-01", paymentMode: "Lending Pool", repayments: [] });
    assert.ok(issueCodes(d).includes("negative_lending_pool_balance"));
  });

  it("does not treat reconciliations, recurring occurrences or commitments as cash postings", () => {
    const d = base();
    d.reconciliations.push({ id: "recon", accountId: "bank", difference: -250 });
    d.recurringOccurrences.push({ id: "occurrence", templateId: "template", transactionIds: [] });
    d.paymentCommitments.push({ id: "commitment", amount: 500, status: "pending", accountId: "bank" });
    assert.deepEqual(validateFinancialEffects(d), []);
  });

  it("rejects impossible calendar dates", () => {\n    const d = base();\n    d.transactions.push({ id: "bad-date", kind: "Expense", amount: 10, date: "2026-02-30", accountId: "bank" });\n    assert.ok(issueCodes(d).includes("invalid_transaction_date"));\n  });\n\n  it("rejects malformed money precision instead of rounding", () => {
    const d = base();
    d.transactions.push({ id: "fraction", kind: "Expense", amount: 10.001, date: "2026-12-01", accountId: "bank" });
    assert.ok(issueCodes(d).includes("invalid_transaction_amount"));
  });
});
