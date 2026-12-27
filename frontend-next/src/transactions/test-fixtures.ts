import type { WorkspaceSnapshot } from "./store";
import { rupeesToMinorUnits } from "../domain/money";

/**
 * Deterministic, synthetic-only FM-01E test workspace.
 * The 37 transaction events span the year so timelines and projections are not sparse.
 * Dates and IDs are fixed so screenshots, manual checks and tests are repeatable across resets.
 */
export function createFullTestSnapshot(): WorkspaceSnapshot {
  return {
    accounts: [
      { id: "test-acc-hdfc", name: "HDFC Salary", institution: "HDFC", type: "Savings", openingBalance: 180000, openingDate: "2026-01-01", purpose: "Salary and household" },
      { id: "test-acc-axis", name: "Axis Savings", institution: "Axis", type: "Savings", openingBalance: 65000, openingDate: "2026-02-01", purpose: "Savings and transfers" },
      { id: "test-acc-cash", name: "Cash Wallet", institution: "Cash", type: "Cash", openingBalance: 12000, openingDate: "2026-01-01", purpose: "Physical cash" },
      { id: "test-acc-invest", name: "Investment Account", institution: "Kotak", type: "Investment", openingBalance: 40000, openingDate: "2026-01-01", purpose: "Investments" },
      { id: "test-acc-no-date", name: "Legacy account · date review", institution: "Other", type: "Savings", openingBalance: 9000, openingDate: null, purpose: "Legacy compatibility review" },
      { id: "test-acc-delete-safe", name: "Unlinked test account", institution: "Federal Bank", type: "Savings", openingBalance: 5000, openingDate: "2026-01-01", purpose: "Deletion test · no references" },
    ],
    transactions: [
      { id: "test-tx-salary", kind: "Income", amount: 85000, date: "2026-12-01", title: "December salary", category: "Salary", accountId: "test-acc-hdfc" },
      { id: "test-tx-household", kind: "Expense", amount: 12400, date: "2026-12-03", title: "Household expenses", category: "Home & Rent", accountId: "test-acc-hdfc" },
      { id: "test-tx-transfer", kind: "Transfer", amount: 15000, date: "2026-12-05", title: "Monthly savings transfer", category: "Transfer", accountId: "test-acc-hdfc", toAccountId: "test-acc-axis" },
      { id: "test-tx-investment", kind: "Investment", amount: 5000, date: "2026-12-07", title: "Mutual fund SIP", category: "Mutual Funds / SIP", accountId: "test-acc-invest" },
      { id: "test-tx-cash-expense", kind: "Expense", amount: 650, date: "2026-12-08", title: "Local groceries · cash", category: "Groceries", accountId: "test-acc-cash", paymentMode: "Cash" },
      { id: "test-tx-linked-interest", kind: "Income", amount: 360, date: "2026-12-01", title: "Interest from Rohan", category: "Interest Received", accountId: "test-acc-axis", lendingLoanId: "test-loan-active", lendingRepaymentId: "test-repay-1", systemManaged: true, linkedRecordType: "lending", notes: "Synthetic linked interest record" },
      { id: "test-tx-cash-unlinked", kind: "Expense", amount: 275, date: "2026-12-09", title: "Historical cash expense · unlinked", category: "Other Expenses", accountId: null, paymentMode: "Cash", cashBalanceTreatment: "exclude", legacySourceId: "legacy-cash-001" },
      { id: "test-tx-repayment-interest", kind: "Income", amount: 180, date: "2026-12-15", title: "Interest from Rohan · historical Cash", category: "Interest Received", accountId: null, paymentMode: "Cash", cashBalanceTreatment: "exclude", lendingLoanId: "test-loan-active", lendingRepaymentId: "test-repay-2", systemManaged: true, linkedRecordType: "lending" },
      { id: "test-tx-null-link", kind: "Expense", amount: 125, date: "2026-11-28", title: "Legacy transaction · missing account", category: "Uncategorised", accountId: null, legacyImport: true },
      { id: "test-tx-unknown-kind", kind: "LegacyAdjustment", amount: 400, date: "2026-11-25", title: "Unknown historical kind · review only", category: "Legacy", accountId: null, legacyPayload: { source: "v1-import", preserved: true } },

      { id: "test-tx-salary-jan", kind: "Income", amount: 72000, date: "2026-01-05", title: "January salary", category: "Salary", accountId: "test-acc-hdfc" },
      { id: "test-tx-salary-feb", kind: "Income", amount: 72000, date: "2026-02-05", title: "February salary", category: "Salary", accountId: "test-acc-hdfc" },
      { id: "test-tx-salary-mar", kind: "Income", amount: 75000, date: "2026-03-05", title: "March salary", category: "Salary", accountId: "test-acc-hdfc" },
      { id: "test-tx-salary-apr", kind: "Income", amount: 75000, date: "2026-04-05", title: "April salary", category: "Salary", accountId: "test-acc-hdfc" },
      { id: "test-tx-salary-may", kind: "Income", amount: 75000, date: "2026-05-05", title: "May salary", category: "Salary", accountId: "test-acc-hdfc" },
      { id: "test-tx-salary-jun", kind: "Income", amount: 75000, date: "2026-06-05", title: "June salary", category: "Salary", accountId: "test-acc-hdfc" },
      { id: "test-tx-salary-jul", kind: "Income", amount: 78000, date: "2026-07-05", title: "July salary", category: "Salary", accountId: "test-acc-hdfc" },
      { id: "test-tx-salary-aug", kind: "Income", amount: 78000, date: "2026-08-05", title: "August salary", category: "Salary", accountId: "test-acc-hdfc" },
      { id: "test-tx-salary-sep", kind: "Income", amount: 78000, date: "2026-09-05", title: "September salary", category: "Salary", accountId: "test-acc-hdfc" },
      { id: "test-tx-salary-oct", kind: "Income", amount: 80000, date: "2026-10-05", title: "October salary", category: "Salary", accountId: "test-acc-hdfc" },
      { id: "test-tx-salary-nov", kind: "Income", amount: 80000, date: "2026-11-05", title: "November salary", category: "Salary", accountId: "test-acc-hdfc" },
      { id: "test-tx-groceries-jan", kind: "Expense", amount: 3500, date: "2026-01-10", title: "Monthly groceries", category: "Groceries", accountId: "test-acc-hdfc" },
      { id: "test-tx-electricity-feb", kind: "Expense", amount: 2400, date: "2026-02-12", title: "Electricity bill", category: "Utilities & Bills", accountId: "test-acc-hdfc" },
      { id: "test-tx-fuel-mar", kind: "Expense", amount: 1600, date: "2026-03-15", title: "Fuel and transport", category: "Transport & Fuel", accountId: "test-acc-hdfc" },
      { id: "test-tx-health-apr", kind: "Expense", amount: 4500, date: "2026-04-10", title: "Healthcare expense", category: "Healthcare & Medicines", accountId: "test-acc-hdfc" },
      { id: "test-tx-shopping-may", kind: "Expense", amount: 6800, date: "2026-05-20", title: "Online shopping", category: "Shopping", accountId: "test-acc-hdfc" },
      { id: "test-tx-internet-jun", kind: "Expense", amount: 1200, date: "2026-06-12", title: "Internet bill", category: "Mobile & Internet", accountId: "test-acc-hdfc" },
      { id: "test-tx-travel-jul", kind: "Expense", amount: 9000, date: "2026-07-15", title: "Weekend travel", category: "Travel", accountId: "test-acc-hdfc" },
      { id: "test-tx-dining-aug", kind: "Expense", amount: 2500, date: "2026-08-12", title: "Dining out", category: "Food & Dining", accountId: "test-acc-hdfc" },
      { id: "test-tx-insurance-sep", kind: "Expense", amount: 7200, date: "2026-09-15", title: "Insurance premium", category: "Insurance", accountId: "test-acc-hdfc" },
      { id: "test-tx-solar-oct", kind: "Expense", amount: 6350, date: "2026-10-05", title: "Solar EMI", category: "EMI & Loan Payments", accountId: "test-acc-hdfc" },
      { id: "test-tx-groceries-nov", kind: "Expense", amount: 4200, date: "2026-11-10", title: "Monthly groceries", category: "Groceries", accountId: "test-acc-hdfc" },
      { id: "test-tx-ppf-may", kind: "Investment", amount: 3000, date: "2026-05-25", title: "PPF contribution", category: "PPF / EPF / NPS", accountId: "test-acc-invest" },
      { id: "test-tx-stocks-sep", kind: "Investment", amount: 2500, date: "2026-09-18", title: "Manual stock investment", category: "Stocks / ETFs", accountId: "test-acc-invest" },
      { id: "test-tx-transfer-jul", kind: "Transfer", amount: 10000, date: "2026-07-20", title: "Savings transfer to Axis", category: "Transfer", accountId: "test-acc-hdfc", toAccountId: "test-acc-axis" },
      { id: "test-tx-transfer-oct", kind: "Transfer", amount: 3000, date: "2026-10-22", title: "Transfer back to salary account", category: "Transfer", accountId: "test-acc-axis", toAccountId: "test-acc-hdfc" },
      { id: "test-tx-cash-feb", kind: "Expense", amount: 500, date: "2026-02-18", title: "Local market purchase", category: "Groceries", accountId: "test-acc-cash", paymentMode: "Cash" },
      { id: "test-tx-cash-oct", kind: "Expense", amount: 300, date: "2026-10-11", title: "Auto fare", category: "Transport & Fuel", accountId: "test-acc-cash", paymentMode: "Cash" },
    ] as WorkspaceSnapshot["transactions"],
    dataHealthReviews: [],
    duplicateReviews: [],
    cashAdjustments: [
      { id: "test-cash-adjust-plus", accountId: "test-acc-cash", date: "2026-12-10", direction: "increase", amount: 300, reason: "Physical cash count correction" },
      { id: "test-cash-adjust-minus", accountId: "test-acc-cash", date: "2026-12-12", direction: "decrease", amount: 100, reason: "Small cash shortfall" },
    ],
    reconciliations: [
      { id: "test-recon-hdfc", accountId: "test-acc-hdfc", date: "2026-12-20", actualBalance: 237600, appBalance: 237600, difference: 0 },
    ],
    auditLog: [],
    cashLegacyReviews: [],
    lendingLoans: [
      {
        id: "test-loan-active", borrower: "Rohan Mehta", borrowerPhone: "9000000001", purpose: "Personal loan", principal: 12000,
        date: "2026-11-01", monthlyInterestRate: 3, paymentMode: "Account", accountId: "test-acc-hdfc", balanceAffecting: true,
        repayments: [
          { id: "test-repay-1", principal: 3000, interest: 360, interestDue: 360, interestMonths: 1, date: "2026-12-01", paymentMode: "Account", accountId: "test-acc-axis", balanceAffecting: true },
          { id: "test-repay-2", principal: 2000, interest: 180, interestDue: 180, interestMonths: 0.5, date: "2026-12-15", paymentMode: "Cash", accountId: null, balanceAffecting: true, cashBalanceTreatment: "exclude" },
        ],
      },
      {
        id: "test-loan-pool", borrower: "Neha Kulkarni", borrowerPhone: "9000000002", purpose: "Short-term advance", principal: 5000,
        date: "2026-11-20", monthlyInterestRate: 2, paymentMode: "Lending Pool", accountId: null, balanceAffecting: true,
        repayments: [
          { id: "test-repay-pool", principal: 1000, interest: 100, interestDue: 100, interestMonths: 1, date: "2026-12-10", paymentMode: "Lending Pool", accountId: null, balanceAffecting: true },
        ],
      },
      {
        id: "test-loan-settled", borrower: "Amit Shah", borrowerPhone: "9000000003", purpose: "Settled loan test", principal: 2500,
        date: "2026-09-01", monthlyInterestRate: 0, paymentMode: "Account", accountId: "test-acc-axis", balanceAffecting: true,
        repayments: [{ id: "test-repay-settled", principal: 2500, interest: 0, date: "2026-10-01", paymentMode: "Account", accountId: "test-acc-hdfc", balanceAffecting: true }],
      },
      {
        id: "test-loan-ajay-main", borrower: "Ajay Ingole", borrowerPhone: "9000000010", purpose: "Personal", principal: 50000,
        date: "2026-12-02", monthlyInterestRate: 3, paymentMode: "Account", accountId: "test-acc-hdfc", balanceAffecting: true,
        repayments: [
          { id: "test-ajay-interest-only", principal: 0, interest: 3500, interestDue: 0, interestMonths: 0.5, date: "2026-12-16", paymentMode: "Cash", accountId: null, balanceAffecting: true },
          { id: "test-ajay-partial", principal: 23000, interest: 6000, interestDue: 690, interestMonths: 1, date: "2026-12-26", paymentMode: "Account", accountId: "test-acc-axis", balanceAffecting: true },
        ],
      },
      {
        id: "test-loan-ajay-second", borrower: "Ajay Ingole", borrowerPhone: "9000000010", purpose: "Emergency", principal: 12000,
        date: "2026-10-31", monthlyInterestRate: 2, paymentMode: "Lending Pool", accountId: null, balanceAffecting: true,
        repayments: [{ id: "test-ajay-advance", principal: 0, interest: 1800, interestDue: 0, interestMonths: 3, date: "2026-12-01", paymentMode: "Lending Pool", accountId: null, balanceAffecting: true }],
      },
      {
        id: "test-loan-neha-credit", borrower: "Neha Kulkarni", borrowerPhone: "9000000002", purpose: "Education", principal: 8000,
        date: "2026-11-30", monthlyInterestRate: 2.5, paymentMode: "Account", accountId: "test-acc-axis", balanceAffecting: true,
        repayments: [{ id: "test-neha-advance", principal: 0, interest: 1200, interestDue: 0, interestMonths: 1, date: "2026-12-20", paymentMode: "Account", accountId: "test-acc-hdfc", balanceAffecting: true }],
      },
    ],
    lendingPoolFunds: [
      { id: "test-pool-fund-account", amount: 10000, date: "2026-11-01", sourceMode: "Account", accountId: "test-acc-hdfc", note: "Synthetic account-funded pool contribution", balanceAffecting: true },
      { id: "test-pool-fund-cash", amount: 3000, date: "2026-11-05", sourceMode: "Cash", accountId: null, note: "Synthetic cash-funded pool contribution", balanceAffecting: true },
    ],
    lendingPoolAdjustments: [
      { id: "test-pool-adjustment", amount: 500, direction: "increase", date: "2026-12-12", note: "Synthetic pool correction" },
    ],
    lendingPoolOpeningBalance: { id: "test-pool-opening", amount: 15000, date: "2026-01-01", note: "Synthetic opening pool balance", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" },
    lendingPoolReconciliations: [
      { id: "test-pool-recon", date: "2026-12-20", countedBalance: 22000, calculatedBalance: 22000, difference: 0, createdAt: "2026-12-20T10:00:00.000Z" },
    ],
    budgets: [
      { id: "test-budget-overall", month: "2026-12", category: "__overall__", amount: 30000 },
      { id: "test-budget-household", month: "2026-12", category: "Household", amount: 15000 },
    ],
    goals: [{ id: "test-goal-emergency", name: "Emergency fund", target: 150000, saved: 45000, targetDate: "2027-12-31", monthlyContribution: 10000, planStartDate: "2026-12-01", planStartSaved: 45000 }],
    goalEntries: [],
    recurringTemplates: [
      { id: "test-recurring-electricity", name: "Electricity", title: "Electricity bill", amount: 1800, kind: "Expense", category: "Utilities", accountId: "test-acc-hdfc", frequency: "monthly", nextDue: "2027-01-08", startDate: "2026-12-08", endMode: "forever", active: true },
      { id: "test-recurring-home-emi", name: "Home loan EMI", title: "Home loan EMI", amount: 38284, kind: "Expense", category: "Loan EMI", accountId: "test-acc-hdfc", frequency: "monthly", nextDue: "2027-01-05", startDate: "2026-01-05", endMode: "forever", active: true, liabilityId: "test-liability-home" },
    ],
    recurringOccurrences: [],
    paymentCommitments: [{ id: "test-commitment-insurance", name: "Quarterly insurance", amount: 7300, dueDate: "2027-01-15", category: "Insurance", accountId: "test-acc-hdfc", status: "pending", notes: "Synthetic reminder only" }],
    manualAssets: [
      { id: "test-asset-home", name: "Sample residential property", category: "Property", valuePaise: rupeesToMinorUnits(4200000), valuationDate: "2026-12-20", note: "Synthetic manual estimate" },
      { id: "test-asset-other", name: "Sample household valuables", category: "Other", valuePaise: rupeesToMinorUnits(85000), valuationDate: "2026-12-20", note: "Synthetic example" },
    ],
    brokerCashAccountIds: [],
    liabilities: [
      { id: "test-liability-home", name: "Sample Home Loan", type: "Home loan", outstandingPaise: rupeesToMinorUnits(3450000), annualRateBasisPoints: 1085, emiPaise: rupeesToMinorUnits(38284), remainingMonths: 204, monthlyExtraPaise: rupeesToMinorUnits(0), annualExtraPaise: rupeesToMinorUnits(150000), recurringTemplateId: "test-recurring-home-emi", balanceHistory: [{ id: "test-liability-home-opening", date: "2026-12-01", amountPaise: rupeesToMinorUnits(3450000) }], baseline: { date: "2026-12-01", openingOutstandingPaise: rupeesToMinorUnits(3450000), terms: { outstandingPaise: rupeesToMinorUnits(3450000), annualRateBasisPoints: 1085, emiPaise: rupeesToMinorUnits(38284), monthlyExtraPaise: rupeesToMinorUnits(0), annualExtraPaise: rupeesToMinorUnits(150000) } } },
      { id: "test-liability-personal", name: "Sample Personal Loan", type: "Personal loan", outstandingPaise: rupeesToMinorUnits(185000), annualRateBasisPoints: 1450, emiPaise: rupeesToMinorUnits(12500), remainingMonths: 18, monthlyExtraPaise: rupeesToMinorUnits(500), annualExtraPaise: rupeesToMinorUnits(0), balanceHistory: [] },
    ],
    investmentHoldings: [
      { id: "test-holding-index", name: "Sample Nifty Index Fund", type: "Mutual Fund", openingInvestedPaise: rupeesToMinorUnits(150000), openingValuePaise: rupeesToMinorUnits(160000), openingValuationDate: "2026-01-01", openingValuationCreatedAt: "2026-01-01T00:00:00.000Z" },
      { id: "test-holding-ppf", name: "Sample PPF Account", type: "EPF/PPF", openingInvestedPaise: rupeesToMinorUnits(30000), openingValuePaise: rupeesToMinorUnits(32000), openingValuationDate: "2026-01-01", openingValuationCreatedAt: "2026-01-01T00:00:00.000Z" },
      { id: "test-holding-stock", name: "Sample Bluechip Ltd.", type: "Stocks", openingInvestedPaise: rupeesToMinorUnits(25000), openingValuePaise: rupeesToMinorUnits(27000), openingValuationDate: "2026-01-01", openingValuationCreatedAt: "2026-01-01T00:00:00.000Z" },
    ],
    investmentValuations: [
      { id: "test-valuation-index", holdingId: "test-holding-index", effectiveDate: "2026-12-20", createdAt: "2026-12-20T10:00:00.000Z", valuePaise: rupeesToMinorUnits(168500), note: "Synthetic month-end valuation" },
      { id: "test-valuation-ppf", holdingId: "test-holding-ppf", effectiveDate: "2026-12-20", createdAt: "2026-12-20T10:05:00.000Z", valuePaise: rupeesToMinorUnits(35500), note: "Synthetic statement value" },
      { id: "test-valuation-stock", holdingId: "test-holding-stock", effectiveDate: "2026-12-20", createdAt: "2026-12-20T10:10:00.000Z", valuePaise: rupeesToMinorUnits(29200), note: "Synthetic manual market value" },
    ],
    investmentContributions: [
      { id: "test-contribution-sip", holdingId: "test-holding-index", transactionId: "test-tx-investment", date: "2026-12-07", createdAt: "2026-12-07T10:00:00.000Z", amountPaise: rupeesToMinorUnits(5000) },
      { id: "test-contribution-ppf", holdingId: "test-holding-ppf", transactionId: "test-tx-ppf-may", date: "2026-05-25", createdAt: "2026-05-25T10:00:00.000Z", amountPaise: rupeesToMinorUnits(3000) },
      { id: "test-contribution-stock", holdingId: "test-holding-stock", transactionId: "test-tx-stocks-sep", date: "2026-09-18", createdAt: "2026-09-18T10:00:00.000Z", amountPaise: rupeesToMinorUnits(2500) },
    ],
    investmentBasisAdjustments: [],
  };
}
