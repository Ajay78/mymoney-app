import { describe, expect, it } from "vitest";
import { assertDateOnly } from "../domain/dates";
import { minorUnitsToRupeeNumber } from "../domain/money";
import { getWorkspaceSnapshot, resetTransactionWorkspaceStore, type WorkspaceSnapshot } from "../transactions/store";
import { selectDashboardModel } from "./selectors";

const today = assertDateOnly("2026-12-24");
const cloneWorkspace = (): WorkspaceSnapshot => JSON.parse(JSON.stringify(getWorkspaceSnapshot())) as WorkspaceSnapshot;

describe("selectDashboardModel", () => {
  it("derives balances and flow from canonical staging workspace records", () => {
    resetTransactionWorkspaceStore();
    const model = selectDashboardModel(getWorkspaceSnapshot(), "This month", today);
    expect(minorUnitsToRupeeNumber(model.totals.incomeMinor)).toBe(50000);
    expect(minorUnitsToRupeeNumber(model.totals.expensesMinor)).toBe(15500);
    expect(minorUnitsToRupeeNumber(model.totals.investmentsMinor)).toBe(0);
    expect(minorUnitsToRupeeNumber(model.totals.surplusMinor)).toBe(34500);
    expect(minorUnitsToRupeeNumber(model.bankBalanceMinor)).toBe(234500);
    expect(minorUnitsToRupeeNumber(model.cashBalanceMinor)).toBe(8650);
    expect(minorUnitsToRupeeNumber(model.trackedAccountTotalMinor)).toBe(243150);
    expect(model.poolBalanceMinor).toBeNull();
  });

  it("filters periods by actual effective date and excludes future-dated entries", () => {
    resetTransactionWorkspaceStore();
    const workspace = cloneWorkspace();
    workspace.transactions.push({ id: "future-income", kind: "Income", amount: 90000, date: "2026-12-31", title: "Future income", category: "Salary", accountId: "acc-bank-1" });
    const current = selectDashboardModel(workspace, "This month", today);
    const previous = selectDashboardModel(workspace, "Previous month", today);
    expect(minorUnitsToRupeeNumber(current.totals.incomeMinor)).toBe(50000);
    expect(minorUnitsToRupeeNumber(previous.totals.incomeMinor)).toBe(0);
    expect(current.recentActivity.some((item) => item.id === "future-income")).toBe(false);
  });

  it("includes Lending principal and matched interest exactly once in account balance", () => {
    resetTransactionWorkspaceStore();
    const workspace = cloneWorkspace();
    workspace.lendingLoans = [{
      id: "loan-1", borrower: "Ravi", date: "2026-12-04", principal: 10000,
      accountId: "acc-bank-1", paymentMode: "Account", balanceAffecting: true,
      repayments: [{ id: "repay-1", date: "2026-12-10", principal: 2000, interest: 100, accountId: "acc-bank-1", paymentMode: "Account", balanceAffecting: true }],
    }];
    workspace.transactions.push({
      id: "interest-1", kind: "Income", amount: 100, date: "2026-12-10",
      title: "Interest from Ravi", category: "Interest Received", accountId: "acc-bank-1",
      lendingLoanId: "loan-1", lendingRepaymentId: "repay-1",
    });
    const model = selectDashboardModel(workspace, "This month", today);
    expect(minorUnitsToRupeeNumber(model.bankBalanceMinor)).toBe(226600);
    expect(model.recentActivity.filter((item) => item.id === "interest-1")).toHaveLength(1);
    expect(model.recentActivity.some((item) => item.id === "loan-loan-1")).toBe(true);
    expect(model.recentActivity.some((item) => item.id === "repayment-repay-1")).toBe(true);
  });

  it("keeps Lending Pool separate from account totals", () => {
    resetTransactionWorkspaceStore();
    const workspace = cloneWorkspace();
    workspace.lendingPoolFunds = [{ id: "fund-1", amount: 5000, date: "2026-12-05", sourceMode: "Cash", balanceAffecting: true }];
    const model = selectDashboardModel(workspace, "This month", today);
    expect(minorUnitsToRupeeNumber(model.trackedAccountTotalMinor)).toBe(243150);
    expect(model.poolBalanceMinor === null ? null : minorUnitsToRupeeNumber(model.poolBalanceMinor)).toBe(5000);
  });
});
