import { describe, expect, it } from "vitest";
import { createFullTestSnapshot } from "../transactions/test-fixtures";
import { selectWealthModel } from "./wealth";

describe("Wealth projection", () => {
  it("consolidates each canonical asset and liability source once", () => {
    const workspace = createFullTestSnapshot();
    workspace.accounts = workspace.accounts.filter(account => account.id !== "test-acc-no-date" && account.id !== "test-acc-delete-safe");
    // Keep this a clean-source reconciliation case; the full fixture intentionally
    // includes legacy rows that should trigger the review banner.
    workspace.transactions = workspace.transactions.filter(transaction => !["test-tx-null-link", "test-tx-unknown-kind"].includes(transaction.id));
    workspace.brokerCashAccountIds = ["test-acc-invest"];
    const model = selectWealthModel(workspace, "2026-12-27");
    expect(model.holdingsPaise).toBeGreaterThan(0);
    expect(model.manualAssetsPaise).toBeGreaterThan(0);
    expect(model.lendingReceivablesPaise).toBeGreaterThan(0);
    expect(model.liabilitiesPaise).toBeGreaterThan(0);
    expect(model.totals.partial).toBe(false);
    expect(model.totals.netWorthPaise).toBe(model.totals.assetsPaise - model.totals.liabilitiesPaise);
  });

  it("excludes an unclassified Investment account balance and marks Wealth partial", () => {
    const workspace = createFullTestSnapshot();
    workspace.accounts = workspace.accounts.filter(account => account.id !== "test-acc-no-date" && account.id !== "test-acc-delete-safe");
    workspace.brokerCashAccountIds = [];
    const model = selectWealthModel(workspace, "2026-12-27");
    expect(model.brokerAccounts.find(account => account.id === "test-acc-invest")?.classified).toBe(false);
    expect(model.brokerCashPaise).toBe(0);
    expect(model.totals.partial).toBe(true);
    expect(model.issues.some(issue => issue.includes("broker cash"))).toBe(true);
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