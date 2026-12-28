import { getCurrentWorkspace, getWorkspaceSnapshot as getRemoteWorkspaceSnapshot } from "../auth/workspace-api";
import {
  connectWorkspaceSync,
  readWorkspaceImportPreflightState
} from "../auth/workspace-sync-runtime";
import { fromRemoteSnapshot, toRemoteCollections, toRemoteSettings } from "../auth/workspace-sync";
import { createLegacyImportExclusiveControls } from "./legacy-import-exclusive-controls";
import {
  buildLegacyImportMutationBody,
  createLegacyImportWorkspaceRuntime
} from "./legacy-import-runtime";
import { IndexedDbImportJournalStore, PersistentImportJournal, createPreparedImportJournal } from "./legacy-import-journal";
import { executeLegacyImportOnce } from "./legacy-import-orchestrator";
import { sha256ImportRequest } from "./legacy-import-recovery";
import { buildLegacyImportPreflight, type LegacyImportPreflight } from "./legacy-import-preflight";
import {
  createVerifiedMigrationRollbackCheckpoint,
  verifyMigrationSourceFingerprint
} from "./legacy-migration-safety";
import { getWorkspaceSnapshot, hydrateWorkspaceFromRemote, isTestWorkspaceEnabled, serializeWorkspaceBackup, type WorkspaceSnapshot } from "./store";
import { isApprovedSyntheticLegacyFixture } from "./synthetic-legacy-fixture";
import { assertLegacyImportPolicy, type LegacyImportMode } from "./legacy-import-origin-policy";
import { listUnresolvedImportJournals } from "./legacy-import-startup-recovery";

export type SettingsLegacyImportResult = Readonly<{
  outcome: "committed" | "not_committed" | "blocked";
  preflight: LegacyImportPreflight;
  reason?: string;
}>;

function stable(value: unknown): string {
  if (value === undefined) return '"[undefined]"';
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return "[" + value.map(stable).join(",") + "]";
  const row = value as Record<string, unknown>;
  return "{" + Object.keys(row).sort().map(key => JSON.stringify(key) + ":" + stable(row[key])).join(",") + "}";
}

async function runLegacyImportWithPolicy(args: { candidate: WorkspaceSnapshot; sourceBytes: Uint8Array; sourceSha256: string; mapperVersion: string; mapperErrorCount: number; }, mode: LegacyImportMode): Promise<SettingsLegacyImportResult> {
  if (typeof window === "undefined") throw new Error("Legacy migration requires a browser session on the approved My Money origin.");
  assertLegacyImportPolicy({ mode, hostname: window.location.hostname, testDataMode: new URLSearchParams(window.location.search).get("testData") === "1", testWorkspaceEnabled: isTestWorkspaceEnabled(), sourceIsSyntheticFixture: isApprovedSyntheticLegacyFixture(args.sourceBytes) });
  // Never create a fresh import identity while any earlier request is unresolved.
  // A new idempotency key cannot make an ambiguous prior submission safe.
  const unresolvedJournals = await listUnresolvedImportJournals();
  if (unresolvedJournals.length > 0) {
    const latest = unresolvedJournals[0];
    throw new Error("Legacy import is locked: " + unresolvedJournals.length +
      " unresolved recovery journal(s) exist (latest status: " + latest.status +
      ", created: " + latest.createdAt + "). Inspect and conclusively resolve the existing request before starting another import.");
  }
  if (!await verifyMigrationSourceFingerprint(args.sourceBytes, args.sourceSha256)) throw new Error("The selected source file changed after preview. Select it again and rerun the dry run.");
  const owner = await getCurrentWorkspace();
  if (!owner.ownerId || !owner.workspaceId || owner.role !== "owner") throw new Error("An authenticated owner workspace is required for this migration.");
  const live = await readWorkspaceImportPreflightState();
  const remote = await getRemoteWorkspaceSnapshot(owner.workspaceId);
  if (remote.workspaceId !== owner.workspaceId || remote.role !== "owner" || remote.workspaceRevision !== owner.workspaceRevision || remote.workspaceRevision !== live.workspaceRevision) throw new Error("The authenticated workspace changed during preflight. Rerun the dry run before continuing.");
  const localSnapshot = getWorkspaceSnapshot();
  const preImportSnapshot = fromRemoteSnapshot(remote, localSnapshot.auditLog);
  if (stable(toRemoteCollections(localSnapshot)) !== stable(toRemoteCollections(preImportSnapshot)) || stable(toRemoteSettings(localSnapshot)) !== stable(toRemoteSettings(preImportSnapshot))) throw new Error("The device workspace does not exactly match the latest server snapshot. Sync it before migration; no changes were made.");
  const preflight = buildLegacyImportPreflight({ ...live, candidate: args.candidate, sourceFingerprintVerified: true, mapperErrorCount: args.mapperErrorCount, mutationInFlight: live.mutationInFlight });
  if (!preflight.eligible || preflight.changes.total < 1) throw new Error(preflight.blockers.join(" ") || "There are no supported changes to import.");
  const importId = crypto.randomUUID();
  const idempotencyKey = crypto.randomUUID();
  const checkpointScope = "legacy-migration:" + owner.ownerId + ":" + owner.workspaceId;
  const rollback = await createVerifiedMigrationRollbackCheckpoint({ payload: serializeWorkspaceBackup(), scope: checkpointScope });
  const request = buildLegacyImportMutationBody({ workspaceId: owner.workspaceId, preImportRevision: remote.workspaceRevision, preImportSnapshot, candidate: args.candidate, revisions: remote.revisions, settingsBefore: remote.settings ?? {}, idempotencyKey });
  if (!await verifyMigrationSourceFingerprint(args.sourceBytes, args.sourceSha256)) throw new Error("The selected source fingerprint changed before submission. No import was sent.");
  const requestSha256 = await sha256ImportRequest(request.body);
  const expectedCollectionCounts = Object.fromEntries(Object.entries(toRemoteCollections(args.candidate)).map(([name, rows]) => [name, rows.length]));
  const record = createPreparedImportJournal({ ownerId: owner.ownerId, workspaceId: owner.workspaceId, importId, idempotencyKey, requestSha256, sourceSha256: args.sourceSha256, checkpointId: rollback.checkpoint.id, checkpointSha256: rollback.payloadSha256, mapperVersion: args.mapperVersion, preImportRevision: remote.workspaceRevision, preImportRevisions: remote.revisions, expectedCollectionCounts });
  const journal = new PersistentImportJournal(new IndexedDbImportJournalStore());
  const operationLabel = mode === "staging-synthetic" ? "Synthetic staging legacy migration" : "Production legacy financial-data migration";
  const runtime = createLegacyImportWorkspaceRuntime({ workspaceId: owner.workspaceId, expectedPreImportRevision: remote.workspaceRevision, expectedPreImportSnapshot: preImportSnapshot, candidate: args.candidate, checkpointScope, importCreatedAt: record.createdAt, preImportRevisions: remote.revisions, controls: createLegacyImportExclusiveControls(operationLabel) });
  const result = await executeLegacyImportOnce({ journal, record, exactRequestBody: request.body, changeCount: request.changeCount, candidate: args.candidate, runtime });
  if (result.status === "committed") {
    try { await connectWorkspaceSync(getWorkspaceSnapshot, hydrateWorkspaceFromRemote); } catch { /* sync panel can retry; journal remains committed */ }
    return { outcome: "committed", preflight };
  }
  if (result.status === "not_committed") return { outcome: "not_committed", preflight, reason: "The server rejected the request and the original workspace snapshot was verified unchanged." };
  return { outcome: "blocked", preflight, reason: result.reason };
}
export function runSyntheticStagingLegacyImport(args: Parameters<typeof runLegacyImportWithPolicy>[0]): Promise<SettingsLegacyImportResult> { return runLegacyImportWithPolicy(args, "staging-synthetic"); }
export function runProductionLegacyImport(args: Parameters<typeof runLegacyImportWithPolicy>[0]): Promise<SettingsLegacyImportResult> { return runLegacyImportWithPolicy(args, "production-personal"); }
