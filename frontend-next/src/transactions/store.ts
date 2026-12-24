import { sampleAccounts, sampleTransactions, type Account, type Transaction } from "./ledger";
import { createFullTestSnapshot } from "./test-fixtures";

export type CashAdjustment = { id: string; accountId: string; date: string; direction: "increase" | "decrease"; amount: number; reason: string };
export type Reconciliation = { id: string; accountId: string; date: string; actualBalance: number; appBalance: number; difference: number };
export type AuditEvent = {
  id: string; timestamp: string; action: "create" | "update" | "delete";
  entityType: "account" | "transaction" | "cash-adjustment" | "reconciliation" | "lending-loan" | "lending-pool-fund" | "lending-pool-adjustment" | "lending-pool-opening" | "lending-pool-reconciliation";
  entityId: string; label: string; before: unknown | null; after: unknown | null; reason?: string;
};
export type LendingSourceRecord = Record<string, unknown> & { id: string };
export type WorkspaceSnapshot = {
  accounts: Account[]; transactions: Transaction[]; cashAdjustments: CashAdjustment[];
  reconciliations: Reconciliation[]; auditLog: AuditEvent[];
  lendingLoans: LendingSourceRecord[]; lendingPoolFunds: LendingSourceRecord[];
  lendingPoolAdjustments: LendingSourceRecord[]; lendingPoolOpeningBalance: LendingSourceRecord | null;
  lendingPoolReconciliations: LendingSourceRecord[];
};
type WorkspaceEnvelope = { schemaVersion: 1; createdAt: string; updatedAt: string; data: WorkspaceSnapshot };

const STANDARD_WORKSPACE_STORAGE_KEY = "mymoney-next:fm01e:workspace:v1";
const TEST_WORKSPACE_STORAGE_KEY = "mymoney-next:fm01e:test-workspace:v1";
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
  cashAdjustments: [], reconciliations: [], auditLog: [], lendingLoans: [], lendingPoolFunds: [], lendingPoolAdjustments: [], lendingPoolOpeningBalance: null, lendingPoolReconciliations: [],
});
let snapshot = sampleSnapshot();
let storageError = "";
let createdAt = new Date().toISOString();
const listeners = new Set<() => void>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isArrayOfRecords(value: unknown): value is Record<string, unknown>[] {
  return Array.isArray(value) && value.every(isRecord);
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
    && ["account", "transaction", "cash-adjustment", "reconciliation", "lending-loan", "lending-pool-fund", "lending-pool-adjustment", "lending-pool-opening", "lending-pool-reconciliation"].includes(String(item.entityType))
    && typeof item.entityId === "string" && typeof item.label === "string"
    && ("before" in item) && ("after" in item));
  if (!validAccounts || !validTransactions || !validAdjustments || !validReconciliations || !validAudit) {
    throw new Error("Saved staging data is incomplete or invalid. The original data has been preserved; do not clear site data.");
  }
  if ((data.auditLog as unknown[]).length > 250) throw new Error("Saved audit history exceeds the supported retention limit. The original data has been preserved.");
  const normalized = { ...data,
    lendingLoans: Array.isArray(data.lendingLoans) ? data.lendingLoans : [],
    lendingPoolFunds: Array.isArray(data.lendingPoolFunds) ? data.lendingPoolFunds : [],
    lendingPoolAdjustments: Array.isArray(data.lendingPoolAdjustments) ? data.lendingPoolAdjustments : [],
    lendingPoolOpeningBalance: isRecord(data.lendingPoolOpeningBalance) ? data.lendingPoolOpeningBalance : null,
    lendingPoolReconciliations: Array.isArray(data.lendingPoolReconciliations) ? data.lendingPoolReconciliations : [],
  };
  for (const key of ["lendingLoans", "lendingPoolFunds", "lendingPoolAdjustments", "lendingPoolReconciliations"] as const) {
    if (!isArrayOfRecords(normalized[key]) || !(normalized[key] as Record<string, unknown>[]).every(item => typeof item.id === "string")) throw new Error(`Saved ${key} data is invalid. The original data has been preserved.`);
  }
  if (normalized.lendingPoolOpeningBalance !== null && typeof normalized.lendingPoolOpeningBalance.id !== "string") throw new Error("Saved Lending Pool opening balance is invalid. The original data has been preserved.");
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
      const initial = sampleSnapshot();
      const now = new Date().toISOString();
      const envelope: WorkspaceEnvelope = { schemaVersion: 1, createdAt: now, updatedAt: now, data: initial };
      window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(envelope));
      createdAt = now;
      publish(initial);
      return;
    }
    const envelope = validateEnvelope(JSON.parse(raw) as unknown);
    createdAt = envelope.createdAt;
    publish(clone(envelope.data));
  } catch (error) {
    storageError = error instanceof SyntaxError ? "Saved staging data is malformed JSON. It has been preserved; do not clear site data." : error instanceof Error ? error.message : "Staging storage is unavailable. Changes cannot be saved.";
  }
}
loadWorkspace();

export function getWorkspaceSnapshot(): WorkspaceSnapshot { return snapshot; }
export function getStorageError(): string { return storageError; }
export function subscribeWorkspace(listener: () => void) { listeners.add(listener); return () => listeners.delete(listener); }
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
function commit(patch: Partial<Omit<WorkspaceSnapshot, "auditLog">>, reason?: string) {
  if (storageError) throw new Error(storageError);
  const next = { ...snapshot, ...patch };
  const events: AuditEvent[] = [
    ...(patch.accounts ? auditDiff(snapshot.accounts, patch.accounts, "account", (item) => item.name, reason) : []),
    ...(patch.transactions ? auditDiff(snapshot.transactions, patch.transactions, "transaction", (item) => item.title, reason) : []),
    ...(patch.cashAdjustments ? auditDiff(snapshot.cashAdjustments, patch.cashAdjustments, "cash-adjustment", (item) => item.reason, reason) : []),
    ...(patch.reconciliations ? auditDiff(snapshot.reconciliations, patch.reconciliations, "reconciliation", (item) => `Reconciliation ${item.date}`, reason) : []),
    ...(patch.lendingLoans ? auditDiff(snapshot.lendingLoans, patch.lendingLoans, "lending-loan", (item) => String(item.borrower ?? "Borrower"), reason) : []),
    ...(patch.lendingPoolFunds ? auditDiff(snapshot.lendingPoolFunds, patch.lendingPoolFunds, "lending-pool-fund", () => "Lending Pool funding", reason) : []),
    ...(patch.lendingPoolAdjustments ? auditDiff(snapshot.lendingPoolAdjustments, patch.lendingPoolAdjustments, "lending-pool-adjustment", () => "Lending Pool adjustment", reason) : []),
    ...(patch.lendingPoolOpeningBalance ? auditDiff(snapshot.lendingPoolOpeningBalance ? [snapshot.lendingPoolOpeningBalance as Record<string, unknown> & {id:string}] : [], [patch.lendingPoolOpeningBalance as Record<string, unknown> & {id:string}], "lending-pool-opening", () => "Lending Pool opening balance", reason) : []),
    ...(patch.lendingPoolReconciliations ? auditDiff(snapshot.lendingPoolReconciliations, patch.lendingPoolReconciliations, "lending-pool-reconciliation", (item) => `Pool reconciliation ${String(item.date ?? "")}`, reason) : []),
  ];
  if (!events.length) return;
  next.auditLog = [...snapshot.auditLog, ...events].slice(-250);
  const now = new Date().toISOString();
  const envelope: WorkspaceEnvelope = { schemaVersion: 1, createdAt, updatedAt: now, data: next };
  try {
    if (typeof window === "undefined") throw new Error("Browser storage is unavailable. This change was not saved.");
    const serialized = JSON.stringify(envelope);
    window.localStorage.setItem(WORKSPACE_STORAGE_KEY, serialized);
  } catch (error) {
    throw new Error(error instanceof Error ? `Could not save staging data: ${error.message}` : "Could not save staging data. The change was not committed.");
  }
  publish(next);
}
export function setSharedAccounts(value: Account[], reason?: string) { commit({ accounts: value }, reason); }
export function setSharedTransactions(value: Transaction[], reason?: string) { commit({ transactions: value }, reason); }
export function setSharedCashAdjustments(value: CashAdjustment[], reason?: string) { commit({ cashAdjustments: value }, reason); }
export function setSharedReconciliations(value: Reconciliation[], reason?: string) { commit({ reconciliations: value }, reason); }
export function setSharedLendingRecords(patch: Partial<Pick<WorkspaceSnapshot, "lendingLoans" | "lendingPoolFunds" | "lendingPoolAdjustments" | "lendingPoolOpeningBalance" | "lendingPoolReconciliations" | "transactions">>, reason?: string) { commit(patch, reason); }
export function resetTransactionWorkspaceStore() {
  const initial = sampleSnapshot();
  if (typeof window !== "undefined") {
    try {
      const now = new Date().toISOString();
      window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify({ schemaVersion: 1, createdAt: now, updatedAt: now, data: initial }));
      createdAt = now;
      storageError = "";
    } catch { storageError = "Browser storage is unavailable. Changes cannot be saved."; }
  }
  publish(initial);
}


function replaceTestWorkspaceWithFixture(): void {
  if (!TEST_WORKSPACE_ACTIVE) throw new Error("Synthetic test data is available only in the explicitly enabled staging test workspace.");
  const next = createFullTestSnapshot();
  const now = new Date().toISOString();
  const envelope: WorkspaceEnvelope = { schemaVersion: 1, createdAt: now, updatedAt: now, data: next };
  try {
    if (typeof window === "undefined") throw new Error("Browser storage is unavailable.");
    window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(envelope));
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
