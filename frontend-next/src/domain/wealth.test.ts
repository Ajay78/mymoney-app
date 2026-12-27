import { describe, expect, it } from "vitest";
import { createFullTestSnapshot } from "../transactions/test-fixtures";
import { selectUpcomingCommitments, selectWealthModel } from "./wealth";

describe("Wealth projection", () => {
  it("consolidates each canonical asset and liability source once", () => {
    const workspace = createFullTestSnapshot();
    workspace.accounts = workspace.accounts.filter(account => account.id !== "test-acc-no-date" && account.id !== "test-acc-delete-safe");
    // Build a clean canonical slice; the full demo fixture intentionally includes
    // legacy review rows and is covered by the partial-projection test below.
    workspace.transactions = workspace.transactions.filter(transaction => ["test-tx-salary", "test-tx-household", "test-tx-transfer", "test-tx-investment"].includes(transaction.id));
    workspace.cashAdjustments = [];
    workspace.lendingLoans = [{
      id: "wealth-loan-clean", borrower: "Clean fixture", principal: 10000, date: "2026-11-01",
      monthlyInterestRate: 3, paymentMode: "Account", accountId: "test-acc-hdfc", balanceAffecting: true, repayments: [],
    }];
    workspace.lendingPoolFunds = [];
    workspace.lendingPoolAdjustments = [];
    workspace.lendingPoolOpeningBalance = null;
    workspace.lendingPoolReconciliations = [];
    const model = selectWealthModel(workspace, "2026-12-27");
    expect(model.holdingsPaise).toBeGreaterThan(0);
    expect(model.manualAssetsPaise).toBeGreaterThan(0);
    expect(model.lendingReceivablesPaise).toBeGreaterThan(0);
    expect(model.liabilitiesPaise).toBeGreaterThan(0);
    expect(model.totals.partial).toBe(false);
    expect(model.totals.netWorthPaise).toBe(model.totals.assetsPaise - model.totals.liabilitiesPaise);
  });

  it("uses recorded holdings as the sole investment valuation source without broker classification", () => {
    const workspace = createFullTestSnapshot();
    workspace.accounts = workspace.accounts.filter(account => account.id !== "test-acc-no-date" && account.id !== "test-acc-delete-safe");
    workspace.transactions = workspace.transactions.filter(transaction => ["test-tx-salary", "test-tx-household", "test-tx-transfer", "test-tx-investment"].includes(transaction.id));
    workspace.cashAdjustments = [];
    workspace.lendingLoans = [{
      id: "wealth-loan-clean", borrower: "Clean fixture", principal: 10000, date: "2026-11-01",
      monthlyInterestRate: 3, paymentMode: "Account", accountId: "test-acc-hdfc", balanceAffecting: true, repayments: [],
    }];
    workspace.lendingPoolFunds = [];
    workspace.lendingPoolAdjustments = [];
    workspace.lendingPoolOpeningBalance = null;
    workspace.lendingPoolReconciliations = [];
    workspace.brokerCashAccountIds = [];
    const model = selectWealthModel(workspace, "2026-12-27");
    expect(model.holdingsPaise).toBeGreaterThan(0);
    expect(model.totals.assetsPaise).toBe(model.bankCashPaise + model.holdingsPaise + model.manualAssetsPaise + model.lendingReceivablesPaise);
    expect(model.totals.partial).toBe(false);
    expect(model.issues).toHaveLength(0);
  });

  it("does not count the Lending Pool or planned commitments as additional assets or liabilities", () => {
    const workspace = createFullTestSnapshot();
    workspace.accounts = workspace.accounts.filter(account => account.id !== "test-acc-no-date" && account.id !== "test-acc-delete-safe");
    workspace.brokerCashAccountIds = ["test-acc-invest"];
    const before = selectWealthModel(workspace, "2026-12-27");
    workspace.lendingPoolOpeningBalance = { id: "pool-opening-test", amount: 99999999, date: "2026-01-01" };
    workspace.paymentCommitments = [{ id: "commitment-test", amount: 99999999, dueDate: "2026-12-28", status: "pending" }];
    const after = selectWealthModel(workspace, "2026-12-27");
    expect(after.totals.assetsPaise).toBe(before.totals.assetsPaise);
    expect(after.totals.liabilitiesPaise).toBe(before.totals.liabilitiesPaise);
  });

  it("marks Wealth partial when canonical account or ledger projections have issues", () => {
    const workspace = createFullTestSnapshot();
    workspace.accounts = workspace.accounts.filter(account => account.id !== "test-acc-no-date" && account.id !== "test-acc-delete-safe");
    workspace.brokerCashAccountIds = ["test-acc-invest"];
    workspace.accounts[0] = { ...workspace.accounts[0], openingBalance: "not-a-number" as never };
    const model = selectWealthModel(workspace, "2026-12-27");
    expect(model.issues.some(issue => issue.includes("projection issue"))).toBe(true);
    expect(model.totals.partial).toBe(true);
  });

});