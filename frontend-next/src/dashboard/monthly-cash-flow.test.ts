import { describe, expect, it } from "vitest";
import { assertMinorUnits } from "../domain/money";
import type { WorkspaceSnapshot } from "../transactions/store";
import { selectMonthlyCashFlowForecast } from "./monthly-cash-flow";

const empty = (): WorkspaceSnapshot => ({
  accounts: [], transactions: [], cashAdjustments: [], reconciliations: [], auditLog: [], cashLegacyReviews: [], dataHealthReviews: [], duplicateReviews: [],
  lendingLoans: [], lendingPoolFunds: [], lendingPoolAdjustments: [], lendingPoolOpeningBalance: null, lendingPoolReconciliations: [],
  budgets: [], goals: [], goalEntries: [], recurringTemplates: [], recurringOccurrences: [], paymentCommitments: [],
  investmentHoldings: [], investmentValuations: [], investmentContributions: [], investmentBasisAdjustments: [], liabilities: [], manualAssets: [], brokerCashAccountIds: [],
});

describe("selectMonthlyCashFlowForecast", () => {
  it("separates paid outflow from unpaid commitments and calculates projected closing balance", () => {
    const data = empty();
    data.transactions = [{ id: "paid", kind: "Expense", amount: 1000, date: "2027-01-01", title: "Rent paid", category: "Home", accountId: "a" }];
    data.paymentCommitments = [{ id: "bill", name: "Electricity", amount: 2000, paidAmount: 500, dueDate: "2027-01-08", status: "partial", kind: "Expense" }];
    data.recurringOccurrences = [{ id: "salary", name: "Salary", amount: 50000, paidAmount: 0, dueDate: "2027-01-05", status: "upcoming", kind: "Income" }];
    const result = selectMonthlyCashFlowForecast(data, "2027-01-02", assertMinorUnits(10000000));
    expect(result.paidOutflowMinor).toBe(100000);
    expect(result.pendingOutflowMinor).toBe(150000);
    expect(result.expectedIncomeMinor).toBe(5000000);
    expect(result.projectedClosingBalanceMinor).toBe(14850000);
    expect(result.totalOutflowMinor).toBe(250000);
  });

  it("counts externally paid commitments as paid without subtracting them again", () => {
    const data = empty();
    data.paymentCommitments = [{ id: "external", name: "Insurance", amount: 1200, paidAmount: 400, dueDate: "2027-01-10", status: "partial", kind: "Expense",
      payments: [{ paymentId: "p1", amount: 400, date: "2027-01-01", source: "external" }] }];
    const result = selectMonthlyCashFlowForecast(data, "2027-01-02", assertMinorUnits(500000));
    expect(result.paidOutflowMinor).toBe(40000);
    expect(result.pendingOutflowMinor).toBe(80000);
    expect(result.totalOutflowMinor).toBe(120000);
    expect(result.projectedClosingBalanceMinor).toBe(420000);
  });

  it("does not count a linked paid transaction again as pending", () => {
    const data = empty();
    data.transactions = [{ id: "planned-paid", kind: "Expense", amount: 300, date: "2027-01-03", title: "Water", category: "Bills", plannedPaymentId: "p1" }];
    data.paymentCommitments = [{ id: "bill", name: "Water", amount: 500, paidAmount: 300, dueDate: "2027-01-03", status: "partial", kind: "Expense",
      payments: [{ paymentId: "p1", amount: 300, date: "2027-01-03", source: "account", transactionId: "planned-paid" }] }];
    const result = selectMonthlyCashFlowForecast(data, "2027-01-02", assertMinorUnits(100000));
    expect(result.pendingOutflowMinor).toBe(50000);
    expect(result.events.filter(item => item.source === "transaction")).toHaveLength(1);
    expect(result.events.find(item => item.source === "transaction")?.amountMinor).toBe(30000);
  });

  it("includes future-dated linked payments in projected outflow while keeping only the unpaid remainder pending", () => {
    const data = empty();
    data.transactions = [{ id: "planned-paid", kind: "Expense", amount: 300, date: "2027-01-06", title: "Water", category: "Bills", plannedPaymentId: "p1" }];
    data.paymentCommitments = [{ id: "bill", name: "Water", amount: 500, paidAmount: 300, dueDate: "2027-01-06", status: "partial", kind: "Expense",
      payments: [{ paymentId: "p1", amount: 300, date: "2027-01-06", source: "account", transactionId: "planned-paid" }] }];
    const result = selectMonthlyCashFlowForecast(data, "2027-01-02", assertMinorUnits(100000));
    expect(result.pendingOutflowMinor).toBe(50000);
    expect(result.projectedClosingBalanceMinor).toBe(50000);
  });

  it("ignores other months, missed commitments and paused templates", () => {
    const data = empty();
    data.paymentCommitments = [{ id: "old", amount: 100, dueDate: "2026-12-30", status: "upcoming", kind: "Expense" }];
    data.recurringOccurrences = [{ id: "missed", amount: 100, dueDate: "2027-01-05", status: "missed", kind: "Expense" }];
    data.recurringTemplates = [{ id: "paused", amount: 100, nextDueDate: "2027-01-06", active: false, kind: "Expense" }];
    const result = selectMonthlyCashFlowForecast(data, "2027-01-02", assertMinorUnits(200000));
    expect(result.pendingOutflowMinor).toBe(0);
    expect(result.events).toHaveLength(0);
  });
});
