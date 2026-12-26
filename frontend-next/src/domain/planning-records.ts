import { assertDateOnly, isDateOnly, type DateOnly } from "./dates";
import { rupeesToMinorUnits, type MinorUnits } from "./money";

export type PlanningAdapterIssue = Readonly<{ field: string; code: "missing" | "invalid"; message: string }>;
export type PlanningAdapted<T> = Readonly<{ value: T; issues: readonly PlanningAdapterIssue[] }>;
type Raw = Record<string, unknown>;
const isRecord = (value: unknown): value is Raw => typeof value === "object" && value !== null && !Array.isArray(value);
const clone = (value: Raw): Raw => JSON.parse(JSON.stringify(value)) as Raw;
const text = (value: unknown): string | null => typeof value === "string" ? value : null;
function money(value: unknown, field: string, issues: PlanningAdapterIssue[], optional = false): MinorUnits | null {
  if (optional && (value === undefined || value === null || value === "")) return null;
  try {
    if (typeof value !== "number" && typeof value !== "string") throw new TypeError();
    return rupeesToMinorUnits(value);
  } catch {
    issues.push({ field, code: value === undefined ? "missing" : "invalid", message: `${field} is not an exactly representable rupee amount.` });
    return null;
  }
}
function date(value: unknown, field: string, issues: PlanningAdapterIssue[], optional = false): DateOnly | null {
  if (optional && (value === undefined || value === null || value === "")) return null;
  if (isDateOnly(value)) return assertDateOnly(value);
  issues.push({ field, code: value === undefined ? "missing" : "invalid", message: `${field} is not a valid YYYY-MM-DD date.` });
  return null;
}
function month(value: unknown, field: string, issues: PlanningAdapterIssue[]): string | null {
  if (typeof value === "string" && /^\d{4}-\d{2}$/.test(value) && isDateOnly(`${value}-01`)) return value;
  issues.push({ field, code: value === undefined ? "missing" : "invalid", message: `${field} is not a valid YYYY-MM month.` });
  return null;
}
function requiredText(raw: Raw, field: string, issues: PlanningAdapterIssue[]): string {
  const value = text(raw[field]);
  if (value === null) issues.push({ field, code: raw[field] === undefined ? "missing" : "invalid", message: `${field} must be text.` });
  return value ?? "";
}

export type BudgetRecord = { id: string; month: string | null; category: string; amountMinor: MinorUnits | null; raw: Raw };
export function adaptLegacyBudget(input: unknown): PlanningAdapted<BudgetRecord> {
  if (!isRecord(input)) throw new TypeError("Legacy budget must be an object.");
  const raw = clone(input), issues: PlanningAdapterIssue[] = [];
  const id = requiredText(raw, "id", issues), category = requiredText(raw, "category", issues);
  return { value: { id, month: month(raw.month, "month", issues), category, amountMinor: money(raw.amount, "amount", issues), raw }, issues };
}
export function restoreLegacyBudget(record: BudgetRecord): Raw {
  const raw = clone(record.raw); raw.id = record.id; raw.category = record.category;
  if (record.month !== null) raw.month = record.month;
  if (record.amountMinor !== null) raw.amount = Number(record.amountMinor) / 100;
  return raw;
}

export type GoalRecord = { id: string; name: string; targetMinor: MinorUnits | null; savedMinor: MinorUnits | null; targetDate: DateOnly | null; monthlyContributionMinor: MinorUnits | null; planStartDate: DateOnly | null; planStartSavedMinor: MinorUnits | null; raw: Raw };
export function adaptLegacyGoal(input: unknown): PlanningAdapted<GoalRecord> {
  if (!isRecord(input)) throw new TypeError("Legacy savings goal must be an object.");
  const raw = clone(input), issues: PlanningAdapterIssue[] = [];
  return { value: { id: requiredText(raw, "id", issues), name: requiredText(raw, "name", issues),
    targetMinor: money(raw.target, "target", issues), savedMinor: money(raw.saved, "saved", issues),
    targetDate: date(raw.targetDate, "targetDate", issues, true),
    monthlyContributionMinor: money(raw.monthlyContribution, "monthlyContribution", issues, true),
    planStartDate: date(raw.planStartDate, "planStartDate", issues, true),
    planStartSavedMinor: money(raw.planStartSaved, "planStartSaved", issues, true), raw }, issues };
}
export function restoreLegacyGoal(record: GoalRecord): Raw {
  const raw = clone(record.raw); raw.id = record.id; raw.name = record.name;
  if (record.targetMinor !== null) raw.target = Number(record.targetMinor) / 100;
  if (record.savedMinor !== null) raw.saved = Number(record.savedMinor) / 100;
  if (record.targetDate !== null) raw.targetDate = record.targetDate;
  if (record.monthlyContributionMinor !== null) raw.monthlyContribution = Number(record.monthlyContributionMinor) / 100;
  if (record.planStartDate !== null) raw.planStartDate = record.planStartDate;
  if (record.planStartSavedMinor !== null) raw.planStartSaved = Number(record.planStartSavedMinor) / 100;
  return raw;
}

export type RecurringTemplateRecord = { id: string; name: string; title: string; amountMinor: MinorUnits | null; kind: string; category: string; accountId: string; frequency: string; nextDue: DateOnly | null; startDate: DateOnly | null; endMode: string; durationMonths: number | null; endDate: DateOnly | null; notes: string; active: boolean; raw: Raw };
export function adaptLegacyRecurringTemplate(input: unknown): PlanningAdapted<RecurringTemplateRecord> {
  if (!isRecord(input)) throw new TypeError("Legacy recurring template must be an object.");
  const raw = clone(input), issues: PlanningAdapterIssue[] = [];
  const duration = raw.durationMonths;
  if (duration !== undefined && duration !== null && (!Number.isInteger(duration) || Number(duration) < 1 || Number(duration) > 600)) issues.push({ field: "durationMonths", code: "invalid", message: "durationMonths must be a whole number from 1 to 600." });
  return { value: { id: requiredText(raw, "id", issues), name: requiredText(raw, "name", issues), title: requiredText(raw, "title", issues),
    amountMinor: money(raw.amount, "amount", issues), kind: requiredText(raw, "kind", issues), category: requiredText(raw, "category", issues),
    accountId: requiredText(raw, "accountId", issues), frequency: requiredText(raw, "frequency", issues),
    nextDue: date(raw.nextDue, "nextDue", issues), startDate: date(raw.startDate, "startDate", issues, true),
    endMode: text(raw.endMode) ?? "forever", durationMonths: Number.isInteger(duration) ? Number(duration) : null,
    endDate: date(raw.endDate, "endDate", issues, true), notes: text(raw.notes) ?? "", active: raw.active !== false, raw }, issues };
}
export function restoreLegacyRecurringTemplate(record: RecurringTemplateRecord): Raw {
  const raw = clone(record.raw); Object.assign(raw, { id: record.id, name: record.name, title: record.title, kind: record.kind, category: record.category, accountId: record.accountId, frequency: record.frequency });
  if ("endMode" in raw || record.endMode !== "forever") raw.endMode = record.endMode;
  if ("notes" in raw || record.notes !== "") raw.notes = record.notes;
  if ("active" in raw || !record.active) raw.active = record.active;
  if (record.amountMinor !== null) raw.amount = Number(record.amountMinor) / 100;
  if (record.nextDue !== null) raw.nextDue = record.nextDue;
  if (record.startDate !== null) raw.startDate = record.startDate;
  if (record.durationMonths !== null) raw.durationMonths = record.durationMonths;
  if (record.endDate !== null) raw.endDate = record.endDate;
  return raw;
}

export type RecurringOccurrenceRecord = { id: string; templateId: string; dueDate: DateOnly | null; amountMinor: MinorUnits | null; status: string; transactionIds: string[]; raw: Raw };
export function adaptLegacyRecurringOccurrence(input: unknown): PlanningAdapted<RecurringOccurrenceRecord> {
  if (!isRecord(input)) throw new TypeError("Legacy recurring occurrence must be an object.");
  const raw = clone(input), issues: PlanningAdapterIssue[] = [];
  const transactionIds = Array.isArray(raw.transactionIds) ? raw.transactionIds.filter((id): id is string => typeof id === "string") : typeof raw.transactionId === "string" && raw.transactionId ? [raw.transactionId] : [];
  if (raw.transactionIds !== undefined && (!Array.isArray(raw.transactionIds) || transactionIds.length !== raw.transactionIds.length)) issues.push({ field: "transactionIds", code: "invalid", message: "transactionIds must contain only string IDs." });
  return { value: { id: requiredText(raw, "id", issues), templateId: requiredText(raw, "templateId", issues), dueDate: date(raw.dueDate, "dueDate", issues), amountMinor: money(raw.amount, "amount", issues, true), status: text(raw.status) ?? "upcoming", transactionIds, raw }, issues };
}
export function restoreLegacyRecurringOccurrence(record: RecurringOccurrenceRecord): Raw {
  const raw = clone(record.raw); raw.id = record.id; raw.templateId = record.templateId;
  if ("status" in raw || record.status !== "upcoming") raw.status = record.status;
  const originalIds = Array.isArray(raw.transactionIds) ? raw.transactionIds : typeof raw.transactionId === "string" && raw.transactionId ? [raw.transactionId] : [];
  if ("transactionIds" in raw || JSON.stringify(originalIds) !== JSON.stringify(record.transactionIds)) raw.transactionIds = [...record.transactionIds];
  if (record.dueDate !== null) raw.dueDate = record.dueDate;
  if (record.amountMinor !== null) raw.amount = Number(record.amountMinor) / 100;
  return raw;
}

export type PaymentCommitmentRecord = { id: string; name: string; amountMinor: MinorUnits | null; dueDate: DateOnly | null; category: string; accountId: string; notes: string; status: string; paidAt: DateOnly | null; transactionId: string; raw: Raw };
export function adaptLegacyPaymentCommitment(input: unknown): PlanningAdapted<PaymentCommitmentRecord> {
  if (!isRecord(input)) throw new TypeError("Legacy payment commitment must be an object.");
  const raw = clone(input), issues: PlanningAdapterIssue[] = [];
  return { value: { id: requiredText(raw, "id", issues), name: requiredText(raw, "name", issues), amountMinor: money(raw.amount, "amount", issues),
    dueDate: date(raw.dueDate, "dueDate", issues), category: text(raw.category) ?? "Other", accountId: requiredText(raw, "accountId", issues),
    notes: text(raw.notes) ?? "", status: text(raw.status) ?? "pending", paidAt: date(raw.paidAt, "paidAt", issues, true),
    transactionId: text(raw.transactionId) ?? "", raw }, issues };
}
export function restoreLegacyPaymentCommitment(record: PaymentCommitmentRecord): Raw {
  const raw = clone(record.raw); Object.assign(raw, { id: record.id, name: record.name, accountId: record.accountId });
  if ("category" in raw || record.category !== "Other") raw.category = record.category;
  if ("notes" in raw || record.notes !== "") raw.notes = record.notes;
  if ("status" in raw || record.status !== "pending") raw.status = record.status;
  if ("transactionId" in raw || record.transactionId !== "") raw.transactionId = record.transactionId;
  if (record.amountMinor !== null) raw.amount = Number(record.amountMinor) / 100;
  if (record.dueDate !== null) raw.dueDate = record.dueDate;
  if (record.paidAt !== null) raw.paidAt = record.paidAt;
  return raw;
}
