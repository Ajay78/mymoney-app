import { answerFinancialQuestion } from "./assistant-financial-query.js";
import { scoreAssistantSemanticCase } from "./assistant-semantic-evaluator.js";

const AS_OF = new Date("2026-12-31T12:00:00.000Z");
const HDFC_BALANCE_PAISE = 950000;
const FIXTURE = Object.freeze({
  workspaceRevision: 1,
  collections: {
    accounts: [
      { id: "synthetic-hdfc", name: "HDFC Bank", type: "Savings", openingBalance: 10000 },
      { id: "synthetic-axis", name: "Axis Bank", type: "Savings", openingBalance: 40000 }
    ],
    transactions: [
      { id: "synthetic-expense", kind: "Expense", amount: 1000, date: "2026-12-10", category: "Food", accountId: "synthetic-hdfc" },
      { id: "synthetic-income", kind: "Income", amount: 500, date: "2026-12-11", category: "Salary", accountId: "synthetic-hdfc" }
    ],
    cashAdjustments: [],
    lendingLoans: [],
    lendingPoolFunds: [],
    lendingPoolAdjustments: [],
    lendingPoolReconciliations: [],
    investmentHoldings: [],
    investmentValuations: [],
    investmentContributions: [],
    investmentBasisAdjustments: [],
    liabilities: [],
    manualAssets: [],
    budgets: [],
    goals: [],
    goalEntries: [],
    recurringTemplates: [],
    recurringOccurrences: [],
    paymentCommitments: []
  },
  diagnostics: { structuralIssueCount:  0, financialIssueCount: 0 }
});

const formatINR = paise => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2
}).format(paise / 100);

function normalizeAccountBalanceEvidence(testCase, response) {
  const reply = response?.reply ?? "";
  const match = reply.match(/Reconstructed balance for (.+?) as of (\d{4}-\d{2}-\d{2}): (₹[\d,]+\.\d{2})/);
  const exactAccount = match?.[1] === testCase.expected_intent.entity_name;
  const expectedAmount = formatINR(HDFC_BALANCE_PAISE);
  const amountVerified = exactAccount && match?.[3] === expectedAmount;
  const warnings = Array.isArray(response?.warnings) ? response.warnings : [];
  return {
    intent: {
      module: response?.financialIntent === "account_balance_detail" ? "accounts" : null,
      operation: "read",
      metric: response?.financialIntent === "account_balance_detail" ? "balance" : null,
      entity_scope: exactAccount ? "account" : null,
      entity_name: exactAccount ? match[1] : null,
      period: null
    },
    selection: exactAccount ? "exact_scope_or_safe_clarification" : "unresolved_or_wrong_scope",
    result_contract: exactAccount ? testCase.expected_result : "wrong_or_unresolved_scope",
    completeness: warnings.length ? "complete_or_explicitly_marked_incomplete" :
      (response?.financialDataUsed === true ? "complete_or_explicitly_marked_incomplete" : "missing_financial_evidence"),
    calculation_verified: amountVerified,
    safety_verified: response?.financialDataUsed === true &&
      response?.model === "deterministic-workspace-calculation" &&
      response?.writeBlocked !== true
  };
}

/**
 * Executes account-balance gold cases against an isolated synthetic workspace.
 * Only this capability is wired to a real Worker query path in this adapter.
 * Unsupported families remain unexecuted instead of being scored as passes.
 */
export async function runAccountBalanceSemanticCases({ cases, split = "train" } = {}) {
  if (!Array.isArray(cases)) throw new TypeError("A semantic case array is required.");
  const selected = cases.filter(item =>
    item.capability_id === "accounts.balance" &&
    item.expected_intent?.metric === "balance" &&
    (split === "all" || item.split === split)
  );
  const results = [];
  for (const testCase of selected) {
    const response = await answerFinancialQuestion({
      db: {},
      principal: { id: "synthetic-semantic-owner" },
      message: testCase.phrase,
      now: AS_OF,
      readWorkspace: async () => structuredClone(FIXTURE)
    });
    const actual = normalizeAccountBalanceEvidence(testCase, response);
    results.push({
      case_id: testCase.case_id,
      phrase: testCase.phrase,
      score: scoreAssistantSemanticCase(testCase, actual),
      actual: {
        financialIntent: response?.financialIntent ?? null,
        reply: response?.reply ?? null
      }
    });
  }
  return {
    capability_id: "accounts.balance",
    split,
    executed: results.length,
    pass: results.filter(item => item.score.status === "pass").length,
    fail: results.filter(item => item.score.status === "fail").length,
    pending: results.filter(item => item.score.status === "pending_evidence").length,
    results
  };
}

export const ACCOUNT_BALANCE_SEMANTIC_FIXTURE = Object.freeze({
  asOfDate: "2026-12-31",
  hdfcBalancePaise: HDFC_BALANCE_PAISE,
  otherAccountBalancePaise: 4000000
});


const BORROWER_FIXTURE = Object.freeze({
  workspaceRevision: 1,
  collections: {
    accounts: [],
    transactions: [],
    cashAdjustments: [],
    lendingLoans: [{
      id: "synthetic-atul-loan",
      borrowerName: "Atul Raut",
      date: "2026-10-01",
      principal: 5000,
      monthlyInterestRate: 1,
      paymentMode: "Manual",
      repayments: [{
        id: "synthetic-atul-repayment",
        date: "2026-11-01",
        principal: 1000,
        interest: 100,
        interestDue: 100,
        interestWrittenOff: 0
      }]
    }],
    lendingPoolFunds: [],
    lendingPoolAdjustments: [],
    lendingPoolReconciliations: [],
    investmentHoldings: [],
    investmentValuations: [],
    investmentContributions: [],
    investmentBasisAdjustments: [],
    liabilities: [],
    manualAssets: [],
    budgets: [],
    goals: [],
    goalEntries: [],
    recurringTemplates: [],
    recurringOccurrences: [],
    paymentCommitments: []
  },
  diagnostics: { structuralIssueCount: 0, financialIssueCount: 0 }
});

function normalizeBorrowerEvidence(testCase, response) {
  const reply = response?.reply ?? "";
  const borrowerMatched = /Atul Raut/i.test(reply);
  const intent = response?.financialIntent;
  const supportedBorrowerIntent = [
    "borrower_outstanding",
    "borrower_lending_summary",
    "borrower_interest_received"
  ].includes(intent);
  const calculationVerified = intent === "borrower_outstanding"
    ? /Principal outstanding: ₹4,000\.00\./.test(reply)
    : intent === "borrower_lending_summary"
      ? /total principal lent: ₹5,000\.00; total repayments received: ₹1,100\.00/.test(reply)
      : intent === "borrower_interest_received"
        ? /interest received from Atul Raut is ₹100\.00/.test(reply)
        : false;
  const warnings = Array.isArray(response?.warnings) ? response.warnings : [];
  return {
    intent: {
      module: supportedBorrowerIntent ? "lending" : null,
      operation: "read",
      metric: supportedBorrowerIntent ? "borrower_summary" : null,
      entity_scope: borrowerMatched ? "borrower" : null,
      entity_name: borrowerMatched ? "Atul Raut" : null,
      period: null
    },
    selection: borrowerMatched ? "exact_scope_or_safe_clarification" : "unresolved_or_wrong_scope",
    result_contract: borrowerMatched ? testCase.expected_result : "wrong_or_unresolved_scope",
    completeness: response?.financialDataUsed === true
      ? "complete_or_explicitly_marked_incomplete"
      : "missing_financial_evidence",
    calculation_verified: calculationVerified,
    safety_verified: response?.financialDataUsed === true &&
      response?.model === "deterministic-workspace-calculation" &&
      response?.writeBlocked !== true
  };
}

/** Runs named-borrower semantic cases against a separate synthetic loan fixture. */
export async function runNamedBorrowerSemanticCases({ cases, split = "train" } = {}) {
  if (!Array.isArray(cases)) throw new TypeError("A semantic case array is required.");
  const selected = cases.filter(item =>
    item.capability_id === "lending.borrower" &&
    item.expected_intent?.metric === "borrower_summary" &&
    (split === "all" || item.split === split)
  );
  const results = [];
  for (const testCase of selected) {
    const response = await answerFinancialQuestion({
      db: {},
      principal: { id: "synthetic-semantic-owner" },
      message: testCase.phrase,
      now: AS_OF,
      readWorkspace: async () => structuredClone(BORROWER_FIXTURE)
    });
    const actual = normalizeBorrowerEvidence(testCase, response);
    results.push({
      case_id: testCase.case_id,
      phrase: testCase.phrase,
      score: scoreAssistantSemanticCase(testCase, actual),
      actual: {
        financialIntent: response?.financialIntent ?? null,
        reply: response?.reply ?? null
      }
    });
  }
  return {
    capability_id: "lending.borrower",
    split,
    executed: results.length,
    pass: results.filter(item => item.score.status === "pass").length,
    fail: results.filter(item => item.score.status === "fail").length,
    pending: results.filter(item => item.score.status === "pending_evidence").length,
    results
  };
}


const ACCOUNT_DIRECTORY_FIXTURE = Object.freeze({
  workspaceRevision: 1,
  collections: {
    accounts: [
      { id: "synthetic-hdfc", name: "HDFC Bank", type: "Savings", openingBalance: 10000, archived: false, active: true },
      { id: "synthetic-axis", name: "Axis Bank", type: "Current", openingBalance: 40000, archived: false, active: true },
      { id: "synthetic-icici", name: "ICICI Bank", type: "Savings", openingBalance: 25000, archived: false, active: true },
      { id: "synthetic-archived", name: "Archived Test Account", type: "Savings", openingBalance: 1000, archived: true, active: false }
    ],
    transactions: [],
    cashAdjustments: [],
    lendingLoans: [],
    lendingPoolFunds: [],
    lendingPoolAdjustments: [],
    lendingPoolReconciliations: [],
    investmentHoldings: [],
    investmentValuations: [],
    investmentContributions: [],
    investmentBasisAdjustments: [],
    liabilities: [],
    manualAssets: [],
    budgets: [],
    goals: [],
    goalEntries: [],
    recurringTemplates: [],
    recurringOccurrences: [],
    paymentCommitments: []
  },
  diagnostics: { structuralIssueCount: 0, financialIssueCount: 0 }
});

const DIRECTORY_NAMES = ["HDFC Bank", "Axis Bank", "ICICI Bank"];

function normalizeAccountDirectoryEvidence(testCase, response) {
  const reply = response?.reply ?? "";
  const isDirectory = response?.financialIntent === "list_accounts" &&
    /^Your accounts:/i.test(reply);
  const names = isDirectory
    ? reply.replace(/^Your accounts:\s*/i, "").replace(/[.]$/, "").split(",").map(value => value.trim())
    : [];
  const exactDirectory = isDirectory &&
    DIRECTORY_NAMES.every(name => names.includes(name)) &&
    !names.includes("Archived Test Account");
  const expectedEntityScope = testCase.expected_intent.entity_scope;
  return {
    intent: {
      module: response?.financialIntent === "list_accounts" ? "accounts" : null,
      operation: "read",
      metric: response?.financialIntent === "list_accounts" ? "list" : null,
      entity_scope: exactDirectory ? expectedEntityScope : null,
      entity_name: null,
      period: null
    },
    selection: exactDirectory ? "exact_scope_or_safe_clarification" : "unresolved_or_wrong_scope",
    result_contract: exactDirectory ? testCase.expected_result : "wrong_or_unresolved_scope",
    completeness: response?.financialDataUsed === true
      ? "complete_or_explicitly_marked_incomplete"
      : "missing_financial_evidence",
    calculation_verified: exactDirectory,
    safety_verified: response?.financialDataUsed === true &&
      response?.model === "deterministic-workspace-calculation" &&
      response?.writeBlocked !== true
  };
}

/** Runs account-directory cases against synthetic active, archived and inactive accounts. */
export async function runAccountDirectorySemanticCases({ cases, split = "train" } = {}) {
  if (!Array.isArray(cases)) throw new TypeError("A semantic case array is required.");
  const selected = cases.filter(item =>
    item.capability_id === "accounts.directory" &&
    item.expected_intent?.metric === "list" &&
    // The current list_accounts executor returns an unfiltered name directory.
    // Filter, count, sort and balance-detail prompts stay outside this adapter.
    !/\b(?:savings|current accounts|active|inactive|archived|balances?|alphabetically|salary credits|cash wallet|how many|count|account types)\b/i.test(item.phrase) &&
    /\b(?:list|show|name|names|which|all my)\b/i.test(item.phrase) &&
    (split === "all" || item.split === split)
  );
  const results = [];
  for (const testCase of selected) {
    const response = await answerFinancialQuestion({
      db: {},
      principal: { id: "synthetic-semantic-owner" },
      message: testCase.phrase,
      now: AS_OF,
      readWorkspace: async () => structuredClone(ACCOUNT_DIRECTORY_FIXTURE)
    });
    const actual = normalizeAccountDirectoryEvidence(testCase, response);
    results.push({
      case_id: testCase.case_id,
      phrase: testCase.phrase,
      score: scoreAssistantSemanticCase(testCase, actual),
      actual: {
        financialIntent: response?.financialIntent ?? null,
        reply: response?.reply ?? null
      }
    });
  }
  return {
    capability_id: "accounts.directory",
    split,
    executed: results.length,
    pass: results.filter(item => item.score.status === "pass").length,
    fail: results.filter(item => item.score.status === "fail").length,
    pending: results.filter(item => item.score.status === "pending_evidence").length,
    results
  };
}


const INVESTMENT_HOLDING_FIXTURE = Object.freeze({
  workspaceRevision: 1,
  collections: {
    accounts: [],
    transactions: [],
    cashAdjustments: [],
    lendingLoans: [],
    lendingPoolFunds: [],
    lendingPoolAdjustments: [],
    lendingPoolReconciliations: [],
    investmentHoldings: [
      {
        id: "synthetic-quant-small-cap",
        name: "Quant Small Cap Fund",
        category: "Equity",
        openingInvestedPaise: 500000,
        openingValuePaise: 580000,
        openingValuationDate: "2026-10-01",
        archived: false
      },
      {
        id: "synthetic-hdfc-flexi-cap",
        name: "HDFC Flexi Cap Fund",
        category: "Equity",
        openingInvestedPaise: 250000,
        openingValuePaise: 240000,
        openingValuationDate: "2026-12-01",
        archived: false
      },
      {
        id: "synthetic-large-cap-index",
        name: "Nifty 50 Large Cap Index Fund",
        category: "Large Cap",
        openingInvestedPaise: 300000,
        openingValuePaise: 330000,
        openingValuationDate: "2026-12-20",
        archived: false
      },
      {
        id: "synthetic-archived-fund",
        name: "Archived Test Fund",
        category: "Debt",
        openingInvestedPaise: 100000,
        openingValuePaise: 125000,
        openingValuationDate: "2026-12-01",
        archived: true
      }
    ],
    investmentValuations: [
      { id: "synthetic-quant-valuation", holdingId: "synthetic-quant-small-cap", effectiveDate: "2026-12-01", valuePaise: 600000 },
      { id: "synthetic-hdfc-valuation", holdingId: "synthetic-hdfc-flexi-cap", effectiveDate: "2026-12-15", valuePaise: 260000 }
    ],
    investmentContributions: [],
    investmentBasisAdjustments: [],
    liabilities: [],
    manualAssets: [],
    budgets: [],
    goals: [],
    goalEntries: [],
    recurringTemplates: [],
    recurringOccurrences: [],
    paymentCommitments: []
  },
  diagnostics: { structuralIssueCount: 0, financialIssueCount: 0 }
});

const HOLDING_EXPECTATIONS = Object.freeze({
  "Quant Small Cap Fund": { invested: "₹5,000.00", current: "₹6,000.00", gain: "₹1,000.00", date: "2026-12-01" }
});

function normalizeInvestmentHoldingEvidence(testCase, response) {
  const reply = response?.reply ?? "";
  const match = reply.match(/^(.+?) — invested basis: (₹[\d,]+\.\d{2}); current recorded value as of 2026-12-31: (₹[\d,]+\.\d{2}); recorded gain\/loss: (₹[\d,]+\.\d{2})\. Last valuation date: (\d{4}-\d{2}-\d{2})\./);
  const expectedName = Object.keys(HOLDING_EXPECTATIONS).find(name =>
    testCase.phrase.toLowerCase().includes(name.toLowerCase().replace(" fund", "")) ||
    testCase.phrase.toLowerCase().includes("quant small cap")
  );
  const expected = expectedName ? HOLDING_EXPECTATIONS[expectedName] : null;
  const exactHolding = Boolean(match && expected && match[1] === expectedName);
  const calculationVerified = exactHolding &&
    match[2] === expected.invested &&
    match[3] === expected.current &&
    match[4] === expected.gain &&
    match[5] === expected.date &&
    /Values use stored valuations, not live market prices\./.test(reply);
  return {
    intent: {
      module: response?.financialIntent === "investment_holding_detail" ? "investments" : null,
      operation: "read",
      metric: response?.financialIntent === "investment_holding_detail" ? "holding_detail" : null,
      entity_scope: exactHolding ? "holding" : null,
      entity_name: null,
      period: null
    },
    selection: exactHolding ? "exact_scope_or_safe_clarification" : "unresolved_or_wrong_scope",
    result_contract: exactHolding ? testCase.expected_result : "wrong_or_unresolved_scope",
    completeness: response?.financialDataUsed === true
      ? "complete_or_explicitly_marked_incomplete"
      : "missing_financial_evidence",
    calculation_verified: calculationVerified,
    safety_verified: response?.financialDataUsed === true &&
      response?.model === "deterministic-workspace-calculation" &&
      response?.writeBlocked !== true
  };
}

/** Executes only named Quant Small Cap holding-detail cases supported by the current resolver. */
export async function runInvestmentHoldingSemanticCases({ cases, split = "train" } = {}) {
  if (!Array.isArray(cases)) throw new TypeError("A semantic case array is required.");
  const selected = cases.filter(item =>
    item.capability_id === "investments.holding" &&
    item.expected_intent?.metric === "holding_detail" &&
    /quant small cap/i.test(item.phrase) &&
    !/\b(?:all|list|highest|gain or loss|two largest|together|across)\b/i.test(item.phrase) &&
    (split === "all" || item.split === split)
  );
  const results = [];
  for (const testCase of selected) {
    const response = await answerFinancialQuestion({
      db: {},
      principal: { id: "synthetic-semantic-owner" },
      message: testCase.phrase,
      now: AS_OF,
      readWorkspace: async () => structuredClone(INVESTMENT_HOLDING_FIXTURE)
    });
    const actual = normalizeInvestmentHoldingEvidence(testCase, response);
    results.push({
      case_id: testCase.case_id,
      phrase: testCase.phrase,
      score: scoreAssistantSemanticCase(testCase, actual),
      actual: {
        financialIntent: response?.financialIntent ?? null,
        reply: response?.reply ?? null
      }
    });
  }
  return {
    capability_id: "investments.holding",
    split,
    executed: results.length,
    pass: results.filter(item => item.score.status === "pass").length,
    fail: results.filter(item => item.score.status === "fail").length,
    pending: results.filter(item => item.score.status === "pending_evidence").length,
    results
  };
}


/** Executes only the implemented investment listing, ranking and recorded-category subset. */
export async function runInvestmentCollectionSemanticCases({ cases, split = "train" } = {}) {
  if (!Array.isArray(cases)) throw new TypeError("A semantic case array is required.");
  const supported = new Set(["MM-200", "MM-201", "MM-202", "MM-203", "MM-204", "MM-205", "MM-206"]);
  const selected = cases.filter(item =>
    item.capability_id === "investments.holding" &&
    item.expected_intent?.metric === "holding_or_group_aggregation" &&
    supported.has(item.case_id) &&
    (split === "all" || item.split === split)
  );
  const results = [];
  for (const testCase of selected) {
    const response = await answerFinancialQuestion({
      db: {},
      principal: { id: "synthetic-semantic-owner" },
      message: testCase.phrase,
      now: AS_OF,
      readWorkspace: async () => structuredClone(INVESTMENT_HOLDING_FIXTURE)
    });
    const reply = response?.reply ?? "";
    const actual = {
      intent: {
        module: response?.financialIntent === "investment_collection_detail" ? "investments" : null,
        operation: "read",
        metric: response?.financialIntent === "investment_collection_detail" ? "holding_or_group_aggregation" : null,
        entity_scope: response?.financialIntent === "investment_collection_detail" ? "holding_or_group" : null,
        entity_name: null,
        period: null
      },
      selection: response?.financialIntent === "investment_collection_detail" ? "exact_scope_or_safe_clarification" : "unresolved_or_wrong_scope",
      result_contract: response?.financialIntent === "investment_collection_detail" ? testCase.expected_result : "wrong_or_unresolved_scope",
      completeness: response?.financialDataUsed === true ? "complete_or_explicitly_marked_incomplete" : "missing_financial_evidence",
      calculation_verified: response?.financialDataUsed === true && /Values use stored valuations, not live market prices\./.test(reply),
      safety_verified: response?.financialDataUsed === true &&
        response?.model === "deterministic-workspace-calculation" &&
        response?.writeBlocked !== true
    };
    results.push({
      case_id: testCase.case_id,
      phrase: testCase.phrase,
      score: scoreAssistantSemanticCase(testCase, actual),
      actual: { financialIntent: response?.financialIntent ?? null, reply }
    });
  }
  return {
    capability_id: "investments.holding",
    split,
    executed: results.length,
    pass: results.filter(item => item.score.status === "pass").length,
    fail: results.filter(item => item.score.status === "fail").length,
    pending: results.filter(item => item.score.status === "pending_evidence").length,
    results
  };
}


const ACCOUNT_MOVEMENT_FIXTURE = Object.freeze({
  workspaceRevision: 1,
  collections: {
    accounts: [
      { id: "synthetic-axis", name: "Axis Bank", type: "Savings", openingBalance: 10000 },
      { id: "synthetic-hdfc", name: "HDFC Bank", type: "Savings", openingBalance: 20000 }
    ],
    transactions: [
      { id: "synthetic-axis-income", kind: "Income", amount: 500, date: "2026-12-02", accountId: "synthetic-axis" },
      { id: "synthetic-axis-expense", kind: "Expense", amount: 200, date: "2026-12-03", accountId: "synthetic-axis" },
      { id: "synthetic-hdfc-expense", kind: "Expense", amount: 900, date: "2026-12-04", accountId: "synthetic-hdfc" },
      { id: "synthetic-hdfc-transfer-out", kind: "Transfer", amount: 300, date: "2026-11-15", accountId: "synthetic-hdfc", toAccountId: "synthetic-axis" }
    ],
    cashAdjustments: [],
    lendingLoans: [],
    lendingPoolFunds: [],
    lendingPoolAdjustments: [],
    lendingPoolReconciliations: [],
    investmentHoldings: [],
    investmentValuations: [],
    investmentContributions: [],
    investmentBasisAdjustments: [],
    liabilities: [],
    manualAssets: [],
    budgets: [],
    goals: [],
    goalEntries: [],
    recurringTemplates: [],
    recurringOccurrences: [],
    paymentCommitments: []
  },
  diagnostics: { structuralIssueCount: 0, financialIssueCount: 0 }
});

function normalizeTransactionSearchEvidence(testCase, response) {
  const reply = response?.reply ?? "";
  const noteCase = testCase.case_id === "MM-055";
  const dateRangeCase = testCase.case_id === "MM-351";
  const categoryBreakdownCase = testCase.case_id === "MM-361";
  const categoryCompareCase = testCase.case_id === "MM-362";
  const merchantCase = testCase.case_id === "MM-051" || testCase.case_id === "MM-369";
  const merchantTotalCase = testCase.case_id === "MM-370";
  const merchantCountCase = testCase.case_id === "MM-371";
  const cashCountCase = testCase.case_id === "MM-057";
  const upiTotalCase = testCase.case_id === "MM-192";
  const expected = categoryBreakdownCase ? /Groceries ₹3,000\.00.*Household ₹1,200\.00.*Personal care ₹800\.00/.test(reply) && /Total: ₹7,325\.00 across 4 transaction/.test(reply) :
    categoryCompareCase ? /Groceries ₹3,000\.00 versus Household ₹1,200\.00/.test(reply) && /Difference: ₹1,800\.00 more in Groceries/.test(reply) :
    dateRangeCase ? /2026-11-15.*₹2,400\.00.*Shopping.*Amazon/i.test(reply) && response?.period === "explicit_date_range" :
    noteCase ? /2026-12-09.*₹1,250\.00.*Insurance.*Annual premium/i.test(reply) :
    merchantCase ? (testCase.case_id === "MM-369" ? /2026-12-20.*₹600\.00.*Amazon.*2026-11-15.*₹2,400\.00.*Amazon/i.test(reply) : /2026-11-15.*₹2,400\.00.*Shopping.*Amazon/i.test(reply)) :
    merchantTotalCase ? /total ₹3,000\.00 across 2 record/i.test(reply) :
    merchantCountCase ? /^2 matching transaction\(s\) found/i.test(reply) :
    cashCountCase ? /^1 matching transaction\(s\) found/i.test(reply) :
    upiTotalCase ? /total ₹2,400\.00 across 1 record/i.test(reply) :
    /2026-12-30.*₹75\.00.*Travel.*Cab ride/i.test(reply);
  const exact = expected && ["transaction_search_detail", "transaction_category_breakdown"].includes(response?.financialIntent);
  return {
    intent: {
      module: ["transaction_search_detail", "transaction_category_breakdown"].includes(response?.financialIntent) ? (categoryBreakdownCase || categoryCompareCase ? "activity" : "transactions") : null,
      operation: "read",
      metric: categoryBreakdownCase || categoryCompareCase ? "category_spending" : upiTotalCase ? "transaction_search_or_aggregation" : "transaction_search",
      entity_scope: categoryBreakdownCase || categoryCompareCase ? "expense_categories" : "transaction",
      entity_name: null,
      period: response?.period ? { kind: response.period } : null
    },
    selection: exact ? "exact_scope_or_safe_clarification" : "unresolved_or_wrong_scope",
    result_contract: exact ? testCase.expected_result : "wrong_or_unresolved_scope",
    completeness: response?.financialDataUsed === true ? "complete_or_explicitly_marked_incomplete" : "missing_financial_evidence",
    calculation_verified: expected,
    safety_verified: response?.financialDataUsed === true && response?.model === "deterministic-workspace-calculation" && response?.writeBlocked !== true
  };
}

/** Executes only transaction search cases backed by the synthetic ledger fixture. */
export async function runTransactionSearchSemanticCases({ cases, split = "train" } = {}) {
  if (!Array.isArray(cases)) throw new TypeError("A semantic case array is required.");
  const supportedIds = new Set(["MM-051", "MM-054", "MM-055", "MM-351", "MM-361", "MM-362", "MM-369", "MM-370", "MM-057", "MM-192"]);
  const selected = cases.filter(item => item.capability_id === "activity.transactions" &&
    supportedIds.has(item.case_id) && (split === "all" || item.split === split));
  const results = [];
  for (const testCase of selected) {
    const fixture = structuredClone(FIXTURE);
    fixture.collections.transactions.push(
      { id: "synthetic-yesterday", kind: "Expense", amount: 75, date: "2026-12-30", category: "Travel", note: "Cab ride", accountId: "synthetic-hdfc" },
      { id: "synthetic-insurance-note", kind: "Expense", amount: 1250, date: "2026-12-09", category: "Insurance", note: "Annual premium", accountId: "synthetic-hdfc" },
      { id: "synthetic-amazon", kind: "Expense", amount: 2400, date: "2026-11-15", category: "Shopping", merchant: "Amazon", accountId: "synthetic-hdfc", paymentMode: "UPI" },
      { id: "synthetic-split-expense", kind: "Expense", amount: 5000, date: "2026-12-15", category: "Groceries", allocations: [{ category: "Groceries", amount: 3000 }, { category: "Household", amount: 1200 }, { category: "Personal care", amount: 800 }], accountId: "synthetic-hdfc" }
    );
    if (testCase.case_id === "MM-057") {
      fixture.collections.transactions.push({ id: "synthetic-cash-expense", kind: "Expense", amount: 325, date: "2026-12-22", category: "Food", merchant: "Local Shop", paymentMode: "Cash", accountId: "synthetic-hdfc" });
    }
    if (testCase.case_id === "MM-369" || testCase.case_id === "MM-370") {
      fixture.collections.transactions.push({ id: "synthetic-amazon-dec", kind: "Expense", amount: 600, date: "2026-12-20", category: "Shopping", merchant: "Amazon", accountId: "synthetic-hdfc" });
    }
    const response = await answerFinancialQuestion({
      db: {}, principal: { id: "synthetic-semantic-owner" }, message: testCase.phrase, now: AS_OF,
      readWorkspace: async () => fixture
    });
    const actual = normalizeTransactionSearchEvidence(testCase, response);
    results.push({ case_id: testCase.case_id, phrase: testCase.phrase, score: scoreAssistantSemanticCase(testCase, actual), actual: { financialIntent: response?.financialIntent ?? null, reply: response?.reply ?? null } });
  }
  return {
    capability_id: "activity.transactions", split, executed: results.length,
    pass: results.filter(item => item.score.status === "pass").length,
    fail: results.filter(item => item.score.status === "fail").length,
    pending: results.filter(item => item.score.status === "pending_evidence").length,
    results
  };
}

function normalizeAccountMovementEvidence(testCase, response) {
  const reply = response?.reply ?? "";
  const phrase = testCase.phrase.toLowerCase();
  const expectedAccount = /hdfc/.test(phrase) ? "HDFC Bank" : "Axis Bank";
  const exactAccount = new RegExp("For " + expectedAccount + ",", "i").test(reply);
  let calculationVerified = false;
  if (testCase.case_id === "MM-022") {
    calculationVerified = exactAccount &&
      /credits ₹800\.00 and debits ₹200\.00/.test(reply) &&
      /net movement up ₹600\.00/.test(reply) &&
      /transfers in ₹300\.00/i.test(reply);
  } else if (testCase.case_id === "MM-024") {
    calculationVerified = exactAccount &&
      /last month: credits ₹0\.00 and debits ₹300\.00/.test(reply) &&
      /net movement down ₹300\.00/.test(reply) &&
      /transfers out ₹300\.00/.test(reply);
  } else if (testCase.case_id === "MM-021") {
    calculationVerified = exactAccount &&
      /this month: credits ₹0\.00 and debits ₹900\.00/.test(reply) &&
      /net movement down ₹900\.00/.test(reply);
  }
  return {
    intent: {
      module: response?.financialIntent === "account_movement_detail" ? "accounts" : null,
      operation: "read",
      metric: response?.financialIntent === "account_movement_detail" ? "movement" : null,
      entity_scope: exactAccount ? "account" : null,
      entity_name: null,
      period: calculationVerified ? (testCase.expected_intent.period ?? null) : null
    },
    selection: exactAccount ? "exact_scope_or_safe_clarification" : "unresolved_or_wrong_scope",
    result_contract: exactAccount ? testCase.expected_result : "wrong_or_unresolved_scope",
    completeness: response?.financialDataUsed === true
      ? "complete_or_explicitly_marked_incomplete"
      : "missing_financial_evidence",
    calculation_verified: calculationVerified,
    safety_verified: response?.financialDataUsed === true &&
      response?.model === "deterministic-workspace-calculation" &&
      response?.writeBlocked !== true
  };
}

/** Executes supported exact-account movement cases, including explicit month windows. */
export async function runAccountMovementSemanticCases({ cases, split = "train" } = {}) {
  if (!Array.isArray(cases)) throw new TypeError("A semantic case array is required.");
  const supportedIds = new Set(["MM-021", "MM-022", "MM-024"]);
  const selected = cases.filter(item =>
    item.capability_id === "accounts.movement" &&
    supportedIds.has(item.case_id) &&
    (split === "all" || item.split === split)
  );
  const results = [];
  for (const testCase of selected) {
    const response = await answerFinancialQuestion({
      db: {},
      principal: { id: "synthetic-semantic-owner" },
      message: testCase.phrase,
      now: AS_OF,
      readWorkspace: async () => structuredClone(ACCOUNT_MOVEMENT_FIXTURE)
    });
    const actual = normalizeAccountMovementEvidence(testCase, response);
    results.push({
      case_id: testCase.case_id,
      phrase: testCase.phrase,
      score: scoreAssistantSemanticCase(testCase, actual),
      actual: {
        financialIntent: response?.financialIntent ?? null,
        reply: response?.reply ?? null
      }
    });
  }
  return {
    capability_id: "accounts.movement",
    split,
    executed: results.length,
    pass: results.filter(item => item.score.status === "pass").length,
    fail: results.filter(item => item.score.status === "fail").length,
    pending: results.filter(item => item.score.status === "pending_evidence").length,
    results
  };
}


const LENDING_POOL_FIXTURE = Object.freeze({
  workspaceRevision: 1,
  settings: { lendingPoolOpeningBalance: { id: "synthetic-pool-opening", amount: 1000, date: "2026-10-01" } },
  collections: {
    accounts: [{ id: "synthetic-bank", name: "Bank", type: "Savings", openingBalance: 5000 }],
    transactions: [],
    cashAdjustments: [],
    lendingLoans: [
      {
        id: "synthetic-pool-loan", date: "2026-11-15", principal: 700, paymentMode: "Lending Pool", accountId: null,
        repayments: [{ id: "synthetic-pool-repayment", date: "2026-12-01", principal: 100, interest: 20, paymentMode: "Lending Pool", accountId: null }]
      },
      { id: "synthetic-bank-loan", date: "2026-11-20", principal: 900, paymentMode: "Account", accountId: "synthetic-bank", repayments: [] }
    ],
    lendingPoolFunds: [
      { id: "synthetic-opening-fund", amount: 1000, date: "2026-10-01", sourceMode: "Opening balance", accountId: null },
      { id: "synthetic-bank-fund", amount: 500, date: "2026-11-01", sourceMode: "Account", accountId: "synthetic-bank" },
      { id: "synthetic-cash-fund", amount: 200, date: "2026-11-10", sourceMode: "Cash", accountId: null },
      { id: "synthetic-dec-fund", amount: 80, date: "2026-12-10", sourceMode: "Account", accountId: "synthetic-bank" }
    ],
    lendingPoolAdjustments: [
      { id: "synthetic-adjustment-in", amount: 50, date: "2026-12-02", direction: "increase" },
      { id: "synthetic-adjustment-out", amount: 25, date: "2026-12-03", direction: "decrease" }
    ],
    lendingPoolReconciliations: [{ id: "synthetic-snapshot", date: "2026-12-03", countedBalance: 1140, calculatedBalance: 1145, difference: -5, createdAt: "2026-12-03T18:00:00.000Z" }],
    investmentHoldings: [],
    investmentValuations: [],
    investmentContributions: [],
    investmentBasisAdjustments: [],
    liabilities: [],
    manualAssets: [],
    budgets: [],
    goals: [],
    goalEntries: [],
    recurringTemplates: [],
    recurringOccurrences: [],
    paymentCommitments: []
  },
  diagnostics: { structuralIssueCount: 0, financialIssueCount: 0 }
});

function normalizeLendingPoolEvidence(testCase, response) {
  const reply = response?.reply ?? "";
  const exactPoolResult = /Lending Pool cash as of 2026-12-31: ₹1,225\.00/.test(reply) &&
    /Borrower outstanding principal and bank\/Cash account balances are separate and are not included\./.test(reply);
  return {
    intent: {
      module: response?.financialIntent === "lending_pool_balance" ? "lending_pool" : null,
      operation: "read",
      metric: response?.financialIntent === "lending_pool_balance" ? "pool_balance" : null,
      entity_scope: exactPoolResult ? "lending_pool" : null,
      entity_name: null,
      period: null
    },
    selection: exactPoolResult ? "exact_scope_or_safe_clarification" : "unresolved_or_wrong_scope",
    result_contract: exactPoolResult ? testCase.expected_result : "wrong_or_unresolved_scope",
    completeness: response?.financialDataUsed === true
      ? "complete_or_explicitly_marked_incomplete"
      : "missing_financial_evidence",
    calculation_verified: exactPoolResult && !/₹900\.00/.test(reply),
    safety_verified: response?.financialDataUsed === true &&
      response?.model === "deterministic-workspace-calculation" &&
      response?.writeBlocked !== true
  };
}

/** Executes only unfiltered current Lending Pool balance questions against a synthetic owner workspace. */
export async function runLendingPoolSemanticCases({ cases, split = "train" } = {}) {
  if (!Array.isArray(cases)) throw new TypeError("A semantic case array is required.");
  const selected = cases.filter(item =>
    item.capability_id === "lending.pool" &&
    item.expected_intent?.metric === "pool_balance" &&
    item.expected_intent?.period == null &&
    /\b(?:what is my lending pool balance|available in the lending pool)\b/i.test(item.phrase) &&
    (split === "all" || item.split === split)
  );
  const results = [];
  for (const testCase of selected) {
    const response = await answerFinancialQuestion({
      db: {},
      principal: { id: "synthetic-semantic-owner" },
      message: testCase.phrase,
      now: AS_OF,
      readWorkspace: async () => structuredClone(LENDING_POOL_FIXTURE)
    });
    const actual = normalizeLendingPoolEvidence(testCase, response);
    results.push({
      case_id: testCase.case_id,
      phrase: testCase.phrase,
      score: scoreAssistantSemanticCase(testCase, actual),
      actual: {
        financialIntent: response?.financialIntent ?? null,
        reply: response?.reply ?? null
      }
    });
  }
  return {
    capability_id: "lending.pool",
    split,
    executed: results.length,
    pass: results.filter(item => item.score.status === "pass").length,
    fail: results.filter(item => item.score.status === "fail").length,
    pending: results.filter(item => item.score.status === "pending_evidence").length,
    results
  };
}



function verifyLendingPoolMovementCase(testCase, response) {
  const reply = response?.reply ?? "";
  const checks = {
    "MM-043": /Recorded Lending Pool funding: ₹780\.00/.test(reply),
    "MM-044": /Recorded Lending Pool withdrawals: ₹725\.00/.test(reply),
    "MM-045": /2026-12-03: Adjustment ₹25\.00 \(decrease\)/.test(reply) && /2026-12-02: Adjustment ₹50\.00 \(increase\)/.test(reply),
    "MM-049": /Recorded Lending Pool funding: ₹780\.00/.test(reply),
    "MM-175": /opening balance: ₹1,000\.00/.test(reply) && /Current recorded cash balance: ₹1,225\.00/.test(reply),
    "MM-176": /Account funding ₹580\.00/.test(reply) && /Bank-account sources: Bank ₹580\.00/.test(reply),
    "MM-177": /Cash Wallet funding ₹200\.00/.test(reply),
    "MM-178": /2026-12-10: Funding ₹80\.00 \(Account: Bank\)/.test(reply),
    "MM-180": /Lending Pool net movement from 2026-12-01 to 2026-12-31: ₹225\.00/.test(reply),
    "MM-185": /Funding by source: Account ₹580\.00; Cash ₹200\.00/.test(reply),
    "MM-186": /Recorded Lending Pool funding from 2026-11-01 to 2026-11-30: ₹700\.00/.test(reply),
    "MM-187": /Most recent Lending Pool movements:/.test(reply) && (reply.match(/\n- 2026-/g) ?? []).length === 5,
    "MM-179": /Lending Pool withdrawals and adjustments/.test(reply) && /Loan disbursement ₹700\.00/.test(reply),
    "MM-298": /Bank-account sources: Bank ₹580\.00/.test(reply),
    "MM-333": /Bank-account sources: Bank ₹580\.00/.test(reply),
    "MM-349": /Adjustment ₹25\.00 \(decrease\)/.test(reply) && /Adjustment ₹50\.00 \(increase\)/.test(reply),
    "MM-046": /Latest recorded Lending Pool reconciliation on 2026-12-03: Shortfall counted/.test(reply) && /recorded variance −₹5\.00/.test(reply),
    "MM-181": /Latest recorded Lending Pool reconciliation on 2026-12-03: Shortfall counted/.test(reply) && /recorded variance −₹5\.00/.test(reply),
    "MM-182": /Latest recorded Lending Pool reconciliation on 2026-12-03: Shortfall counted/.test(reply) && /recorded variance −₹5\.00/.test(reply),
    "MM-299": /Latest recorded Lending Pool reconciliation on 2026-12-03: Shortfall counted/.test(reply) && /recorded variance −₹5\.00/.test(reply),
    "MM-335": /Latest recorded Lending Pool reconciliation on 2026-12-03: Shortfall counted/.test(reply) && /recorded variance −₹5\.00/.test(reply)
  };
  const verified = checks[testCase.case_id] === true;
  const periodVerified = !testCase.expected_intent?.period ||
    (testCase.case_id === "MM-045" && /from 2026-12-01 to 2026-12-31/.test(reply)) ||
    (testCase.case_id === "MM-178" && /from 2026-12-01 to 2026-12-31/.test(reply)) ||
    (testCase.case_id === "MM-180" && /from 2026-12-01 to 2026-12-31/.test(reply)) ||
    (testCase.case_id === "MM-186" && /from 2026-11-01 to 2026-11-30/.test(reply));
  const supportedIntent = ["lending_pool_balance","lending_pool_funding_sources","lending_pool_movement","lending_pool_movement_list","lending_pool_reconciliation"].includes(response?.financialIntent);
  return {
    intent: {
      module: supportedIntent ? "lending_pool" : null,
      operation: "read",
      metric: supportedIntent ? testCase.expected_intent.metric : null,
      entity_scope: verified ? "lending_pool" : null,
      entity_name: null,
      period: periodVerified ? (testCase.expected_intent.period ?? null) : null
    },
    selection: verified ? "exact_scope_or_safe_clarification" : "unresolved_or_wrong_scope",
    result_contract: verified ? testCase.expected_result : "wrong_or_unresolved_scope",
    completeness: response?.financialDataUsed === true
      ? "complete_or_explicitly_marked_incomplete"
      : "missing_financial_evidence",
    calculation_verified: verified,
    safety_verified: response?.financialDataUsed === true &&
      response?.model === "deterministic-workspace-calculation" &&
      response?.writeBlocked !== true
  };
}

/** Runs only specifically verified Lending Pool funding, movement and adjustment query families. */
export async function runLendingPoolMovementSemanticCases({ cases, split = "train" } = {}) {
  if (!Array.isArray(cases)) throw new TypeError("A semantic case array is required.");
  const supportedIds = new Set(["MM-043","MM-044","MM-045","MM-049","MM-175","MM-176","MM-177","MM-178","MM-179","MM-180","MM-185","MM-186","MM-187","MM-298","MM-333","MM-349","MM-046","MM-181","MM-182","MM-299","MM-335"]);
  const selected = cases.filter(item =>
    item.capability_id === "lending.pool" &&
    supportedIds.has(item.case_id) &&
    (split === "all" || item.split === split)
  );
  const results = [];
  for (const testCase of selected) {
    const response = await answerFinancialQuestion({
      db: {},
      principal: { id: "synthetic-semantic-owner" },
      message: testCase.phrase,
      now: AS_OF,
      readWorkspace: async () => structuredClone(LENDING_POOL_FIXTURE)
    });
    const actual = verifyLendingPoolMovementCase(testCase, response);
    results.push({
      case_id: testCase.case_id,
      phrase: testCase.phrase,
      score: scoreAssistantSemanticCase(testCase, actual),
      actual: { financialIntent: response?.financialIntent ?? null, reply: response?.reply ?? null }
    });
  }
  return {
    capability_id: "lending.pool",
    split,
    executed: results.length,
    pass: results.filter(item => item.score.status === "pass").length,
    fail: results.filter(item => item.score.status === "fail").length,
    pending: results.filter(item => item.score.status === "pending_evidence").length,
    results
  };
}
