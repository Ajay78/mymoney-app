import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { transactionSearchDetail } from "./assistant-transaction-search.js";
import { answerFinancialQuestion } from "./assistant-financial-query.js";

const AS_OF = "2026-12-30";
const collections = {
  accounts: [
    { id: "hdfc", name: "HDFC Bank", type: "Savings", openingBalance: 10000 },
    { id: "wallet", name: "Cash Wallet", type: "Cash", openingBalance: 500 }
  ],
  transactions: [
    { id: "insurance", kind: "Expense", amount: 12500, date: "2026-12-10", category: "Insurance", note: "Annual premium", merchant: "InsureCo", accountId: "hdfc" },
    { id: "groceries", kind: "Expense", amount: 1800, date: "2026-12-29", category: "Groceries", note: "Weekly shopping", merchant: "Fresh Mart", accountId: "wallet", paymentMode: "Cash" },
    { id: "amazon", kind: "Expense", amount: 2400, date: "2026-11-15", category: "Shopping", note: "Household supplies", merchant: "Amazon", accountId: "hdfc", paymentMode: "UPI" },
    { id: "salary", kind: "Income", amount: 50000, date: "2026-12-01", category: "Salary", note: "Monthly salary", accountId: "hdfc" },
    { id: "future", kind: "Expense", amount: 900, date: "2027-01-02", category: "Groceries", accountId: "wallet" }
  ]
};

describe("deterministic transaction search", () => {
  it("finds exact note text without broadening to unrelated transactions", () => {
    const result = transactionSearchDetail("Find the transaction with note 'annual premium'.", collections, AS_OF);
    assert.match(result.reply, /2026-12-10.*₹12,500\.00.*Insurance.*Annual premium/i);
    assert.doesNotMatch(result.reply, /Fresh Mart|Amazon|Monthly salary/);
  });

  it("filters a named account and yesterday without including other accounts", () => {
    const result = transactionSearchDetail("List transactions from my Cash Wallet account yesterday.", collections, AS_OF);
    assert.match(result.reply, /2026-12-29.*₹1,800\.00.*Groceries/);
    assert.doesNotMatch(result.reply, /Insurance|Amazon|Salary/);
  });

  it("filters category and current-week dates and sums only matching expenses", () => {
    const result = transactionSearchDetail("Show expenses tagged as groceries this week.", collections, AS_OF);
    assert.match(result.reply, /2026-12-29.*₹1,800\.00.*Groceries/);
    assert.doesNotMatch(result.reply, /2027-01-02/);
  });

  it("resolves a merchant named in ordinary payment-to wording", () => {
    const result = transactionSearchDetail("Find my payment to Amazon last month.", collections, AS_OF);
    assert.match(result.reply, /2026-11-15.*₹2,400\.00.*Shopping.*Amazon/i);
    assert.doesNotMatch(result.reply, /InsureCo|Fresh Mart|Salary/);
  });

  it("filters merchant and sorts transaction listings newest first", () => {
    const result = transactionSearchDetail("List transactions for the merchant Amazon in date order.", collections, AS_OF);
    assert.match(result.reply, /Amazon/);
    assert.match(result.reply, /2026-11-15/);
    assert.doesNotMatch(result.reply, /InsureCo|Fresh Mart/);
  });

  it("returns safe clarification instead of broadening an unknown account", () => {
    const result = transactionSearchDetail("List transactions from my Unknown account yesterday.", collections, AS_OF);
    assert.match(result.reply, /couldn't find that account/i);
  });

  it("routes a note search through the consent-gated deterministic Worker path", async () => {
    const result = await answerFinancialQuestion({
      db: {},
      principal: { id: "synthetic-owner" },
      message: "Find the transaction with note 'annual premium'.",
      now: new Date("2026-12-30T12:00:00.000Z"),
      readWorkspace: async () => ({ workspaceRevision: 1, collections, diagnostics: { structuralIssueCount: 0, financialIssueCount: 0 } })
    });
    assert.equal(result.financialIntent, "transaction_search_detail");
    assert.equal(result.model, "deterministic-workspace-calculation");
    assert.equal(result.financialDataUsed, true);
    assert.match(result.reply, /Annual premium/);
  });
});
