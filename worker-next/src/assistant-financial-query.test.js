import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { answerFinancialQuestion } from "./assistant-financial-query.js";

const snapshot = {
  workspaceRevision: 4,
  collections: {
    accounts: [
      { id: "bank-1", name: "Main Bank", type: "Savings", openingBalance: 10000 },
      { id: "cash-1", name: "Cash Wallet", type: "Cash", openingBalance: 500 }
    ],
    transactions: [
      { id: "expense-1", kind: "Expense", amount: 100, date: "2026-12-10", category: "Food", accountId: "bank-1" },
      { id: "income-1", kind: "Income", amount: 1000, date: "2026-12-11", category: "Salary", accountId: "bank-1" },
      { id: "transfer-1", kind: "Transfer", amount: 50, date: "2026-12-12", accountId: "bank-1", toAccountId: "cash-1" },
      { id: "investment-tx", kind: "Investment", amount: 200, date: "2026-12-13", accountId: "bank-1" }
    ],
    cashAdjustments: [],
    budgets: [{ id: "budget-1", month: "2026-12", category: "Food", amount: 200 }],
    goals: [{ id: "goal-1", name: "Emergency", target: 2000, saved: 500 }],
    goalEntries: [{ id: "goal-entry-1", goalId: "goal-1", kind: "contribution", amount: 100, date: "2026-12-20" }],
    recurringTemplates: [{ id: "rec-1", name: "Internet", kind: "Expense", amount: 100, nextDue: "2026-12-30", active: true }],
    recurringOccurrences: [],
    paymentCommitments: [{ id: "payment-1", name: "Insurance", amount: 500, paidAmount: 0, dueDate: "2026-12-31", status: "pending" }],
    lendingLoans: [{ id: "loan-1", date: "2026-11-30", principal: 5000, monthlyInterestRate: 1, repayments: [{ id: "repay-1", date: "2026-12-15", principal: 1000, interestDue: 50, interest: 20, interestWrittenOff: 0 }] }],
    liabilities: [{ id: "liability-1", name: "Home loan", outstandingPaise: 200000, emiPaise: 10000 }],
    investmentHoldings: [{ id: "holding-1", name: "Fund", openingInvestedPaise: 100000, openingValuePaise: 120000, openingValuationDate: "2026-12-01" }],
    investmentValuations: [],
    investmentContributions: [],
    investmentBasisAdjustments: [],
    manualAssets: [{ id: "asset-1", name: "Gold", valuePaise: 30000 }]
  },
  diagnostics: { structuralIssueCount: 0, financialIssueCount: 0 }
};
const readWorkspace = async () => snapshot;
const options = { db: {}, principal: { id: "owner-1" }, now: new Date("2026-12-30T12:00:00.000Z"), readWorkspace };

describe("read-only financial question engine", () => {
  it("answers monthly spending with category breakdown", async () => {
    const result = await answerFinancialQuestion({ ...options, message: "How much did I spend this month?" });
    assert.equal(result.financialIntent, "spending");
    assert.match(result.reply, /₹100\.00/);
    assert.match(result.reply, /Food ₹100\.00/);
  });
  it("answers income and net cash flow without counting transfers", async () => {
    const result = await answerFinancialQuestion({ ...options, message: "Show my income and cash flow this month" });
    assert.equal(result.financialIntent, "income");
    assert.match(result.reply, /₹1,000\.00/);
    assert.match(result.reply, /₹900\.00/);
  });
  it("answers account balances using account movements and excludes transfers from total cash", async () => {
    const result = await answerFinancialQuestion({ ...options, message: "Show account balances" });
    assert.equal(result.financialIntent, "accounts");
    assert.match(result.reply, /₹11,200.00 total/);
    assert.match(result.reply, /Main Bank/);
  });
  it("answers budget planned versus actual", async () => {
    const result = await answerFinancialQuestion({ ...options, message: "How is my budget doing?" });
    assert.equal(result.financialIntent, "budgets");
    assert.match(result.reply, /planned budgets total ₹200\.00/);
    assert.match(result.reply, /₹100\.00 remains/);
  });
  it("answers savings goal progress", async () => {
    const result = await answerFinancialQuestion({ ...options, message: "Show savings goal progress" });
    assert.equal(result.financialIntent, "goals");
    assert.match(result.reply, /₹600\.00/);
    assert.match(result.reply, /₹2,000\.00/);
  });
  it("answers upcoming one-time and recurring commitments", async () => {
    const result = await answerFinancialQuestion({ ...options, message: "What payments are coming up?" });
    assert.equal(result.financialIntent, "payments");
    assert.match(result.reply, /₹600\.00/);
    assert.match(result.reply, /Internet/);
  });
  it("answers lending principal and recorded interest position", async () => {
    const result = await answerFinancialQuestion({ ...options, message: "How much money have I lent?" });
    assert.equal(result.financialIntent, "lending");
    assert.match(result.reply, /₹4,000\.00/);
    assert.match(result.reply, /unpaid interest of ₹30\.00/);
  });
  it("answers liabilities and monthly EMI", async () => {
    const result = await answerFinancialQuestion({ ...options, message: "What are my liabilities?" });
    assert.equal(result.financialIntent, "liabilities");
    assert.match(result.reply, /₹2,000\.00 outstanding/);
    assert.match(result.reply, /₹100\.00/);
  });
  it("answers investment value using stored valuations only", async () => {
    const result = await answerFinancialQuestion({ ...options, message: "What is my investment portfolio value?" });
    assert.equal(result.financialIntent, "investments");
    assert.match(result.reply, /₹1,200\.00/);
    assert.match(result.reply, /not live market prices/);
  });
  it("answers net worth without double counting Lending Pool cash", async () => {
    const result = await answerFinancialQuestion({ ...options, message: "What is my net worth?" });
    assert.equal(result.financialIntent, "net_worth");
    assert.match(result.reply, /estimated net worth of ₹14,700.00/);
  });
  it("returns a combined overview across financial modules", async () => {
    const result = await answerFinancialQuestion({ ...options, message: "Give me my complete financial summary" });
    assert.equal(result.financialIntent, "overview");
    assert.match(result.reply, /estimated net worth of ₹14,700\.00/);
    assert.match(result.reply, /Budgets: ₹200\.00 planned/);
    assert.match(result.reply, /Upcoming known commitments: ₹600\.00/);
  });
  it("returns null for an unsupported question rather than guessing an intent", async () => {
    const result = await answerFinancialQuestion({ ...options, message: "Tell me a joke" });
    assert.equal(result, null);
  });
  it("does not expose raw records in the result", async () => {
    const result = await answerFinancialQuestion({ ...options, message: "What is my net worth?" });
    assert.equal(Object.hasOwn(result, "collections"), false);
    assert.equal(Object.hasOwn(result, "snapshot"), false);
  });
});
