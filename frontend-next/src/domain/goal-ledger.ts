import { isDateOnly } from "./dates";
import { rupeesToMinorUnits, minorUnitsToRupeeNumber } from "./money";

export type GoalActivityKind = "contribution" | "withdrawal" | "adjustment-increase" | "adjustment-decrease";
export type GoalActivitySource = "manual" | "transaction";
export type GoalActivityEntry = {
  id: string;
  goalId: string;
  kind: GoalActivityKind;
  amount: number;
  date: string;
  note?: string;
  source: GoalActivitySource;
  transactionId?: string;
};

export type GoalLedgerSummary = {
  saved: number;
  target: number;
  remaining: number;
  percentComplete: number;
  expectedSaved: number;
  varianceFromPlan: number | null;
  planStatus: "completed" | "on-track" | "behind-plan" | "no-plan";
  requiredMonthly: number | null;
  requiredContributionCount: number;
  nextContributionDate: string | null;
  projectedCompletion: string | null;
};

const minor = (value: number | string) => Number(rupeesToMinorUnits(value));
const rupees = (value: number) => minorUnitsToRupeeNumber(value as never);
const effect = (kind: GoalActivityKind, amount: number) =>
  kind === "contribution" || kind === "adjustment-increase" ? minor(amount) : -minor(amount);

export function addGoalPlanMonth(anchor: string, count: number): string {
  if (!isDateOnly(anchor) || !Number.isInteger(count) || count < 0) throw new Error("A valid plan date and whole month count are required.");
  const [year, month, day] = anchor.split("-").map(Number);
  const target = new Date(Date.UTC(year, month - 1 + count, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  return `${target.getUTCFullYear()}-${String(target.getUTCMonth() + 1).padStart(2, "0")}-${String(Math.min(day, last)).padStart(2, "0")}`;
}

function openingBalance(goal: Record<string, unknown>): number {
  const value = goal.ledgerOpeningBalance ?? goal.saved ?? 0;
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) throw new Error("Goal opening balance must be a non-negative amount.");
  return minor(amount);
}

export function calculateGoalLedgerBalance(goal: Record<string, unknown>, entries: GoalActivityEntry[], asOf: string): number {
  if (!isDateOnly(asOf)) throw new Error("A valid as-of date is required.");
  const goalId = String(goal.id ?? "");
  const start = typeof goal.ledgerStartDate === "string" && isDateOnly(goal.ledgerStartDate) ? goal.ledgerStartDate : "0001-01-01";
  let balance = openingBalance(goal);
  const rows = entries.filter(item => item.goalId === goalId && item.date >= start && item.date <= asOf)
    .sort((a,b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  for (const item of rows) balance += effect(item.kind, item.amount);
  if (!Number.isSafeInteger(balance)) throw new Error("Goal balance exceeds the supported precision range.");
  return rupees(balance);
}

export function validateGoalLedger(goal: Record<string, unknown>, entries: GoalActivityEntry[]): void {
  const start = typeof goal.ledgerStartDate === "string" && isDateOnly(goal.ledgerStartDate) ? goal.ledgerStartDate : null;
  if (!start) throw new Error("Start the goal activity ledger before adding entries.");
  const goalId = String(goal.id ?? "");
  const rows = entries.filter(item => item.goalId === goalId).sort((a,b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  const dailyEffects = new Map<string, number>();
  for (const item of rows) {
    if (!isDateOnly(item.date) || item.date < start) throw new Error("Goal activity cannot be dated before its opening balance.");
    if (!Number.isFinite(item.amount) || item.amount <= 0 || minor(item.amount) <= 0) throw new Error("Goal activity amount must be greater than zero.");
    dailyEffects.set(item.date, (dailyEffects.get(item.date) ?? 0) + effect(item.kind, item.amount));
  }
  let balance = openingBalance(goal);
  for (const dailyEffect of [...dailyEffects.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, value]) => value)) {
    balance += dailyEffect;
    if (balance < 0) throw new Error("This withdrawal or adjustment would make the goal balance negative on its activity date.");
    if (!Number.isSafeInteger(balance)) throw new Error("Goal balance exceeds the supported precision range.");
  }
}

function dueDates(anchor: string, after: string, through: string): string[] {
  if (!isDateOnly(anchor) || !isDateOnly(after) || !isDateOnly(through) || through <= anchor) return [];
  const [ay, am] = anchor.split("-").map(Number), [ty, tm] = through.split("-").map(Number);
  const max = Math.max(0, (ty - ay) * 12 + tm - am);
  const result: string[] = [];
  for (let n = 1; n <= max; n++) {
    const due = addGoalPlanMonth(anchor, n);
    if (due > after && due <= through) result.push(due);
  }
  return result;
}

export function calculateGoalLedgerSummary(
  goal: Record<string, unknown>, entries: GoalActivityEntry[], today: string,
): GoalLedgerSummary {
  if (!isDateOnly(today)) throw new Error("A valid current date is required.");
  const targetMinor = minor(Number(goal.target ?? 0));
  if (targetMinor <= 0) throw new Error("Goal target must be greater than zero.");
  const saved = calculateGoalLedgerBalance(goal, entries, today);
  const savedMinor = minor(saved);
  const remainingMinor = Math.max(0, targetMinor - savedMinor);
  const monthly = Number(goal.monthlyContribution ?? 0);
  const planStart = typeof goal.planStartDate === "string" && isDateOnly(goal.planStartDate) ? goal.planStartDate : today;
  const planStartSaved = minor(Number(goal.planStartSaved ?? saved));
  const elapsedDueDates = dueDates(planStart, planStart, today);
  const expectedMinor = planStartSaved + elapsedDueDates.length * (Number.isFinite(monthly) && monthly > 0 ? minor(monthly) : 0);
  const varianceMinor = savedMinor - expectedMinor;
  const targetDate = typeof goal.targetDate === "string" && isDateOnly(goal.targetDate) && goal.targetDate > today ? goal.targetDate : null;
  const futureDue = targetDate ? dueDates(planStart, today, targetDate) : [];
  const requiredMonthly = futureDue.length > 0 && remainingMinor > 0 ? rupees(Math.ceil(remainingMinor / futureDue.length)) : null;
  const futureSchedule = monthly > 0
    ? (() => {
      const base = planStart > today ? planStart : planStart;
      const [by,bm] = base.split("-").map(Number), [ty,tm] = today.split("-").map(Number);
      let n = Math.max(1, (ty - by) * 12 + tm - bm);
      let next = addGoalPlanMonth(base, n);
      while (next <= today) { n++; next = addGoalPlanMonth(base, n); }
      return { n, next };
    })()
    : null;
  let projectedCompletion: string | null = savedMinor >= targetMinor ? today : null;
  if (projectedCompletion === null && monthly > 0 && futureSchedule) {
    let projected = savedMinor;
    for (let step = 0; step < 1200; step++) {
      const due = addGoalPlanMonth(planStart, futureSchedule.n + step);
      projected += minor(monthly);
      if (projected >= targetMinor) { projectedCompletion = due; break; }
    }
  }
  const planStatus = remainingMinor === 0 ? "completed" : monthly <= 0 ? "no-plan" : varianceMinor >= 0 ? "on-track" : "behind-plan";
  return {
    saved, target: rupees(targetMinor), remaining: rupees(remainingMinor),
    percentComplete: Math.min(100, savedMinor / targetMinor * 100),
    expectedSaved: rupees(expectedMinor), varianceFromPlan: monthly > 0 ? rupees(varianceMinor) : null,
    planStatus, requiredMonthly, requiredContributionCount: futureDue.length,
    nextContributionDate: futureSchedule?.next ?? null, projectedCompletion,
  };
}
