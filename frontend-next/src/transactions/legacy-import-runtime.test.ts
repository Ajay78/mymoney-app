import { describe, expect, it, vi } from "vitest";
import { sha256ImportRequest } from "./legacy-import-recovery";
import { createFullTestSnapshot } from "./test-fixtures";
import { toRemoteCollections, toRemoteSettings } from "../auth/workspace-sync";
import {
  buildLegacyImportMutationBody,
  createLegacyImportWorkspaceRuntime
} from "./legacy-import-runtime";

describe("legacy import runtime adapter", () => {
  it("builds one exact bounded atomic mutation body", () => {
    const before = createFullTestSnapshot();
    const candidate = structuredClone(before);
    candidate.transactions[0].amount += 100;
    const result = buildLegacyImportMutationBody({
      workspaceId: "synthetic-workspace",
      preImportRevision: 7,
      preImportSnapshot: before,
      candidate,
      revisions: { "transactions:test-tx-salary": 3 },
      settingsBefore: toRemoteSettings(before),
      idempotencyKey: "synthetic-idempotency-key"
    });
    const parsed = JSON.parse(result.body);
    expect(result.changeCount).toBe(1);
    expect(parsed.expectedWorkspaceRevision).toBe(7);
    expect(parsed.idempotencyKey).toBe("synthetic-idempotency-key");
    expect(parsed.changes).toHaveLength(1);
    expect(new TextEncoder().encode(result.body).byteLength).toBeLessThanOrEqual(256 * 1024);
  });

  it("binds checkpoint verification, workspace reads and exact idempotency lookup", async () => {
    const before = createFullTestSnapshot();
    const candidate = structuredClone(before);
    candidate.transactions[0].amount += 100;
    const checkpointPayload = JSON.stringify({ synthetic: "rollback" });
    const checkpointHash = await sha256ImportRequest(checkpointPayload);
    const response = {
      workspaceId: "synthetic-workspace",
      role: "owner" as const,
      workspaceRevision: 7,
      collections: toRemoteCollections(before),
      revisions: { "transactions:test-tx-salary": 3 },
      settings: toRemoteSettings(before),
      diagnostics: { valid: true, structural: [], financial: [] }
    };
    const controls = {
      freezeWorkspace: vi.fn(async () => undefined),
      resumeWorkspace: vi.fn(async () => undefined),
      keepWorkspaceBlocked: vi.fn(async () => undefined)
    };
    const runtime = createLegacyImportWorkspaceRuntime({
      workspaceId: "synthetic-workspace",
      expectedPreImportRevision: 7,
      expectedPreImportSnapshot: before,
      candidate,
      checkpointScope: "workspace:synthetic-workspace",
      importCreatedAt: "2026-12-27T10:00:00.000Z",
      preImportRevisions: response.revisions,
      controls,
      dependencies: {
        getSnapshot: async () => response,
        mutateExact: vi.fn(async () => ({ applied: true })),
        lookupIdempotency: async () => ({ status: "not_found_now", requestSha256: checkpointHash }),
        getAuditEvents: async () => ({ workspaceId: "synthetic-workspace", events: [] }),
        backupProvider: {
          id: "synthetic",
          label: "Synthetic",
          save: async () => undefined,
          list: async () => [],
          read: async () => ({
            id: "checkpoint-1", scope: "workspace:synthetic-workspace",
            createdAt: "2026-12-27T10:00:00.000Z", workspaceUpdatedAt: "2026-12-27T09:59:00.000Z",
            recordCount: 1, payload: checkpointPayload
          })
        }
      }
    });
    expect(await runtime.verifyPreImportCheckpoint("checkpoint-1", checkpointHash)).toBe(true);
    const remote = await runtime.readWorkspace();
    expect(remote).toMatchObject({ workspaceId: "synthetic-workspace", revision: 7 });
    expect(await runtime.matchesPreImportSnapshot(remote)).toBe(true);
    expect(await runtime.containsCandidateSnapshot(remote)).toBe(false);
    await expect(runtime.lookupIdempotency({
      workspaceId: "synthetic-workspace", idempotencyKey: "synthetic-key"
    })).resolves.toMatchObject({ status: "not_found_now", requestSha256: checkpointHash });
  });

  it("rejects a remote workspace identity mismatch", async () => {
    const snapshot = createFullTestSnapshot();
    const runtime = createLegacyImportWorkspaceRuntime({
      workspaceId: "expected-workspace",
      expectedPreImportRevision: 1,
      expectedPreImportSnapshot: snapshot,
      candidate: snapshot,
      checkpointScope: "workspace:expected-workspace",
      importCreatedAt: "2026-12-27T10:00:00.000Z",
      preImportRevisions: {},
      controls: {
        freezeWorkspace: async () => undefined,
        resumeWorkspace: async () => undefined,
        keepWorkspaceBlocked: async () => undefined
      },
      dependencies: {
        getSnapshot: async () => ({
          workspaceId: "other-workspace",
          role: "owner",
          workspaceRevision: 1,
          collections: toRemoteCollections(snapshot),
          revisions: {},
          settings: toRemoteSettings(snapshot)
        })
      }
    });
    await expect(runtime.readWorkspace()).rejects.toThrow(/different workspace identity/i);
  });
});
