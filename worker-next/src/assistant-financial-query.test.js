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
    goals: [{ id: "goal-1", name: "Emergency", target: 2000, saved: 500, ledgerStartDate: "2026-12-01" }],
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
  it("supports previous-month transaction reporting", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.transactions.push({
      id: "previous-month-expense", kind: "Expense", amount: 250, date: "2026-11-30", category: "Travel", accountId: "bank-1"
    });
    const result = await answerFinancialQuestion({
      ...options, message: "How much did I spend last month?", readWorkspace: async () => financialSnapshot
    });
    assert.equal(result.financialIntent, "spending");
    assert.match(result.reply, /2026-11 total ₹250\.00/);
  });
  it("answers income and net cash flow without counting transfers", async () => {
    const result = await answerFinancialQuestion({ ...options, message: "Show my income and cash flow this month" });
    assert.equal(result.financialIntent, "income");
    assert.match(result.reply, /₹1,000\.00/);
    assert.match(result.reply, /₹900\.00/);
  });
  it("matches a short named account code in natural wording without broadening to all accounts", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.accounts = [
      { id: "au", name: "AU", type: "Savings", openingBalance: 3000 },
      { id: "other", name: "Other Bank", type: "Savings", openingBalance: 9000 }
    ];
    financialSnapshot.collections.transactions = [];
    const result = await answerFinancialQuestion({
      ...options, message: "What is the balance of Account AU?", readWorkspace: async () => financialSnapshot
    });
    assert.equal(result.financialIntent, "account_balance_detail");
    assert.match(result.reply, /balance for AU.*₹3,000\.00/);
    assert.doesNotMatch(result.reply, /Other Bank|₹12,000/);
  });

  it("answers account balances using account movements and excludes transfers from total cash", async () => {
    const result = await answerFinancialQuestion({ ...options, message: "Show account balances" });
    assert.equal(result.financialIntent, "accounts");
    assert.match(result.reply, /total ₹11,200\.00/);
    assert.match(result.reply, /Main Bank/);
  });
  it("matches Cash Wallet opening-date, Lending and Lending Pool account postings", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.accounts = [
      { id: "bank", name: "Bank", type: "Savings", openingBalance: 10000 },
      { id: "cash", name: "Cash Wallet", type: "Cash", openingBalance: 500, openingDate: "2026-12-01" }
    ];
    financialSnapshot.collections.transactions = [
      { id: "old-transfer", kind: "Transfer", amount: 100, date: "2026-11-25", accountId: "bank", toAccountId: "cash" },
      { id: "old-cash-expense", kind: "Expense", amount: 20, date: "2026-11-20", accountId: "cash" },
      { id: "included-cash-expense", kind: "Expense", amount: 30, date: "2026-11-20", accountId: "cash", cashBalanceTreatment: "include" },
      { id: "bank-expense", kind: "Expense", amount: 100, date: "2026-12-10", accountId: "bank" }
    ];
    financialSnapshot.collections.lendingLoans = [{
      id: "account-loan", date: "2026-12-12", principal: 200, paymentMode: "Account", accountId: "bank",
      repayments: [{ id: "principal-return", date: "2026-12-20", principal: 50, interest: 0, paymentMode: "Account", accountId: "bank" }]
    }];
    financialSnapshot.collections.lendingPoolFunds = [{
      id: "pool-fund", date: "2026-12-15", amount: 100, sourceMode: "Account", accountId: "bank"
    }];
    const result = await answerFinancialQuestion({
      ...options, message: "Show account balances", readWorkspace: async () => financialSnapshot
    });
    assert.match(result.reply, /total ₹10,120\.00/);
    assert.match(result.reply, /Bank: ₹9,650\.00/);
    assert.match(result.reply, /Cash Wallet: ₹470\.00/);
  });

  it("posts linked lending interest income exactly once to the receiving account", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.accounts = [
      { id: "bank", name: "Bank", type: "Savings", openingBalance: 1000 }
    ];
    financialSnapshot.collections.transactions = [{
      id: "interest-income", kind: "Income", amount: 20, date: "2026-12-20", category: "Lending Interest",
      accountId: "bank", lendingLoanId: "loan", lendingRepaymentId: "repayment"
    }];
    financialSnapshot.collections.lendingLoans = [{
      id: "loan", date: "2026-12-01", principal: 100, paymentMode: "Account", accountId: "bank",
      repayments: [{ id: "repayment", date: "2026-12-20", principal: 0, interest: 20, interestDue: 20, paymentMode: "Account", accountId: "bank" }]
    }];
    const result = await answerFinancialQuestion({
      ...options, message: "Show account balances", readWorkspace: async () => financialSnapshot
    });
    assert.match(result.reply, /total ₹920\.00/);
    assert.match(result.reply, /Bank: ₹920\.00/);
  });
  it("estimates lending interest using the recorded monthly rate and full-month rule", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.lendingLoans = [{
      id: "interest-loan", date: "2026-11-01", principal: 5000, monthlyInterestRate: 1, repayments: []
    }];
    const result = await answerFinancialQuestion({
      ...options, message: "How much money have I lent?", readWorkspace: async () => financialSnapshot
    });
    assert.match(result.reply, /principal still owed to you is ₹5,000\.00/);
    assert.match(result.reply, /estimated current accrual of ₹100\.00/);
    assert.match(result.reply, /estimated unpaid interest of ₹100\.00/);
  });
  it("answers budget planned versus actual", async () => {
    const result = await answerFinancialQuestion({ ...options, message: "How is my budget doing?" });
    assert.equal(result.financialIntent, "budgets");
    assert.match(result.reply, /planned budgets total ₹200\.00/);
    assert.match(result.reply, /₹100\.00 remains/);
  });
  it("uses split expense allocations for category budget actuals without double-counting totals", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.transactions[0].allocations = [
      { category: "Food", amount: 60 },
      { category: "Travel", amount: 40 }
    ];
    financialSnapshot.collections.budgets = [{ id: "travel-budget", month: "2026-12", category: "Travel", amount: 50 }];
    const result = await answerFinancialQuestion({
      ...options, message: "How is my budget doing?", readWorkspace: async () => financialSnapshot
    });
    assert.match(result.reply, /planned budgets total ₹50\.00/);
    assert.match(result.reply, /matching-category recorded expenses total ₹40\.00/);
    assert.match(result.reply, /₹10\.00 remains/);
  });
  it("answers savings goal progress", async () => {
    const result = await answerFinancialQuestion({ ...options, message: "Show savings goal progress" });
    assert.equal(result.financialIntent, "goals");
    assert.match(result.reply, /₹600\.00/);
    assert.match(result.reply, /₹2,000\.00/);
  });
  it("counts only payments due in the requested calendar month", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.paymentCommitments.push({
      id: "january-card", name: "Kotak UPI Card", amount: 7813, paidAmount: 0, dueDate: "2027-01-02", status: "pending"
    });
    const result = await answerFinancialQuestion({
      ...options, message: "How many payments are due this month?", readWorkspace: async () => financialSnapshot
    });
    assert.equal(result.financialIntent, "payments");
    assert.match(result.reply, /2 known payment\(s\) are due between 2026-12-30 and 2026-12-31/);
    assert.doesNotMatch(result.reply, /Kotak UPI Card|2027-01-02/);
  });

  it("filters payment commitments to a named calendar month", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.paymentCommitments.push({
      id: "january-card", name: "January Card", amount: 7813, paidAmount: 0, dueDate: "2027-01-02", status: "pending"
    });
    const result = await answerFinancialQuestion({
      ...options, message: "How many payments are due in December 2026?", readWorkspace: async () => financialSnapshot
    });
    assert.match(result.reply, /between 2026-12-30 and 2026-12-31/);
    assert.doesNotMatch(result.reply, /January Card|2027-01-02/);
  });

  it("answers upcoming one-time and recurring commitments", async () => {
    const result = await answerFinancialQuestion({ ...options, message: "What payments are coming up?" });
    assert.equal(result.financialIntent, "payments");
    assert.match(result.reply, /₹600\.00/);
    assert.match(result.reply, /Internet/);
  });
  it("lists exactly the requested next two upcoming payments in due-date order", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.paymentCommitments.push({
      id: "payment-sooner", name: "Mobile Bill", amount: 250, paidAmount: 0, dueDate: "2026-12-30", status: "pending"
    });
    const result = await answerFinancialQuestion({
      ...options, message: "Upcoming 2 payments", readWorkspace: async () => financialSnapshot
    });
    assert.equal(result.financialIntent, "upcoming_payment_list");
    assert.match(result.reply, /Internet.*2026-12-30.*₹100\.00.*Mobile Bill.*2026-12-30.*₹250\.00/);
    assert.doesNotMatch(result.reply, /total|₹600\.00|Insurance/);
  });
  it("estimates aggregate bank and Cash Wallet balance through next calendar month", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.transactions.push(
      { id: "jan-income", kind: "Income", amount: 1000, date: "2027-01-01", accountId: "bank-1" },
      { id: "jan-expense", kind: "Expense", amount: 200, date: "2027-01-15", accountId: "bank-1" }
    );
    const result = await answerFinancialQuestion({
      ...options, message: "What is my projected account balance next month?", readWorkspace: async () => financialSnapshot
    });
    assert.equal(result.financialIntent, "projected_balance");
    assert.match(result.reply, /estimated combined bank and Cash Wallet balance by 2027-01-31/);
    assert.match(result.reply, /not an account-specific or live bank balance/);
  });

  it("forecasts the next 30 days from future transactions and recurring schedules", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.paymentCommitments = [];
    financialSnapshot.collections.recurringTemplates.push(
      { id: "future-income", name: "Salary", kind: "Income", amount: 1000, nextDue: "2027-01-01", frequency: "monthly", active: true },
      { id: "future-expense", name: "Rent", kind: "Expense", amount: 200, nextDue: "2027-01-15", frequency: "monthly", active: true }
    );
    const result = await answerFinancialQuestion({
      ...options, message: "Forecast my cash flow for the next 30 days", readWorkspace: async () => financialSnapshot
    });
    assert.equal(result.financialIntent, "forecast");
    assert.match(result.reply, /expected income of ₹1,000\.00/);
    assert.match(result.reply, /expected outflows of ₹200\.00/);
    assert.match(result.reply, /estimated net cash flow of ₹800\.00/);
  });
  it("resolves Quant Small Cap uniquely despite other small-cap holdings", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.investmentHoldings = [
      { id: "quant", name: "Quant Small Cap Fund - Direct Plan - Growth Option", openingInvestedPaise: 100000, openingValuePaise: 120000, openingValuationDate: "2026-12-01" },
      { id: "invesco", name: "Invesco India Small Cap Fund - Direct Plan - Growth", openingInvestedPaise: 50000, openingValuePaise: 60000, openingValuationDate: "2026-12-01" },
      { id: "bandhan", name: "BANDHAN Small Cap Fund - Direct Plan - Growth", openingInvestedPaise: 40000, openingValuePaise: 45000, openingValuationDate: "2026-12-01" },
      { id: "mirae", name: "Mirae Asset Midcap Fund - Direct Plan - Growth", openingInvestedPaise: 30000, openingValuePaise: 35000, openingValuationDate: "2026-12-01" }
    ];
    for (const message of [
      "How much have I invested in Quant small cap?",
      "Current value of Quant small cap",
      "Total value of investment Quant small cap fund",
      "Quant small cap total value",
      "Quant small cap"
    ]) {
      const result = await answerFinancialQuestion({ ...options, message, readWorkspace: async () => financialSnapshot });
      assert.equal(result.financialIntent, "investment_holding_detail", message);
      assert.match(result.reply, /Quant Small Cap Fund - Direct Plan - Growth Option.*current recorded value as of 2026-12-30: ₹1,200\.00/, message);
      assert.doesNotMatch(result.reply, /Invesco|BANDHAN|Mirae/, message);
    }
  });

  it("asks for clarification when a fund name is genuinely non-unique", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.investmentHoldings = [
      { id: "invesco", name: "Invesco India Small Cap Fund", openingInvestedPaise: 100000, openingValuePaise: 120000, openingValuationDate: "2026-12-01" },
      { id: "bandhan", name: "BANDHAN Small Cap Fund", openingInvestedPaise: 50000, openingValuePaise: 60000, openingValuationDate: "2026-12-01" }
    ];
    const result = await answerFinancialQuestion({ ...options, message: "Current value of small cap funds", readWorkspace: async () => financialSnapshot });
    assert.equal(result.financialIntent, "investment_holding_detail");
    assert.match(result.reply, /more than one investment holding/i);
    assert.doesNotMatch(result.reply, /₹1,200\.00|₹600\.00/);
  });

  it("answers lending principal and recorded interest position", async () => {
    const result = await answerFinancialQuestion({ ...options, message: "How much money have I lent?" });
    assert.equal(result.financialIntent, "lending");
    assert.match(result.reply, /₹4,000\.00/);
    assert.match(result.reply, /unpaid interest of ₹30\.00/);
  });
  it("returns a concise named-borrower total-lent and repayments-received summary", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.lendingLoans = [
      { id: "atul-1", borrowerName: "Atul Raut", date: "2026-10-01", principal: 5000, monthlyInterestRate: 2, repayments: [
        { id: "atul-repay-1", date: "2026-11-01", principal: 1000, interest: 100, interestDue: 300, interestWrittenOff: 50 },
        { id: "atul-future", date: "2027-01-01", principal: 500, interest: 75 }
      ] },
      { id: "atul-2", borrowerName: "Atul Raut", date: "2026-12-01", principal: 2000, repayments: [
        { id: "atul-repay-2", date: "2026-12-20", principal: 0, interest: 0 }
      ] },
      { id: "other", borrowerName: "Other Person", date: "2026-10-01", principal: 9000, repayments: [
        { id: "other-repay", date: "2026-11-01", principal: 4000, interest: 700 }
      ] }
    ];
    for (const message of [
      "Atul Raut total lent and repayment received",
      "How much have I lent Atul Raut and how much has he paid back?",
      "Show total amount lent and repayments received from Atul Raut"
    ]) {
      const result = await answerFinancialQuestion({
        ...options, message, readWorkspace: async () => financialSnapshot
      });
      assert.equal(result.financialIntent, "borrower_lending_summary", message);
      assert.match(result.reply, /Atul Raut/);
      assert.match(result.reply, /total principal lent: ₹7,000\.00/);
      assert.match(result.reply, /total repayments received: ₹1,100\.00/);
      assert.doesNotMatch(result.reply, /₹9,000|₹4,700|interest due|accrued|written off|outstanding/i);
    }
  });
  it("withholds a named-borrower lending summary when repayment records are malformed", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.lendingLoans = [{
      id: "atul-1", borrowerName: "Atul Raut", date: "2026-10-01", principal: 5000,
      repayments: [{ id: "bad", date: "not-a-date", principal: 100, interest: 10 }]
    }];
    const result = await answerFinancialQuestion({
      ...options, message: "Atul Raut total lent and repayment received",
      readWorkspace: async () => financialSnapshot
    });
    assert.equal(result.financialIntent, "borrower_lending_summary");
    assert.match(result.reply, /incomplete records/i);
    assert.doesNotMatch(result.reply, /total principal lent: ₹/);
  });
  it("answers person-specific interest received across all lending records", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.lendingLoans = [
      { id: "atul-1", borrowerName: "Atul Raut", date: "2026-10-01", principal: 5000, repayments: [
        { id: "atul-interest-1", date: "2026-11-01", principal: 0, interest: 150 },
        { id: "atul-interest-future", date: "2027-01-01", principal: 0, interest: 900 }
      ] },
      { id: "atul-2", borrowerName: "Atul Raut", date: "2026-12-01", principal: 2000, repayments: [
        { id: "atul-interest-2", date: "2026-12-20", principal: 0, interest: 50 }
      ] },
      { id: "other", borrowerName: "Other Person", date: "2026-10-01", principal: 1000, repayments: [
        { id: "other-interest", date: "2026-11-01", principal: 0, interest: 700 }
      ] }
    ];
    const result = await answerFinancialQuestion({
      ...options, message: "Interest paid by Atul Raut", readWorkspace: async () => financialSnapshot
    });
    assert.equal(result.financialIntent, "borrower_interest_received");
    assert.match(result.reply, /Atul Raut/);
    assert.match(result.reply, /₹200\.00/);
    assert.doesNotMatch(result.reply, /₹900\.00|₹700\.00/);
  });
  it("does not provide a person-specific interest total when repayment data is incomplete", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.lendingLoans[0].borrowerName = "Atul Raut";
    financialSnapshot.collections.lendingLoans[0].repayments.push({
      id: "bad-interest", date: "not-a-date", interest: 100
    });
    const result = await answerFinancialQuestion({
      ...options, message: "Interest paid by Atul Raut", readWorkspace: async () => financialSnapshot
    });
    assert.match(result.reply, /repayment history.*incomplete/i);
    assert.doesNotMatch(result.reply, /₹20\.00/);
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
    assert.match(result.reply, /estimated net worth ₹14,700\.00/);
    assert.match(result.reply, /Budgets: ₹200\.00 planned/);
    assert.match(result.reply, /Upcoming known commitments: ₹600\.00/);
  });
  it("resolves a numbered borrower-loan clarification as a follow-up turn", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.lendingLoans = [
      { id: "akshay-1", borrowerName: "Akshay Hagawane", date: "2026-10-01", principal: 5000, repayments: [
        { id: "repay-1", date: "2026-11-01", principal: 1000, interest: 100 }
      ] },
      { id: "akshay-2", borrowerName: "Akshay Hagawane", date: "2026-12-01", principal: 9000, repayments: [
        { id: "repay-2", date: "2026-12-15", principal: 2000, interest: 90 }
      ] }
    ];
    const history = [
      { role: "user", content: "Akshay Hagawane total outstanding" },
      { role: "assistant", content: "I found multiple lending records for Akshay Hagawane. Which one do you mean? 1. 2026-10-01, principal ₹5,000.00; 2. 2026-12-01, principal ₹9,000.00." }
    ];
    const result = await answerFinancialQuestion({
      ...options, message: "The first one", conversationHistory: history,
      readWorkspace: async () => financialSnapshot
    });
    assert.equal(result.financialIntent, "borrower_outstanding");
    assert.match(result.reply, /Akshay Hagawane/);
    assert.match(result.reply, /Principal outstanding: ₹4,000\.00/);
    assert.doesNotMatch(result.reply, /₹7,000\.00/);
  });
  it("resolves the displayed Loan 2 label as the second loan in a clarification", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.lendingLoans = [
      { id: "golu-1", borrowerName: "Golu Rude", date: "2026-08-18", principal: 15000, repayments: [{ id: "golu-r1", date: "2026-09-01", principal: 5000 }] },
      { id: "golu-2", borrowerName: "Golu Rude", date: "2026-11-18", principal: 10000, repayments: [{ id: "golu-r2", date: "2026-12-01", principal: 2500 }] }
    ];
    const history = [
      { role: "user", content: "How much does Golu Rude currently owe me" },
      { role: "assistant", content: "I found multiple lending records for Golu Rude. Which one do you mean? 1. 2026-08-18, principal ₹15,000.00; 2. 2026-11-18, principal ₹10,000.00." }
    ];
    const result = await answerFinancialQuestion({
      ...options, message: "Loan 2", conversationHistory: history,
      readWorkspace: async () => financialSnapshot
    });
    assert.equal(result.financialIntent, "borrower_outstanding");
    assert.match(result.reply, /Borrower: Golu Rude/);
    assert.match(result.reply, /Principal outstanding: ₹7,500\.00/);
    assert.doesNotMatch(result.reply, /₹10,000\.00|₹15,000\.00/);
  });
  it("does not resolve a numbered loan choice without a matching prior clarification", async () => {
    const result = await answerFinancialQuestion({
      ...options, message: "The first one",
      conversationHistory: [{ role: "user", content: "Hello" }, { role: "assistant", content: "How can I help?" }]
    });
    assert.equal(result, null);
  });
  it("answers a named borrower's principal outstanding only", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.lendingLoans[0].borrowerName = "ABC";
    const result = await answerFinancialQuestion({ ...options, message: "What is pending outstanding for ABC borrower?", readWorkspace: async () => financialSnapshot });
    assert.equal(result.financialIntent, "borrower_outstanding");
    assert.match(result.reply, /Borrower: ABC/);
    assert.match(result.reply, /Principal outstanding: ₹4,000.00/);
    assert.doesNotMatch(result.reply, /interest|received|written off|other borrower/i);
  });
  it("recognises a named borrower outstanding query without the word borrower", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.lendingLoans[0].borrowerName = "Akshay Hagawane";
    const result = await answerFinancialQuestion({ ...options, message: "Akshay Hagawane total outstanding", readWorkspace: async () => financialSnapshot });
    assert.equal(result.financialIntent, "borrower_outstanding");
    assert.match(result.reply, /Akshay Hagawane/);
    assert.match(result.reply, /Principal outstanding: ₹4,000\.00/);
    assert.doesNotMatch(result.reply, /other borrower|interest received/i);
  });
  it("returns only the requested HDFC account balance", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.accounts = [
      { id: "hdfc", name: "HDFC Bank", type: "Savings", openingBalance: 2500 },
      { id: "axis", name: "Axis Bank", type: "Savings", openingBalance: 9000 }
    ];
    const result = await answerFinancialQuestion({ ...options, message: "My hdfc account balance", readWorkspace: async () => financialSnapshot });
    assert.equal(result.financialIntent, "account_balance_detail");
    assert.match(result.reply, /HDFC Bank/);
    assert.match(result.reply, /₹2,500\.00/);
    assert.doesNotMatch(result.reply, /Axis Bank|₹9,000/);
  });
  it("asks for clarification when a bank token matches multiple accounts", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.accounts = [
      { id: "hdfc1", name: "HDFC Savings", type: "Savings", openingBalance: 2500 },
      { id: "hdfc2", name: "HDFC Current", type: "Current", openingBalance: 9000 }
    ];
    const result = await answerFinancialQuestion({ ...options, message: "My HDFC account balance", readWorkspace: async () => financialSnapshot });
    assert.match(result.reply, /more than one matching account/i);
    assert.doesNotMatch(result.reply, /₹/);
  });
  it("asks for clarification when a borrower name matches multiple loans", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.lendingLoans[0].borrowerName = "ABC";
    financialSnapshot.collections.lendingLoans.push({
      ...financialSnapshot.collections.lendingLoans[0], id: "loan-duplicate", date: "2026-12-01", principal: 2000, purpose: "Education"
    });
    const result = await answerFinancialQuestion({ ...options, message: "What is borrower ABC outstanding?", readWorkspace: async () => financialSnapshot });
    assert.match(result.reply, /multiple lending records/i);
    assert.match(result.reply, /2026-11-30.*₹5,000\.00.*2026-12-01.*₹2,000\.00.*Education/);
    assert.equal(result.interaction.type, "loan_choice");
    assert.deepEqual(result.interaction.options.map(option => option.value), ["The first one", "The second one"]);
    assert.equal(result.interaction.options[1].purpose, "Education");
    assert.equal(JSON.stringify(result.interaction).includes("loan-duplicate"), false);
  });
  it("answers borrower-name questions with names only, never lending totals", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.lendingLoans[0].borrowerName = "Ravi";
    financialSnapshot.collections.lendingLoans.push({ id: "loan-2", borrowerName: "Meera", date: "2026-12-01", principal: 2000 });
    const result = await answerFinancialQuestion({ ...options, message: "What are all my borrower names?" , readWorkspace: async () => financialSnapshot });
    assert.equal(result.financialIntent, "list_borrowers");
    assert.match(result.reply, /Ravi, Meera/);
    assert.doesNotMatch(result.reply, /₹|interest|principal still owed/i);
  });
  it("prioritises exact list requests across supported modules", async () => {
    for (const [message, intent, expected] of [
      ["Show all my bank accounts", "list_accounts", "Main Bank"],
      ["List my investment holdings", "list_investments", "Fund"],
      ["What are my liabilities?", "liabilities", "outstanding"],
      ["List my savings goals", "list_goals", "Emergency"],
      ["Show my budget categories", "list_budgets", "Food"],
      ["List my recurring items", "list_recurring", "Internet"],
      ["Show my manual assets", "list_assets", "Gold"]
    ]) {
      const result = await answerFinancialQuestion({ ...options, message });
      assert.equal(result.financialIntent, intent, message);
      assert.match(result.reply, new RegExp(expected, "i"), message);
    }
  });
  it("returns null for an unsupported question rather than guessing an intent", async () => {
    const result = await answerFinancialQuestion({ ...options, message: "Tell me a joke" });
    assert.equal(result, null);
  });
  it("does not read the financial workspace for clearly unsupported questions", async () => {
    let reads = 0;
    const result = await answerFinancialQuestion({
      ...options,
      message: "Tell me a joke",
      readWorkspace: async () => { reads++; return snapshot; }
    });
    assert.equal(result, null);
    assert.equal(reads, 0);
  });
  it("refuses a named-borrower balance when a repayment record has an invalid date", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.lendingLoans[0].borrowerName = "Akshay Hagawane";
    financialSnapshot.collections.lendingLoans[0].repayments.push({
      id: "bad-repayment", date: "not-a-date", principal: 500
    });
    const result = await answerFinancialQuestion({
      ...options, message: "Akshay Hagawane total outstanding",
      readWorkspace: async () => financialSnapshot
    });
    assert.match(result.reply, /invalid date or structure/i);
    assert.doesNotMatch(result.reply, /Principal outstanding: ₹/);
  });
  it("surfaces a data-quality warning with a targeted account balance", async () => {
    const financialSnapshot = structuredClone(snapshot);
    financialSnapshot.collections.accounts = [
      { id: "hdfc", name: "HDFC Bank", type: "Savings", openingBalance: 2500 },
      { id: "broken", name: "Broken Account", type: "Savings", openingBalance: "unknown" }
    ];
    const result = await answerFinancialQuestion({
      ...options, message: "My HDFC account balance",
      readWorkspace: async () => financialSnapshot
    });
    assert.match(result.reply, /HDFC Bank/);
    assert.equal(result.warnings.length, 1);
    assert.match(result.warnings[0], /could not be fully reconstructed/i);
  });
  it("routes common paraphrases to the intended financial module", async () => {
    const cases = [
      ["What were my expenses this month?", "spending"],
      ["How much salary did I receive this month?", "income"],
      ["Show my bank balances", "accounts"],
      ["How much have I planned and spent in my budget?", "budgets"],
      ["Show my savings goal progress", "goals"],
      ["What bills are due next?", "payments"],
      ["How much have I lent out?", "lending"],
      ["How much do I still owe on loans?", "liabilities"],
      ["What is my mutual fund portfolio value?", "investments"],
      ["Give me my assets and liabilities", "net_worth"],
      ["Give me my complete financial summary", "overview"]
    ];
    for (const [message, expectedIntent] of cases) {
      const result = await answerFinancialQuestion({ ...options, message });
      assert.equal(result.financialIntent, expectedIntent, message);
    }
  });
  it("does not expose raw records in the result", async () => {
    const result = await answerFinancialQuestion({ ...options, message: "What is my net worth?" });
    assert.equal(Object.hasOwn(result, "collections"), false);
    assert.equal(Object.hasOwn(result, "snapshot"), false);
  });
});

describe("natural-language lending coverage", () => {
  function withLoans(loans) {
    const data=structuredClone(snapshot);
    data.collections.lendingLoans=loans;
    return data;
  }
  it("returns a named borrower's lending summary without requiring repayment wording", async () => {
    const data=withLoans([{id:"golu-1",borrowerName:"Golu Rude",date:"2026-11-01",principal:5000,repayments:[{date:"2026-12-10",principal:1000,interest:100}]}]);
    const result=await answerFinancialQuestion({...options,message:"Show Golu Rude lending summary",readWorkspace:async()=>data});
    assert.equal(result.financialIntent,"borrower_lending_summary");
    assert.match(result.reply,/Golu Rude/);
    assert.match(result.reply,/₹5,000\.00/);
    assert.match(result.reply,/₹1,100\.00/);
  });
  it("lists only borrowers with outstanding principal", async () => {
    const data=withLoans([
      {id:"a",borrowerName:"Golu Rude",date:"2026-11-01",principal:5000,repayments:[{date:"2026-12-10",principal:1000}]},
      {id:"b",borrowerName:"Mina Shah",date:"2026-11-01",principal:2000,repayments:[{date:"2026-12-10",principal:2000}]}
    ]);
    const result=await answerFinancialQuestion({...options,message:"Show borrowers with outstanding balances",readWorkspace:async()=>data});
    assert.equal(result.financialIntent,"borrowers_with_outstanding");
    assert.match(result.reply,/Golu Rude — ₹4,000\.00/);
    assert.doesNotMatch(result.reply,/Mina Shah/);
  });
  it("ranks borrowers by recorded principal and interest repayments", async () => {
    const data=withLoans([
      {id:"a",borrowerName:"Golu Rude",date:"2026-11-01",principal:5000,repayments:[{date:"2026-12-10",principal:1000,interest:100}]},
      {id:"b",borrowerName:"Mina Shah",date:"2026-11-01",principal:5000,repayments:[{date:"2026-12-11",principal:2000,interest:200}]}
    ]);
    const result=await answerFinancialQuestion({...options,message:"Who has repaid the most?",readWorkspace:async()=>data});
    assert.equal(result.financialIntent,"borrower_repayment_ranking");
    assert.match(result.reply,/Mina Shah — ₹2,200\.00/);
  });
  it("totals interest received in the requested calendar month", async () => {
    const data=withLoans([{id:"a",borrowerName:"Golu Rude",date:"2026-11-01",principal:5000,repayments:[
      {date:"2026-12-10",principal:0,interest:100},{date:"2026-11-10",principal:0,interest:300}
    ]}]);
    const result=await answerFinancialQuestion({...options,message:"Interest received in December 2026",readWorkspace:async()=>data});
    assert.equal(result.financialIntent,"interest_received_by_period");
    assert.match(result.reply,/2026-12 was ₹100\.00/);
  });
});


describe("production phrasing regression coverage", () => {
  it("resolves SBI as State Bank of India without weakening ambiguous account matching", async () => {
    const data = structuredClone(snapshot);
    data.collections.accounts = [
      { id: "sbi", name: "State Bank Of India", type: "Savings", openingBalance: 12500 },
      { id: "axis", name: "Axis Bank", type: "Savings", openingBalance: 9000 }
    ];
    const result = await answerFinancialQuestion({ ...options, message: "What is the current balance of my sbi account", readWorkspace: async () => data });
    assert.equal(result.financialIntent, "account_balance_detail");
    assert.match(result.reply, /State Bank Of India/);
    assert.match(result.reply, /₹12,500\.00/);
    assert.doesNotMatch(result.reply, /Axis Bank|₹9,000/);
  });

  it("routes the latest Lending Pool reconciliation wording to the saved snapshot", async () => {
    const data = structuredClone(snapshot);
    data.collections.lendingPoolReconciliations = [
      { id: "latest-snapshot", date: "2026-12-30", countedBalance: 1200, calculatedBalance: 1250, difference: -50, createdAt: "2026-12-30T18:00:00.000Z" }
    ];
    const result = await answerFinancialQuestion({ ...options, message: "What was the latest Lending Pool reconciliation and is there any difference?", readWorkspace: async () => data });
    assert.equal(result.financialIntent, "lending_pool_reconciliation");
    assert.match(result.reply, /Latest recorded Lending Pool reconciliation on 2026-12-30/);
    assert.match(result.reply, /recorded variance −₹50\.00/);
    assert.doesNotMatch(result.reply, /Lending Pool cash as of/);
  });

  it("routes a named person asking how much they owe me to borrower lending records", async () => {
    const data = structuredClone(snapshot);
    data.collections.lendingLoans = [{
      id: "akshay-loan",
      borrowerName: "Akshay Hagawane",
      date: "2026-10-01",
      principal: 15000,
      repayments: [{ id: "akshay-repayment", date: "2026-12-01", principal: 4000, interest: 0 }]
    }];
    const result = await answerFinancialQuestion({ ...options, message: "How much does Akshay Hagawane currently owe me", readWorkspace: async () => data });
    assert.equal(result.financialIntent, "borrower_outstanding");
    assert.match(result.reply, /Borrower: Akshay Hagawane/);
    assert.match(result.reply, /Principal outstanding: ₹11,000\.00/);
    assert.doesNotMatch(result.reply, /Recorded liabilities total/);
  });
});
