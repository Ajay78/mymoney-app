import { describe, expect, it } from "vitest";
import type { Transaction } from "./ledger";
import { buildLifetimeTotals, buildRecurringMonthlyEstimate, buildReportAlerts, buildReportMonth, buildSixMonthTrend, reportCsvRows } from "./reports";

const tx = (id: string, kind: string, amount: number, date: string, category = "General", extra: Partial<Transaction> = {}): Transaction =>
  ({ id, kind, amount, date, category, title: id, ...extra });

describe("FM-01I report selectors", () => {
  it("separates income, expenses, investments and transfers", () => {
    const rows = [
      tx("income", "Income", 10000, "2026-12-01"),
      tx("expense", "Expense", 2500, "2026-12-02"),
      tx("investment", "Investment", 1000, "2026-12-03"),
      tx("transfer", "Transfer", 5000, "2026-12-04"),
    ];
    const report = buildReportMonth(rows, "2026-12", "2026-12-27");
    expect(report.incomePaise).toBe(1000000);
    expect(report.expensePaise).toBe(250000);
    expect(report.investmentPaise).toBe(100000);
    expect(report.freeSurplusPaise).toBe(650000);
    expect(report.rows).toHaveLength(4);
  });

  it("counts a split expense once overall and allocates its category shares", () => {
    const report = buildReportMonth([
      tx("split", "Expense", 1000, "2026-12-03", "Food", {
        allocations: [{ category: "Food", amount: 600 }, { category: "Travel", amount: 400 }],
      }),
    ], "2026-12", "2026-12-27");
    expect(report.expensePaise).toBe(100000);
    expect(report.categoryTotals).toEqual([
      { category: "Food", amountPaise: 60000, count: 1 },
      { category: "Travel", amountPaise: 40000, count: 1 },
    ]);
  });

  it("excludes future-dated transactions from current-month and lifetime actual totals", () => {
    const transactions = [
      tx("past", "Expense", 100, "2026-12-29"),
      tx("future", "Expense", 900, "2026-12-31"),
      tx("future-income", "Income", 5000, "2027-01-02"),
    ];
    const current = buildReportMonth(transactions, "2026-12", "2026-12-30");
    expect(current.expensePaise).toBe(10000);
    expect(current.rows.map((row) => row.id)).toEqual(["past"]);
    expect(buildLifetimeTotals(transactions, "2026-12-30").expense).toBe(10000);
    expect(buildSixMonthTrend(transactions, "2026-12", "2026-12-30")[5].expense).toBe(10000);
  });

  it("keeps uncategorised expense allocations visible outside named categories", () => {
    const report = buildReportMonth([
      tx("unknown-category", "Expense", 125, "2026-12-09", "Uncategorised"),
    ], "2026-12", "2026-12-27");
    expect(report.expensePaise).toBe(12500);
    expect(report.uncategorisedPaise).toBe(12500);
    expect(report.uncategorisedCount).toBe(1);
    expect(report.categoryTotals).toHaveLength(0);
  });

  it("uses elapsed days for the current month and full days for historical leap February", () => {
    const current = buildReportMonth([tx("today", "Expense", 270, "2026-12-27")], "2026-12", "2026-12-27");
    const historical = buildReportMonth([tx("leap", "Expense", 290, "2024-02-29")], "2024-02", "2026-12-27");
    expect(current.elapsedDays).toBe(27);
    expect(current.dailyAveragePaise).toBe(1000);
    expect(historical.elapsedDays).toBe(29);
    expect(historical.dailyAveragePaise).toBe(1000);
  });

  it("does not invent savings rates when income is zero", () => {
    const report = buildReportMonth([tx("expense", "Expense", 500, "2026-12-01")], "2026-12", "2026-12-27");
    expect(report.savingsRate).toBeNull();
    expect(report.freeSurplusRate).toBeNull();
  });

  it("normalises active recurring expense templates and ignores paused/non-expense items", () => {
    const estimate = buildRecurringMonthlyEstimate([
      { id: "monthly", kind: "Expense", amount: 1200, frequency: "monthly", active: true },
      { id: "weekly", kind: "Expense", amount: 1200, frequency: "weekly", active: true },
      { id: "quarterly", kind: "Expense", amount: 3000, frequency: "quarterly", active: true },
      { id: "yearly", kind: "Expense", amount: 1200, frequency: "yearly", active: true },
      { id: "paused", kind: "Expense", amount: 9000, frequency: "monthly", active: false },
      { id: "income", kind: "Income", amount: 5000, frequency: "monthly", active: true },
    ]);
    expect(estimate).toBe(120000 + 520000 + 100000 + 10000);
  });

  it("retains split allocation detail in report exports", () => {
    const exported = reportCsvRows([tx("split-export", "Expense", 1000, "2026-12-03", "Food", {
      allocations: [{ category: "Food", amount: 600 }, { category: "Travel", amount: 400 }],
    })]);
    expect(exported[0].category).toBe("Food");
    expect(exported[0].amount).toBe(1000);
    expect(exported[0].allocationDetails).toBe("Food: ₹600.00; Travel: ₹400.00");
  });

  it("uses the legacy alert thresholds and suppresses comparisons without history", () => {
    const prior = buildReportMonth([
      tx("old-food", "Expense", 1000, "2026-11-01", "Food"),
      tx("old-total", "Expense", 1000, "2026-11-02", "Bills"),
    ], "2026-11", "2026-12-27");
    const current = buildReportMonth([
      tx("new-food", "Expense", 1600, "2026-12-01", "Food"),
      tx("new-travel", "Expense", 600, "2026-12-02", "Travel"),
    ], "2026-12", "2026-12-27");
    const alerts = buildReportAlerts(current, prior);
    expect(alerts.some((item) => item.id === "category-Food")).toBe(true);
    expect(alerts.some((item) => item.id === "category-Travel")).toBe(true);
    expect(buildReportAlerts(current, buildReportMonth([], "2026-11", "2026-12-27"))).toEqual([]);
  });

  it("builds six consecutive month buckets across a year boundary", () => {
    const trend = buildSixMonthTrend([tx("jan", "Income", 1, "2027-01-03")], "2027-01", "2027-01-31");
    expect(trend.map((item) => item.month)).toEqual(["2026-08", "2026-09", "2026-10", "2026-11", "2026-12", "2027-01"]);
    expect(trend[5].income).toBe(100);
  });

  it("exports dated rows with transfer destination while leaving source records unchanged", () => {
    const rows = [
      tx("bad-date", "Expense", 10, "not-a-date"),
      tx("transfer", "Transfer", 100, "2026-12-04", "Transfer", { toAccountId: "account-b" }),
    ];
    const exported = reportCsvRows(rows);
    expect(exported).toHaveLength(1);
    expect(exported[0].transferTo).toBe("account-b");
    expect(exported[0].allocationDetails).toBe("");
    expect(rows).toHaveLength(2);
  });
  it("calculates lifetime totals and ranks the largest category movements", async () => {
    const { buildCategoryMovements, buildLifetimeTotals } = await import("./reports");
    const transactions = [
      tx("jan-income", "Income", 1000, "2026-01-01"),
      tx("nov-food", "Expense", 1000, "2026-11-01", "Food"),
      tx("dec-food", "Expense", 1600, "2026-12-01", "Food"),
    ];
    const lifetime = buildLifetimeTotals(transactions);
    expect(lifetime.income).toBe(100000);
    expect(lifetime.expense).toBe(260000);
    const oldMonth = buildReportMonth(transactions, "2026-11", "2026-12-27");
    const newMonth = buildReportMonth(transactions, "2026-12", "2026-12-27");
    expect(buildCategoryMovements(newMonth, oldMonth)[0].changePaise).toBe(60000);
  });

});
