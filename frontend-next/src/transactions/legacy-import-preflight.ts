import {
  buildWorkspaceChanges,
  buildWorkspaceSettingsChanges,
  createWorkspaceMutation,
  SYNC_COLLECTIONS,
  toRemoteCollections,
  toRemoteSettings,
  type SyncCollection
} from "../auth/workspace-sync";
import type { WorkspaceSnapshot } from "./store";

const MAX_ATOMIC_CHANGES = 100;
const MAX_REQUEST_BYTES = 256 * 1024;
const PREFLIGHT_IDEMPOTENCY_KEY = "00000000-0000-4000-8000-000000000000";

export type LegacyImportPreflight = Readonly<{
  eligible: boolean;
  workspaceRevision: number;
  changes: Readonly<{ inserts: number; updates: number; deletes: number; settings: number; total: number }>;
  requestByteLength: number | null;
  limits: Readonly<{ maxChanges: number; maxRequestBytes: number }>;
  blockers: readonly string[];
}>;

function identity(collection: SyncCollection, value: unknown): string {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`The ${collection} collection contains an invalid record.`);
  }
  const record = value as Record<string, unknown>;
  const id = collection === "dataHealthReviews" ? record.key : record.id;
  if (typeof id !== "string" || !id.trim() || id.length > 200) {
    throw new Error(`A ${collection} record is missing its stable identity.`);
  }
  return id;
}

function countChanges(
  before: Record<SyncCollection, unknown[]>,
  after: Record<SyncCollection, unknown[]>
) {
  const counts = { inserts: 0, updates: 0, deletes: 0 };
  for (const collection of SYNC_COLLECTIONS) {
    const oldRows = before[collection];
    const newRows = after[collection];
    if (!Array.isArray(oldRows) || !Array.isArray(newRows)) {
      throw new Error(`Cannot preflight an incomplete ${collection} collection.`);
    }
    const oldMap = new Map(oldRows.map(row => [identity(collection, row), row]));
    const newMap = new Map(newRows.map(row => [identity(collection, row), row]));
    if (oldMap.size !== oldRows.length || newMap.size !== newRows.length) {
      throw new Error(`Cannot preflight duplicate IDs in ${collection}.`);
    }
    for (const [id, next] of newMap) {
      if (!oldMap.has(id)) counts.inserts += 1;
      else if (JSON.stringify(oldMap.get(id)) !== JSON.stringify(next)) counts.updates += 1;
    }
    for (const id of oldMap.keys()) if (!newMap.has(id)) counts.deletes += 1;
  }
  return counts;
}

/**
 * Pure, read-only preflight. It never sends data or mutates local/remote state.
 * A candidate that exceeds the existing atomic API limits is rejected rather
 * than split into visible multi-request writes.
 */
export function buildLegacyImportPreflight(args: {
  currentCollections: Record<SyncCollection, unknown[]>;
  candidate: WorkspaceSnapshot;
  revisions: Record<string, number>;
  currentSettings: Record<string, unknown>;
  workspaceRevision: number;
  sourceFingerprintVerified: boolean;
  mapperErrorCount: number;
  pendingOfflineWrites: number;
  mutationInFlight: boolean;
}): LegacyImportPreflight {
  const blockers: string[] = [];
  if (!args.sourceFingerprintVerified) blockers.push("The selected backup fingerprint has not been verified.");
  if (!Number.isSafeInteger(args.mapperErrorCount) || args.mapperErrorCount < 0 || args.mapperErrorCount > 0) {
    blockers.push("The legacy mapper reported blocking errors.");
  }
  if (!Number.isSafeInteger(args.pendingOfflineWrites) || args.pendingOfflineWrites !== 0) {
    blockers.push("Pending offline writes must be synced or resolved before migration.");
  }
  if (args.mutationInFlight) blockers.push("A workspace mutation is still in progress.");
  if (!Number.isSafeInteger(args.workspaceRevision) || args.workspaceRevision < 1) {
    blockers.push("A current secure workspace revision is required.");
  }

  const candidateCollections = toRemoteCollections(args.candidate);
  const candidateSettings = toRemoteSettings(args.candidate);
  const recordCounts = countChanges(args.currentCollections, candidateCollections);
  const settingsChanges = buildWorkspaceSettingsChanges(args.currentSettings, candidateSettings);
  const total = recordCounts.inserts + recordCounts.updates + recordCounts.deletes + settingsChanges.length;
  const changes = { ...recordCounts, settings: settingsChanges.length, total };
  if (total === 0) {
    blockers.push("The converted candidate already matches the current workspace. No import is needed; use a distinct synthetic fixture to exercise the migration path.");
  }
  if (total > MAX_ATOMIC_CHANGES) {
    blockers.push(`The complete replacement needs ${total} changes; the single-batch limit is ${MAX_ATOMIC_CHANGES}. No chunked import is allowed.`);
  }

  let requestByteLength: number | null = null;
  if (total > 0 && total <= MAX_ATOMIC_CHANGES && Number.isSafeInteger(args.workspaceRevision) && args.workspaceRevision >= 1) {
    const recordChanges = buildWorkspaceChanges(args.currentCollections, candidateCollections, args.revisions);
    const request = createWorkspaceMutation(
      { workspaceRevision: args.workspaceRevision, revisions: args.revisions },
      recordChanges,
      PREFLIGHT_IDEMPOTENCY_KEY,
      settingsChanges
    );
    requestByteLength = new TextEncoder().encode(JSON.stringify(request)).byteLength;
    if (requestByteLength > MAX_REQUEST_BYTES) {
      blockers.push(`The complete request is ${requestByteLength} bytes; the HTTP limit is ${MAX_REQUEST_BYTES} bytes.`);
    }
  }

  return {
    eligible: blockers.length === 0,
    workspaceRevision: args.workspaceRevision,
    changes,
    requestByteLength,
    limits: { maxChanges: MAX_ATOMIC_CHANGES, maxRequestBytes: MAX_REQUEST_BYTES },
    blockers
  };
}
