import { assertDateOnly, isDateOnly, type DateOnly } from "./dates";
import { rupeesToMinorUnits, type MinorUnits } from "./money";

/**
 * Typed, read-only domain views over legacy FM-01E records.
 *
 * The raw source object is retained verbatim so optional, historical, linked,
 * and not-yet-understood fields survive a round trip. These adapters do not
 * write storage or decide financial behaviour.
 */
export type AdapterIssue = Readonly<{ field: string; code: "missing" | "invalid" | "unsupported"; message: string }>;
export type Adapted<T> = Readonly<{ value: T; issues: readonly AdapterIssue[] }>;
type RawRecord = Record<string, unknown>;

function isRecord(value: unknown): value is RawRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function cloneRaw(value: RawRecord): RawRecord {
  return JSON.parse(JSON.stringify(value)) as RawRecord;
}
function text(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}
function amount(value: unknown, field: string, issues: AdapterIssue[]): MinorUnits | null {
  try {
    if (typeof value !== "number" && typeof value !== "string") throw new TypeError();
    return rupeesToMinorUnits(value);
  } catch {
    issues.push({ field, code: "invalid", message: `${field} is not an exactly representable rupee amount.` });
    return null;
  }
}
function date(value: unknown, field: string, issues: AdapterIssue[], optional: boolean): DateOnly | null {
  if ((value === "" || value === null || value === undefined) && optional) return null;
  if (isDateOnly(value)) return assertDateOnly(value);
  issues.push({ field, code: value === undefined ? "missing" : "invalid", message: `${field} is not a valid YYYY-MM-DD date.` });
  return null;
}

export type AccountRecord = Readonly<{
  id: string; name: string; institution: string; accountType: string;
  openingBalanceMinor: MinorUnits | null; openingDate: DateOnly | null;
  purpose: string; notes?: string; raw: RawRecord;
}>;
export function adaptLegacyAccount(input: unknown): Adapted<AccountRecord> {
  if (!isRecord(input)) throw new TypeError("Legacy account must be an object.");
  const raw = cloneRaw(input), issues: AdapterIssue[] = [];
  const id = text(raw.id), name = text(raw.name), institution = text(raw.bank);
  const accountType = text(raw.type), purpose = text(raw.purpose);
  for (const [field, value] of [["id", id], ["name", name], ["bank", institution], ["type", accountType], ["purpose", purpose]] as const) {
    if (value === null) issues.push({ field, code: "missing", message: `${field} must be a string.` });
  }
  const value: AccountRecord = {
    id: id ?? "", name: name ?? "", institution: institution ?? "", accountType: accountType ?? "",
    openingBalanceMinor: amount(raw.opening, "opening", issues),
    openingDate: date(raw.openingDate, "openingDate", issues, true),
    purpose: purpose ?? "", ...(typeof raw.notes === "string" ? { notes: raw.notes } : {}), raw,
  };
  return { value, issues };
}
export function restoreLegacyAccount(record: AccountRecord): RawRecord {
  const raw = cloneRaw(record.raw);
  raw.id = record.id; raw.name = record.name; raw.bank = record.institution;
  raw.type = record.accountType; raw.purpose = record.purpose;
  // Do not overwrite malformed legacy amounts/dates when no valid domain value exists.
  if (record.openingBalanceMinor !== null) raw.opening = Number((Number(record.openingBalanceMinor) / 100).toFixed(2));
  if (record.openingDate !== null) raw.openingDate = record.openingDate;
  if (record.notes !== undefined) raw.notes = record.notes;
  return raw;
}

export type TransactionRecord = Readonly<{
  id: string; kind: string; amountMinor: MinorUnits | null; effectiveDate: DateOnly | null;
  title: string; category: string; accountId?: string | null; toAccountId?: string | null;
  paymentMode?: string; notes?: string;
  cashBalanceTreatment?: string; recurringTemplateId?: string; recurringDueDate?: string;
  lendingLoanId?: string; lendingRepaymentId?: string;
  raw: RawRecord;
}>;
export function adaptLegacyTransaction(input: unknown): Adapted<TransactionRecord> {
  if (!isRecord(input)) throw new TypeError("Legacy transaction must be an object.");
  const raw = cloneRaw(input), issues: AdapterIssue[] = [];
  const id = text(raw.id), kind = text(raw.kind), title = text(raw.title), category = text(raw.category);
  for (const [field, value] of [["id", id], ["kind", kind], ["title", title], ["category", category]] as const) {
    if (value === null) issues.push({ field, code: "missing", message: `${field} must be a string.` });
  }
  const accountId = text(raw.accountId);
  if (raw.accountId !== undefined && raw.accountId !== null && accountId === null) {
    issues.push({ field: "accountId", code: "invalid", message: "accountId must be a string or null." });
  }
  const toAccountId = text(raw.toAccountId);
  if (raw.toAccountId !== undefined && raw.toAccountId !== null && toAccountId === null) {
    issues.push({ field: "toAccountId", code: "invalid", message: "toAccountId must be a string or null." });
  }
  const value: TransactionRecord = {
    id: id ?? "", kind: kind ?? "", amountMinor: amount(raw.amount, "amount", issues),
    effectiveDate: date(raw.date, "date", issues, false), title: title ?? "", category: category ?? "",
    ...(raw.accountId === null ? { accountId: null } : accountId !== null ? { accountId } : {}),
    ...(raw.toAccountId === null ? { toAccountId: null } : toAccountId !== null ? { toAccountId } : {}),
    ...(typeof raw.paymentMode === "string" ? { paymentMode: raw.paymentMode } : {}),
    ...(typeof raw.notes === "string" ? { notes: raw.notes } : {}),
    ...(typeof raw.cashBalanceTreatment === "string" ? { cashBalanceTreatment: raw.cashBalanceTreatment } : {}),
    ...(typeof raw.recurringTemplateId === "string" ? { recurringTemplateId: raw.recurringTemplateId } : {}),
    ...(typeof raw.recurringDueDate === "string" ? { recurringDueDate: raw.recurringDueDate } : {}),
    ...(typeof raw.lendingLoanId === "string" ? { lendingLoanId: raw.lendingLoanId } : {}),
    ...(typeof raw.lendingRepaymentId === "string" ? { lendingRepaymentId: raw.lendingRepaymentId } : {}),
    raw,
  };
  return { value, issues };
}
export function restoreLegacyTransaction(record: TransactionRecord): RawRecord {
  const raw = cloneRaw(record.raw);
  raw.id = record.id; raw.kind = record.kind; raw.title = record.title; raw.category = record.category;
  if (record.amountMinor !== null) raw.amount = Number((Number(record.amountMinor) / 100).toFixed(2));
  if (record.effectiveDate !== null) raw.date = record.effectiveDate;
  for (const field of ["accountId", "toAccountId", "paymentMode", "notes", "cashBalanceTreatment", "recurringTemplateId", "recurringDueDate", "lendingLoanId", "lendingRepaymentId"] as const) {
    const value = record[field];
    if (value !== undefined) raw[field] = value;
  }
  return raw;
}

export type CashAdjustmentRecord = Readonly<{
  id: string; accountId: string; effectiveDate: DateOnly | null;
  direction: string; amountMinor: MinorUnits | null; reason: string; raw: RawRecord;
}>;
export function adaptLegacyCashAdjustment(input: unknown): Adapted<CashAdjustmentRecord> {
  if (!isRecord(input)) throw new TypeError("Cash adjustment must be an object.");
  const raw = cloneRaw(input), issues: AdapterIssue[] = [];
  const id = text(raw.id), accountId = text(raw.accountId), direction = text(raw.direction), reason = text(raw.reason);
  for (const [field, value] of [["id", id], ["accountId", accountId], ["direction", direction], ["reason", reason]] as const) {
    if (value === null) issues.push({ field, code: "missing", message: `${field} must be a string.` });
  }
  return { value: { id: id ?? "", accountId: accountId ?? "", effectiveDate: date(raw.date, "date", issues, false),
    direction: direction ?? "", amountMinor: amount(raw.amount, "amount", issues), reason: reason ?? "", raw }, issues };
}
export function restoreLegacyCashAdjustment(record: CashAdjustmentRecord): RawRecord {
  const raw = cloneRaw(record.raw); raw.id = record.id; raw.accountId = record.accountId;
  raw.direction = record.direction; raw.reason = record.reason;
  if (record.effectiveDate !== null) raw.date = record.effectiveDate;
  if (record.amountMinor !== null) raw.amount = Number((Number(record.amountMinor) / 100).toFixed(2));
  return raw;
}

export type ReconciliationRecord = Readonly<{
  id: string; accountId: string; statementDate: DateOnly | null;
  actualBalanceMinor: MinorUnits | null; appBalanceMinor: MinorUnits | null;
  differenceMinor: MinorUnits | null; createdAt?: string; raw: RawRecord;
}>;
export function adaptLegacyReconciliation(input: unknown): Adapted<ReconciliationRecord> {
  if (!isRecord(input)) throw new TypeError("Reconciliation must be an object.");
  const raw = cloneRaw(input), issues: AdapterIssue[] = [];
  const id = text(raw.id), accountId = text(raw.accountId);
  if (id === null) issues.push({ field: "id", code: "missing", message: "id must be a string." });
  if (accountId === null) issues.push({ field: "accountId", code: "missing", message: "accountId must be a string." });
  const createdAt = text(raw.createdAt);
  return { value: { id: id ?? "", accountId: accountId ?? "",
    statementDate: date(raw.statementDate ?? raw.date, "statementDate", issues, false),
    actualBalanceMinor: amount(raw.actualBalance, "actualBalance", issues),
    appBalanceMinor: amount(raw.appBalance, "appBalance", issues),
    differenceMinor: amount(raw.difference, "difference", issues),
    ...(createdAt !== null ? { createdAt } : {}), raw }, issues };
}
export function restoreLegacyReconciliation(record: ReconciliationRecord): RawRecord {
  const raw = cloneRaw(record.raw); raw.id = record.id; raw.accountId = record.accountId;
  if (record.statementDate !== null) {
    if ("statementDate" in raw) raw.statementDate = record.statementDate;
    else raw.date = record.statementDate;
  }
  const pairs = [["actualBalance", record.actualBalanceMinor], ["appBalance", record.appBalanceMinor], ["difference", record.differenceMinor]] as const;
  for (const [field, value] of pairs) if (value !== null) raw[field] = Number((Number(value) / 100).toFixed(2));
  if (record.createdAt !== undefined) raw.createdAt = record.createdAt;
  return raw;
}
