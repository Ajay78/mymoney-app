import { isDateOnly } from "./dates";
import { rupeesToMinorUnits } from "./money";
import type { Transaction } from "../transactions/ledger";

export type BudgetStatus = "no-limit" | "on-track" | "near-limit" | "limit-reached" | "over-budget";
export type BudgetPerformance = { actual: number; limit: number | null; remaining: number | null; percentUsed: number | null; status: BudgetStatus };
export type SavingsGoalInput = { target: number; saved: number; targetDate?: string; monthlyContribution?: number; planStartDate?: string; planStartSaved?: number };
export type SavingsGoalProgress = { percentComplete: number; remaining: number; requiredMonthly: number | null; projectedCompletion: string | null; planStatus: "completed" | "on-track" | "behind-plan" | "no-plan"; varianceFromPlan: number | null };

function minor(value: number): number {
  return Number(rupeesToMinorUnits(value));
}
function fromMinor(value: number): number { return value / 100; }

/** Expense-only budget actuals. A split receipt contributes each allocation to its category, but its parent total only once to the overall budget. */
export function budgetActual(transactions: Transaction[], month: string, category: string, asOfDate?: string): number {
  if (!/^\d{4}-\d{2}$/.test(month)) return 0;
  const start = `${month}-01`;
  const nextMonth = (() => { const [year, monthNumber] = month.split("-").map(Number); const d = new Date(Date.UTC(year, monthNumber, 1)); return d.toISOString().slice(0, 7); })();
  const end = `${nextMonth}-01`;
  const totalMinor = transactions.filter((item) => item.kind === "Expense" && isDateOnly(item.date) && item.date >= start && item.date < end && (!asOfDate || item.date <= asOfDate))
    .reduce((sum, item) => {
      if (category === "__overall__") return sum + minor(item.amount);
      if (Array.isArray(item.allocations) && item.allocations.length > 0) {
        return sum + item.allocations.filter((allocation) => allocation.category.trim() === category)
          .reduce((allocated, allocation) => allocated + minor(allocation.amount), 0);
      }
      return sum + (item.category.trim() === category ? minor(item.amount) : 0);
    }, 0);
  return fromMinor(totalMinor);
}

export function budgetPerformance(actual: number, limit: number | null): BudgetPerformance {
  if (!Number.isFinite(actual) || actual < 0) throw new Error("Budget actual must be a non-negative amount.");
  if (limit === null) return { actual, limit: null, remaining: null, percentUsed: null, status: "no-limit" };
  if (!Number.isFinite(limit) || limit <= 0) throw new Error("Budget limit must be greater than zero.");
  const actualMinor = minor(actual), limitMinor = minor(limit), remainingMinor = limitMinor - actualMinor;
  const percentUsed = actualMinor / limitMinor * 100;
  return { actual, limit, remaining: fromMinor(remainingMinor), percentUsed, status: percentUsed > 100 ? "over-budget" : percentUsed === 100 ? "limit-reached" : percentUsed >= 80 ? "near-limit" : "on-track" };
}

function monthDistance(from: string, to: string): number {
  if (!isDateOnly(from) || !isDateOnly(to)) return 0;
  const a = from.split("-").map(Number), b = to.split("-").map(Number);
  return Math.max(0, (b[0] - a[0]) * 12 + b[1] - a[1] - (b[2] < a[2] ? 1 : 0));
}
export function addMonthsToDate(value: string, months: number): string {
  if (!isDateOnly(value) || !Number.isInteger(months) || months < 0) throw new Error("A valid date and non-negative whole month count are required.");
  const [year, month, day] = value.split("-").map(Number);
  const target = new Date(Date.UTC(year, month - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  return `${target.getUTCFullYear()}-${String(target.getUTCMonth() + 1).padStart(2, "0")}-${String(Math.min(day, lastDay)).padStart(2, "0")}`;
}

/** Mirrors the legacy manual-goal plan baseline and labels projected completion as an estimate. */
export function savingsGoalProgress(goal: SavingsGoalInput, today: string): SavingsGoalProgress {
  if (!Number.isFinite(goal.target) || goal.target <= 0 || !Number.isFinite(goal.saved) || goal.saved < 0) throw new Error("Goal target and saved amount are invalid.");
  const targetMinor = minor(goal.target), savedMinor = minor(goal.saved), remainingMinor = Math.max(0, targetMinor - savedMinor);
  const remaining = fromMinor(remainingMinor), percentComplete = Math.min(100, savedMinor / targetMinor * 100);
  const monthly = Math.max(0, Number(goal.monthlyContribution) || 0);
  const monthsLeft = goal.targetDate && isDateOnly(goal.targetDate) && goal.targetDate > today ? Math.max(1, monthDistance(today, goal.targetDate)) : 0;
  const requiredMonthly = monthsLeft > 0 ? remaining / monthsLeft : null;
  const elapsed = monthDistance(isDateOnly(goal.planStartDate) ? goal.planStartDate! : today, today);
  const expected = (Number(goal.planStartSaved) || 0) + monthly * elapsed;
  const varianceFromPlan = monthly > 0 ? fromMinor(savedMinor - minor(expected)) : null;
  const projectedCompletion = monthly > 0 && remainingMinor > 0 ? addMonthsToDate(today, Math.ceil(remaining / monthly)) : null;
  const planStatus = remainingMinor === 0 ? "completed" : monthly <= 0 ? "no-plan" : (varianceFromPlan ?? 0) >= 0 ? "on-track" : "behind-plan";
  return { percentComplete, remaining, requiredMonthly, projectedCompletion, planStatus, varianceFromPlan };
}

/** Month-end-safe date advancement, matching the legacy weekly/monthly/quarterly/yearly schedule. */
export function advanceRecurringDate(value: string, frequency: "weekly" | "monthly" | "quarterly" | "yearly"): string {
  if (!isDateOnly(value)) throw new Error("A valid due date is required.");
  const [year, month, day] = value.split("-").map(Number);
  if (frequency === "weekly") {
    const date = new Date(Date.UTC(year, month - 1, day + 7));
    return date.toISOString().slice(0, 10);
  }
  const increment = frequency === "quarterly" ? 3 : frequency === "yearly" ? 12 : 1;
  const target = new Date(Date.UTC(year, month - 1 + increment, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  return `${target.getUTCFullYear()}-${String(target.getUTCMonth() + 1).padStart(2, "0")}-${String(Math.min(day, lastDay)).padStart(2, "0")}`;
}

/** Minimal schedule shape shared by legacy-compatible recurring templates. */
export type RecurringScheduleInput = {
  id: string;
  amount: number;
  nextDueDate: string;
  startDate?: string;
  frequency: "weekly" | "monthly" | "quarterly" | "yearly";
  active?: boolean;
  endMode?: "forever" | "duration" | "date";
  durationMonths?: number;
  /** Exact number of quarterly payment dates, including the first due date. */
  durationQuarters?: number;
  /** Exact number of weekly payment dates, including the first due date. */
  durationWeeks?: number;
  /** Exact number of yearly payment dates, including the first due date. */
  durationYears?: number;
  endDate?: string;
};
export type GeneratedRecurringOccurrence = {
  id: string;
  templateId: string;
  dueDate: string;
  amount: number;
  status: "upcoming";
  transactionIds: string[];
};

function addCalendarMonthsClamped(value: string, months: number): string {
  const [year, month, day] = value.split("-").map(Number);
  const target = new Date(Date.UTC(year, month - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  return `${target.getUTCFullYear()}-${String(target.getUTCMonth() + 1).padStart(2, "0")}-${String(Math.min(day, lastDay)).padStart(2, "0")}`;
}

/**
 * Generate deterministic scheduled occurrences up to and including a date.
 * This is a planning read/write helper only: it never creates transactions,
 * posts balances, or changes the template's next-due pointer.
 */
export function generateRecurringOccurrences(
  template: RecurringScheduleInput,
  throughDate: string,
  existingOccurrenceIds: readonly string[] = [],
): GeneratedRecurringOccurrence[] {
  if (!template.id || !Number.isFinite(template.amount) || template.amount <= 0 || !isDateOnly(template.nextDueDate) || !isDateOnly(throughDate)) {
    throw new Error("A recurring template needs an ID, positive amount and valid due dates.");
  }
  if (!["weekly", "monthly", "quarterly", "yearly"].includes(template.frequency)) throw new Error("Choose a supported recurring frequency.");
  const countField = template.frequency === "weekly" ? template.durationWeeks : template.frequency === "quarterly" ? template.durationQuarters : template.frequency === "yearly" ? template.durationYears : undefined;
  const countLabel = template.frequency === "weekly" ? "weeks" : template.frequency === "quarterly" ? "quarters" : "years";
  const countMax = template.frequency === "weekly" ? 520 : template.frequency === "quarterly" ? 200 : 100;
  if (template.endMode === "duration" && template.frequency !== "monthly" && countField !== undefined && (!Number.isInteger(countField) || countField < 1 || countField > countMax)) {
    throw new Error(`Recurring duration must be a whole number from 1 to ${countMax} ${countLabel}.`);
  }
  if (template.endMode === "duration" && (template.frequency === "monthly" || countField === undefined) && (!Number.isInteger(template.durationMonths) || (template.durationMonths ?? 0) < 1 || (template.durationMonths ?? 0) > 600)) {
    throw new Error("Recurring duration must be a whole number from 1 to 600 months.");
  }
  if (template.endMode === "date" && (!template.endDate || !isDateOnly(template.endDate) || template.endDate < template.nextDueDate)) {
    throw new Error("Recurring end date must be valid and on or after the next due date.");
  }
  if (template.active === false || throughDate < template.nextDueDate) return [];
  const maxDurationOccurrences = template.endMode !== "duration" ? null : template.frequency === "weekly" ? template.durationWeeks ?? null : template.frequency === "quarterly" ? template.durationQuarters ?? null : template.frequency === "yearly" ? template.durationYears ?? null : null;
  const durationMonthsOffset = template.frequency === "monthly" ? Math.max(0, (template.durationMonths ?? 1) - 1) : (template.durationMonths ?? 0);
  const durationEndDate = template.endMode === "duration" && (template.frequency === "monthly" || maxDurationOccurrences === null) ? addCalendarMonthsClamped(template.startDate && isDateOnly(template.startDate) ? template.startDate : template.nextDueDate, durationMonthsOffset) : null;
  const existing = new Set(existingOccurrenceIds);
  const occurrences: GeneratedRecurringOccurrence[] = [];
  let dueDate: string = template.nextDueDate;
  let index = 0;
  while (dueDate <= throughDate && index < (maxDurationOccurrences ?? 600)) {
    if (durationEndDate && dueDate > durationEndDate) break;
    if (template.endMode === "date" && dueDate > (template.endDate ?? "")) break;
    const id = `${template.id}::${dueDate}`;
    if (!existing.has(id)) occurrences.push({
      id, templateId: template.id, dueDate, amount: fromMinor(minor(template.amount)),
      status: "upcoming", transactionIds: [],
    });
    dueDate = advanceRecurringDate(dueDate, template.frequency);
    index += 1;
  }
  if (maxDurationOccurrences === null && dueDate <= throughDate && index >= 600) throw new Error("Recurring schedule exceeds the 600-occurrence generation limit.");
  return occurrences;
}

export type RecurringPayment = { amount: number; transactionId?: string; date?: string };
export function recurringOccurrencePaymentState(scheduledAmount: number, payments: RecurringPayment[]) {
  if (!Number.isFinite(scheduledAmount) || scheduledAmount <= 0) throw new Error("Scheduled amount must be greater than zero.");
  const scheduledMinor = minor(scheduledAmount);
  const linkedIds = payments.map(payment => payment.transactionId).filter((id): id is string => Boolean(id));
  if (new Set(linkedIds).size !== linkedIds.length) throw new Error("A transaction can be linked to an occurrence only once.");
  const paidMinor = payments.reduce((sum, payment) => {
    if (!Number.isFinite(payment.amount) || payment.amount <= 0) throw new Error("Each linked payment must be greater than zero.");
    return sum + minor(payment.amount);
  }, 0);
  if (paidMinor > scheduledMinor) throw new Error("Linked payments cannot exceed the scheduled occurrence amount.");
  const remainingMinor = scheduledMinor - paidMinor;
  return { scheduledAmount, paidAmount: fromMinor(paidMinor), remainingAmount: fromMinor(remainingMinor), status: remainingMinor === 0 ? "paid" as const : paidMinor > 0 ? "partial" as const : "upcoming" as const };
}
