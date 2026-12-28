import { localBackupProvider, type BackupProvider, type LocalCheckpoint } from "../backup/backup-manager";
import { SYNC_COLLECTIONS, toRemoteCollections, toRemoteSettings } from "../auth/workspace-sync";
import type { LegacyMigrationResult } from "./legacy-migration";

export const LEGACY_MIGRATION_MAPPER_VERSION = "fm01k-legacy-v1";
export const MIGRATION_MANIFEST_VERSION = 1 as const;

export type MigrationDryRunManifest = Readonly<{
  manifestVersion: 1;
  mapperVersion: string;
  generatedAt: string;
  source: {
    sha256: string;
    byteLength: number;
    updatedAt: string | null;
    collectionCounts: Record<string, number>;
    nestedRepaymentCount: number;
    settingsCount: number;
    totalRecordCount: number;
  };
  target: {
    collectionCounts: Record<string, number> | null;
    nestedRepaymentCount: number;
    settingsCount: number | null;
    retainedLocalAuditCount: number | null;
    totalRecordCount: number | null;
  };
  diagnostics: {
    blockingCount: number;
    warningCount: number;
    issues: LegacyMigrationResult["issues"];
    unmappedSettings: string[];
  };
  importEligible: boolean;
}>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function countArrays(value: Record<string, unknown>): Record<string, number> {
  return Object.fromEntries((Object.entries(value) as [string, unknown][])
    .filter(([, item]) => Array.isArray(item))
    .map(([key, item]) => [key, (item as unknown[]).length] as [string, number])
    .sort(([a], [b]) => a.localeCompare(b)));
}

function total(counts: Record<string, number>): number {
  return Object.values(counts).reduce((sum, count) => sum + count, 0);
}

function countNestedRepayments(loans: unknown): number {
  return Array.isArray(loans) ? loans.reduce<number>((sum, loan) =>
    sum + (isRecord(loan) && Array.isArray(loan.repayments) ? loan.repayments.length : 0), 0) : 0;
}

async function sha256(value: string | Uint8Array): Promise<string> {
  if (!globalThis.crypto?.subtle) throw new Error("Secure SHA-256 fingerprinting is unavailable in this browser.");
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

/** Creates a privacy-minimised, deterministic dry-run manifest from the exact selected file text. */
export async function buildLegacyMigrationManifest(
  sourceText: string,
  result: LegacyMigrationResult,
  generatedAt = new Date().toISOString(),
  mapperVersion = LEGACY_MIGRATION_MAPPER_VERSION,
  sourceBytes?: Uint8Array
): Promise<MigrationDryRunManifest> {
  if (typeof sourceText !== "string" || !sourceText.length) throw new TypeError("A non-empty source backup is required.");
  if (!isRecord(result.sourceArchive)) throw new TypeError("The migration result has no valid source archive.");
  let parsedSource: unknown;
  try { parsedSource = JSON.parse(sourceText); } catch { throw new TypeError("The source text is not valid JSON."); }
  if (!isRecord(parsedSource) || JSON.stringify(parsedSource) !== JSON.stringify(result.sourceArchive)) {
    throw new Error("The dry-run result does not match the selected source file. Re-run the preview before continuing.");
  }
  const exactSourceBytes = sourceBytes ?? new TextEncoder().encode(sourceText);
  if (sourceBytes && new TextDecoder("utf-8", { fatal: true }).decode(sourceBytes) !== sourceText) {
    throw new Error("The source bytes do not decode to the selected source text.");
  }
  const sourceCounts = countArrays(result.sourceArchive);
  delete sourceCounts.brokerCashAccountIds;
  const sourceSettingsCount = Number(Array.isArray(result.sourceArchive.brokerCashAccountIds) && result.sourceArchive.brokerCashAccountIds.length > 0)
    + Number(isRecord(result.sourceArchive.lendingPoolOpeningBalance));
  const remoteCollections = result.candidate ? toRemoteCollections(result.candidate) : null;
  const targetCounts = remoteCollections
    ? Object.fromEntries(SYNC_COLLECTIONS.map(collection => [collection, remoteCollections[collection].length]))
    : null;
  const targetSettings = result.candidate ? toRemoteSettings(result.candidate) : null;
  const targetSettingsCount = targetSettings
    ? Number(Array.isArray(targetSettings.brokerCashAccountIds) && targetSettings.brokerCashAccountIds.length > 0)
      + Number(targetSettings.lendingPoolOpeningBalance !== null)
    : null;
  const unmappedSettings: string[] = [];
  const sourceBrokerCashIds = Array.isArray(result.sourceArchive.brokerCashAccountIds) ? result.sourceArchive.brokerCashAccountIds : [];
  const targetBrokerCashIds = Array.isArray(targetSettings?.brokerCashAccountIds) ? targetSettings.brokerCashAccountIds : [];
  if (JSON.stringify(sourceBrokerCashIds) !== JSON.stringify(targetBrokerCashIds)) unmappedSettings.push("brokerCashAccountIds");
  if (isRecord(result.sourceArchive.lendingPoolOpeningBalance) && targetSettings?.lendingPoolOpeningBalance === null) {
    unmappedSettings.push("lendingPoolOpeningBalance");
  }
  const nestedRepaymentCount = countNestedRepayments(result.sourceArchive.lendingLoans);
  const targetNestedRepaymentCount = remoteCollections ? countNestedRepayments(remoteCollections.lendingLoans) : 0;
  const retainedLocalAuditCount = result.candidate ? result.candidate.auditLog.length : null;
  const sourceRecordCount = total(sourceCounts) + nestedRepaymentCount;
  const targetRecordCount = targetCounts ? total(targetCounts) + targetNestedRepaymentCount : null;
  const blockingCount = result.issues.filter(item => item.severity === "error").length;
  const warningCount = result.issues.filter(item => item.severity === "warning").length;
  return {
    manifestVersion: MIGRATION_MANIFEST_VERSION,
    mapperVersion,
    generatedAt,
    source: {
      sha256: await sha256(exactSourceBytes),
      byteLength: exactSourceBytes.byteLength,
      updatedAt: typeof result.sourceArchive._backupUpdatedAt === "string" ? result.sourceArchive._backupUpdatedAt : null,
      collectionCounts: sourceCounts,
      nestedRepaymentCount,
      settingsCount: sourceSettingsCount,
      totalRecordCount: sourceRecordCount
    },
    target: { collectionCounts: targetCounts, nestedRepaymentCount: targetNestedRepaymentCount, settingsCount: targetSettingsCount, retainedLocalAuditCount, totalRecordCount: targetRecordCount },
    diagnostics: {
      blockingCount, warningCount,
      issues: result.issues.map(({ severity, collection, field, code, message }) => ({ severity, collection, ...(field ? { field } : {}), code, message })),
      unmappedSettings
    },
    // This is a manifest-level gate only. The authenticated live atomic preflight and
    // production runner independently revalidate the workspace immediately before submission.
    // Warnings remain non-blocking when their source data is explicitly preserved in the archive.
    importEligible: Boolean(result.candidate) && blockingCount === 0 && unmappedSettings.length === 0
  };
}

/** Re-fingerprint the exact file immediately before any future migration action. */
export async function verifyMigrationSourceFingerprint(sourceText: string | Uint8Array, expectedSha256: string): Promise<boolean> {
  if (!/^[a-f0-9]{64}$/.test(expectedSha256)) return false;
  return (await sha256(sourceText)) === expectedSha256;
}

export type RollbackCheckpointResult = Readonly<{
  checkpoint: Omit<LocalCheckpoint, "payload">;
  payloadSha256: string;
}>;

function recordCountFromEnvelope(payload: string): { updatedAt: string; recordCount: number } {
  let parsed: unknown;
  try { parsed = JSON.parse(payload); } catch { throw new Error("The pre-import workspace export is not valid JSON."); }
  if (!isRecord(parsed) || parsed.schemaVersion !== 1 || typeof parsed.updatedAt !== "string" || !isRecord(parsed.data)) {
    throw new Error("A supported version 1 workspace export is required before migration.");
  }
  const count = Object.values(parsed.data).reduce<number>((sum, item) =>
    sum + (Array.isArray(item) ? item.length : item !== null && typeof item === "object" ? 1 : 0), 0);
  return { updatedAt: parsed.updatedAt, recordCount: count };
}

/**
 * Saves and reads back a verified same-device rollback checkpoint.
 * This helper never uploads data and never modifies the active workspace.
 */
export async function createVerifiedMigrationRollbackCheckpoint(args: {
  payload: string;
  scope: string;
  provider?: BackupProvider;
  createdAt?: string;
  id?: string;
}): Promise<RollbackCheckpointResult> {
  const { payload, scope, provider = localBackupProvider } = args;
  if (!scope.trim()) throw new TypeError("A workspace-specific recovery scope is required.");
  const envelope = recordCountFromEnvelope(payload);
  const createdAt = args.createdAt ?? new Date().toISOString();
  const id = args.id ?? `migration-rollback:${scope}:${createdAt}:${globalThis.crypto.randomUUID()}`;
  if (await provider.read(id)) throw new Error("A rollback checkpoint with this ID already exists; refusing to overwrite it.");
  const payloadSha256 = await sha256(payload);
  const checkpoint: LocalCheckpoint = {
    id, scope, createdAt, workspaceUpdatedAt: envelope.updatedAt,
    recordCount: envelope.recordCount, payload
  };
  await provider.save(checkpoint);
  const verified = await provider.read(id);
  if (!verified || verified.scope !== scope || verified.payload !== payload
    || verified.recordCount !== envelope.recordCount || await sha256(verified.payload) !== payloadSha256) {
    throw new Error("The pre-import rollback checkpoint could not be verified. Migration must not continue.");
  }
  const metadata = {
    id: verified.id, scope: verified.scope, createdAt: verified.createdAt,
    workspaceUpdatedAt: verified.workspaceUpdatedAt, recordCount: verified.recordCount
  };
  return { checkpoint: metadata, payloadSha256 };
}

/**
 * Restores a verified checkpoint only after first saving a guard checkpoint
 * for the current workspace. The restore callback must validate the payload
 * and perform its own all-or-nothing replacement.
 */
export async function rollbackFromMigrationCheckpoint(args: {
  checkpointId: string;
  expectedCheckpointSha256: string;
  scope: string;
  currentPayload: string;
  provider?: BackupProvider;
  restore: (payload: string) => void | Promise<void>;
  createdAt?: string;
}): Promise<RollbackCheckpointResult> {
  const provider = args.provider ?? localBackupProvider;
  if (!args.scope.trim()) throw new TypeError("A workspace-specific recovery scope is required.");
  if (typeof args.restore !== "function") throw new TypeError("A validated restore callback is required.");
  const checkpoint = await provider.read(args.checkpointId);
  if (!checkpoint || checkpoint.scope !== args.scope) {
    throw new Error("The selected rollback checkpoint is missing or belongs to another workspace.");
  }
  recordCountFromEnvelope(checkpoint.payload);
  if (!await verifyMigrationSourceFingerprint(checkpoint.payload, args.expectedCheckpointSha256)) {
    throw new Error("The selected rollback checkpoint fingerprint does not match. Restore was blocked.");
  }
  const guard = await createVerifiedMigrationRollbackCheckpoint({
    payload: args.currentPayload,
    scope: args.scope,
    provider,
    createdAt: args.createdAt
  });
  // The caller's restore function is invoked only after the current state is safely checkpointed.
  await args.restore(checkpoint.payload);
  return guard;
}
