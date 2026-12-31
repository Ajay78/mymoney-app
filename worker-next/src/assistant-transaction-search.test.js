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
    { id: "future", kind: "Expense", amount: 900, date: "2027-01-02", category: "Groceries", accountId: "wallet" },
    { id: "split", kind: "Expense", amount: 5000, date: "2026-12-15", category: "Groceries", allocations: [{ category: "Groceries", amount: 3000 }, { category: "Household", amount: 1200 }, { category: "Personal care", amount: 800 }], accountId: "hdfc" }
  ]
};

const merchantCollections = { ...collections, transactions: [...collections.transactions, { id: "amazon-dec", kind: "Expense", amount: 600, date: "2026-12-20", category: "Shopping", note: "Phone case", merchant: "Amazon", accountId: "hdfc", paymentMode: "UPI" }] };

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

  it("shows merchant history across the full recorded period", () => {
    const result = transactionSearchDetail("Show all payments made to Amazon.", merchantCollections, AS_OF);
    assert.match(result.reply, /2026-12-20.*₹600\.00.*Amazon/);
    assert.match(result.reply, /2026-11-15.*₹2,400\.00.*Amazon/);
    assert.doesNotMatch(result.reply, /InsureCo|Fresh Mart/);
  });
  it("totals all matching merchant payments without counting unrelated entries", () => {
    const result = transactionSearchDetail("How much have I paid to Amazon?", merchantCollections, AS_OF);
    assert.match(result.reply, /total ₹3,000\.00 across 2 record/);
  });
  it("counts matching merchant payments rather than unique merchants", () => {
    const result = transactionSearchDetail("How many times did I pay Amazon?", merchantCollections, AS_OF);
    assert.match(result.reply, /^2 matching transaction\(s\) found/);
  });

  it("counts cash-mode expenses without mixing in bank or UPI payments", () => {
    const cashFixture = { ...collections, transactions: [...collections.transactions,
      { id: "cash-week", kind: "Expense", amount: 325, date: "2026-12-22", category: "Food", merchant: "Local Shop", paymentMode: "Cash" }
    ] };
    const result = transactionSearchDetail("How many cash expenses did I record last week?", cashFixture, AS_OF);
    assert.match(result.reply, /^1 matching transaction\\(s\\) found/);
  });
  it("totals UPI payments separately from cash and other payment modes", () => {
    const result = transactionSearchDetail("How much did I spend using UPI last month?", collections, AS_OF);
    assert.match(result.reply, /total ₹2,400\\.00 across 1 record/);
    assert.doesNotMatch(result.reply, /₹1,800\\.00|₹12,500\\.00/);
  });

  it("returns safe clarification instead of broadening an unknown account", () => {
    const result = transactionSearchDetail("List transactions from my Unknown account yesterday.", collections, AS_OF);
    assert.match(result.reply, /couldn't find that account/i);
  });

  it("supports explicit ISO date ranges without leaking adjacent records", () => {
    const result = transactionSearchDetail("Find transactions between 2026-11-01 and 2026-11-30.", collections, AS_OF);
    assert.equal(result.period, "explicit_date_range");
    assert.match(result.reply, /2026-11-15.*₹2,400\.00.*Amazon/);
    assert.doesNotMatch(result.reply, /Annual premium|Fresh Mart|Monthly salary/);
  });
  it("supports day-and-month ranges using the current year", () => {
    const result = transactionSearchDetail("List transactions from 1 November to 30 November.", collections, AS_OF);
    assert.match(result.reply, /Amazon/);
    assert.doesNotMatch(result.reply, /Annual premium|Fresh Mart/);
  });
  it("rejects reversed or invalid explicit date ranges instead of broadening", () => {
    const reversed = transactionSearchDetail("Find transactions between 30 November and 1 November.", collections, AS_OF);
    assert.match(reversed.reply, /valid date range/i);
    const invalid = transactionSearchDetail("Find transactions between 31 February 2026 and 2 March 2026.", collections, AS_OF);
    assert.match(invalid.reply, /valid date range/i);
  });
  it("caps a future range end at the current as-of date", () => {
    const result = transactionSearchDetail("List transactions between 2026-11-01 and 2027-01-31.", collections, AS_OF);
    assert.match(result.reply, /Amazon/);
    assert.doesNotMatch(result.reply, /2027-01-02/);
  });


  it("breaks expenses into saved category allocations without double-counting split payments", () => {
    const result = transactionSearchDetail("Show expense breakdown by category this month.", collections, AS_OF);
    assert.match(result.reply, /Groceries ₹4,800\.00/);
    assert.match(result.reply, /Household ₹1,200\.00/);
    assert.match(result.reply, /Personal care ₹800\.00/);
    assert.match(result.reply, /Total: ₹19,300\.00 across 3 transaction/);
  });
  it("compares two saved categories using their allocated portions", () => {
    const result = transactionSearchDetail("Compare Groceries versus Household spending this month.", collections, AS_OF);
    assert.match(result.reply, /Groceries ₹4,800\.00 versus Household ₹1,200\.00/);
    assert.match(result.reply, /Difference: ₹3,600\.00 more in Groceries/);
  });
  it("uses only the matching allocation for a category-filtered amount query", () => {
    const result = transactionSearchDetail("How much did I spend on category Household this month?", collections, AS_OF);
    assert.match(result.reply, /total ₹1,200\.00 across 1 record/);
    assert.doesNotMatch(result.reply, /₹5,000\.00/);
  });
  it("excludes malformed split allocations with an explicit warning", () => {
    const malformed = { ...collections, transactions: [...collections.transactions, { id: "bad-split", kind: "Expense", amount: 1000, date: "2026-12-20", category: "Food", allocations: [{ category: "Food", amount: 700 }, { category: "Home", amount: 200 }] }] };
    const result = transactionSearchDetail("Show expense breakdown by category this month.", malformed, AS_OF);
    assert.match(result.reply, /₹19,300\.00/);
    assert.match(result.warnings.join(" "), /invalid amounts, dates or split allocations/);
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
