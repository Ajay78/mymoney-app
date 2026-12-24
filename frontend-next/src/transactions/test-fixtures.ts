import type { WorkspaceSnapshot } from "./store";

/**
 * Deterministic, synthetic-only FM-01E test workspace.
 * Dates and IDs are fixed so screenshots, manual checks and tests are repeatable.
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
      { id: "test-tx-null-link", kind: "Expense", amount: 125, date: "2026-11-28", title: "Legacy transaction · missing account", category: "Uncategorised", accountId: null, legacyImport: true },
      { id: "test-tx-unknown-kind", kind: "LegacyAdjustment", amount: 400, date: "2026-11-25", title: "Unknown historical kind · review only", category: "Legacy", accountId: null, legacyPayload: { source: "v1-import", preserved: true } },
    ] as WorkspaceSnapshot["transactions"],
    cashAdjustments: [
      { id: "test-cash-adjust-plus", accountId: "test-acc-cash", date: "2026-12-10", direction: "increase", amount: 300, reason: "Physical cash count correction" },
      { id: "test-cash-adjust-minus", accountId: "test-acc-cash", date: "2026-12-12", direction: "decrease", amount: 100, reason: "Small cash shortfall" },
    ],
    reconciliations: [
      { id: "test-recon-hdfc", accountId: "test-acc-hdfc", date: "2026-12-20", actualBalance: 237600, appBalance: 237600, difference: 0 },
    ],
    auditLog: [],
    lendingLoans: [
      {
        id: "test-loan-active", borrower: "Rohan Mehta", borrowerPhone: "9000000001", purpose: "Personal loan", principal: 12000,
        date: "2026-11-01", monthlyInterestRate: 3, paymentMode: "Account", accountId: "test-acc-hdfc", balanceAffecting: true,
        repayments: [
          { id: "test-repay-1", principal: 3000, interest: 360, interestDue: 360, interestMonths: 1, date: "2026-12-01", paymentMode: "Account", accountId: "test-acc-axis", balanceAffecting: true },
          { id: "test-repay-2", principal: 2000, interest: 180, interestDue: 180, interestMonths: 0.5, date: "2026-12-15", paymentMode: "Cash", accountId: "test-acc-cash", balanceAffecting: false, cashBalanceTreatment: "exclude" },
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
  };
}
