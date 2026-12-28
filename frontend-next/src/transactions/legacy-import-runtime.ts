import { getWorkspaceAuditEvents, getWorkspaceIdempotencyResult, getWorkspaceSnapshot, mutateWorkspaceExact, type WorkspaceAuditEvent, type WorkspaceSnapshotResponse } from "../auth/workspace-api";
import {
  buildWorkspaceChanges, buildWorkspaceSettingsChanges, fromRemoteSnapshot,
  toRemoteCollections, toRemoteSettings
} from "../auth/workspace-sync";
import { localBackupProvider, type BackupProvider } from "../backup/backup-manager";
import { reconcileWorkspaceSnapshots } from "./legacy-import-financial-projection";
import type { WorkspaceSnapshot } from "./store";
import type { ImportIdempotencyResult, ImportRemoteSnapshot, LegacyImportRuntime } from "./legacy-import-orchestrator";

type RemoteValue = Readonly<{
  snapshot: WorkspaceSnapshot;
  response: WorkspaceSnapshotResponse;
}>;

export type LegacyImportWorkspaceControls = Readonly<{
  freezeWorkspace(): Promise<void>;
  resumeWorkspace(): Promise<void>;
  keepWorkspaceBlocked(reason: string): Promise<void>;
}>;

export type LegacyImportRuntimeDependencies = Readonly<{
  getSnapshot?: (workspaceId: string) => Promise<WorkspaceSnapshotResponse>;
  mutateExact?: (workspaceId: string, body: string) => Promise<unknown>;
  lookupIdempotency?: (workspaceId: string, key: string) => Promise<{
    status: "not_found_now" | "expired" | "in_progress" | "committed" | "rejected";
    requestSha256?: string;
  }>;
  getAuditEvents?: (workspaceId: string, limit: number) => Promise<{ workspaceId: string; events: WorkspaceAuditEvent[] }>;
  backupProvider?: BackupProvider;
}>;

function stable(value: unknown): string {
  if (value === undefined) return '"[undefined]"';
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return "[" + value.map(stable).join(",") + "]";
  const row = value as Record<string, unknown>;
  return "{" + Object.keys(row).sort().map(key => JSON.stringify(key) + ":" + stable(row[key])).join(",") + "}";
}

function sameWorkspace(a: WorkspaceSnapshot, b: WorkspaceSnapshot): boolean {
  return stable(toRemoteCollections(a)) === stable(toRemoteCollections(b))
    && stable(toRemoteSettings(a)) === stable(toRemoteSettings(b));
}

function auditAction(operation: "insert" | "update" | "delete"): "create" | "update" | "delete" {
  return operation === "insert" ? "create" : operation;
}

function expectedAuditEvents(args: {
  before: WorkspaceSnapshot;
  candidate: WorkspaceSnapshot;
  revisions: Record<string, number>;
  settingsBefore: Record<string, unknown>;
}): Array<{ entityType: string; entityId: string; action: "create" | "update" | "delete"; after: unknown }> {
  const before = toRemoteCollections(args.before);
  const candidate = toRemoteCollections(args.candidate);
  const changes = buildWorkspaceChanges(before, candidate, args.revisions);
  const expected: Array<{ entityType: string; entityId: string; action: "create" | "update" | "delete"; after: unknown }> = changes.map(change => ({
    entityType: change.collection,
    entityId: change.recordId,
    action: auditAction(change.operation),
    after: change.operation === "delete" ? null : change.payload
  }));
  const settings = buildWorkspaceSettingsChanges(args.settingsBefore, toRemoteSettings(args.candidate));
  for (const setting of settings) {
    expected.push({
      entityType: "workspace-setting",
      entityId: setting.key,
      action: setting.operation === "delete" ? "delete" : setting.expectedPresent ? "update" : "create",
      after: setting.operation === "delete" ? null : setting.value
    });
  }
  return expected;
}

function hasExpectedAuditEvents(events: readonly WorkspaceAuditEvent[], expected: ReturnType<typeof expectedAuditEvents>, createdAt: string): boolean {
  const afterStart = events.filter(event => Date.parse(event.timestamp) >= Date.parse(createdAt));
  return expected.every(item => afterStart.some(event =>
    event.entityType === item.entityType && event.entityId === item.entityId &&
    event.action === item.action && stable(event.after) === stable(item.after)
  ));
}

/**
 * Binds the tested one-shot coordinator to the existing authenticated workspace
 * API and same-device checkpoint store. Callers must supply UI/sync freeze
 * controls; no import UI is enabled by constructing this adapter.
 */
export function createLegacyImportWorkspaceRuntime(args: {
  workspaceId: string;
  expectedPreImportRevision: number;
  expectedPreImportSnapshot: WorkspaceSnapshot;
  candidate: WorkspaceSnapshot;
  checkpointScope: string;
  importCreatedAt: string;
  preImportRevisions: Record<string, number>;
  controls: LegacyImportWorkspaceControls;
  dependencies?: LegacyImportRuntimeDependencies;
}): LegacyImportRuntime {
  const dependencies = args.dependencies ?? {};
  const getSnapshot = dependencies.getSnapshot ?? getWorkspaceSnapshot<WorkspaceSnapshotResponse>;
  const mutateExact = dependencies.mutateExact ?? mutateWorkspaceExact;
  const lookup = dependencies.lookupIdempotency ?? (async (workspaceId, key) => {
    const result = await getWorkspaceIdempotencyResult(workspaceId, key);
    return { status: result.status, ...(result.requestSha256 ? { requestSha256: result.requestSha256 } : {}) };
  });
  const getAudit = dependencies.getAuditEvents ?? getWorkspaceAuditEvents;
  const backup = dependencies.backupProvider ?? localBackupProvider;

  async function readRemote(): Promise<RemoteValue> {
    const response = await getSnapshot(args.workspaceId);
    if (response.workspaceId !== args.workspaceId) throw new Error("The secure workspace returned a different workspace identity.");
    const snapshot = fromRemoteSnapshot(response, args.expectedPreImportSnapshot.auditLog);
    const value = { snapshot, response };
    return value;
  }

  return {
    freezeWorkspace: () => args.controls.freezeWorkspace(),
    resumeWorkspace: () => args.controls.resumeWorkspace(),
    keepWorkspaceBlocked: reason => args.controls.keepWorkspaceBlocked(reason),

    async verifyPreImportCheckpoint(checkpointId, expectedSha256) {
      const checkpoint = await backup.read(checkpointId);
      if (!checkpoint || checkpoint.scope !== args.checkpointScope || !/^[a-f0-9]{64}$/.test(expectedSha256)) return false;
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(checkpoint.payload));
      const actual = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
      return actual === expectedSha256;
    },

    async readWorkspace(): Promise<ImportRemoteSnapshot> {
      const remote = await readRemote();
      return {
        workspaceId: remote.response.workspaceId,
        revision: remote.response.workspaceRevision,
        value: remote
      };
    },

    async submitAtomicMutation(input) {
      if (input.workspaceId !== args.workspaceId || input.expectedRevision !== args.expectedPreImportRevision) {
        throw new Error("The mutation does not match the prepared workspace revision.");
      }
      await mutateExact(args.workspaceId, input.exactRequestBody);
    },

    async lookupIdempotency(input): Promise<ImportIdempotencyResult> {
      if (input.workspaceId !== args.workspaceId) return { status: "unavailable" };
      return lookup(input.workspaceId, input.idempotencyKey);
    },

    async reconcile(input) {
      const remote = input.remote.value as RemoteValue;
      if (!remote?.snapshot || !remote.response) throw new Error("A complete remote workspace snapshot is required for reconciliation.");
      const audit = await getAudit(args.workspaceId, 200);
      if (audit.workspaceId !== args.workspaceId) throw new Error("Audit history belongs to a different workspace.");
      const expected = expectedAuditEvents({
        before: args.expectedPreImportSnapshot,
        candidate: args.candidate,
        revisions: args.preImportRevisions,
        settingsBefore: toRemoteSettings(args.expectedPreImportSnapshot)
      });
      const auditEventPresent = hasExpectedAuditEvents(audit.events, expected, args.importCreatedAt);
      const result = await reconcileWorkspaceSnapshots({
        expectedWorkspaceId: args.workspaceId,
        remoteWorkspaceId: remote.response.workspaceId,
        remoteWorkspaceRevision: remote.response.workspaceRevision,
        commitAuditEventPresent: auditEventPresent,
        candidate: args.candidate,
        remote: remote.snapshot,
        candidateSettings: toRemoteSettings(args.candidate),
        remoteSettings: { ...toRemoteSettings(remote.snapshot), ...(remote.response.settings ?? {}) }
      });
      return { matches: result.reconciled, auditEventPresent: result.auditEventPresent };
    },

    async matchesPreImportSnapshot(remote) {
      const value = remote.value as RemoteValue;
      return remote.workspaceId === args.workspaceId
        && remote.revision === args.expectedPreImportRevision
        && value?.snapshot !== undefined
        && sameWorkspace(value.snapshot, args.expectedPreImportSnapshot);
    },

    async containsCandidateSnapshot(remote) {
      const value = remote.value as RemoteValue;
      return remote.workspaceId === args.workspaceId && value?.snapshot !== undefined
        && sameWorkspace(value.snapshot, args.candidate);
    }
  };
}

/** Build the one exact request body that must be hashed and journalled before submission. */
export function buildLegacyImportMutationBody(args: {
  workspaceId: string;
  preImportRevision: number;
  preImportSnapshot: WorkspaceSnapshot;
  candidate: WorkspaceSnapshot;
  revisions: Record<string, number>;
  settingsBefore: Record<string, unknown>;
  idempotencyKey: string;
}): { body: string; changeCount: number } {
  if (!args.workspaceId || !Number.isSafeInteger(args.preImportRevision) || args.preImportRevision < 1) {
    throw new TypeError("A valid workspace and pre-import revision are required.");
  }
  const before = toRemoteCollections(args.preImportSnapshot);
  const after = toRemoteCollections(args.candidate);
  const changes = buildWorkspaceChanges(before, after, args.revisions);
  const settings = buildWorkspaceSettingsChanges(args.settingsBefore, toRemoteSettings(args.candidate));
  const total = changes.length + settings.length;
  if (total < 1 || total > 100) throw new Error("The full import must contain between 1 and 100 atomic changes; it will not be chunked.");
  const mutation = {
    expectedWorkspaceRevision: args.preImportRevision,
    changes,
    ...(settings.length ? { settings } : {}),
    idempotencyKey: args.idempotencyKey
  };
  const body = JSON.stringify(mutation);
  const bytes = new TextEncoder().encode(body).byteLength;
  if (bytes > 256 * 1024) throw new Error("The exact atomic import request exceeds the 256 KiB limit; it will not be chunked.");
  return { body, changeCount: total };
}
