import { adaptLegacyAccount, adaptLegacyCashAdjustment, adaptLegacyReconciliation, adaptLegacyTransaction } from "../domain/records";
import { adaptLegacyBudget, adaptLegacyGoal, adaptLegacyPaymentCommitment, adaptLegacyRecurringOccurrence, adaptLegacyRecurringTemplate } from "../domain/planning-records";
import { adaptLegacyLendingLoan, adaptLegacyLendingPoolAdjustment, adaptLegacyLendingPoolFund, adaptLegacyLendingPoolOpening, adaptLegacyLendingPoolReconciliation, deriveLendingPoolProjection } from "../domain/lending-pool-postings";
import { isDateOnly, type DateOnly } from "../domain/dates";
import { minorUnitsToRupeeNumber, rupeesToMinorUnits } from "../domain/money";
import type { InvestmentHolding } from "../domain/investments";
import type { LiabilityRecord, LiabilityType } from "../domain/liabilities";
import type { ManualAsset } from "../domain/wealth";
import type { WorkspaceSnapshot, AuditEvent } from "./store";
import type { Account, Transaction } from "./ledger";

type Raw = Record<string, unknown>;
export type LegacyMigrationIssue = Readonly<{
  severity: "error" | "warning";
  collection: string;
  recordId?: string;
  field?: string;
  code: string;
  message: string;
}>;
export type LegacyFinancialProjection = Readonly<{
  asOfDate: string;
  accountPostingCount: number;
  poolPostingCount: number;
  poolBalanceMinor: number | null;
  accountBalances: readonly { accountId: string; name: string; calculatedMinor: number }[];
  issues: readonly string[];
}>;
export type LegacyMigrationResult = Readonly<{
  candidate: WorkspaceSnapshot | null;
  financialProjection: LegacyFinancialProjection | null;
  sourceArchive: Raw;
  issues: readonly LegacyMigrationIssue[];
  counts: Readonly<Record<string, number>>;
  canImport: boolean;
}>;

const isRecord = (value: unknown): value is Raw => typeof value === "object" && value !== null && !Array.isArray(value);
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const text = (value: unknown): string | null => typeof value === "string" ? value : null;
const issue = (issues: LegacyMigrationIssue[], severity: LegacyMigrationIssue["severity"], collection: string, code: string, message: string, recordId?: string, field?: string) => {
  issues.push({ severity, collection, code, message, ...(recordId ? { recordId } : {}), ...(field ? { field } : {}) });
};
function list(root: Raw, key: string, issues: LegacyMigrationIssue[], optional = false): Raw[] {
  const value = root[key];
  if (value === undefined || value === null) {
    if (!optional) issue(issues, "warning", key, "missing-collection", "Collection is absent; an empty collection is used.");
    return [];
  }
  if (!Array.isArray(value) || !value.every(isRecord)) {
    issue(issues, "error", key, "invalid-collection", "Collection must be an array of record objects.");
    return [];
  }
  return value.map(item => clone(item));
}
function amount(value: unknown, collection: string, id: string, field: string, issues: LegacyMigrationIssue[]) {
  try {
    if (typeof value !== "number" && typeof value !== "string") throw new TypeError();
    return rupeesToMinorUnits(value);
  } catch {
    issue(issues, "error", collection, "invalid-money", "Amount is missing, malformed or has sub-paise precision; it was not rounded.", id, field);
    return null;
  }
}
function validId(value: unknown): value is string { return typeof value === "string" && value.trim().length > 0; }
function checkNonNegativeMoney(value: unknown, collection: string, recordId: string, field: string, issues: LegacyMigrationIssue[], optional = false) {
  if (optional && (value === undefined || value === null || value === "")) return;
  if (typeof value !== "number" && typeof value !== "string") return; // the field adapter reports malformed or missing values
  try {
    const minor = rupeesToMinorUnits(value);
    if (minor < 0) issue(issues, "error", collection, "negative-money", `${field} cannot be negative.`, recordId, field);
  } catch { /* exactness and malformed values are reported by the field adapter */ }
}
function checkNonNegativeFields(items: readonly Raw[], collection: string, fields: readonly string[], issues: LegacyMigrationIssue[], optionalFields: readonly string[] = []) {
  for (const item of items) for (const field of fields) {
    checkNonNegativeMoney(item[field], collection, text(item.id) ?? "", field, issues, optionalFields.includes(field));
  }
}
// Invalid source amounts produce a discarded candidate (candidate=null); zero is only a type-safe placeholder while assembling its diagnostic shape.
function workspaceRupees(value: number | null): number { return value === null ? 0 : minorUnitsToRupeeNumber(value as never); }
function checkIds(items: readonly Raw[], collection: string, issues: LegacyMigrationIssue[]) {
  const seen = new Set<string>();
  for (const item of items) {
    const id = text(item.id);
    if (!id) issue(issues, "error", collection, "missing-id", "Record needs a stable string ID.");
    else if (seen.has(id)) issue(issues, "error", collection, "duplicate-id", "Duplicate IDs make record identity ambiguous.", id);
    else seen.add(id);
  }
}
function adapterIssues(items: readonly { issues: readonly { field: string; message: string; code: string }[] }[], collection: string, ids: readonly string[], issues: LegacyMigrationIssue[]) {
  items.forEach((result, index) => result.issues.forEach(entry => issue(issues, "error", collection, entry.code, entry.message, ids[index], entry.field)));
}
function resolveReviewPair(pairKey: string): [string, string] | null {
  // Legacy duplicate review keys are a pair of transaction IDs separated by a
  // stable delimiter. Refuse opaque formats rather than treating them as valid.
  for (const delimiter of ["::", "|", ":", ","]) {
    const parts = pairKey.split(delimiter);
    if (parts.length === 2 && validId(parts[0]) && validId(parts[1]) && parts[0] !== parts[1]) return [parts[0], parts[1]];
  }
  try {
    const parsed: unknown = JSON.parse(pairKey);
    if (Array.isArray(parsed) && parsed.length === 2 && validId(parsed[0]) && validId(parsed[1]) && parsed[0] !== parsed[1]) return [parsed[0], parsed[1]];
    if (isRecord(parsed) && validId(parsed.leftId) && validId(parsed.rightId) && parsed.leftId !== parsed.rightId) return [parsed.leftId, parsed.rightId];
  } catch { /* pairKey is not JSON */ }
  return null;
}
function reviewTargetExists(target: unknown, ids: {
  accounts: Set<string>; transactions: Set<string>; loans: Set<string>;
  repayments: Map<string, Set<string>>;
  budgets: Set<string>; goals: Set<string>; templates: Set<string>;
  occurrences: Set<string>; commitments: Set<string>; liabilities: Set<string>;
  assets: Set<string>; investments: Set<string>;
}): boolean {
  if (target === null || target === undefined) return true;
  if (!isRecord(target)) return false;
  // Section targets are valid Data Health navigation links, not record IDs.
  if (target.type === "section") {
    return ["activity", "accounts", "lending", "budgets", "goals", "recurring", "investments", "wealth", "datahealth"].includes(String(target.section));
  }
  const collection = text(target.collection) ?? text(target.entityType) ?? text(target.type);
  if (collection === "repayment" || collection === "lending-repayment") {
    const loanId = text(target.loanId);
    const repaymentId = text(target.repaymentId);
    return Boolean(loanId && repaymentId && ids.repayments.get(loanId)?.has(repaymentId));
  }
  const id = text(target.recordId) ?? text(target.entityId) ?? text(target.id);
  if (!collection || !id) return false;
  const aliases: Record<string, Set<string>> = {
    account: ids.accounts, accounts: ids.accounts,
    transaction: ids.transactions, transactions: ids.transactions,
    "lending-loan": ids.loans, lendingLoans: ids.loans, loan: ids.loans,
    budget: ids.budgets, budgets: ids.budgets,
    goal: ids.goals, goals: ids.goals,
    "recurring-template": ids.templates, recurringTemplates: ids.templates,
    "recurring-occurrence": ids.occurrences, recurringOccurrences: ids.occurrences,
    "payment-commitment": ids.commitments, paymentCommitments: ids.commitments,
    liability: ids.liabilities, liabilities: ids.liabilities,
    "manual-asset": ids.assets, assets: ids.assets,
    investment: ids.investments, investments: ids.investments,
  };
  return aliases[collection]?.has(id) ?? false;
}
function checkReferences(items: readonly Raw[], collection: string, field: string, valid: Set<string>, issues: LegacyMigrationIssue[], optional = true) {
  for (const item of items) {
    const value = item[field];
    if (value === undefined || value === null || value === "") {
      if (!optional) issue(issues, "error", collection, "missing-reference", `${field} is required.`, text(item.id) ?? undefined, field);
      continue;
    }
    if (typeof value !== "string" || !valid.has(value)) issue(issues, "error", collection, "dangling-reference", `${field} does not resolve to a source record.`, text(item.id) ?? undefined, field);
  }
}
function checkReferenceList(items: readonly Raw[], collection: string, pluralField: string, singularField: string, valid: Set<string>, issues: LegacyMigrationIssue[]) {
  for (const item of items) {
    const raw = item[pluralField];
    const values = Array.isArray(raw) ? raw : validId(item[singularField]) ? [item[singularField]] : [];
    const seen = new Set<string>();
    for (const value of values) {
      if (!validId(value) || !valid.has(value)) {
        issue(issues, "error", collection, "dangling-reference", `${pluralField} contains a transaction ID that does not resolve to a source record.`, text(item.id) ?? undefined, pluralField);
        continue;
      }
      if (seen.has(value)) issue(issues, "error", collection, "duplicate-reference", `${pluralField} contains the same transaction more than once.`, text(item.id) ?? undefined, pluralField);
      seen.add(value);
    }
  }
}
function checkOccurrenceLinkAliases(items: readonly Raw[], issues: LegacyMigrationIssue[]) {
  for (const item of items) {
    if (item.transactionIds === undefined || item.transactionId === undefined || item.transactionId === null || item.transactionId === "") continue;
    const plural = Array.isArray(item.transactionIds) ? item.transactionIds : null;
    const singular = item.transactionId;
    if (!plural || typeof singular !== "string" || plural.length !== 1 || plural[0] !== singular) {
      issue(issues, "error", "recurringOccurrences", "conflicting-transaction-link-aliases", "transactionId and transactionIds are both present but do not express the same single transaction; the link is ambiguous.", text(item.id) ?? undefined, "transactionIds");
    }
  }
}
function rateToBasisPoints(value: unknown, id: string, issues: LegacyMigrationIssue[]): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || !Number.isSafeInteger(value * 100)) {
    issue(issues, "error", "liabilities", "invalid-rate", "Annual percentage rate must convert exactly to whole basis points.", id, "rate");
    return null;
  }
  return value * 100;
}
const liabilityTypes: Record<string, LiabilityType> = {
  "Home loan": "Home loan", "Personal loan": "Personal loan", "Vehicle loan": "Vehicle loan",
  "Credit card": "Credit card", Other: "Other",
};
const holdingTypes: Record<string, InvestmentHolding["type"]> = {
  "Mutual Fund": "Mutual Fund", "Mutual Funds": "Mutual Fund", "Stocks": "Stocks",
  "EPF": "EPF/PPF", "PPF": "EPF/PPF", "EPF/PPF": "EPF/PPF", "Gold": "Gold", "Other": "Other",
};
const auditAliases: Record<string, AuditEvent["entityType"]> = {
  account: "account", transaction: "transaction", cash_adjustment: "cash-adjustment",
  account_reconciliation: "reconciliation", reconciliation: "reconciliation",
  lending_loan: "lending-loan", lending_repayment: "lending-loan",
  lending_pool_fund: "lending-pool-fund", lending_pool_adjustment: "lending-pool-adjustment",
  lending_pool_opening: "lending-pool-opening", lending_pool_opening_balance: "lending-pool-opening", lending_pool_reconciliation: "lending-pool-reconciliation",
  cash_legacy_review: "cash-legacy-review", budget: "budget", goal: "goal", goal_entry: "goal-entry",
  recurring_template: "recurring-template", recurring_occurrence: "recurring-occurrence",
  payment_commitment: "payment-commitment", investment: "investment-holding",
  investment_holding: "investment-holding", investment_valuation: "investment-valuation",
  investment_contribution: "investment-contribution", investment_sip: "investment-contribution",
  investment_basis_adjustment: "investment-basis-adjustment", liability: "liability",
  asset: "manual-asset", manual_asset: "manual-asset", wealth_account_classification: "wealth-account-classification",
  workspace: "workspace", data_health_review: "data-health-review", duplicate_review: "duplicate-review",
};
function mapLiability(raw: Raw, issues: LegacyMigrationIssue[]): LiabilityRecord | null {
  const id = text(raw.id) ?? "";
  const type = liabilityTypes[String(raw.kind ?? "")];
  if (!type) issue(issues, "error", "liabilities", "unsupported-liability-type", "Liability kind has no reviewed Next equivalent.", id, "kind");
  const outstanding = amount(raw.amount, "liabilities", id, "amount", issues);
  const emi = amount(raw.emi, "liabilities", id, "emi", issues);
  const monthly = amount(raw.monthlyExtra ?? 0, "liabilities", id, "monthlyExtra", issues);
  const annual = amount(raw.annualExtra ?? 0, "liabilities", id, "annualExtra", issues);
  const rate = rateToBasisPoints(raw.rate, id, issues);
  const remaining = raw.remainingMonths;
  if (!Number.isSafeInteger(remaining) || Number(remaining) < 0) issue(issues, "error", "liabilities", "invalid-remaining-months", "remainingMonths must be a non-negative whole number.", id, "remainingMonths");
  const history: LiabilityRecord["balanceHistory"] = [];
  if (raw.balanceHistory !== undefined && !Array.isArray(raw.balanceHistory)) issue(issues, "error", "liabilities", "invalid-balance-history", "balanceHistory must be an array.", id, "balanceHistory");
  const snapshotIds = new Set<string>();
  for (const [index, row] of (Array.isArray(raw.balanceHistory) ? raw.balanceHistory : []).entries()) {
    if (!isRecord(row) || !isDateOnly(row.date)) {
      issue(issues, "error", "liabilities", "invalid-balance-snapshot", "Balance history needs a valid date and record shape.", id, `balanceHistory[${index}]`);
      continue;
    }
    const snapshotId = validId(row.id) ? row.id : `legacy-liability-${id}-balance-${index}`;
    if (snapshotIds.has(snapshotId)) issue(issues, "error", "liabilities", "duplicate-balance-snapshot-id", "Balance snapshot IDs must be unique within a liability.", id, `balanceHistory[${index}].id`);
    snapshotIds.add(snapshotId);
    if (!validId(row.id) && (Array.isArray(raw.balanceHistory) ? raw.balanceHistory : []).some((other, otherIndex) => otherIndex !== index && isRecord(other) && other.id === snapshotId)) {
      issue(issues, "error", "liabilities", "generated-balance-snapshot-id-collision", "Generated balance snapshot ID collides with an explicit snapshot ID.", id, `balanceHistory[${index}].id`);
    }
    const value = amount(row.amount, "liabilities", id, `balanceHistory[${index}].amount`, issues);
    if (value !== null && value < 0) issue(issues, "error", "liabilities", "negative-balance-snapshot", "Historical liability balance snapshots cannot be negative.", id, `balanceHistory[${index}].amount`);
    if (value !== null && value >= 0) history.push({ id: snapshotId, date: row.date, amountPaise: value });
  }
  let baseline: LiabilityRecord["baseline"];
  if (raw.progressBaseline !== undefined && raw.progressBaseline !== null) {
    if (!isRecord(raw.progressBaseline) || !isDateOnly(raw.progressBaseline.date)) issue(issues, "error", "liabilities", "invalid-progress-baseline", "progressBaseline needs a valid date.", id, "progressBaseline");
    else {
      const b = raw.progressBaseline;
      const bAmount = amount(b.amount, "liabilities", id, "progressBaseline.amount", issues);
      const bRate = rateToBasisPoints(b.rate, id, issues);
      const bEmi = amount(b.emi ?? 0, "liabilities", id, "progressBaseline.emi", issues);
      const bMonthly = amount(b.monthlyExtra ?? 0, "liabilities", id, "progressBaseline.monthlyExtra", issues);
      const bAnnual = amount(b.annualExtra ?? 0, "liabilities", id, "progressBaseline.annualExtra", issues);
      if (bAmount !== null && bRate !== null && bEmi !== null && bMonthly !== null && bAnnual !== null) baseline = {
        date: b.date as string, openingOutstandingPaise: bAmount,
        terms: { outstandingPaise: bAmount, annualRateBasisPoints: bRate, emiPaise: bEmi, monthlyExtraPaise: bMonthly, annualExtraPaise: bAnnual },
      };
    }
  }
  if (!validId(raw.name)) issue(issues, "error", "liabilities", "missing-name", "Liability name is required.", id, "name");
  if (outstanding === null || emi === null || monthly === null || annual === null || rate === null || !type) return null;
  return {
    id, name: String(raw.name), type, outstandingPaise: outstanding, annualRateBasisPoints: rate,
    emiPaise: emi, monthlyExtraPaise: monthly, annualExtraPaise: annual,
    remainingMonths: Number(remaining), ...(validId(raw.recurringTemplateId) ? { recurringTemplateId: raw.recurringTemplateId } : {}),
    balanceHistory: history, ...(baseline ? { baseline } : {}),
  };
}
function mapAsset(raw: Raw, issues: LegacyMigrationIssue[]): ManualAsset | null {
  const id = text(raw.id) ?? "", category = raw.category === "Property" || raw.category === "Other" ? raw.category : null;
  if (!category) issue(issues, "error", "assets", "unsupported-asset-category", "Asset category must be Property or Other; no category was guessed.", id, "category");
  const value = amount(raw.value, "assets", id, "value", issues);
  if (!validId(raw.name)) issue(issues, "error", "assets", "missing-name", "Asset name is required.", id, "name");
  if (value === null || !category) return null;
  return { id, name: String(raw.name), category, valuePaise: value, valuationDate: null };
}
function mapHolding(raw: Raw, issues: LegacyMigrationIssue[]): InvestmentHolding | null {
  const id = text(raw.id) ?? "", type = holdingTypes[String(raw.type ?? "")];
  if (!type) issue(issues, "error", "investments", "unsupported-investment-type", "Investment type has no reviewed Next equivalent; it was not guessed.", id, "type");
  const invested = amount(raw.invested, "investments", id, "invested", issues);
  const value = amount(raw.value, "investments", id, "value", issues);
  if (!validId(raw.name)) issue(issues, "error", "investments", "missing-name", "Investment name is required.", id, "name");
  if (invested === null || value === null || !type) return null;
  return { id, name: String(raw.name), type, openingInvestedPaise: invested, openingValuePaise: value, openingValuationDate: null };
}

export function convertLegacyBackup(input: unknown): LegacyMigrationResult {
  const issues: LegacyMigrationIssue[] = [];
  if (!isRecord(input)) {
    issue(issues, "error", "backup", "invalid-root", "Legacy backup root must be a JSON object.");
    return { candidate: null, financialProjection: null, sourceArchive: {}, issues, counts: {}, canImport: false };
  }
  const root = clone(input);
  const keys = ["accounts","transactions","assets","liabilities","budgets","goals","investments","recurringTemplates","recurringOccurrences","paymentCommitments","lendingLoans","accountReconciliations","cashAdjustments","cashLegacyReviews","duplicateReviews","dataHealthReviews","auditLog","recurring","lendingPoolFunds","lendingPoolAdjustments","lendingPoolReconciliations"];
  const source: Record<string, Raw[]> = Object.fromEntries(keys.map(key => [key, list(root, key, issues, key === "lendingPoolReconciliations")]));
  for (const key of keys.filter(key => !["recurring", "cashLegacyReviews", "dataHealthReviews"].includes(key))) checkIds(source[key], key, issues);
  const counts: Record<string, number> = Object.fromEntries(keys.map(key => [key, source[key].length]));
  // Amount fields with non-negative domain semantics must fail closed before a candidate is assembled.
  checkNonNegativeFields(source.assets, "assets", ["value"], issues);
  checkNonNegativeFields(source.liabilities, "liabilities", ["amount", "emi", "monthlyExtra", "annualExtra"], issues, ["monthlyExtra", "annualExtra"]);
  checkNonNegativeFields(source.investments, "investments", ["invested", "value"], issues);
  checkNonNegativeFields(source.budgets, "budgets", ["amount"], issues);
  checkNonNegativeFields(source.goals, "goals", ["target", "saved"], issues);
  checkNonNegativeFields(source.goals, "goals", ["monthlyContribution", "planStartSaved"], issues, ["monthlyContribution", "planStartSaved"]);
  checkNonNegativeFields(source.recurringTemplates, "recurringTemplates", ["amount"], issues);
  checkNonNegativeFields(source.recurring, "recurring", ["amount"], issues);
  checkNonNegativeFields(source.recurringOccurrences, "recurringOccurrences", ["amount"], issues, ["amount"]);
  checkNonNegativeFields(source.paymentCommitments, "paymentCommitments", ["amount"], issues);
  checkNonNegativeFields(source.lendingLoans, "lendingLoans", ["principal"], issues);
  checkNonNegativeFields(source.lendingPoolFunds, "lendingPoolFunds", ["amount"], issues);
  checkNonNegativeFields(source.lendingPoolAdjustments, "lendingPoolAdjustments", ["amount"], issues);
  checkNonNegativeFields(source.cashAdjustments, "cashAdjustments", ["amount"], issues);
  for (const loan of source.lendingLoans) for (const repayment of Array.isArray(loan.repayments) ? loan.repayments.filter(isRecord) : []) {
    for (const field of ["principal", "interest", "interestDue"]) checkNonNegativeMoney(repayment[field], "lendingLoans", text(repayment.id) ?? "", field, issues, field !== "principal");
  }
  for (const liability of source.liabilities) if (isRecord(liability.progressBaseline)) {
    for (const field of ["amount", "emi", "monthlyExtra", "annualExtra"]) checkNonNegativeMoney(liability.progressBaseline[field], "liabilities", text(liability.id) ?? "", `progressBaseline.${field}`, issues, field !== "amount");
  }

  const accountResults = source.accounts.map(item => adaptLegacyAccount(item));
  adapterIssues(accountResults, "accounts", source.accounts.map(x => text(x.id) ?? ""), issues);
  const transactionResults = source.transactions.map(item => adaptLegacyTransaction(item));
  adapterIssues(transactionResults, "transactions", source.transactions.map(x => text(x.id) ?? ""), issues);
  const cashResults = source.cashAdjustments.map(item => adaptLegacyCashAdjustment(item));
  adapterIssues(cashResults, "cashAdjustments", source.cashAdjustments.map(x => text(x.id) ?? ""), issues);
  const reconciliationResults = source.accountReconciliations.map(item => adaptLegacyReconciliation(item));
  adapterIssues(reconciliationResults, "accountReconciliations", source.accountReconciliations.map(x => text(x.id) ?? ""), issues);

  const budgetResults = source.budgets.map(item => adaptLegacyBudget(item));
  adapterIssues(budgetResults, "budgets", source.budgets.map(x => text(x.id) ?? ""), issues);
  const goalResults = source.goals.map(item => adaptLegacyGoal(item));
  adapterIssues(goalResults, "goals", source.goals.map(x => text(x.id) ?? ""), issues);
  const templateRows = [...source.recurringTemplates];
  const templateIds = new Set(templateRows.map(x => text(x.id)).filter((x): x is string => !!x));
  const sourceTemplateIds = new Set(templateIds);
  const legacyRecurringIds = new Set<string>();
  for (const [index, legacy] of source.recurring.entries()) {
    // A legacy row already represented by an explicit recurringTemplates ID is
    // a compatibility duplicate. Repeated IDs within recurring itself are not.
    if (validId(legacy.id) && sourceTemplateIds.has(legacy.id)) continue;
    const id = validId(legacy.id) ? legacy.id : `legacy-recurring-${index}`;
    if (templateIds.has(id) || legacyRecurringIds.has(id)) {
      issue(issues, "error", "recurring", "duplicate-normalized-id", "Legacy recurring item ID collides with another normalized recurring record.", id);
      continue;
    }
    legacyRecurringIds.add(id);
    templateIds.add(id);
    templateRows.push({
      ...legacy, id, name: legacy.title || legacy.name || "Recurring reminder",
      title: legacy.title || legacy.name || "Recurring reminder", amount: legacy.amount,
      kind: legacy.kind || "Expense", category: legacy.category || "Other",
      accountId: legacy.accountId || "", frequency: legacy.frequency || "monthly",
      nextDue: legacy.nextDate || legacy.nextDue || "", notes: legacy.notes || "",
      lastAdded: legacy.lastAdded || "", active: legacy.active !== false,
    });
  }
  const templateResults = templateRows.map(item => adaptLegacyRecurringTemplate(item));
  adapterIssues(templateResults, "recurringTemplates", templateRows.map(x => text(x.id) ?? ""), issues);
  counts.recurringTemplates = templateRows.length;
  const occurrenceResults = source.recurringOccurrences.map(item => adaptLegacyRecurringOccurrence(item));
  adapterIssues(occurrenceResults, "recurringOccurrences", source.recurringOccurrences.map(x => text(x.id) ?? ""), issues);
  const commitmentResults = source.paymentCommitments.map(item => adaptLegacyPaymentCommitment(item));
  adapterIssues(commitmentResults, "paymentCommitments", source.paymentCommitments.map(x => text(x.id) ?? ""), issues);
  const loanResults = source.lendingLoans.map(item => adaptLegacyLendingLoan(item));
  loanResults.forEach((r, i) => r.issues.forEach(x => issue(issues, "error", "lendingLoans", x.code, x.message, x.recordId || text(source.lendingLoans[i].id) || "", x.field)));
  const fundResults = source.lendingPoolFunds.map(item => adaptLegacyLendingPoolFund(item));
  fundResults.forEach((r, i) => r.issues.forEach(x => issue(issues, "error", "lendingPoolFunds", x.code, x.message, x.recordId || text(source.lendingPoolFunds[i].id) || "", x.field)));
  const poolAdjustmentResults = source.lendingPoolAdjustments.map(item => adaptLegacyLendingPoolAdjustment(item));
  poolAdjustmentResults.forEach((r, i) => r.issues.forEach(x => issue(issues, "error", "lendingPoolAdjustments", x.code, x.message, x.recordId || text(source.lendingPoolAdjustments[i].id) || "", x.field)));
  const poolReconciliationResults = source.lendingPoolReconciliations.map(item => adaptLegacyLendingPoolReconciliation(item));
  poolReconciliationResults.forEach((r, i) => r.issues.forEach(x => issue(issues, "error", "lendingPoolReconciliations", x.code, x.message, text(source.lendingPoolReconciliations[i].id) ?? "", x.field)));
  let poolOpeningResult: ReturnType<typeof adaptLegacyLendingPoolOpening> | null = null;
  if (root.lendingPoolOpeningBalance !== undefined && root.lendingPoolOpeningBalance !== null) {
    if (!isRecord(root.lendingPoolOpeningBalance)) issue(issues, "error", "lendingPoolOpeningBalance", "invalid-opening-record", "Lending Pool opening balance must be a record object.");
    else {
      poolOpeningResult = adaptLegacyLendingPoolOpening(root.lendingPoolOpeningBalance);
      poolOpeningResult.issues.forEach(x => issue(issues, "error", "lendingPoolOpeningBalance", x.code, x.message, "opening", x.field));
      if (!validId(root.lendingPoolOpeningBalance.id)) issue(issues, "error", "lendingPoolOpeningBalance", "missing-id", "Lending Pool opening balance needs a stable string ID.", "opening", "id");
      if (poolOpeningResult.value.amountMinor !== null && poolOpeningResult.value.amountMinor < 0) issue(issues, "error", "lendingPoolOpeningBalance", "negative-opening-balance", "Lending Pool opening balance cannot be negative.", "opening", "amount");
    }
  }

  const accountIds = new Set(source.accounts.map(x => String(x.id)));
  const transactionIds = new Set(source.transactions.map(x => String(x.id)));
  const templateIdSet = new Set(templateRows.map(x => String(x.id)));
  const loanIds = new Set(source.lendingLoans.map(x => String(x.id)));
  for (const loan of source.lendingLoans) {
    if (loan.monthlyInterestRate !== undefined && (typeof loan.monthlyInterestRate !== "number" || !Number.isFinite(loan.monthlyInterestRate) || loan.monthlyInterestRate < 0)) {
      issue(issues, "error", "lendingLoans", "invalid-monthly-interest-rate", "monthlyInterestRate must be a finite non-negative number when present.", text(loan.id) ?? undefined, "monthlyInterestRate");
    }
    for (const repayment of Array.isArray(loan.repayments) ? loan.repayments.filter(isRecord) : []) {
      if (repayment.interestMonths !== undefined && (typeof repayment.interestMonths !== "number" || !Number.isFinite(repayment.interestMonths) || repayment.interestMonths < 0 || Math.round(repayment.interestMonths * 2) !== repayment.interestMonths * 2)) {
        issue(issues, "error", "lendingLoans", "invalid-interest-months", "interestMonths must be a finite non-negative number in 0.5-month increments when present.", text(repayment.id) ?? text(loan.id) ?? undefined, "interestMonths");
      }
    }
  }
  const repaymentLinks = new Set<string>();
  const repaymentOwners = new Map<string, string>();
  for (const loan of source.lendingLoans) {
    for (const repayment of Array.isArray(loan.repayments) ? loan.repayments.filter(isRecord) : []) {
      const repaymentId = text(repayment.id);
      if (!repaymentId) continue;
      const owner = repaymentOwners.get(repaymentId);
      if (owner) issue(issues, "error", "lendingLoans", "duplicate-repayment-id", "Repayment IDs must be unique across all loans.", repaymentId);
      else repaymentOwners.set(repaymentId, text(loan.id) ?? "");
      repaymentLinks.add(`${String(loan.id)}:${repaymentId}`);
    }
  }
  checkReferences(source.transactions, "transactions", "accountId", accountIds, issues);
  checkReferences(source.transactions, "transactions", "toAccountId", accountIds, issues);
  const liabilityIds = new Set(source.liabilities.map(x => text(x.id)).filter((x): x is string => !!x));
  const occurrenceIds = new Set(source.recurringOccurrences.map(x => text(x.id)).filter((x): x is string => !!x));
  const commitmentIds = new Set(source.paymentCommitments.map(x => text(x.id)).filter((x): x is string => !!x));
  checkReferences(source.transactions, "transactions", "recurringTemplateId", templateIdSet, issues);
  checkReferences(source.transactions, "transactions", "recurringOccurrenceId", occurrenceIds, issues);
  checkReferences(source.transactions, "transactions", "paymentCommitmentId", commitmentIds, issues);
  checkReferences(source.liabilities, "liabilities", "recurringTemplateId", templateIdSet, issues);
  checkReferences(templateRows, "recurringTemplates", "liabilityId", liabilityIds, issues);
  checkReferences(source.cashAdjustments, "cashAdjustments", "accountId", accountIds, issues, false);
  checkReferences(source.accountReconciliations, "accountReconciliations", "accountId", accountIds, issues, false);
  checkReferences(templateRows, "recurringTemplates", "accountId", accountIds, issues, false);
  checkReferences(source.paymentCommitments, "paymentCommitments", "accountId", accountIds, issues, false);
  checkReferences(source.lendingLoans, "lendingLoans", "accountId", accountIds, issues);
  checkReferences(source.lendingPoolFunds, "lendingPoolFunds", "accountId", accountIds, issues);
  checkReferences(source.recurringOccurrences, "recurringOccurrences", "templateId", templateIdSet, issues, false);
  checkReferenceList(source.recurringOccurrences, "recurringOccurrences", "transactionIds", "transactionId", transactionIds, issues);
  checkOccurrenceLinkAliases(source.recurringOccurrences, issues);
  checkReferences(source.paymentCommitments, "paymentCommitments", "transactionId", transactionIds, issues);
  for (const commitment of source.paymentCommitments) {
    if (commitment.status === "paid" && !validId(commitment.transactionId)) {
      issue(issues, "error", "paymentCommitments", "missing-paid-commitment-transaction", "A paid commitment must retain a link to its existing payment transaction; no transaction will be created.", text(commitment.id) ?? undefined, "transactionId");
    }
  }
  for (const occurrence of source.recurringOccurrences) {
    if (occurrence.transactionId !== undefined && occurrence.transactionId !== null && occurrence.transactionId !== "" && !validId(occurrence.transactionId)) {
      issue(issues, "error", "recurringOccurrences", "invalid-singular-transaction-link", "transactionId must be a non-empty string when supplied.", text(occurrence.id) ?? undefined, "transactionId");
    }
  }
  for (const tx of source.transactions) {
    if (tx.lendingLoanId || tx.lendingRepaymentId) {
      if (!validId(tx.lendingLoanId) || !validId(tx.lendingRepaymentId) || !loanIds.has(tx.lendingLoanId) || !repaymentLinks.has(`${tx.lendingLoanId}:${tx.lendingRepaymentId}`)) {
        issue(issues, "error", "transactions", "invalid-lending-link", "Linked lending transaction must resolve to an existing loan and nested repayment.", text(tx.id) ?? undefined);
      }
    }
  }
  const linkedPairs = new Set<string>();
  for (const tx of source.transactions) if (validId(tx.lendingLoanId) && validId(tx.lendingRepaymentId)) {
    const pair = `${tx.lendingLoanId}:${tx.lendingRepaymentId}`;
    if (linkedPairs.has(pair)) issue(issues, "error", "transactions", "duplicate-linked-interest", "More than one transaction references the same loan repayment; one-effect mapping is ambiguous.", text(tx.id) ?? undefined);
    linkedPairs.add(pair);
  }

  const assets = source.assets.map(x => mapAsset(x, issues)).filter((x): x is ManualAsset => x !== null);
  const liabilities = source.liabilities.map(x => mapLiability(x, issues)).filter((x): x is LiabilityRecord => x !== null);
  const holdings = source.investments.map(x => mapHolding(x, issues)).filter((x): x is InvestmentHolding => x !== null);
  const cashReviewKeys = new Set<string>();
  const cashReviewIds = new Set<string>();
  const explicitCashReviewIds = new Set(source.cashLegacyReviews.map(raw => text(raw.id)).filter((id): id is string => !!id));
  const cashReviews = source.cashLegacyReviews.map(raw => {
    const key = text(raw.key) ?? "";
    const status = raw.status === "linked" || raw.status === "left_unlinked" ? raw.status : null;
    const reviewedAt = text(raw.reviewedAt);
    const id = validId(raw.id) ? raw.id : key ? `legacy-cash-review:${key}` : "";
    if (!key || !status || !reviewedAt || (raw.walletId !== undefined && !validId(raw.walletId)) || (raw.balanceTreatment !== undefined && raw.balanceTreatment !== "include" && raw.balanceTreatment !== "exclude")) {
      issue(issues, "error", "cashLegacyReviews", "invalid-review", "Cash review needs a key, recognised status, timestamp and valid optional wallet/treatment.", text(raw.id) ?? undefined);
      return null;
    }
    if (cashReviewKeys.has(key)) issue(issues, "error", "cashLegacyReviews", "duplicate-review-key", "Cash review keys must be unique; duplicate decisions are ambiguous.", id, "key");
    cashReviewKeys.add(key);
    if (!validId(raw.id) && explicitCashReviewIds.has(id)) issue(issues, "error", "cashLegacyReviews", "generated-id-collision", "Generated Cash review ID collides with an explicit source review ID.", id, "id");
    if (cashReviewIds.has(id)) issue(issues, "error", "cashLegacyReviews", "duplicate-id", "Cash review IDs must be unique.", id, "id");
    cashReviewIds.add(id);
    return { id, key, status: status as "linked" | "left_unlinked", ...(validId(raw.walletId) ? { walletId: raw.walletId } : {}), ...(raw.balanceTreatment ? { balanceTreatment: raw.balanceTreatment as "include" | "exclude" } : {}), reviewedAt };
  }).filter((x): x is NonNullable<typeof x> => x !== null);
  const duplicateReviewPairs = new Set<string>();
  const duplicateReviews = source.duplicateReviews.map(raw => {
    if (!validId(raw.id) || !validId(raw.pairKey) || raw.status !== "intentional" || !validId(raw.reviewedAt)) {
      issue(issues, "error", "duplicateReviews", "invalid-review", "Duplicate review must contain ID, pair key, intentional status and timestamp.", text(raw.id) ?? undefined);
      return null;
    }
    const pair = resolveReviewPair(raw.pairKey);
    if (!pair || !transactionIds.has(pair[0]) || !transactionIds.has(pair[1])) {
      issue(issues, "error", "duplicateReviews", "unresolved-review-pair", "Duplicate review pairKey must resolve to two distinct transactions present in this backup.", raw.id, "pairKey");
      return null;
    }
    const normalizedPair = [...pair].sort().join("|");
    if (duplicateReviewPairs.has(normalizedPair)) {
      issue(issues, "error", "duplicateReviews", "duplicate-review-pair", "A transaction pair can have only one duplicate-review decision; reversed pair order is the same pair.", raw.id, "pairKey");
      return null;
    }
    duplicateReviewPairs.add(normalizedPair);
    return { id: raw.id, pairKey: raw.pairKey, status: "intentional" as const, reviewedAt: raw.reviewedAt };
  }).filter((x): x is NonNullable<typeof x> => x !== null);
  const repaymentsByLoan = new Map<string, Set<string>>();
  for (const loan of source.lendingLoans) {
    const loanId = text(loan.id);
    if (!loanId) continue;
    repaymentsByLoan.set(loanId, new Set(
      (Array.isArray(loan.repayments) ? loan.repayments : [])
        .filter(isRecord).map(repayment => text(repayment.id))
        .filter((id): id is string => !!id)
    ));
  }
  const reviewTargetIds = {
    accounts: accountIds, transactions: transactionIds, loans: loanIds, repayments: repaymentsByLoan,
    budgets: new Set(source.budgets.map(x => text(x.id)).filter((x): x is string => !!x)),
    goals: new Set(source.goals.map(x => text(x.id)).filter((x): x is string => !!x)),
    templates: templateIdSet,
    occurrences: new Set(source.recurringOccurrences.map(x => text(x.id)).filter((x): x is string => !!x)),
    commitments: new Set(source.paymentCommitments.map(x => text(x.id)).filter((x): x is string => !!x)),
    liabilities: new Set(source.liabilities.map(x => text(x.id)).filter((x): x is string => !!x)),
    assets: new Set(source.assets.map(x => text(x.id)).filter((x): x is string => !!x)),
    investments: new Set(source.investments.map(x => text(x.id)).filter((x): x is string => !!x)),
  };
  const dataHealthReviewKeys = new Set<string>();
  const dataHealthReviews = source.dataHealthReviews.map(raw => {
    if (!validId(raw.key) || (raw.status !== "expected" && raw.status !== "dismissed") || !validId(raw.group) || !validId(raw.title) || typeof raw.detail !== "string" || !validId(raw.reviewedAt)) {
      issue(issues, "error", "dataHealthReviews", "invalid-review", "Data Health review has an unsupported or missing field.", text(raw.key) ?? undefined);
      return null;
    }
    if (dataHealthReviewKeys.has(raw.key)) issue(issues, "error", "dataHealthReviews", "duplicate-review-key", "Data Health review keys must be unique; duplicate decisions are ambiguous.", raw.key, "key");
    dataHealthReviewKeys.add(raw.key);
    // A legacy Data Health finding may intentionally describe a loan that no
    // longer exists (for example, "Loan account not found"). Preserve the
    // decision, but detach its stale navigation target; the untouched original
    // target remains available in sourceArchive for audit/recovery.
    const missingLoanTarget = isRecord(raw.target)
      && raw.target.type === "loan"
      && validId(raw.target.id)
      && !reviewTargetIds.loans.has(raw.target.id);
    if (raw.target !== undefined && raw.target !== null && !reviewTargetExists(raw.target, reviewTargetIds) && !missingLoanTarget) {
      // Include only the review key and target in the dry-run diagnostic. The
      // private detail text is deliberately excluded so users can diagnose a
      // legacy reference without sharing the full backup.
      const targetDiagnostic = JSON.stringify(raw.target);
      issue(
        issues, "error", "dataHealthReviews", "unresolved-review-target",
        `Data Health review target is malformed, unsupported or does not resolve to a migrated record. Review key: ${raw.key}. Target: ${targetDiagnostic}`,
        raw.key, "target",
      );
      return null;
    }
    return { key: raw.key, status: raw.status as "expected" | "dismissed", group: raw.group, title: raw.title, detail: raw.detail, target: missingLoanTarget ? null : raw.target ?? null, reviewedAt: raw.reviewedAt };
  }).filter((x): x is NonNullable<typeof x> => x !== null);

  const auditLog: AuditEvent[] = [];
  for (const raw of source.auditLog) {
    const entityType = auditAliases[String(raw.entityType ?? "")];
    if (!validId(raw.id) || !validId(raw.timestamp) || !["create","update","delete"].includes(String(raw.action)) || !validId(raw.entityId) || !validId(raw.label) || !entityType) {
      issue(issues, "warning", "auditLog", "quarantined-audit-event", "Audit event is not representable by the current Next audit contract; it remains preserved in the source archive.", text(raw.id) ?? undefined);
      continue;
    }
    auditLog.push({ id: raw.id, timestamp: raw.timestamp, action: raw.action as AuditEvent["action"], entityType, entityId: raw.entityId, label: raw.label, before: raw.before ?? null, after: raw.after ?? null, ...(typeof raw.reason === "string" ? { reason: raw.reason } : {}) });
  }
  if (auditLog.length > 250) {
    issue(issues, "error", "auditLog", "audit-retention-limit", "Next workspace supports at most 250 audit events; source history is preserved but cannot be imported without an explicit retention policy.");
  }
  for (const loan of source.lendingLoans) {
    const repaymentRows = Array.isArray(loan.repayments) ? loan.repayments.filter(isRecord) : [];
    checkIds(repaymentRows, `lendingLoans/${String(loan.id)}/repayments`, issues);
  }
  const liabilityById = new Map(liabilities.map(item => [item.id, item]));
  const linkedTemplateOwners = new Map<string, string>();
  for (const liability of liabilities) {
    const templateId = liability.recurringTemplateId;
    if (!templateId) continue;
    const template = templateRows.find(item => item.id === templateId);
    if (!template) {
      issue(issues, "error", "liabilities", "missing-recurring-link", "Liability recurringTemplateId does not resolve.", liability.id, "recurringTemplateId");
      continue;
    }
    const previousOwner = linkedTemplateOwners.get(templateId);
    if (previousOwner) issue(issues, "error", "liabilities", "duplicate-recurring-template-owner", "A recurring template cannot be linked to more than one liability.", liability.id, "recurringTemplateId");
    else linkedTemplateOwners.set(templateId, liability.id);
    if (template.liabilityId !== liability.id) issue(issues, "error", "liabilities", "non-reciprocal-recurring-link", "Liability and recurring template must point to each other; the relationship is inconsistent.", liability.id, "recurringTemplateId");
  }
  for (const template of templateRows) {
    if (!validId(template.liabilityId)) continue;
    const liability = liabilityById.get(template.liabilityId);
    if (!liability) issue(issues, "error", "recurringTemplates", "missing-liability-link", "Recurring template liabilityId does not resolve.", text(template.id) ?? undefined, "liabilityId");
    else if (liability.recurringTemplateId !== template.id) issue(issues, "error", "recurringTemplates", "non-reciprocal-liability-link", "Recurring template and liability must point to each other; the relationship is inconsistent.", text(template.id) ?? undefined, "liabilityId");
  }

  const projectionDates = [
    ...transactionResults.map(x => x.value.effectiveDate),
    ...cashResults.map(x => x.value.effectiveDate),
    ...loanResults.flatMap(x => [x.value.effectiveDate, ...x.value.repayments.map(r => r.effectiveDate)]),
    ...fundResults.map(x => x.value.effectiveDate),
    ...poolAdjustmentResults.map(x => x.value.effectiveDate),
    ...(poolOpeningResult ? [poolOpeningResult.value.effectiveDate] : []),
  ].filter((value): value is DateOnly => value !== null).sort();
  let financialProjection: LegacyFinancialProjection | null = null;
  const projectionDate = projectionDates.at(-1);
  if (projectionDate) {
    const projection = deriveLendingPoolProjection({
      accounts: accountResults.map(x => x.value),
      transactions: transactionResults.map(x => x.value),
      cashAdjustments: cashResults.map(x => x.value),
      loans: loanResults.map(x => x.value),
      poolFunds: fundResults.map(x => x.value),
      poolAdjustments: poolAdjustmentResults.map(x => x.value),
      poolOpening: poolOpeningResult?.value ?? null,
      asOfDate: projectionDate,
    });
    projection.accountProjection.issues.forEach(entry => issue(issues, "error", "financialProjection", entry.code, entry.message, entry.sourceRecordId));
    projection.issues.forEach(entry => issue(issues, "error", "financialProjection", entry.code, entry.message, entry.sourceRecordId));
    financialProjection = {
      asOfDate: projection.asOfDate,
      accountPostingCount: projection.accountPostings.length,
      poolPostingCount: projection.poolPostings.length,
      poolBalanceMinor: projection.poolBalanceMinor,
      accountBalances: projection.accountProjection.accounts.map(account => ({
        accountId: account.accountId,
        name: String(source.accounts.find(raw => raw.id === account.accountId)?.name ?? account.accountId),
        calculatedMinor: account.breakdown.calculatedMinor,
      })),
      issues: projection.issues.map(entry => entry.message),
    };
  }

  const candidate: WorkspaceSnapshot = {
    accounts: source.accounts.map((raw, i) => {
      const adapted = accountResults[i].value;
      return { ...raw, id: adapted.id, name: adapted.name, institution: adapted.institution, type: adapted.accountType, openingBalance: workspaceRupees(adapted.openingBalanceMinor), openingDate: adapted.openingDate, purpose: adapted.purpose } as Account;
    }),
    transactions: source.transactions.map((raw, i) => ({ ...raw, id: transactionResults[i].value.id, amount: workspaceRupees(transactionResults[i].value.amountMinor), date: transactionResults[i].value.effectiveDate ?? "", title: transactionResults[i].value.title, category: transactionResults[i].value.category } as Transaction)),
    cashAdjustments: source.cashAdjustments.map((raw, i) => ({ ...raw, id: cashResults[i].value.id, accountId: cashResults[i].value.accountId, date: cashResults[i].value.effectiveDate ?? "", direction: cashResults[i].value.direction as "increase" | "decrease", amount: workspaceRupees(cashResults[i].value.amountMinor), reason: cashResults[i].value.reason })),
    reconciliations: source.accountReconciliations.map((raw, i) => ({ ...raw, id: reconciliationResults[i].value.id, accountId: reconciliationResults[i].value.accountId, date: reconciliationResults[i].value.statementDate ?? "", actualBalance: workspaceRupees(reconciliationResults[i].value.actualBalanceMinor), appBalance: workspaceRupees(reconciliationResults[i].value.appBalanceMinor), difference: workspaceRupees(reconciliationResults[i].value.differenceMinor) })),
    auditLog, cashLegacyReviews: cashReviews, dataHealthReviews, duplicateReviews,
    lendingLoans: source.lendingLoans as WorkspaceSnapshot["lendingLoans"],
    lendingPoolFunds: source.lendingPoolFunds as WorkspaceSnapshot["lendingPoolFunds"],
    lendingPoolAdjustments: source.lendingPoolAdjustments as WorkspaceSnapshot["lendingPoolAdjustments"],
    lendingPoolOpeningBalance: poolOpeningResult ? poolOpeningResult.value.raw as WorkspaceSnapshot["lendingPoolOpeningBalance"] : null,
    lendingPoolReconciliations: poolReconciliationResults.map(x => x.value.raw as WorkspaceSnapshot["lendingPoolReconciliations"][number]),
    budgets: budgetResults.map(x => x.value.raw as WorkspaceSnapshot["budgets"][number]),
    goals: goalResults.map(x => x.value.raw as WorkspaceSnapshot["goals"][number]),
    goalEntries: [],
    recurringTemplates: templateResults.map(x => x.value.raw as WorkspaceSnapshot["recurringTemplates"][number]),
    recurringOccurrences: occurrenceResults.map(x => x.value.raw as WorkspaceSnapshot["recurringOccurrences"][number]),
    paymentCommitments: commitmentResults.map(x => x.value.raw as WorkspaceSnapshot["paymentCommitments"][number]),
    investmentHoldings: holdings, investmentValuations: [], investmentContributions: [], investmentBasisAdjustments: [],
    liabilities, manualAssets: assets, brokerCashAccountIds: [],
  };
  checkReferences(source.cashLegacyReviews.filter(x => validId(x.walletId)), "cashLegacyReviews", "walletId", accountIds, issues);
  const countsOut = { ...counts, lendingPoolOpeningBalance: poolOpeningResult ? 1 : 0, manualAssets: assets.length, mappedLiabilities: liabilities.length, investmentHoldings: holdings.length, mappedAuditEvents: auditLog.length, quarantinedAuditEvents: issues.filter(x => x.collection === "auditLog").length };
  const errors = issues.some(x => x.severity === "error");
  return { candidate: errors ? null : candidate, financialProjection, sourceArchive: root, issues, counts: countsOut, canImport: false };
}
