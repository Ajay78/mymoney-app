import type {
  AccountRecord,
  CashAdjustmentRecord,
  ReconciliationRecord,
  TransactionRecord,
} from "./records";

export type DomainValidationIssue = Readonly<{
  field: string;
  code: "required" | "invalid" | "unsupported" | "missing-reference";
  severity: "error" | "warning";
  message: string;
}>;

const TRANSACTION_KINDS = new Set(["Income", "Expense", "Investment", "Transfer"]);
const CASH_ADJUSTMENT_DIRECTIONS = new Set(["increase", "decrease"]);

function issue(
  field: string,
  code: DomainValidationIssue["code"],
  severity: DomainValidationIssue["severity"],
  message: string,
): DomainValidationIssue {
  return { field, code, severity, message };
}

function hasText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Validate a typed Account without mutating it or guessing legacy values.
 * A missing opening date is permitted because legacy accounts may omit it.
 */
export function validateAccountRecord(record: AccountRecord): DomainValidationIssue[] {
  const issues: DomainValidationIssue[] = [];
  for (const [field, value] of [
    ["id", record.id],
    ["name", record.name],
    ["institution", record.institution],
    ["accountType", record.accountType],
  ] as const) {
    if (!hasText(value)) issues.push(issue(field, "required", "error", `${field} is required.`));
  }
  if (record.openingBalanceMinor === null) {
    issues.push(issue("openingBalanceMinor", "invalid", "error", "Opening balance is missing or invalid."));
  }
  return issues;
}

/**
 * Validate transaction shape and established baseline invariants only.
 * Missing account links on historical records are warnings, not destructive
 * failures: D1 identified legacy unlinked Cash transactions that must survive.
 * Account existence, opening-date eligibility and balance sufficiency require
 * workspace context and are deliberately outside this pure record validator.
 */
export function validateTransactionRecord(record: TransactionRecord): DomainValidationIssue[] {
  const issues: DomainValidationIssue[] = [];
  if (!hasText(record.id)) issues.push(issue("id", "required", "error", "Transaction ID is required."));
  if (!hasText(record.title)) issues.push(issue("title", "required", "error", "Transaction description is required."));
  if (record.amountMinor === null || record.amountMinor <= 0) {
    issues.push(issue("amountMinor", "invalid", "error", "Transaction amount must be greater than zero and exactly representable."));
  }
  if (record.effectiveDate === null) {
    issues.push(issue("effectiveDate", "invalid", "error", "A valid transaction effective date is required."));
  }
  if (!TRANSACTION_KINDS.has(record.kind)) {
    issues.push(issue("kind", "unsupported", "warning", "This transaction kind is not in the currently supported FM-01E set; preserve it for review."));
  }
  if (record.kind === "Transfer") {
    if (!hasText(record.accountId)) {
      issues.push(issue("accountId", "required", "error", "A transfer requires a source account."));
    }
    if (!hasText(record.toAccountId)) {
      issues.push(issue("toAccountId", "required", "error", "A transfer requires a destination account."));
    } else if (record.toAccountId === record.accountId) {
      issues.push(issue("toAccountId", "invalid", "error", "Transfer source and destination must be different accounts."));
    }
  } else if (!hasText(record.accountId)) {
    issues.push(issue("accountId", "missing-reference", "warning", "This historical transaction has no account link; retain it for review rather than assigning an account automatically."));
  }
  return issues;
}

/**
 * Validate the self-contained Cash Adjustment fields. Cash-only account
 * eligibility, opening-date bounds and future-date restrictions need workspace
 * context and are not inferred here.
 */
export function validateCashAdjustmentRecord(record: CashAdjustmentRecord): DomainValidationIssue[] {
  const issues: DomainValidationIssue[] = [];
  if (!hasText(record.id)) issues.push(issue("id", "required", "error", "Cash adjustment ID is required."));
  if (!hasText(record.accountId)) issues.push(issue("accountId", "required", "error", "Cash adjustment account is required."));
  if (record.effectiveDate === null) {
    issues.push(issue("effectiveDate", "invalid", "error", "A valid Cash adjustment date is required."));
  }
  if (!CASH_ADJUSTMENT_DIRECTIONS.has(record.direction)) {
    issues.push(issue("direction", "invalid", "error", "Cash adjustment direction must be increase or decrease."));
  }
  if (record.amountMinor === null || record.amountMinor <= 0) {
    issues.push(issue("amountMinor", "invalid", "error", "Cash adjustment amount must be greater than zero and exactly representable."));
  }
  if (!hasText(record.reason)) issues.push(issue("reason", "required", "error", "A Cash adjustment reason is required."));
  return issues;
}

/**
 * Reconciliation is an observation snapshot, not a posting. Validate the
 * snapshot's required fields but do not recompute or overwrite its difference.
 */
export function validateReconciliationRecord(record: ReconciliationRecord): DomainValidationIssue[] {
  const issues: DomainValidationIssue[] = [];
  if (!hasText(record.id)) issues.push(issue("id", "required", "error", "Reconciliation ID is required."));
  if (!hasText(record.accountId)) issues.push(issue("accountId", "required", "error", "Reconciliation account is required."));
  if (record.statementDate === null) {
    issues.push(issue("statementDate", "invalid", "error", "A valid reconciliation statement date is required."));
  }
  for (const [field, value] of [
    ["actualBalanceMinor", record.actualBalanceMinor],
    ["appBalanceMinor", record.appBalanceMinor],
    ["differenceMinor", record.differenceMinor],
  ] as const) {
    if (value === null) issues.push(issue(field, "invalid", "error", `${field} is missing or invalid.`));
  }
  return issues;
}
