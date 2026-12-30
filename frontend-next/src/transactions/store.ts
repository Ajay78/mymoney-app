import { createTransaction, sampleAccounts, sampleTransactions, type Account, type Transaction } from "./ledger";
import { isDateOnly } from "../domain/dates";
import { generateRecurringOccurrences, recurringOccurrencePaymentState } from "../domain/planning";
import { calculateGoalLedgerBalance, validateGoalLedger, type GoalActivityEntry } from "../domain/goal-ledger";
import { createFullTestSnapshot } from "./test-fixtures";
import type { InvestmentHolding, ManualValuation, HoldingContribution, InvestedBasisAdjustment } from "../domain/investments";
import type { ManualAsset } from "../domain/wealth";
import { rupeesToMinorUnits } from "../domain/money";
import { scheduleLocalCheckpoint } from "../backup/backup-manager";
import { deleteLiabilityAndClearLink, deleteRecurringTemplateAndClearLink, setLiabilityRecurringLink, type LiabilityRecord, type RecurringExpenseTemplate } from "../domain/liabilities";
import { isWorkspaceSyncConflict, queueWorkspaceSnapshot } from "../auth/workspace-sync-runtime";
import { assertWorkspaceWritable } from "../auth/workspace-write-gate";

export type CashAdjustment = { id: string; accountId: string; date: string; direction: "increase" | "decrease"; amount: number; reason: string };
export type Reconciliation = { id: string; accountId: string; date: string; actualBalance: number; appBalance: number; difference: number };
export type AuditEvent = {
  id: string; timestamp: string; action: "create" | "update" | "delete";
  entityType: "account" | "transaction" | "cash-adjustment" | "reconciliation" | "lending-loan" | "lending-pool-fund" | "lending-pool-adjustment" | "lending-pool-opening" | "lending-pool-reconciliation" | "cash-legacy-review" | "budget" | "goal" | "goal-entry" | "recurring-template" | "recurring-occurrence" | "payment-commitment" | "investment-holding" | "investment-valuation" | "investment-contribution" | "investment-basis-adjustment" | "liability" | "manual-asset" | "wealth-account-classification" | "workspace" | "data-health-review" | "duplicate-review";
  entityId: string; label: string; before: unknown | null; after: unknown | null; reason?: string;
};
export type LendingSourceRecord = Record<string, unknown> & { id: string };
export type PlanningSourceRecord = Record<string, unknown> & { id: string };
export type CashLegacyReview = { id: string; key: string; status: "linked" | "left_unlinked"; walletId?: string; balanceTreatment?: "include" | "exclude"; reviewedAt: string };
export type DataHealthReview = { key: string; status: "expected" | "dismissed"; group: string; title: string; detail: string; target: unknown; reviewedAt: string };
export type DuplicateReview = { id: string; pairKey: string; status: "intentional"; reviewedAt: string };
export type WorkspaceSnapshot = {
  accounts: Account[]; transactions: Transaction[]; cashAdjustments: CashAdjustment[];
  reconciliations: Reconciliation[]; auditLog: AuditEvent[]; cashLegacyReviews: CashLegacyReview[]; dataHealthReviews: DataHealthReview[]; duplicateReviews: DuplicateReview[];
  lendingLoans: LendingSourceRecord[]; lendingPoolFunds: LendingSourceRecord[];
  lendingPoolAdjustments: LendingSourceRecord[]; lendingPoolOpeningBalance: LendingSourceRecord | null;
  lendingPoolReconciliations: LendingSourceRecord[];
  budgets: PlanningSourceRecord[]; goals: PlanningSourceRecord[]; goalEntries: PlanningSourceRecord[];
  recurringTemplates: PlanningSourceRecord[]; recurringOccurrences: PlanningSourceRecord[];
  paymentCommitments: PlanningSourceRecord[];
  investmentHoldings: InvestmentHolding[]; investmentValuations: ManualValuation[];
  investmentContributions: HoldingContribution[]; investmentBasisAdjustments: InvestedBasisAdjustment[];
  liabilities: LiabilityRecord[];
  manualAssets: ManualAsset[];
  brokerCashAccountIds: string[];
};
type WorkspaceEnvelope = { schemaVersion: 1; createdAt: string; updatedAt: string; data: WorkspaceSnapshot };

const STANDARD_WORKSPACE_STORAGE_KEY = "mymoney-next:fm01e:workspace:v1";
const TEST_WORKSPACE_STORAGE_KEY = "mymoney-next:fm01e:test-workspace:v2";
function stagingTestModeAllowed(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  const stagingHost = host === "localhost" || host === "127.0.0.1"
    || host === "mymoney-staging.pages.dev" || host.endsWith(".mymoney-staging.pages.dev")
    || host === "mymoney-next-staging.pages.dev" || host.endsWith(".mymoney-next-staging.pages.dev");
  return stagingHost && new URLSearchParams(window.location.search).get("testData") === "1";
}
const TEST_WORKSPACE_ACTIVE = typeof window !== "undefined" && stagingTestModeAllowed();
export const WORKSPACE_STORAGE_KEY = TEST_WORKSPACE_ACTIVE ? TEST_WORKSPACE_STORAGE_KEY : STANDARD_WORKSPACE_STORAGE_KEY;
export const isTestWorkspaceEnabled = () => TEST_WORKSPACE_ACTIVE;
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const sampleSnapshot = (): WorkspaceSnapshot => ({
  accounts: clone(sampleAccounts), transactions: clone(sampleTransactions),
  cashAdjustments: [], reconciliations: [], auditLog: [], cashLegacyReviews: [], dataHealthReviews: [], duplicateReviews: [], lendingLoans: [], lendingPoolFunds: [], lendingPoolAdjustments: [], lendingPoolOpeningBalance: null, lendingPoolReconciliations: [], budgets: [], goals: [], recurringTemplates: [], recurringOccurrences: [], paymentCommitments: [], goalEntries: [], investmentHoldings: [], investmentValuations: [], investmentContributions: [], investmentBasisAdjustments: [], liabilities: [], manualAssets: [], brokerCashAccountIds: [],
});
let snapshot = sampleSnapshot();
let storageError = "";
let syncBootstrapPending = typeof window !== "undefined" && import.meta.env.MODE !== "test" && !TEST_WORKSPACE_ACTIVE;
let createdAt = new Date().toISOString();
const listeners = new Set<() => void>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isArrayOfRecords(value: unknown): value is Record<string, unknown>[] {
  return Array.isArray(value) && value.every(isRecord);
}
function validateCurrentWorkspaceEnvelope(value: unknown): WorkspaceEnvelope {
  if (!isRecord(value) || value.schemaVersion !== 1 || !isRecord(value.data)) {
    throw new Error("This backup is not a supported My Money Next workspace file. Nothing was changed.");
  }
  const data = value.data;
  const recordCollections = [
    "cashAdjustments", "reconciliations", "cashLegacyReviews", "duplicateReviews",
    "lendingLoans", "lendingPoolFunds", "lendingPoolAdjustments", "lendingPoolReconciliations",
    "budgets", "goals", "goalEntries", "recurringTemplates", "recurringOccurrences", "paymentCommitments",
    "investmentHoldings", "investmentValuations", "investmentContributions", "investmentBasisAdjustments",
    "liabilities", "manualAssets",
  ];
  for (const key of recordCollections) {
    const collection = data[key];
    if (!Array.isArray(collection) || !collection.every((item) => isRecord(item) && typeof item.id === "string" && item.id.length > 0)) {
      throw new Error("The backup is incomplete or has invalid " + key + " records. Your current workspace was not changed.");
    }
  }
  if (!Array.isArray(data.dataHealthReviews) || !data.dataHealthReviews.every((item) => isRecord(item) && typeof item.key === "string" && ["expected", "dismissed"].includes(String(item.status)))) {
    throw new Error("The backup contains invalid Data Health review decisions. Your current workspace was not changed.");
  }
  if (!Array.isArray(data.brokerCashAccountIds) || !data.brokerCashAccountIds.every((item) => typeof item === "string")) {
    throw new Error("The backup contains invalid account classifications. Your current workspace was not changed.");
  }
  if (data.lendingPoolOpeningBalance !== null && !isRecord(data.lendingPoolOpeningBalance)) {
    throw new Error("The backup contains an invalid Lending Pool opening balance. Your current workspace was not changed.");
  }
  return validateEnvelope(value);
}
function validateEnvelope(value: unknown): WorkspaceEnvelope {
  if (!isRecord(value) || value.schemaVersion !== 1 || !isRecord(value.data)
    || typeof value.createdAt !== "string" || typeof value.updatedAt !== "string") {
    throw new Error("Saved staging data has an unsupported or invalid format. It has been preserved; do not clear site data.");
  }
  const data = value.data;
  const validAccounts = isArrayOfRecords(data.accounts) && data.accounts.every((item) =>
    typeof item.id === "string" && typeof item.name === "string" && typeof item.institution === "string"
    && typeof item.type === "string"
    && typeof item.openingBalance === "number" && Number.isFinite(item.openingBalance)
    && (item.openingDate === null || item.openingDate === undefined || typeof item.openingDate === "string") && typeof item.purpose === "string");
  const validTransactions = isArrayOfRecords(data.transactions) && data.transactions.every((item) =>
    typeof item.id === "string" && typeof item.kind === "string"
    && typeof item.amount === "number" && Number.isFinite(item.amount) && typeof item.date === "string"
    && typeof item.title === "string" && typeof item.category === "string"
    && (item.accountId === undefined || item.accountId === null || typeof item.accountId === "string")
    && (item.toAccountId === undefined || item.toAccountId === null || typeof item.toAccountId === "string"));
  const validAdjustments = isArrayOfRecords(data.cashAdjustments) && data.cashAdjustments.every((item) =>
    typeof item.id === "string" && typeof item.accountId === "string" && typeof item.date === "string"
    && ["increase", "decrease"].includes(String(item.direction)) && typeof item.amount === "number"
    && Number.isFinite(item.amount) && typeof item.reason === "string");
  const validReconciliations = isArrayOfRecords(data.reconciliations) && data.reconciliations.every((item) =>
    typeof item.id === "string" && typeof item.accountId === "string" && typeof item.date === "string"
    && typeof item.actualBalance === "number" && typeof item.appBalance === "number" && typeof item.difference === "number");
  const validAudit = Array.isArray(data.auditLog) && data.auditLog.every((item) => isRecord(item)
    && typeof item.id === "string" && typeof item.timestamp === "string"
    && ["create", "update", "delete"].includes(String(item.action))
    && ["account", "transaction", "cash-adjustment", "reconciliation", "lending-loan", "lending-pool-fund", "lending-pool-adjustment", "lending-pool-opening", "lending-pool-reconciliation", "cash-legacy-review", "budget", "goal", "goal-entry", "recurring-template", "recurring-occurrence", "payment-commitment", "investment-holding", "investment-valuation", "investment-contribution", "investment-basis-adjustment", "liability", "manual-asset", "wealth-account-classification", "workspace", "data-health-review", "duplicate-review"].includes(String(item.entityType))
    && typeof item.entityId === "string" && typeof item.label === "string"
    && ("before" in item) && ("after" in item));
  if (!validAccounts || !validTransactions || !validAdjustments || !validReconciliations || !validAudit) {
    throw new Error("Saved staging data is incomplete or invalid. The original data has been preserved; do not clear site data.");
  }
  if ((data.auditLog as unknown[]).length > 250) throw new Error("Saved audit history exceeds the supported retention limit. The original data has been preserved.");
  const validCashReviews = data.cashLegacyReviews === undefined || (Array.isArray(data.cashLegacyReviews) && data.cashLegacyReviews.every((item) => isRecord(item) && typeof item.id === "string" && typeof item.key === "string" && ["linked", "left_unlinked"].includes(String(item.status)) && typeof item.reviewedAt === "string" && (item.walletId === undefined || typeof item.walletId === "string") && (item.balanceTreatment === undefined || ["include", "exclude"].includes(String(item.balanceTreatment)))));
  if (!validCashReviews) throw new Error("Saved historical Cash review decisions are invalid. The original data has been preserved.");
  const validDataHealthReviews = data.dataHealthReviews === undefined || (Array.isArray(data.dataHealthReviews) && data.dataHealthReviews.every((item) =>
    isRecord(item) && typeof item.key === "string" && ["expected", "dismissed"].includes(String(item.status))
    && typeof item.group === "string" && typeof item.title === "string" && typeof item.detail === "string" && typeof item.reviewedAt === "string"));
  const validDuplicateReviews = data.duplicateReviews === undefined || (Array.isArray(data.duplicateReviews) && data.duplicateReviews.every((item) =>
    isRecord(item) && typeof item.id === "string" && typeof item.pairKey === "string" && item.status === "intentional" && typeof item.reviewedAt === "string"));
  if (!validDataHealthReviews || !validDuplicateReviews) throw new Error("Saved Data Health review decisions are invalid. The original data has been preserved.");
  const normalized = { ...data, cashLegacyReviews: Array.isArray(data.cashLegacyReviews) ? data.cashLegacyReviews : [], dataHealthReviews: Array.isArray(data.dataHealthReviews) ? data.dataHealthReviews : [], duplicateReviews: Array.isArray(data.duplicateReviews) ? data.duplicateReviews : [],
    lendingLoans: Array.isArray(data.lendingLoans) ? data.lendingLoans : [],
    lendingPoolFunds: Array.isArray(data.lendingPoolFunds) ? data.lendingPoolFunds : [],
    lendingPoolAdjustments: Array.isArray(data.lendingPoolAdjustments) ? data.lendingPoolAdjustments : [],
    lendingPoolOpeningBalance: isRecord(data.lendingPoolOpeningBalance) ? data.lendingPoolOpeningBalance : null,
    lendingPoolReconciliations: Array.isArray(data.lendingPoolReconciliations) ? data.lendingPoolReconciliations : [],
    budgets: data.budgets === undefined ? [] : data.budgets,
    goals: data.goals === undefined ? [] : data.goals,
    goalEntries: data.goalEntries === undefined ? [] : data.goalEntries,
    recurringTemplates: data.recurringTemplates === undefined ? [] : data.recurringTemplates,
    recurringOccurrences: data.recurringOccurrences === undefined ? [] : data.recurringOccurrences,
    paymentCommitments: data.paymentCommitments === undefined ? [] : data.paymentCommitments,
    investmentHoldings: data.investmentHoldings === undefined ? [] : data.investmentHoldings,
    investmentValuations: data.investmentValuations === undefined ? [] : data.investmentValuations,
    investmentContributions: data.investmentContributions === undefined ? [] : data.investmentContributions,
    investmentBasisAdjustments: data.investmentBasisAdjustments === undefined ? [] : data.investmentBasisAdjustments,
    liabilities: data.liabilities === undefined ? [] : data.liabilities,
    manualAssets: data.manualAssets === undefined ? [] : data.manualAssets,
    brokerCashAccountIds: data.brokerCashAccountIds === undefined ? [] : data.brokerCashAccountIds,
  };
  for (const key of ["investmentHoldings", "investmentValuations", "investmentContributions", "investmentBasisAdjustments"] as const) {
    if (!isArrayOfRecords(normalized[key]) || !(normalized[key] as Record<string, unknown>[]).every(item => typeof item.id === "string")) throw new Error(`Saved ${key} data is invalid. The original data has been preserved.`);
  }
  if (!isArrayOfRecords(normalized.manualAssets) || !normalized.manualAssets.every(item => typeof item.id === "string" && typeof item.name === "string" && item.name.trim().length > 0 && ["Property", "Other"].includes(String(item.category)) && Number.isSafeInteger(item.valuePaise) && Number(item.valuePaise) >= 0 && (item.valuationDate === null || typeof item.valuationDate === "string") && (item.note === undefined || typeof item.note === "string"))) throw new Error("Saved manual assets data is invalid. The original data has been preserved.");
  if (!Array.isArray(normalized.brokerCashAccountIds) || !normalized.brokerCashAccountIds.every(id => typeof id === "string" && (data.accounts as unknown as Record<string, unknown>[]).some((account: Record<string, unknown>) => account.id === id && account.type === "Investment")) || new Set(normalized.brokerCashAccountIds).size !== normalized.brokerCashAccountIds.length) throw new Error("Saved broker-cash classifications are invalid. The original data has been preserved.");
  if (!isArrayOfRecords(normalized.liabilities) || !normalized.liabilities.every(item =>
    typeof item.id === "string" && typeof item.name === "string" && item.name.trim().length > 0
    && ["Home loan", "Personal loan", "Vehicle loan", "Credit card", "Other"].includes(String(item.type))
    && ["outstandingPaise", "emiPaise", "monthlyExtraPaise", "annualExtraPaise"].every(key => Number.isSafeInteger(item[key]) && Number(item[key]) >= 0)
    && Number.isSafeInteger(item.annualRateBasisPoints) && Number(item.annualRateBasisPoints) >= 0
    && Number.isSafeInteger(item.remainingMonths) && Number(item.remainingMonths) >= 0
    && Array.isArray(item.balanceHistory) && item.balanceHistory.every(row => isRecord(row) && typeof row.id === "string" && typeof row.date === "string" && Number.isSafeInteger(row.amountPaise) && Number(row.amountPaise) >= 0)
  )) throw new Error("Saved liabilities data is invalid. The original data has been preserved.");
  if (!isArrayOfRecords(normalized.recurringTemplates)) throw new Error("Saved recurringTemplates data is invalid. The original data has been preserved.");
  const liabilityIds = new Set((normalized.liabilities as Record<string, unknown>[]).map(item => String(item.id)));
  const recurringById = new Map((normalized.recurringTemplates as Record<string, unknown>[]).map(item => [String(item.id), item]));
  const linkedTemplateIds = new Set<string>();
  for (const item of normalized.liabilities as Record<string, unknown>[]) {
    if (typeof item.recurringTemplateId !== "string") continue;
    const templateId = item.recurringTemplateId;
    const template = recurringById.get(templateId);
    if (!template || template.kind !== "Expense" || template.liabilityId !== item.id || linkedTemplateIds.has(templateId)) {
      throw new Error("Saved liability recurring EMI links are inconsistent. The original data has been preserved.");
    }
    linkedTemplateIds.add(templateId);
  }
  for (const item of normalized.recurringTemplates as Record<string, unknown>[]) {
    if (typeof item.liabilityId !== "string") continue;
    if (!liabilityIds.has(item.liabilityId) || (normalized.liabilities as Record<string, unknown>[]).find(loan => loan.id === item.liabilityId)?.recurringTemplateId !== item.id) {
      throw new Error("Saved recurring EMI link has no matching liability. The original data has been preserved.");
    }
  }
  for (const key of ["lendingLoans", "lendingPoolFunds", "lendingPoolAdjustments", "lendingPoolReconciliations"] as const) {
    if (!isArrayOfRecords(normalized[key]) || !(normalized[key] as Record<string, unknown>[]).every(item => typeof item.id === "string")) throw new Error(`Saved ${key} data is invalid. The original data has been preserved.`);
  }
  if (normalized.lendingPoolOpeningBalance !== null && typeof normalized.lendingPoolOpeningBalance.id !== "string") throw new Error("Saved Lending Pool opening balance is invalid. The original data has been preserved.");
  for (const key of ["budgets", "goals", "goalEntries", "recurringTemplates", "recurringOccurrences", "paymentCommitments"] as const) {
    if (!isArrayOfRecords(normalized[key]) || !(normalized[key] as Record<string, unknown>[]).every(item => typeof item.id === "string")) throw new Error(`Saved ${key} data is invalid. The original data has been preserved.`);
  }
  const goalEntries = normalized.goalEntries as Record<string, unknown>[];
  const goals = normalized.goals as Record<string, unknown>[];
  const transactions = data.transactions as Record<string, unknown>[];
  const validGoalEntries = isArrayOfRecords(goalEntries) && goalEntries.every(item =>
    typeof item.goalId === "string" && ["contribution", "withdrawal", "adjustment-increase", "adjustment-decrease"].includes(String(item.kind))
    && typeof item.amount === "number" && Number.isFinite(item.amount) && item.amount > 0
    && typeof item.date === "string" && ["manual", "transaction"].includes(String(item.source))
    && (item.transactionId === undefined || typeof item.transactionId === "string"));
  const linkedGoalTransactions = goalEntries.map(item => item.transactionId).filter((id): id is string => typeof id === "string" && id.length > 0);
  if (!validGoalEntries || new Set(linkedGoalTransactions).size !== linkedGoalTransactions.length
    || linkedGoalTransactions.some(id => !transactions.some(tx => tx.id === id))
    || goalEntries.some(item => !goals.some(goal => goal.id === item.goalId))) {
    throw new Error("Saved goal activity data is invalid or contains duplicate/orphan transaction links. The original data has been preserved.");
  }
  for (const entry of goalEntries) {
    const transactionId = typeof entry.transactionId === "string" ? entry.transactionId : "";
    if (entry.source === "transaction" && !transactionId) throw new Error("Saved goal activity is missing its linked transaction reference. The original data has been preserved.");
    if (entry.source === "manual" && transactionId) throw new Error("Saved manual goal activity contains an unexpected transaction link. The original data has been preserved.");
    if (transactionId) {
      const source = transactions.find(tx => tx.id === transactionId)!;
      if (!["Income", "Expense", "Investment", "Transfer"].includes(String(source.kind))
        || source.systemManaged || source.linkedRecordType || source.plannedPaymentId || source.recurringTemplateId || source.recurringOccurrenceId || source.lendingLoanId
        || source.amount !== entry.amount || source.date !== entry.date) {
        throw new Error("Saved goal activity does not match its eligible Activity transaction. The original data has been preserved.");
      }
    }
  }
  for (const goal of goals) {
    if (goalEntries.some(entry => entry.goalId === goal.id)) validateGoalLedger(goal, goalEntries as unknown as GoalActivityEntry[]);
  }
  return { ...(value as unknown as WorkspaceEnvelope), data: normalized as unknown as WorkspaceSnapshot };
}
function publish(next: WorkspaceSnapshot) {
  snapshot = next;
  listeners.forEach((listener) => listener());
}
function loadWorkspace() {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (raw === null) {
      const initial = TEST_WORKSPACE_ACTIVE ? createFullTestSnapshot() : sampleSnapshot();
      const now = new Date().toISOString();
      const envelope: WorkspaceEnvelope = { schemaVersion: 1, createdAt: now, updatedAt: now, data: initial };
      const serialized = JSON.stringify(envelope);
      window.localStorage.setItem(WORKSPACE_STORAGE_KEY, serialized);
      createdAt = now;
      publish(initial);
      scheduleLocalCheckpoint(serialized, WORKSPACE_STORAGE_KEY);
      return;
    }
    const envelope = validateEnvelope(JSON.parse(raw) as unknown);
    createdAt = envelope.createdAt;
    publish(clone(envelope.data));
    scheduleLocalCheckpoint(raw, WORKSPACE_STORAGE_KEY);
  } catch (error) {
    storageError = error instanceof SyntaxError ? "Saved staging data is malformed JSON. It has been preserved; do not clear site data." : error instanceof Error ? error.message : "Staging storage is unavailable. Changes cannot be saved.";
  }
}
loadWorkspace();

export function getWorkspaceSnapshot(): WorkspaceSnapshot { return snapshot; }
export function getStorageError(): string { return storageError; }
export function setWorkspaceSyncBootstrapPending(value: boolean): void { syncBootstrapPending = value; }
export function hydrateWorkspaceFromRemote(remote: WorkspaceSnapshot): void {
  assertWorkspaceWritable();
  const now = new Date().toISOString();
  const envelope: WorkspaceEnvelope = { schemaVersion: 1, createdAt, updatedAt: now, data: clone(remote) };
  const validated = validateEnvelope(envelope);
  const serialized = JSON.stringify(validated);
  try {
    if (typeof window === "undefined") throw new Error("Browser storage is unavailable.");
    window.localStorage.setItem(WORKSPACE_STORAGE_KEY, serialized);
  } catch (error) {
    throw new Error(error instanceof Error ? "Remote workspace could not be safely saved on this device: " + error.message : "Remote workspace could not be saved on this device.");
  }
  storageError = "";
  scheduleLocalCheckpoint(serialized, WORKSPACE_STORAGE_KEY);
  publish(clone(remote));
}

export function subscribeWorkspace(listener: () => void) { listeners.add(listener); return () => listeners.delete(listener); }
export type WorkspaceImportPreview = { schemaVersion: 1; recordCounts: Record<string, number>; totalRecords: number };
export function serializeWorkspaceBackup(): string {
  if (storageError) throw new Error(storageError);
  const now = new Date().toISOString();
  return JSON.stringify({ schemaVersion: 1, createdAt, updatedAt: now, data: clone(snapshot) }, null, 2);
}
export function previewWorkspaceImport(raw: string): WorkspaceImportPreview {
  if (raw.length > 10 * 1024 * 1024) throw new Error("Backup files must be 10 MB or smaller. Your current workspace was not changed.");
  let parsed: unknown;
  try { parsed = JSON.parse(raw) as unknown; }
  catch { throw new Error("This file is not valid JSON. Your current workspace has not been changed."); }
  const envelope = validateCurrentWorkspaceEnvelope(parsed);
  const recordCounts: Record<string, number> = {};
  let totalRecords = 0;
  for (const [key, value] of Object.entries(envelope.data)) {
    const amount = Array.isArray(value) ? value.length : value && typeof value === "object" ? 1 : 0;
    if (amount) { recordCounts[key] = amount; totalRecords += amount; }
  }
  return { schemaVersion: 1, recordCounts, totalRecords };
}

/** Parse and validate a workspace backup without mutating the active local workspace. */
export function parseWorkspaceBackupSnapshot(raw: string): WorkspaceSnapshot {
  if (raw.length > 10 * 1024 * 1024) throw new Error("Backup files must be 10 MB or smaller. Your current workspace was not changed.");
  let parsed: unknown;
  try { parsed = JSON.parse(raw) as unknown; }
  catch { throw new Error("This file is not valid JSON. Your current workspace has not been changed."); }
  const envelope = validateCurrentWorkspaceEnvelope(parsed);
  return clone(envelope.data);
}
export function restoreWorkspaceBackup(raw: string): WorkspaceImportPreview {
  assertWorkspaceWritable();
  if (raw.length > 10 * 1024 * 1024) throw new Error("Backup files must be 10 MB or smaller. Your current workspace was not changed.");
  let parsed: unknown;
  try { parsed = JSON.parse(raw) as unknown; }
  catch { throw new Error("This file is not valid JSON. Your current workspace has not been changed."); }
  const imported = validateCurrentWorkspaceEnvelope(parsed);
  const now = new Date().toISOString();
  const count = (value: unknown) => Array.isArray(value) ? value.length : value && typeof value === "object" ? 1 : 0;
  const before = Object.fromEntries(Object.entries(snapshot).map(([key, value]) => [key, count(value)]));
  const after = Object.fromEntries(Object.entries(imported.data).map(([key, value]) => [key, count(value)]));
  const restoreEvent = makeEvent("update", "workspace", "workspace", "Workspace restored from local file", before, after,
    "Full local workspace replacement after schema and integrity validation.");
  const next = { ...clone(imported.data), auditLog: [...imported.data.auditLog, restoreEvent].slice(-250) };
  const envelope: WorkspaceEnvelope = { schemaVersion: 1, createdAt: imported.createdAt, updatedAt: now, data: next };
  try {
    if (typeof window === "undefined") throw new Error("Browser storage is unavailable.");
    window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(envelope));
  } catch (error) {
    const detail = error instanceof Error ? error.message : "storage error";
    throw new Error(`Could not restore local data: ${detail}. Your current workspace remains active.`);
  }
  createdAt = imported.createdAt;
  storageError = "";
  publish(clone(next));
  scheduleLocalCheckpoint(JSON.stringify(envelope), WORKSPACE_STORAGE_KEY);
  const recordCounts: Record<string, number> = {};
  let totalRecords = 0;
  for (const [key, value] of Object.entries(imported.data)) {
    const amount = count(value);
    if (amount) { recordCounts[key] = amount; totalRecords += amount; }
  }
  return { schemaVersion: 1, recordCounts, totalRecords };
}

export const getSharedAccounts = () => snapshot.accounts;
export const getSharedTransactions = () => snapshot.transactions;
export const getSharedCashAdjustments = () => snapshot.cashAdjustments;
export const getSharedReconciliations = () => snapshot.reconciliations;

function auditDiff<T extends { id: string }>(
  before: T[], after: T[], entityType: AuditEvent["entityType"], label: (item: T) => string,
  reason?: string,
): AuditEvent[] {
  const oldById = new Map(before.map((item) => [item.id, item]));
  const newById = new Map(after.map((item) => [item.id, item]));
  const events: AuditEvent[] = [];
  for (const item of after) {
    const old = oldById.get(item.id);
    if (!old) events.push(makeEvent("create", entityType, item.id, label(item), null, item, reason));
    else if (JSON.stringify(old) !== JSON.stringify(item)) events.push(makeEvent("update", entityType, item.id, label(item), old, item, reason));
  }
  for (const item of before) if (!newById.has(item.id)) {
    events.push(makeEvent("delete", entityType, item.id, label(item), item, null, reason));
  }
  return events;
}
function makeEvent(action: AuditEvent["action"], entityType: AuditEvent["entityType"], entityId: string,
  label: string, before: unknown | null, after: unknown | null, reason?: string): AuditEvent {
  return { id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, timestamp: new Date().toISOString(), action, entityType, entityId, label, before: before === null ? null : clone(before), after: after === null ? null : clone(after), ...(reason ? { reason } : {}) };
}
function localToday(): string {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function validatePlannedPaymentIntegrity(next: WorkspaceSnapshot, patch: Partial<Omit<WorkspaceSnapshot, "auditLog">>) {
  const changedPlanning = Boolean(patch.paymentCommitments || patch.recurringOccurrences);
  const changedTransactions = Boolean(patch.transactions);
  if (!changedPlanning && !changedTransactions) return;
  const commitments = new Map(next.paymentCommitments.map(item => [item.id, item]));
  const occurrences = new Map(next.recurringOccurrences.map(item => [item.id, item]));
  const transactions = new Map(next.transactions.map(item => [item.id, item]));
  const paymentIds = new Set<string>();
  const changedRecords = [...(patch.paymentCommitments ?? []), ...(patch.recurringOccurrences ?? [])];

  for (const record of changedRecords) {
    if (!Array.isArray(record.payments)) continue;
    for (const raw of record.payments) {
      if (!isRecord(raw)) throw new Error("Payment history contains an invalid entry. No changes were saved.");
      const paymentId = typeof raw.paymentId === "string" ? raw.paymentId : "";
      const transactionId = typeof raw.transactionId === "string" ? raw.transactionId : "";
      if (paymentId) {
        if (paymentIds.has(paymentId)) throw new Error("A payment reference can belong to only one planned payment.");
        paymentIds.add(paymentId);
      }
      if (raw.source === "external" && transactionId) throw new Error("An external payment cannot also link to an Activity transaction.");
      if (raw.source === "account" && !transactionId) throw new Error("An account payment must retain its linked Activity transaction.");
      if (transactionId) {
        const transaction = transactions.get(transactionId);
        if (!transaction) throw new Error("A payment-history entry points to a missing Activity transaction. Reverse or repair the link before saving.");
        if (paymentId && transaction.plannedPaymentId !== paymentId) throw new Error("The payment reference does not match its linked Activity transaction.");
        const correctTarget = commitments.has(record.id)
          ? transaction.paymentCommitmentId === record.id
          : transaction.recurringOccurrenceId === record.id;
        if (!correctTarget) throw new Error("The Activity transaction points to a different planned payment record.");
      }
    }
  }

  if (changedTransactions) {
    for (const transaction of next.transactions) {
      const previous = snapshot.transactions.find(item => item.id === transaction.id);
      if (previous && (previous.plannedPaymentId || previous.paymentCommitmentId || previous.recurringOccurrenceId)
        && JSON.stringify(previous) !== JSON.stringify(transaction)) {
        const occurrence = previous.recurringOccurrenceId ? occurrences.get(previous.recurringOccurrenceId) : undefined;
        const commitment = previous.paymentCommitmentId ? commitments.get(previous.paymentCommitmentId) : undefined;
        const stillLinked = Boolean(
          (occurrence && ((Array.isArray(occurrence.transactionIds) && occurrence.transactionIds.includes(previous.id))
            || (Array.isArray(occurrence.payments) && occurrence.payments.some(raw => isRecord(raw) && raw.transactionId === previous.id))))
          || (commitment && ((Array.isArray(commitment.paymentTransactionIds) && commitment.paymentTransactionIds.includes(previous.id))
            || (Array.isArray(commitment.payments) && commitment.payments.some(raw => isRecord(raw) && raw.transactionId === previous.id))))
        );
        const isSupportedUnlink = Boolean(previous.linkedExistingTransaction && !transaction.plannedPaymentId
          && !transaction.paymentCommitmentId && !transaction.recurringOccurrenceId && !transaction.linkedRecordType
          && !transaction.systemManaged && !stillLinked);
        if (!isSupportedUnlink) {
          throw new Error("A linked planned-payment transaction cannot be edited directly in Activity. Use its payment record in Payments & Recurring.");
        }
      }
      if (transaction.paymentCommitmentId) {
        const record = commitments.get(transaction.paymentCommitmentId);
        if (!record) throw new Error("This Activity transaction is linked to a missing payment commitment. Keep the commitment or reverse the linked payment first.");
        const hasPaymentRow = (Array.isArray(record.payments) && record.payments.some(raw => isRecord(raw) && raw.transactionId === transaction.id))
          || (Array.isArray(record.paymentTransactionIds) && record.paymentTransactionIds.includes(transaction.id));
        if (!hasPaymentRow) throw new Error("The Activity transaction is missing its matching payment-history entry.");
      }
      if (transaction.recurringOccurrenceId) {
        const record = occurrences.get(transaction.recurringOccurrenceId);
        if (!record) throw new Error("This Activity transaction is linked to a missing recurring occurrence. Keep the occurrence or unlink the transaction first.");
        const hasPaymentRow = (Array.isArray(record.payments) && record.payments.some(raw => isRecord(raw) && raw.transactionId === transaction.id))
          || (Array.isArray(record.transactionIds) && record.transactionIds.includes(transaction.id));
        if (!hasPaymentRow) throw new Error("The Activity transaction is missing its matching recurring payment-history entry.");
      }
    }
    const nextIds = new Set(next.transactions.map(item => item.id));
    for (const old of snapshot.transactions) {
      if (nextIds.has(old.id) || (!old.paymentCommitmentId && !old.recurringOccurrenceId)) continue;
      const stillReferenced = old.paymentCommitmentId
        ? (() => {
            const record = commitments.get(old.paymentCommitmentId);
            return Boolean(record && ((Array.isArray(record.paymentTransactionIds) && record.paymentTransactionIds.includes(old.id))
              || (Array.isArray(record.payments) && record.payments.some(raw => isRecord(raw) && raw.transactionId === old.id))));
          })()
        : (() => {
            const record = occurrences.get(String(old.recurringOccurrenceId));
            return Boolean(record && ((Array.isArray(record.transactionIds) && record.transactionIds.includes(old.id))
              || (Array.isArray(record.payments) && record.payments.some(raw => isRecord(raw) && raw.transactionId === old.id))));
          })();
      if (stillReferenced) throw new Error("This Activity transaction is still recorded in payment history. Use Undo or Unlink from Payments & Recurring so both records update together.");
    }
  }
}
function commit(inputPatch: Partial<Omit<WorkspaceSnapshot, "auditLog">>, reason?: string) {
  assertWorkspaceWritable();
  if (syncBootstrapPending) throw new Error("My Money is checking secure workspace access. Please wait a moment before making changes.");
  if (isWorkspaceSyncConflict()) throw new Error("Workspace sync is paused because the server and device changed the same records. Choose which version to keep in Settings before editing.");
  if (storageError) throw new Error(storageError);
  const patch: Partial<Omit<WorkspaceSnapshot, "auditLog">> = { ...inputPatch };
  if (patch.goals && !patch.goalEntries) {
    const retainedGoalIds = new Set(patch.goals.map(item => item.id));
    const removedGoalIds = new Set(snapshot.goals.filter(item => !retainedGoalIds.has(item.id)).map(item => item.id));
    if (removedGoalIds.size) patch.goalEntries = snapshot.goalEntries.filter(entry => !removedGoalIds.has(String(entry.goalId ?? "")));
  }
  if (patch.transactions || patch.goalEntries) {
    const nextTransactions = patch.transactions ?? snapshot.transactions;
    const nextById = new Map(nextTransactions.map(item => [item.id, item]));
    const candidateEntries = patch.goalEntries ?? snapshot.goalEntries;
    const goalIds = new Set((patch.goals ?? snapshot.goals).map(item => item.id));
    const seenTransactionIds = new Set<string>();
    const synchronized = candidateEntries.map(entry => {
      if (!goalIds.has(String(entry.goalId ?? ""))) throw new Error("Goal activity must belong to an existing savings goal.");
      const transactionId = typeof entry.transactionId === "string" ? entry.transactionId : "";
      if (entry.source === "transaction" && !transactionId) throw new Error("Choose an existing Activity transaction for this linked goal entry.");
      if (entry.source === "manual" && transactionId) throw new Error("A manual goal entry cannot also reference an Activity transaction.");
      if (!transactionId) return entry;
      if (seenTransactionIds.has(transactionId)) throw new Error("An Activity transaction can be linked to only one goal activity entry.");
      seenTransactionIds.add(transactionId);
      const source = nextById.get(transactionId);
      if (!source) throw new Error("This transaction is linked to a goal. Unlink or remove the goal activity before deleting it.");
      if (!["Income", "Expense", "Investment", "Transfer"].includes(source.kind) || source.systemManaged || source.linkedRecordType || source.plannedPaymentId || source.recurringTemplateId || source.recurringOccurrenceId || source.lendingLoanId) {
        throw new Error("This Activity transaction is already managed or linked to another feature.");
      }
      if (source.date > localToday()) throw new Error("A linked goal activity must reference an actual transaction dated today or earlier.");
      return { ...entry, amount: source.amount, date: source.date };
    });
    if (JSON.stringify(synchronized) !== JSON.stringify(candidateEntries)) patch.goalEntries = synchronized;
  }
  if (patch.goalEntries) {
    const affected = new Set([...snapshot.goalEntries, ...patch.goalEntries].map(item => String(item.goalId ?? "")));
    const goalEntries = patch.goalEntries as unknown as GoalActivityEntry[];
    const goals = patch.goals ?? snapshot.goals;
    patch.goals = goals.map(goal => {
      if (!affected.has(goal.id)) return goal;
      const ledgerGoal = goal as Record<string, unknown>;
      validateGoalLedger(ledgerGoal, goalEntries);
      const rows = goalEntries.filter(item => item.goalId === goal.id);
      return { ...goal, saved: calculateGoalLedgerBalance(ledgerGoal, rows, localToday()) };
    });
  }
  const next = { ...snapshot, ...patch };
  validatePlannedPaymentIntegrity(next, patch);
  const events: AuditEvent[] = [
    ...(patch.accounts ? auditDiff(snapshot.accounts, patch.accounts, "account", (item) => item.name, reason) : []),
    ...(patch.transactions ? auditDiff(snapshot.transactions, patch.transactions, "transaction", (item) => item.title, reason) : []),
    ...(patch.cashAdjustments ? auditDiff(snapshot.cashAdjustments, patch.cashAdjustments, "cash-adjustment", (item) => item.reason, reason) : []),
    ...(patch.reconciliations ? auditDiff(snapshot.reconciliations, patch.reconciliations, "reconciliation", (item) => `Reconciliation ${item.date}`, reason) : []),
    ...(patch.lendingLoans ? auditDiff(snapshot.lendingLoans, patch.lendingLoans, "lending-loan", (item) => String(item.borrower ?? "Borrower"), reason) : []),
    ...(patch.lendingPoolFunds ? auditDiff(snapshot.lendingPoolFunds, patch.lendingPoolFunds, "lending-pool-fund", () => "Lending Pool funding", reason) : []),
    ...(patch.lendingPoolAdjustments ? auditDiff(snapshot.lendingPoolAdjustments, patch.lendingPoolAdjustments, "lending-pool-adjustment", () => "Lending Pool adjustment", reason) : []),
    ...(patch.lendingPoolOpeningBalance !== undefined ? auditDiff(snapshot.lendingPoolOpeningBalance ? [snapshot.lendingPoolOpeningBalance as Record<string, unknown> & {id:string}] : [], patch.lendingPoolOpeningBalance ? [patch.lendingPoolOpeningBalance as Record<string, unknown> & {id:string}] : [], "lending-pool-opening", () => "Lending Pool opening balance", reason) : []),
    ...(patch.lendingPoolReconciliations ? auditDiff(snapshot.lendingPoolReconciliations, patch.lendingPoolReconciliations, "lending-pool-reconciliation", (item) => `Pool reconciliation ${String(item.date ?? "")}`, reason) : []),
    ...(patch.cashLegacyReviews ? auditDiff(snapshot.cashLegacyReviews, patch.cashLegacyReviews, "cash-legacy-review", (item) => item.key, reason) : []),
    ...(patch.dataHealthReviews ? auditDiff(snapshot.dataHealthReviews.map(item => ({ ...item, id: item.key })), patch.dataHealthReviews.map(item => ({ ...item, id: item.key })), "data-health-review", item => item.title, reason) : []),
    ...(patch.duplicateReviews ? auditDiff(snapshot.duplicateReviews, patch.duplicateReviews, "duplicate-review", () => "Possible duplicate decision", reason) : []),
    ...(patch.budgets ? auditDiff(snapshot.budgets, patch.budgets, "budget", (item) => String(item.category ?? "Budget"), reason) : []),
    ...(patch.goals ? auditDiff(snapshot.goals, patch.goals, "goal", (item) => String(item.name ?? "Savings goal"), reason) : []),
    ...(patch.goalEntries ? auditDiff(snapshot.goalEntries, patch.goalEntries, "goal-entry", (item) => String(item.note ?? item.kind ?? "Goal activity"), reason) : []),
    ...(patch.recurringTemplates ? auditDiff(snapshot.recurringTemplates, patch.recurringTemplates, "recurring-template", (item) => String(item.name ?? "Recurring template"), reason) : []),
    ...(patch.recurringOccurrences ? auditDiff(snapshot.recurringOccurrences, patch.recurringOccurrences, "recurring-occurrence", (item) => String(item.templateId ?? "Recurring occurrence"), reason) : []),
    ...(patch.paymentCommitments ? auditDiff(snapshot.paymentCommitments, patch.paymentCommitments, "payment-commitment", (item) => String(item.name ?? "Payment commitment"), reason) : []),
    ...(patch.investmentHoldings ? auditDiff(snapshot.investmentHoldings, patch.investmentHoldings, "investment-holding", item => item.name, reason) : []),
    ...(patch.investmentValuations ? auditDiff(snapshot.investmentValuations, patch.investmentValuations, "investment-valuation", item => `Valuation · ${item.effectiveDate}`, reason) : []),
    ...(patch.investmentContributions ? auditDiff(snapshot.investmentContributions, patch.investmentContributions, "investment-contribution", item => `Linked contribution · ${item.date}`, reason) : []),
    ...(patch.investmentBasisAdjustments ? auditDiff(snapshot.investmentBasisAdjustments, patch.investmentBasisAdjustments, "investment-basis-adjustment", item => `Basis correction · ${item.date}`, reason) : []),
    ...(patch.liabilities ? auditDiff(snapshot.liabilities, patch.liabilities, "liability", item => item.name, reason) : []),
    ...(patch.manualAssets ? auditDiff(snapshot.manualAssets, patch.manualAssets, "manual-asset", item => item.name, reason) : []),
    ...(patch.brokerCashAccountIds ? auditDiff(snapshot.brokerCashAccountIds.map(id => ({ id })), patch.brokerCashAccountIds.map(id => ({ id })), "wealth-account-classification", item => `Broker cash classification · ${snapshot.accounts.find(account => account.id === item.id)?.name ?? item.id}`, reason) : []),
  ];
  if (!events.length && Object.keys(patch).length === 0) return;
  next.auditLog = [...snapshot.auditLog, ...events].slice(-250);
  const now = new Date().toISOString();
  const envelope: WorkspaceEnvelope = { schemaVersion: 1, createdAt, updatedAt: now, data: next };
  const serialized = JSON.stringify(envelope);
  try {
    if (typeof window === "undefined") throw new Error("Browser storage is unavailable. This change was not saved.");
    window.localStorage.setItem(WORKSPACE_STORAGE_KEY, serialized);
  } catch (error) {
    throw new Error(error instanceof Error ? `Could not save staging data: ${error.message}` : "Could not save staging data. The change was not committed.");
  }
  scheduleLocalCheckpoint(serialized, WORKSPACE_STORAGE_KEY);
  publish(next);
  queueWorkspaceSnapshot(next);
}
export function setSharedAccounts(value: Account[], reason?: string) { commit({ accounts: value }, reason); }
export function setSharedTransactions(value: Transaction[], reason?: string) { commit({ transactions: value }, reason); }
export function setSharedCashAdjustments(value: CashAdjustment[], reason?: string) { commit({ cashAdjustments: value }, reason); }
export function setSharedReconciliations(value: Reconciliation[], reason?: string) { commit({ reconciliations: value }, reason); }
export function setSharedLendingRecords(patch: Partial<Pick<WorkspaceSnapshot, "lendingLoans" | "lendingPoolFunds" | "lendingPoolAdjustments" | "lendingPoolOpeningBalance" | "lendingPoolReconciliations" | "transactions">>, reason?: string) { commit(patch, reason); }
export function setSharedDataHealthReviews(value: DataHealthReview[]) { commit({ dataHealthReviews: value }); }
export function setSharedDuplicateReviews(value: DuplicateReview[]) { commit({ duplicateReviews: value }); }
export function setSharedPlanningRecords(patch: Partial<Pick<WorkspaceSnapshot, "budgets" | "goals" | "goalEntries" | "recurringTemplates" | "recurringOccurrences" | "paymentCommitments">>, reason?: string) {
  if (!patch.recurringTemplates) { commit(patch, reason); return; }
  let state: { liabilities: LiabilityRecord[]; recurringTemplates: RecurringExpenseTemplate[] } = { liabilities: clone(snapshot.liabilities), recurringTemplates: clone(snapshot.recurringTemplates) as unknown as RecurringExpenseTemplate[] };
  const retained = new Set(patch.recurringTemplates.map(item => item.id));
  for (const oldTemplate of snapshot.recurringTemplates) {
    if (!retained.has(oldTemplate.id)) state = deleteRecurringTemplateAndClearLink(state, oldTemplate.id);
  }
  commit({ ...patch, liabilities: state.liabilities }, reason);
}
export function setSharedLiabilityRecords(value: LiabilityRecord[], reason?: string) {
  let state: { liabilities: LiabilityRecord[]; recurringTemplates: RecurringExpenseTemplate[] } = { liabilities: clone(snapshot.liabilities), recurringTemplates: clone(snapshot.recurringTemplates) as unknown as RecurringExpenseTemplate[] };
  const retained = new Set(value.map(item => item.id));
  for (const oldLiability of snapshot.liabilities) {
    if (!retained.has(oldLiability.id)) state = deleteLiabilityAndClearLink(state, oldLiability.id);
  }
  state.liabilities = clone(value);
  for (const liability of value) {
    state = setLiabilityRecurringLink(state, liability.id, liability.recurringTemplateId ?? null);
  }
  commit({ liabilities: state.liabilities, recurringTemplates: state.recurringTemplates as unknown as PlanningSourceRecord[] }, reason);
}
export function setSharedGoalEntries(value: PlanningSourceRecord[], reason?: string) { commit({ goalEntries: value }, reason); }
export function setSharedInvestmentRecords(patch: Partial<Pick<WorkspaceSnapshot, "investmentHoldings" | "investmentValuations" | "investmentContributions" | "investmentBasisAdjustments">>, reason?: string) { commit(patch, reason); }
export function setSharedManualAssets(value: ManualAsset[], reason?: string) { commit({ manualAssets: value }, reason); }
export function setBrokerCashClassification(accountId: string, classified: boolean) {
  const account = snapshot.accounts.find(item => item.id === accountId && item.type === "Investment");
  if (!account) throw new Error("Choose an existing Investment account.");
  const next = new Set(snapshot.brokerCashAccountIds);
  if (classified) next.add(accountId); else next.delete(accountId);
  commit({ brokerCashAccountIds: [...next] }, classified ? `Confirmed ${account.name} balance as broker cash only.` : `Removed ${account.name} broker-cash classification.`);
}

/** Explicitly link one existing Investment transaction; never creates or posts a new transaction. */
export function recordInvestmentContribution(
  holdingId: string,
  input: { amount: number; date: string; accountId: string },
  contributionId: string,
): Transaction {
  const holding = snapshot.investmentHoldings.find(item => item.id === holdingId && !item.archived);
  if (!holding) throw new Error("Choose an active investment holding.");
  if (!contributionId) throw new Error("A contribution reference is required.");
  if (!isDateOnly(input.date) || input.date > localToday()) throw new Error("A contribution must use a valid date today or earlier.");
  const transaction = createTransaction({
    kind: "Investment",
    amount: input.amount,
    date: input.date,
    title: `Contribution · ${holding.name}`,
    category: `${holding.type} / Contribution`,
    accountId: input.accountId,
  }, snapshot.accounts, snapshot.transactions);
  if (snapshot.investmentContributions.some(item => item.transactionId === transaction.id)) {
    throw new Error("This contribution transaction is already linked.");
  }
  const contribution: HoldingContribution = {
    id: contributionId, holdingId, transactionId: transaction.id, date: transaction.date,
    createdAt: new Date().toISOString(), amountPaise: rupeesToMinorUnits(transaction.amount),
  };
  commit({
    transactions: [...snapshot.transactions, transaction],
    investmentContributions: [...snapshot.investmentContributions, contribution],
  }, `Record ${holding.type} contribution to ${holding.name}; post once from ${input.accountId}.`);
  return transaction;
}
export function linkInvestmentContribution(holdingId: string, transactionId: string, contributionId: string): void {
  const holding = snapshot.investmentHoldings.find(item => item.id === holdingId);
  const transaction = snapshot.transactions.find(item => item.id === transactionId);
  if (!holding || !transaction || transaction.kind !== "Investment" || transaction.systemManaged || transaction.linkedRecordType || transaction.recurringTemplateId || transaction.recurringOccurrenceId || transaction.lendingLoanId || transaction.plannedPaymentId) throw new Error("Choose an existing, eligible Investment transaction.");
  if (transaction.date > localToday() || !Number.isFinite(transaction.amount) || transaction.amount <= 0) throw new Error("Only a positive, completed Investment transaction can be linked.");
  if (snapshot.investmentContributions.some(item => item.transactionId === transactionId)) throw new Error("This Investment transaction is already linked to a holding.");
  const contribution: HoldingContribution = { id: contributionId, holdingId, transactionId, date: transaction.date, createdAt: new Date().toISOString(), amountPaise: rupeesToMinorUnits(transaction.amount) };
  commit({ investmentContributions: [...snapshot.investmentContributions, contribution] }, `Existing Investment transaction linked to ${holding.name}. No duplicate transaction or account posting created.`);
}
/** Materialize due and near-term recurring dates so each can be paid or marked missed independently. */
export function materializeRecurringOccurrences(throughDate: string): void {
  if (!isDateOnly(throughDate)) throw new Error("Choose a valid occurrence horizon date.");
  const existingIds = snapshot.recurringOccurrences.map(item => item.id);
  const additions: PlanningSourceRecord[] = [];
  for (const template of snapshot.recurringTemplates) {
    const generated = generateRecurringOccurrences({
      id: template.id, amount: Number(template.amount),
      nextDueDate: String(template.nextDueDate ?? ""),
      startDate: String(template.startDate ?? template.nextDueDate ?? ""),
      frequency: String(template.frequency ?? "monthly") as "weekly" | "monthly" | "quarterly" | "yearly",
      active: template.active !== false,
      endMode: template.endMode as "forever" | "duration" | "date" | undefined,
      durationMonths: Number(template.durationMonths),
      durationQuarters: typeof template.durationQuarters === "number" ? template.durationQuarters : undefined,
      durationWeeks: typeof template.durationWeeks === "number" ? template.durationWeeks : undefined,
      durationYears: typeof template.durationYears === "number" ? template.durationYears : undefined,
      endDate: String(template.endDate ?? ""),
    }, throughDate, existingIds);
    for (const occurrence of generated) additions.push({
      ...occurrence, name: String(template.name ?? "Recurring item"),
      kind: String(template.kind ?? "Expense"), category: String(template.category ?? ""),
      notes: String(template.notes ?? ""), paidAmount: 0, payments: [],
    });
  }
  if (additions.length) commit({ recurringOccurrences: [...snapshot.recurringOccurrences, ...additions] }, "Generate actionable recurring payment occurrences.");
}
export type PlannedPaymentRequest = {
  target: "commitment" | "occurrence";
  recordId: string;
  paymentId: string;
  amount: number;
  date: string;
  accountId?: string;
  paymentSource?: "account" | "external";
  paymentMode?: "Account" | "Cash";
  allowNegativeBalance?: boolean;
};

/** Atomically records one payment, posting a transaction only when a My Money account paid it. */
export function recordPlannedPayment(request: PlannedPaymentRequest): Transaction | null {
  if (!request.paymentId.trim()) throw new Error("A unique payment reference is required.");
  const existingPayment = snapshot.transactions.find(item => item.plannedPaymentId === request.paymentId);
  if (existingPayment) return existingPayment;
  const alreadyRecordedExternally = [...snapshot.paymentCommitments, ...snapshot.recurringOccurrences]
    .some(item => Array.isArray(item.payments) && (item.payments as Record<string, unknown>[]).some(payment => payment.paymentId === request.paymentId));
  if (alreadyRecordedExternally) return null;
  const collection = request.target === "commitment" ? snapshot.paymentCommitments : snapshot.recurringOccurrences;
  const record = collection.find(item => item.id === request.recordId);
  if (!record) throw new Error("This planned payment could not be found. Refresh and try again.");
  const scheduledAmount = Number(record.amount ?? 0);
  const paidAmount = Number(record.paidAmount ?? 0);
  if (!Number.isFinite(request.amount) || request.amount <= 0 || Math.round(request.amount * 100) !== request.amount * 100) {
    throw new Error("Enter a payment amount greater than zero with up to two decimal places.");
  }
  if (!isDateOnly(request.date)) throw new Error("Enter a valid payment date.");
  const remaining = request.target === "commitment"
    ? Math.round((scheduledAmount - paidAmount) * 100) / 100
    : recurringOccurrencePaymentState(scheduledAmount, Array.isArray(record.payments) ? record.payments as { amount: number; transactionId?: string }[] : []).remainingAmount;
  if (request.amount > remaining + 0.000001) throw new Error(`Payment exceeds the remaining amount of ₹${remaining.toLocaleString("en-IN")}.`);
  const kind = String(record.kind ?? "Expense");
  if (!["Income", "Expense", "Investment"].includes(kind)) throw new Error("This planned item has an unsupported transaction type.");
  const paymentSource = request.paymentSource ?? "account";
  if (paymentSource === "external") {
    if (kind !== "Expense") throw new Error("External payment recording is available for expenses only.");
    const payment = { paymentId: request.paymentId, amount: request.amount, date: request.date, source: "external" as const, transactionId: undefined };
    const updated = { ...record };
    if (request.target === "commitment") {
      const nextPaid = Math.round((paidAmount + request.amount) * 100) / 100;
      const nextStatus = nextPaid >= scheduledAmount - 0.000001 ? "paid" : "partial";
      const payments = Array.isArray(record.payments) ? record.payments as Record<string, unknown>[] : [];
      Object.assign(updated, { payments: [...payments, payment], paidAmount: nextPaid, status: nextStatus, ...(nextStatus === "paid" ? { paidDate: request.date } : {}) });
      if (nextStatus !== "paid") delete updated.paidDate;
      commit({ paymentCommitments: snapshot.paymentCommitments.map(item => item.id === record.id ? updated : item) }, "Record externally paid commitment without an account transaction.");
    } else {
      const payments = Array.isArray(record.payments) ? record.payments as { amount: number; transactionId?: string; paymentId?: string; source?: string; date?: string }[] : [];
      const nextPayments = [...payments, payment];
      const state = recurringOccurrencePaymentState(scheduledAmount, nextPayments);
      Object.assign(updated, { payments: nextPayments, transactionIds: nextPayments.map(item => item.transactionId).filter((id): id is string => Boolean(id)), paidAmount: state.paidAmount, status: state.status });
      commit({ recurringOccurrences: snapshot.recurringOccurrences.map(item => item.id === record.id ? updated : item) }, "Record externally paid recurring occurrence without an account transaction.");
    }
    return null;
  }
  if (!request.accountId) throw new Error("Choose the My Money account that actually paid this expense.");
  const transaction = createTransaction({
    kind, amount: request.amount, date: request.date, title: String(record.name ?? "Planned payment"),
    category: String(record.category ?? "Uncategorised"), accountId: request.accountId,
    paymentMode: request.paymentMode ?? "Account", notes: String(record.notes ?? ""),
    systemManaged: true, linkedRecordType: "planned-payment",
    plannedPaymentId: request.paymentId,
    ...(request.target === "commitment" ? { paymentCommitmentId: record.id } : { recurringOccurrenceId: record.id, recurringTemplateId: String(record.templateId ?? ""), recurringDueDate: String(record.dueDate ?? "") }),
  }, snapshot.accounts, snapshot.transactions, request.allowNegativeBalance ?? false);
  const updated = { ...record };
  if (request.target === "commitment") {
    const nextPaid = Math.round((paidAmount + request.amount) * 100) / 100;
    const nextStatus = nextPaid >= scheduledAmount - 0.000001 ? "paid" : "partial";
    const payments = Array.isArray(record.payments) ? record.payments as Record<string, unknown>[] : [];
    Object.assign(updated, { paidAmount: nextPaid, status: nextStatus, paymentTransactionIds: [...(Array.isArray(record.paymentTransactionIds) ? record.paymentTransactionIds as string[] : []), transaction.id], payments: [...payments, { paymentId: request.paymentId, amount: request.amount, date: request.date, source: "account", transactionId: transaction.id }], ...(nextStatus === "paid" ? { paidDate: request.date } : {}) });
    if (nextStatus !== "paid") delete updated.paidDate;
    commit({ transactions: [...snapshot.transactions, transaction], paymentCommitments: snapshot.paymentCommitments.map(item => item.id === record.id ? updated : item) }, "Record payment against commitment.");
  } else {
    const payments = Array.isArray(record.payments) ? record.payments as { amount: number; transactionId?: string }[] : [];
    const nextPayments = [...payments, { paymentId: request.paymentId, amount: request.amount, transactionId: transaction.id, date: request.date, source: "account" }];
    const state = recurringOccurrencePaymentState(scheduledAmount, nextPayments);
    Object.assign(updated, { payments: nextPayments, transactionIds: nextPayments.map(item => item.transactionId).filter((id): id is string => Boolean(id)), paidAmount: state.paidAmount, status: state.status });
    commit({ transactions: [...snapshot.transactions, transaction], recurringOccurrences: snapshot.recurringOccurrences.map(item => item.id === record.id ? updated : item) }, "Record payment against recurring occurrence.");
  }
  return transaction;
}

/** Link an already-recorded Investment transaction to an Investment occurrence without posting it again. */
export function linkExistingRecurringInvestment(occurrenceId: string, transactionId: string, paymentId: string): Transaction {
  if (!paymentId.trim()) throw new Error("A unique link reference is required.");
  const duplicate = snapshot.transactions.find(item => item.plannedPaymentId === paymentId);
  if (duplicate) return duplicate;
  const occurrence = snapshot.recurringOccurrences.find(item => item.id === occurrenceId);
  if (!occurrence || occurrence.kind !== "Investment") throw new Error("Choose a valid Investment occurrence.");
  const transaction = snapshot.transactions.find(item => item.id === transactionId);
  if (!transaction || transaction.kind !== "Investment") throw new Error("Choose an existing Investment transaction.");
  if (transaction.systemManaged || transaction.linkedRecordType || transaction.plannedPaymentId || transaction.recurringTemplateId || transaction.recurringOccurrenceId) {
    throw new Error("This Investment transaction is already managed or linked.");
  }
  const payments = Array.isArray(occurrence.payments) ? occurrence.payments as { amount: number; transactionId?: string; date?: string }[] : [];
  const remaining = recurringOccurrencePaymentState(Number(occurrence.amount ?? 0), payments).remainingAmount;
  if (transaction.amount > remaining + 0.000001) throw new Error(`The selected Investment exceeds the remaining scheduled amount of ₹${remaining.toLocaleString("en-IN")}.`);
  const linked: Transaction = {
    ...transaction, systemManaged: true, linkedRecordType: "planned-payment", plannedPaymentId: paymentId, linkedExistingTransaction: true,
    recurringOccurrenceId: occurrence.id, recurringTemplateId: String(occurrence.templateId ?? ""),
    recurringDueDate: String(occurrence.dueDate ?? ""),
  };
  const nextPayments = [...payments, { paymentId, amount: transaction.amount, transactionId: transaction.id, date: transaction.date, source: "account" }];
  const state = recurringOccurrencePaymentState(Number(occurrence.amount ?? 0), nextPayments);
  commit({
    transactions: snapshot.transactions.map(item => item.id === transaction.id ? linked : item),
    recurringOccurrences: snapshot.recurringOccurrences.map(item => item.id === occurrence.id ? {
      ...item, payments: nextPayments, transactionIds: nextPayments.map(item => item.transactionId).filter((id): id is string => Boolean(id)),
      paidAmount: state.paidAmount, status: state.status,
    } : item),
  }, "Link an existing Investment to a recurring SIP occurrence; no duplicate transaction created.");
  return linked;
}

/** Mark a due, unpaid occurrence as missed without creating a transaction. */
export function markRecurringOccurrenceMissed(occurrenceId: string, markedDate: string): void {
  const record = snapshot.recurringOccurrences.find(item => item.id === occurrenceId);
  if (!record) throw new Error("This recurring occurrence could not be found.");
  if (record.status === "paid" || record.status === "partial" || Number(record.paidAmount ?? 0) > 0) throw new Error("An occurrence with recorded payments cannot be marked missed.");
  if (String(record.dueDate ?? "") > markedDate) throw new Error("A future occurrence cannot be marked missed.");
  if (record.status === "missed") return;
  commit({ recurringOccurrences: snapshot.recurringOccurrences.map(item => item.id === occurrenceId ? { ...item, status: "missed", missedAt: markedDate } : item) }, "Mark recurring occurrence missed.");
}

/** Remove a linked planned payment and reverse its planning totals in one commit. */
export function removePlannedPayment(paymentId: string): void {
  const transaction = snapshot.transactions.find(item => item.plannedPaymentId === paymentId);
  if (!transaction) {
    const commitment = snapshot.paymentCommitments.find(item => Array.isArray(item.payments)
      && (item.payments as Record<string, unknown>[]).some(payment => payment.paymentId === paymentId && payment.source === "external"));
    if (commitment) {
      const payments = (commitment.payments as Record<string, unknown>[]).filter(payment => payment.paymentId !== paymentId);
      const paidAmount = Math.max(0, Math.round((Number(commitment.paidAmount ?? 0) - Number((commitment.payments as Record<string, unknown>[]).find(payment => payment.paymentId === paymentId)?.amount ?? 0)) * 100) / 100);
      const status = paidAmount === 0 ? "upcoming" : paidAmount >= Number(commitment.amount ?? 0) - 0.000001 ? "paid" : "partial";
      const remainingDates = [
        ...payments.map(payment => typeof payment.date === "string" ? payment.date : ""),
        ...(Array.isArray(commitment.paymentTransactionIds) ? (commitment.paymentTransactionIds as string[]).map(id => snapshot.transactions.find(tx => tx.id === id)?.date ?? "") : []),
      ].filter(Boolean).sort();
      const next: PlanningSourceRecord = { ...commitment, payments, paidAmount, status };
      if (status === "paid" && remainingDates.length) next.paidDate = remainingDates[remainingDates.length - 1];
      else delete next.paidDate;
      commit({ paymentCommitments: snapshot.paymentCommitments.map(item => item.id === commitment.id ? next : item) }, "Reverse externally paid commitment without changing account balances.");
      return;
    }
    const occurrence = snapshot.recurringOccurrences.find(item => Array.isArray(item.payments)
      && (item.payments as Record<string, unknown>[]).some(payment => payment.paymentId === paymentId && payment.source === "external"));
    if (occurrence) {
      const payments = (occurrence.payments as Record<string, unknown>[]).filter(payment => payment.paymentId !== paymentId);
      const state = recurringOccurrencePaymentState(Number(occurrence.amount ?? 0), payments as { amount: number; transactionId?: string }[]);
      commit({ recurringOccurrences: snapshot.recurringOccurrences.map(item => item.id === occurrence.id ? {
        ...item, payments, transactionIds: payments.map(payment => payment.transactionId).filter((id): id is string => typeof id === "string"),
        paidAmount: state.paidAmount, status: state.status,
      } : item) }, "Reverse externally paid recurring occurrence without changing account balances.");
      return;
    }
    throw new Error("This linked payment could not be found. Refresh and try again.");
  }
  if (transaction.linkedExistingTransaction && transaction.recurringOccurrenceId) {
    const record = snapshot.recurringOccurrences.find(item => item.id === transaction.recurringOccurrenceId);
    if (!record) throw new Error("The recurring occurrence is missing. The transaction was not changed.");
    const payments = (Array.isArray(record.payments) ? record.payments as { amount: number; transactionId?: string; date?: string }[] : []).filter(item => item.transactionId !== transaction.id);
    const state = recurringOccurrencePaymentState(Number(record.amount ?? 0), payments);
    const restored = { ...transaction };
    delete restored.systemManaged;
    delete restored.linkedRecordType;
    delete restored.plannedPaymentId;
    delete restored.linkedExistingTransaction;
    delete restored.recurringOccurrenceId;
    delete restored.recurringTemplateId;
    delete restored.recurringDueDate;
    commit({
      transactions: snapshot.transactions.map(item => item.id === transaction.id ? restored : item),
      recurringOccurrences: snapshot.recurringOccurrences.map(item => item.id === record.id ? {
        ...item, payments, transactionIds: payments.map(item => item.transactionId).filter((id): id is string => Boolean(id)),
        paidAmount: state.paidAmount, status: state.status,
      } : item),
    }, "Unlink previously recorded SIP transaction without deleting it.");
    return;
  }
  if (transaction.paymentCommitmentId) {
    const record = snapshot.paymentCommitments.find(item => item.id === transaction.paymentCommitmentId);
    if (!record) throw new Error("The payment commitment is missing. The transaction was not changed.");
    const ids = Array.isArray(record.paymentTransactionIds) ? record.paymentTransactionIds as string[] : [];
    const nextIds = ids.filter(id => id !== transaction.id);
    const payments = Array.isArray(record.payments)
      ? (record.payments as Record<string, unknown>[]).filter(payment => payment.transactionId !== transaction.id)
      : [];
    const paidAmount = Math.max(0, Math.round((Number(record.paidAmount ?? 0) - transaction.amount) * 100) / 100);
    const status = paidAmount === 0 ? "upcoming" : paidAmount >= Number(record.amount ?? 0) - 0.000001 ? "paid" : "partial";
    const remainingPaymentDates = [
      ...payments.map(payment => typeof payment.date === "string" ? payment.date : ""),
      ...nextIds.map(id => snapshot.transactions.find(item => item.id === id)?.date ?? ""),
    ].filter(Boolean).sort();
    commit({
      transactions: snapshot.transactions.filter(item => item.id !== transaction.id),
      paymentCommitments: snapshot.paymentCommitments.map(item => {
        if (item.id !== record.id) return item;
        const updated: PlanningSourceRecord = { ...item, paymentTransactionIds: nextIds, payments, paidAmount, status };
        if (status === "paid" && remainingPaymentDates.length) updated.paidDate = remainingPaymentDates[remainingPaymentDates.length - 1];
        else delete updated.paidDate;
        return updated;
      }),
    }, "Reverse linked commitment payment.");
    return;
  }
  if (transaction.recurringOccurrenceId) {
    const record = snapshot.recurringOccurrences.find(item => item.id === transaction.recurringOccurrenceId);
    if (!record) throw new Error("The recurring occurrence is missing. The transaction was not changed.");
    const payments = (Array.isArray(record.payments) ? record.payments as { amount: number; transactionId?: string; date?: string }[] : []).filter(item => item.transactionId !== transaction.id);
    const state = recurringOccurrencePaymentState(Number(record.amount ?? 0), payments);
    commit({
      transactions: snapshot.transactions.filter(item => item.id !== transaction.id),
      recurringOccurrences: snapshot.recurringOccurrences.map(item => item.id === record.id ? {
        ...item, payments, transactionIds: payments.map(item => item.transactionId).filter((id): id is string => Boolean(id)),
        paidAmount: state.paidAmount, status: state.status,
      } : item),
    }, "Reverse linked recurring payment.");
    return;
  }
  throw new Error("This transaction is not linked to a planned payment.");
}

export type HistoricalCashReviewRequest =
  | { key: string; decision: "left_unlinked" }
  | { key: string; decision: "link"; walletId: string; balanceTreatment: "include" | "exclude" };

/** Commit the wallet link, linked interest and review decision in one storage write. */
export function reviewHistoricalCashEntry(request: HistoricalCashReviewRequest): void {
  if (!request.key || snapshot.cashLegacyReviews.some((item) => item.key === request.key)) {
    throw new Error("This historical Cash entry has already been reviewed. Refresh the list before trying again.");
  }
  const reviewedAt = new Date().toISOString();
  const review: CashLegacyReview = request.decision === "left_unlinked"
    ? { id: request.key, key: request.key, status: "left_unlinked", reviewedAt }
    : { id: request.key, key: request.key, status: "linked", walletId: request.walletId, balanceTreatment: request.balanceTreatment, reviewedAt };
  if (request.decision === "left_unlinked") {
    commit({ cashLegacyReviews: [...snapshot.cashLegacyReviews, review] }, "Historical Cash entry intentionally left unlinked.");
    return;
  }
  const wallet = snapshot.accounts.find((item) => item.id === request.walletId && item.type === "Cash");
  if (!wallet) throw new Error("Choose a valid Cash Wallet.");
  if (request.balanceTreatment !== "include" && request.balanceTreatment !== "exclude") throw new Error("Choose Link only or Link and include.");
  if (request.key.startsWith("transaction:")) {
    const id = request.key.slice("transaction:".length);
    const record = snapshot.transactions.find((item) => item.id === id);
    if (!record || record.paymentMode !== "Cash" || record.accountId || !["Income", "Expense"].includes(record.kind)) {
      throw new Error("This transaction has changed and is no longer an unlinked historical Cash entry.");
    }
    const transactions = snapshot.transactions.map((item) => item.id === id ? { ...item, accountId: wallet.id, cashBalanceTreatment: request.balanceTreatment } : item);
    commit({ transactions, cashLegacyReviews: [...snapshot.cashLegacyReviews, review] }, `Historical Cash transaction linked to ${wallet.name}; treatment: ${request.balanceTreatment}.`);
    return;
  }
  const match = request.key.match(/^repayment:([^:]+):(.+)$/);
  if (!match) throw new Error("The historical Cash review reference is invalid.");
  const [, loanId, repaymentId] = match;
  const loan = snapshot.lendingLoans.find((item) => item.id === loanId);
  const repayment = (loan?.repayments as Record<string, unknown>[] | undefined)?.find((item) => item.id === repaymentId);
  if (!loan || !repayment || repayment.paymentMode !== "Cash" || repayment.accountId) {
    throw new Error("This repayment has changed and is no longer an unlinked historical Cash entry.");
  }
  const lendingLoans = snapshot.lendingLoans.map((item) => item.id !== loanId ? item : {
    ...item, repayments: (item.repayments as Record<string, unknown>[]).map((entry) => entry.id === repaymentId
      ? { ...entry, accountId: wallet.id, cashBalanceTreatment: request.balanceTreatment } : entry),
  });
  const transactions = snapshot.transactions.map((item) => {
    if (item.lendingRepaymentId !== repaymentId) return item;
    if (item.accountId && item.accountId !== wallet.id) throw new Error("The linked interest record already points to a different account. Review the linked records before continuing.");
    return { ...item, accountId: wallet.id, cashBalanceTreatment: request.balanceTreatment };
  });
  commit({ lendingLoans, transactions, cashLegacyReviews: [...snapshot.cashLegacyReviews, review] },
    `Historical Cash repayment linked to ${wallet.name}; treatment: ${request.balanceTreatment}. Linked interest updated atomically.`);
}

export function resetTransactionWorkspaceStore() {
  assertWorkspaceWritable();
  const initial = TEST_WORKSPACE_ACTIVE ? createFullTestSnapshot() : sampleSnapshot();
  if (typeof window !== "undefined") {
    try {
      const now = new Date().toISOString();
      const envelope: WorkspaceEnvelope = { schemaVersion: 1, createdAt: now, updatedAt: now, data: initial };
      const serialized = JSON.stringify(envelope);
      window.localStorage.setItem(WORKSPACE_STORAGE_KEY, serialized);
      scheduleLocalCheckpoint(serialized, WORKSPACE_STORAGE_KEY);
      createdAt = now;
      storageError = "";
    } catch { storageError = "Browser storage is unavailable. Changes cannot be saved."; }
  }
  publish(initial);
}


function replaceTestWorkspaceWithFixture(): void {
  assertWorkspaceWritable();
  if (!TEST_WORKSPACE_ACTIVE) throw new Error("Synthetic test data is available only in the explicitly enabled staging test workspace.");
  const next = createFullTestSnapshot();
  const now = new Date().toISOString();
  const envelope: WorkspaceEnvelope = { schemaVersion: 1, createdAt: now, updatedAt: now, data: next };
  try {
    if (typeof window === "undefined") throw new Error("Browser storage is unavailable.");
    const serialized = JSON.stringify(envelope);
    window.localStorage.setItem(WORKSPACE_STORAGE_KEY, serialized);
    scheduleLocalCheckpoint(serialized, WORKSPACE_STORAGE_KEY);
  } catch (error) {
    throw new Error(error instanceof Error ? `Could not save the isolated test workspace: ${error.message}` : "Could not save the isolated test workspace.");
  }
  createdAt = now;
  storageError = "";
  publish(clone(next));
}

/** Load or restore the deterministic synthetic dataset in its separate staging-only storage namespace. */
export function loadTestWorkspaceSnapshot(): void { replaceTestWorkspaceWithFixture(); }
export function resetTestWorkspaceSnapshot(): void { replaceTestWorkspaceWithFixture(); }
