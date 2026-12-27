import { SYNC_COLLECTIONS, toRemoteCollections, toRemoteSettings, type SyncCollection } from "../auth/workspace-sync";
import type { WorkspaceSnapshot } from "./store";
import type { LegacyFinancialProjection } from "./legacy-migration";

export type ReconciledCollection = Readonly<{
  collection: SyncCollection;
  candidateCount: number;
  remoteCount: number;
  missingIds: readonly string[];
  extraIds: readonly string[];
  changedIds: readonly string[];
  changedHashes: readonly { id: string; candidateSha256: string; remoteSha256: string }[];
}>;
export type LegacyImportReconciliation = Readonly<{
  reconciled: boolean;
  workspaceIdMatches: boolean;
  workspaceRevision: number;
  auditEventPresent: boolean;
  collections: readonly ReconciledCollection[];
  settingsMismatches: readonly string[];
  financialProjectionMatches: boolean;
  blockers: readonly string[];
}>;

function stable(value: unknown): string {
  if (value === undefined) return "\"[undefined]\"";
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return "[" + value.map(stable).join(",") + "]";
  const object = value as Record<string, unknown>;
  return "{" + Object.keys(object).sort().map(key => JSON.stringify(key) + ":" + stable(object[key])).join(",") + "}";
}
async function fingerprint(value: unknown): Promise<string> {
  if (!globalThis.crypto?.subtle) throw new Error("Secure SHA-256 verification is unavailable.");
  const bytes = new TextEncoder().encode(stable(value));
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}
function idOf(collection: SyncCollection, row: unknown): string {
  if (!row || typeof row !== "object" || Array.isArray(row)) throw new Error(`Invalid ${collection} record in reconciliation snapshot.`);
  const record = row as Record<string, unknown>;
  const id = collection === "dataHealthReviews" ? record.key : record.id;
  if (typeof id !== "string" || !id.trim() || id.length > 200) throw new Error(`Invalid stable identity in ${collection} reconciliation snapshot.`);
  return id;
}
function projectionShape(value: LegacyFinancialProjection): unknown {
  return {
    asOfDate: value.asOfDate,
    accountPostingCount: value.accountPostingCount,
    poolPostingCount: value.poolPostingCount,
    poolBalanceMinor: value.poolBalanceMinor,
    accountBalances: [...value.accountBalances].map(row => ({
      accountId: row.accountId, calculatedMinor: row.calculatedMinor
    })).sort((a, b) => a.accountId.localeCompare(b.accountId)),
    issues: [...value.issues].sort()
  };
}

/**
 * Read-only, post-commit reconciliation. The caller must pass a freshly-read
 * remote snapshot and independently recalculated financial projection.
 * No mutation, compensation, or retry is performed here.
 */
export async function reconcileLegacyImport(args: {
  expectedWorkspaceId: string;
  remoteWorkspaceId: string;
  remoteWorkspaceRevision: number;
  commitAuditEventPresent: boolean;
  candidate: WorkspaceSnapshot;
  remote: WorkspaceSnapshot;
  candidateSettings?: Record<string, unknown>;
  remoteSettings?: Record<string, unknown>;
  candidateFinancialProjection: LegacyFinancialProjection;
  remoteFinancialProjection: LegacyFinancialProjection;
}): Promise<LegacyImportReconciliation> {
  const blockers: string[] = [];
  const workspaceIdMatches = Boolean(args.expectedWorkspaceId)
    && args.expectedWorkspaceId === args.remoteWorkspaceId;
  if (!workspaceIdMatches) blockers.push("The read-back snapshot belongs to a different workspace.");
  if (!Number.isSafeInteger(args.remoteWorkspaceRevision) || args.remoteWorkspaceRevision < 1) {
    blockers.push("A valid committed workspace revision is missing.");
  }
  if (!args.commitAuditEventPresent) blockers.push("The import commit audit event was not found in server audit history.");

  const candidateCollections = toRemoteCollections(args.candidate);
  const remoteCollections = toRemoteCollections(args.remote);
  const collections: ReconciledCollection[] = [];
  for (const collection of SYNC_COLLECTIONS) {
    const candidateRows = candidateCollections[collection];
    const remoteRows = remoteCollections[collection];
    const candidateById = new Map(candidateRows.map(row => [idOf(collection, row), row]));
    const remoteById = new Map(remoteRows.map(row => [idOf(collection, row), row]));
    const missingIds = [...candidateById.keys()].filter(id => !remoteById.has(id)).sort();
    const extraIds = [...remoteById.keys()].filter(id => !candidateById.has(id)).sort();
    const changedIds: string[] = [];
    const changedHashes: { id: string; candidateSha256: string; remoteSha256: string }[] = [];
    for (const [id, candidateRow] of candidateById) {
      const remoteRow = remoteById.get(id);
      if (remoteRow === undefined || stable(candidateRow) === stable(remoteRow)) continue;
      changedIds.push(id);
      changedHashes.push({
        id,
        candidateSha256: await fingerprint(candidateRow),
        remoteSha256: await fingerprint(remoteRow)
      });
    }
    changedIds.sort();
    changedHashes.sort((a, b) => a.id.localeCompare(b.id));
    const report = {
      collection, candidateCount: candidateRows.length, remoteCount: remoteRows.length,
      missingIds, extraIds, changedIds, changedHashes
    };
    if (missingIds.length || extraIds.length || changedIds.length) {
      blockers.push(`The ${collection} collection does not match the imported candidate.`);
    }
    collections.push(report);
  }

  const expectedSettings = args.candidateSettings ?? toRemoteSettings(args.candidate);
  const actualSettings = args.remoteSettings ?? toRemoteSettings(args.remote);
  const settingsMismatches = [...new Set([...Object.keys(expectedSettings), ...Object.keys(actualSettings)])]
    .filter(key => stable(expectedSettings[key]) !== stable(actualSettings[key])).sort();
  if (settingsMismatches.length) blockers.push("One or more workspace settings do not match the imported candidate.");

  const financialProjectionMatches = stable(projectionShape(args.candidateFinancialProjection))
    === stable(projectionShape(args.remoteFinancialProjection));
  if (!financialProjectionMatches) blockers.push("The independently recalculated account or lending financial projections do not match.");

  return {
    reconciled: blockers.length === 0,
    workspaceIdMatches,
    workspaceRevision: args.remoteWorkspaceRevision,
    auditEventPresent: args.commitAuditEventPresent,
    collections,
    settingsMismatches,
    financialProjectionMatches,
    blockers
  };
}
