import type { WorkspaceSnapshot } from "../transactions/store";
import type { WorkspaceMutationRequest, WorkspaceSnapshotResponse } from "./workspace-api";

export const SYNC_COLLECTIONS = [
  "accounts", "transactions", "cashAdjustments", "reconciliations",
  "cashLegacyReviews", "dataHealthReviews", "duplicateReviews",
  "lendingLoans", "lendingPoolFunds", "lendingPoolAdjustments",
  "lendingPoolReconciliations", "budgets", "goals", "goalEntries",
  "recurringTemplates", "recurringOccurrences", "paymentCommitments",
  "investmentHoldings", "investmentValuations", "investmentContributions",
  "investmentBasisAdjustments", "liabilities", "manualAssets"
] as const;

export type SyncCollection = typeof SYNC_COLLECTIONS[number];
export type WorkspaceChange = {
  collection: SyncCollection;
  recordId: string;
  operation: "insert" | "update" | "delete";
  expectedRevision: number;
  payload?: Record<string, unknown>;
};

export type WorkspaceSyncState = {
  workspaceRevision: number;
  revisions: Record<string, number>;
};

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function identityOf(collection: SyncCollection, record: unknown): string {
  if (!isRecord(record)) throw new Error(`The ${collection} collection contains an invalid record.`);
  const identity = collection === "dataHealthReviews" ? record.key : record.id;
  if (typeof identity !== "string" || !identity.trim() || identity.length > 200) {
    throw new Error(`A ${collection} record is missing its stable identity.`);
  }
  return identity;
}

export function toRemoteCollections(snapshot: WorkspaceSnapshot): Record<SyncCollection, unknown[]> {
  const result = {} as Record<SyncCollection, unknown[]>;
  for (const collection of SYNC_COLLECTIONS) {
    const rows = snapshot[collection];
    if (!Array.isArray(rows)) throw new Error(`The local ${collection} collection is invalid.`);
    const seen = new Set<string>();
    for (const row of rows) {
      const id = identityOf(collection, row);
      if (seen.has(id)) throw new Error(`The local ${collection} collection contains duplicate record IDs.`);
      seen.add(id);
    }
    result[collection] = clone(rows);
  }
  return result;
}

export function toRemoteSettings(snapshot: WorkspaceSnapshot): Record<string, unknown> {
  return {
    brokerCashAccountIds: clone(snapshot.brokerCashAccountIds),
    lendingPoolOpeningBalance: clone(snapshot.lendingPoolOpeningBalance)
  };
}

export function fromRemoteSnapshot(
  remote: WorkspaceSnapshotResponse,
  retainedAuditLog: WorkspaceSnapshot["auditLog"] = []
): WorkspaceSnapshot {
  if (!remote || !remote.workspaceId || !Number.isSafeInteger(remote.workspaceRevision) || remote.workspaceRevision < 1) {
    throw new Error("The secure workspace returned an invalid snapshot.");
  }
  if (remote.diagnostics?.valid === false || (remote.diagnostics?.structural?.length ?? 0) > 0 || (remote.diagnostics?.financial?.length ?? 0) > 0) {
    throw new Error("The secure workspace has validation issues. Resolve them before loading or syncing financial data.");
  }
  const collections = remote.collections;
  if (!isRecord(collections)) throw new Error("The secure workspace collections are missing.");
  const values = {} as Record<SyncCollection, unknown[]>;
  for (const name of SYNC_COLLECTIONS) {
    const rows = collections[name];
    if (!Array.isArray(rows)) throw new Error(`The secure workspace is missing its ${name} collection.`);
    values[name] = clone(rows);
    const seen = new Set<string>();
    for (const row of values[name]) {
      const id = identityOf(name, row);
      if (seen.has(id)) throw new Error(`The secure ${name} collection contains duplicate record IDs.`);
      seen.add(id);
    }
  }
  const settings = remote.settings ?? {};
  const brokerCashAccountIds = settings.brokerCashAccountIds ?? [];
  const lendingPoolOpeningBalance = settings.lendingPoolOpeningBalance ?? null;
  if (!Array.isArray(brokerCashAccountIds) || !brokerCashAccountIds.every(id => typeof id === "string")) {
    throw new Error("The secure workspace account classifications are invalid.");
  }
  if (lendingPoolOpeningBalance !== null && !isRecord(lendingPoolOpeningBalance)) {
    throw new Error("The secure workspace Lending Pool opening balance is invalid.");
  }
  return {
    ...values,
    auditLog: clone(retainedAuditLog),
    brokerCashAccountIds: clone(brokerCashAccountIds),
    lendingPoolOpeningBalance: clone(lendingPoolOpeningBalance)
  } as WorkspaceSnapshot;
}

export type WorkspaceSettingChange = {
  key: "brokerCashAccountIds" | "lendingPoolOpeningBalance";
  operation: "upsert" | "delete";
  expectedPresent: boolean;
  expectedValue?: unknown;
  value?: unknown;
};

const DEFAULT_WORKSPACE_SETTINGS: Record<string, unknown> = {
  brokerCashAccountIds: [],
  lendingPoolOpeningBalance: null
};

export function buildWorkspaceSettingsChanges(
  before: Record<string, unknown>,
  after: Record<string, unknown>
): WorkspaceSettingChange[] {
  const result: WorkspaceSettingChange[] = [];
  for (const key of ["brokerCashAccountIds", "lendingPoolOpeningBalance"] as const) {
    const expectedPresent = Object.hasOwn(before, key);
    const current = expectedPresent ? before[key] : DEFAULT_WORKSPACE_SETTINGS[key];
    const next = after[key] ?? DEFAULT_WORKSPACE_SETTINGS[key];
    if (JSON.stringify(current) === JSON.stringify(next)) continue;
    if (JSON.stringify(next) === JSON.stringify(DEFAULT_WORKSPACE_SETTINGS[key]) && expectedPresent) {
      result.push({ key, operation: "delete", expectedPresent: true, expectedValue: current });
    } else {
      result.push({ key, operation: "upsert", expectedPresent, ...(expectedPresent ? { expectedValue: current } : {}), value: clone(next) });
    }
  }
  return result;
}

export function buildWorkspaceChanges(
  before: Record<SyncCollection, unknown[]>,
  after: Record<SyncCollection, unknown[]>,
  revisions: Record<string, number>
): WorkspaceChange[] {
  const changes: WorkspaceChange[] = [];
  for (const collection of SYNC_COLLECTIONS) {
    const oldRows = before[collection];
    const newRows = after[collection];
    if (!Array.isArray(oldRows) || !Array.isArray(newRows)) {
      throw new Error(`Cannot sync an incomplete ${collection} collection.`);
    }
    const oldMap = new Map(oldRows.map(row => [identityOf(collection, row), row]));
    const newMap = new Map(newRows.map(row => [identityOf(collection, row), row]));
    if (oldMap.size !== oldRows.length || newMap.size !== newRows.length) {
      throw new Error(`Cannot sync duplicate IDs in ${collection}.`);
    }
    for (const [recordId, next] of newMap) {
      const prior = oldMap.get(recordId);
      const revision = revisions[`${collection}:${recordId}`] ?? 0;
      if (!prior) {
        changes.push({ collection, recordId, operation: "insert", expectedRevision: 0, payload: clone(next as Record<string, unknown>) });
      } else if (JSON.stringify(prior) !== JSON.stringify(next)) {
        if (!Number.isSafeInteger(revision) || revision < 1) throw new Error(`The secure revision for ${collection} record ${recordId} is missing.`);
        changes.push({ collection, recordId, operation: "update", expectedRevision: revision, payload: clone(next as Record<string, unknown>) });
      }
    }
    for (const recordId of oldMap.keys()) {
      if (!newMap.has(recordId)) {
        const revision = revisions[`${collection}:${recordId}`];
        if (!Number.isSafeInteger(revision) || revision < 1) throw new Error(`The secure revision for deleted ${collection} record ${recordId} is missing.`);
        changes.push({ collection, recordId, operation: "delete", expectedRevision: revision });
      }
    }
  }
  if (changes.length > 100) {
    throw new Error("This change set exceeds the secure atomic limit of 100 records. Nothing was submitted; reconcile it before syncing.");
  }
  return changes;
}

export function createWorkspaceMutation(
  state: WorkspaceSyncState,
  changes: WorkspaceChange[],
  idempotencyKey: string = crypto.randomUUID(),
  settings: WorkspaceSettingChange[] = []
): WorkspaceMutationRequest {
  if (!Number.isSafeInteger(state.workspaceRevision) || state.workspaceRevision < 1) {
    throw new Error("A valid secure workspace revision is required.");
  }
  if (!changes.length && !settings.length) throw new Error("There are no workspace changes to submit.");
  if (changes.length + settings.length > 100) throw new Error("A workspace mutation cannot exceed 100 record and settings changes.");
  if (!idempotencyKey.trim() || idempotencyKey.length > 200) throw new Error("A valid idempotency key is required.");
  return {
    expectedWorkspaceRevision: state.workspaceRevision,
    changes: clone(changes),
    ...(settings.length ? { settings: clone(settings) } : {}),
    idempotencyKey
  };
}
