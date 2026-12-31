import type { Transaction } from "./ledger";
import type { PlanningSourceRecord } from "./store";
import { isDateOnly } from "../domain/dates";
import { rupeesToMinorUnits } from "../domain/money";

export type ReportMonth = {
  month: string; rows: Transaction[]; incomePaise: number; expensePaise: number; investmentPaise: number;
  freeSurplusPaise: number; savingsRate: number | null; freeSurplusRate: number | null;
  categoryTotals: { category: string; amountPaise: number; count: number }[];
  uncategorisedPaise: number; uncategorisedCount: number; largestExpenses: Transaction[];
  dailyAveragePaise: number; elapsedDays: number;
};
export type ReportAlert = { id: string; title: string; detail: string; category?: string };

const amountPaise = (value: unknown): number | null => {
  try { if (typeof value !== "number" && typeof value !== "string") return null; return rupeesToMinorUnits(value); }
  catch { return null; }
};
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
export const previousReportMonth = (month: string) => {
  const [year, number] = month.split("-").map(Number);
  const date = new Date(year, number - 2, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};
export const shiftReportMonth = (month: string, offset: number) => {
  const [year, number] = month.split("-").map(Number);
  const date = new Date(year, number - 1 + offset, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};
export const daysInReportMonth = (month: string) => {
  const [year, number] = month.split("-").map(Number);
  return new Date(year, number, 0).getDate();
};
export const reportToday = () => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: "year" | "month" | "day") => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
};

function periodRows(transactions: Transaction[], month: string, asOfDate = reportToday()): Transaction[] {
  return transactions.filter((item) => isDateOnly(item.date) && item.date.slice(0, 7) === month && item.date <= asOfDate);
}
function flowTotals(rows: Transaction[]) {
  const valid = rows.map((row) => ({ row, amount: amountPaise(row.amount) })).filter((entry): entry is { row: Transaction; amount: number } => entry.amount !== null);
  return {
    income: sum(valid.filter(({ row }) => row.kind === "Income").map(({ amount }) => amount)),
    expense: sum(valid.filter(({ row }) => row.kind === "Expense").map(({ amount }) => amount)),
    investment: sum(valid.filter(({ row }) => row.kind === "Investment").map(({ amount }) => amount)),
  };
}
export function buildReportMonth(transactions: Transaction[], month: string, today = reportToday()): ReportMonth {
  const rows = periodRows(transactions, month, today);
  const { income, expense, investment } = flowTotals(rows);
  const freeSurplus = income - expense - investment;
  const monthIsCurrent = today.slice(0, 7) === month;
  const elapsedDays = month > today.slice(0, 7) ? 0 : monthIsCurrent ? Number(today.slice(8, 10)) : daysInReportMonth(month);
  const categoryMap = new Map<string, { amountPaise: number; count: number }>();
  let uncategorisedPaise = 0, uncategorisedCount = 0;
  for (const row of rows) {
    if (row.kind !== "Expense") continue;
    const amount = amountPaise(row.amount);
    if (amount === null) continue;
    const allocations = Array.isArray(row.allocations) && row.allocations.length
      ? row.allocations : [{ category: row.category, amount: row.amount }];
    for (const allocation of allocations) {
      const allocated = amountPaise(allocation.amount);
      if (allocated === null) continue;
      const category = typeof allocation.category === "string" ? allocation.category.trim() : "";
      if (!category || category.toLocaleLowerCase() === "uncategorised" || category.toLocaleLowerCase() === "uncategorized") {
        uncategorisedPaise += allocated; uncategorisedCount += 1; continue;
      }
      const current = categoryMap.get(category) ?? { amountPaise: 0, count: 0 };
      current.amountPaise += allocated; current.count += 1; categoryMap.set(category, current);
    }
  }
  const expenseRows = rows.filter((row) => row.kind === "Expense" && amountPaise(row.amount) !== null);
  return {
    month, rows, incomePaise: income, expensePaise: expense, investmentPaise: investment,
    freeSurplusPaise: freeSurplus, savingsRate: income > 0 ? (income - expense) / income : null,
    freeSurplusRate: income > 0 ? freeSurplus / income : null,
    categoryTotals: [...categoryMap.entries()].map(([category, value]) => ({ category, ...value })).sort((a, b) => b.amountPaise - a.amountPaise),
    uncategorisedPaise, uncategorisedCount,
    largestExpenses: [...expenseRows].sort((a, b) => (amountPaise(b.amount) ?? 0) - (amountPaise(a.amount) ?? 0)).slice(0, 3),
    dailyAveragePaise: elapsedDays > 0 ? expense / elapsedDays : 0, elapsedDays,
  };
}
export function buildRecurringMonthlyEstimate(templates: PlanningSourceRecord[]): number {
  return sum(templates.filter((item) => item.active !== false && item.kind === "Expense")
    .map((item) => {
      const amount = amountPaise(item.amount); if (amount === null || amount <= 0) return 0;
      switch (String(item.frequency ?? "monthly").toLowerCase()) {
        case "weekly": return Math.round(amount * 52 / 12);
        case "quarterly": return Math.round(amount / 3);
        case "yearly": case "annual": return Math.round(amount / 12);
        case "monthly": return amount;
        default: return 0;
      }
    }));
}
export function buildReportAlerts(current: ReportMonth, previous: ReportMonth): ReportAlert[] {
  if (previous.rows.length === 0) return [];
  const alerts: ReportAlert[] = [];
  const totalIncrease = current.expensePaise - previous.expensePaise;
  if (totalIncrease >= 100000 && previous.expensePaise > 0 && totalIncrease / previous.expensePaise >= .2) {
    alerts.push({ id: "overall", title: "Spending increased", detail: `Expenses rose by ₹${(totalIncrease / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })} (at least 20%) compared with the previous month.` });
  }
  const old = new Map(previous.categoryTotals.map((item) => [item.category, item.amountPaise]));
  for (const item of current.categoryTotals) {
    const increase = item.amountPaise - (old.get(item.category) ?? 0);
    const base = old.get(item.category) ?? 0;
    if (increase >= 50000 && (base === 0 || increase / base >= .25)) {
      alerts.push({ id: `category-${item.category}`, title: base === 0 ? `New spending: ${item.category}` : `${item.category} increased`,
        detail: `₹${(increase / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })} more than last month.`, category: item.category });
    }
  }
  return alerts.slice(0, 5);
}
export function buildSixMonthTrend(transactions: Transaction[], month: string, today = reportToday()) {
  return Array.from({ length: 6 }, (_, index) => {
    const key = shiftReportMonth(month, index - 5);
    const totals = flowTotals(periodRows(transactions, key, today));
    return { month: key, ...totals, freeSurplus: totals.income - totals.expense - totals.investment,
      savingsRate: totals.income > 0 ? (totals.income - totals.expense) / totals.income : null };
  });
}
export function buildLifetimeTotals(transactions: Transaction[], asOfDate = reportToday()) {
  return flowTotals(transactions.filter((row) => isDateOnly(row.date) && row.date <= asOfDate));
}
export function buildCategoryMovements(current: ReportMonth, previous: ReportMonth) {
  const old = new Map(previous.categoryTotals.map((item) => [item.category, item.amountPaise]));
  const now = new Map(current.categoryTotals.map((item) => [item.category, item.amountPaise]));
  return [...new Set([...old.keys(), ...now.keys()])]
    .map((category) => ({ category, currentPaise: now.get(category) ?? 0, previousPaise: old.get(category) ?? 0,
      changePaise: (now.get(category) ?? 0) - (old.get(category) ?? 0) }))
    .sort((a, b) => Math.abs(b.changePaise) - Math.abs(a.changePaise)).slice(0, 3);
}
export function reportCsvRows(rows: Transaction[], accounts: { id: string; name: string }[] = []) {
  const accountNames = new Map(accounts.map((account) => [account.id, account.name]));
  return rows.filter((row) => isDateOnly(row.date)).sort((a, b) => a.date.localeCompare(b.date))
    .map((row) => ({
      date: row.date, kind: row.kind, description: row.title, category: row.category,
      account: row.accountId ? accountNames.get(row.accountId) ?? row.accountId : "", transferTo: row.toAccountId ? accountNames.get(row.toAccountId) ?? row.toAccountId : "", amount: row.amount,
      allocationDetails: row.kind === "Expense" && Array.isArray(row.allocations) && row.allocations.length
        ? row.allocations.map((part) => `${String(part.category || "Uncategorised")}: ₹${Number(part.amount).toFixed(2)}`).join("; ")
        : "",
      notes: row.notes ?? "",
    }));
}
