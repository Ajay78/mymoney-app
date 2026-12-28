import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

type TestJournalRecord = {
  schemaVersion: 1; scopeKey: string; ownerId: string; workspaceId: string; importId: string;
  idempotencyKey: string; requestSha256: string; sourceSha256: string; checkpointId: string;
  checkpointSha256: string; mapperVersion: string; preImportRevision: number;
  preImportRevisions: Record<string, number>; expectedCollectionCounts: Record<string, number>;
  status: "prepared" | "submitted" | "unknown" | "committed" | "not_committed" | "needs_manual_recovery";
  createdAt: string; updatedAt: string; reason?: string;
};

const mocks = vi.hoisted(() => ({
  records: [] as TestJournalRecord[],
  listJournals: vi.fn(async () => [] as TestJournalRecord[]),
  readCheckpoint: vi.fn(),
  verifyFingerprint: vi.fn(),
  parseSnapshot: vi.fn(),
  buildBody: vi.fn(),
  hashRequest: vi.fn(),
  getCurrentWorkspace: vi.fn(),
  getIdempotencyResult: vi.fn(),
  createRuntime: vi.fn(),
  createControls: vi.fn(),
  createPrepared: vi.fn(),
  execute: vi.fn(),
  inspectStartup: vi.fn()
}));

vi.mock("../auth/workspace-api", () => ({ getCurrentWorkspace: mocks.getCurrentWorkspace, getWorkspaceIdempotencyResult: mocks.getIdempotencyResult }));
vi.mock("../auth/workspace-sync", () => ({ toRemoteSettings: () => ({}) }));
vi.mock("../auth/workspace-write-gate", () => ({
  getWorkspaceWriteLock: () => null,
  acquireWorkspaceWriteLock: () => () => undefined
}));
vi.mock("../backup/backup-manager", () => ({ readLocalCheckpoint: mocks.readCheckpoint }));
vi.mock("./legacy-import-runtime", () => ({
  buildLegacyImportMutationBody: mocks.buildBody,
  createLegacyImportWorkspaceRuntime: mocks.createRuntime
}));
vi.mock("./legacy-import-exclusive-controls", () => ({ createLegacyImportExclusiveControls: mocks.createControls }));
vi.mock("./legacy-import-journal", () => ({
  createPreparedImportJournal: mocks.createPrepared,
  IndexedDbImportJournalStore: class {},
  PersistentImportJournal: class {}
}));
vi.mock("./legacy-import-orchestrator", () => ({ executeLegacyImportOnce: mocks.execute }));
vi.mock("./legacy-import-recovery", () => ({ sha256ImportRequest: mocks.hashRequest }));
vi.mock("./legacy-migration-safety", () => ({ verifyMigrationSourceFingerprint: mocks.verifyFingerprint }));
vi.mock("./store", () => ({
  parseWorkspaceBackupSnapshot: mocks.parseSnapshot,
  WORKSPACE_STORAGE_KEY: "test-workspace"
}));
vi.mock("./legacy-import-startup-recovery", () => ({
  inspectLegacyImportRecoveryAtStartup: mocks.inspectStartup,
  listUnresolvedImportJournals: mocks.listJournals
}));

import LegacyImportRecoveryPanel from "./LegacyImportRecoveryPanel";

const hash = "a".repeat(64);
const record = (status: TestJournalRecord["status"]): TestJournalRecord => ({
  schemaVersion: 1, scopeKey: '["owner-test","workspace-test","import-test"]',
  ownerId: "owner-test", workspaceId: "workspace-test", importId: "import-test",
  idempotencyKey: "idem-test", requestSha256: hash, sourceSha256: "b".repeat(64),
  checkpointId: "checkpoint-test", checkpointSha256: "c".repeat(64),
  mapperVersion: "fm01k-legacy-v1", preImportRevision: 7,
  preImportRevisions: { accounts: 2 }, expectedCollectionCounts: { accounts: 1 },
  status, createdAt: "2026-12-27T10:00:00.000Z", updatedAt: "2026-12-27T10:01:00.000Z"
});
const preview = { candidate: { accounts: [], auditLog: [] }, issues: [] } as unknown as import("./legacy-migration").LegacyMigrationResult;
const manifest = {
  mapperVersion: "fm01k-legacy-v1",
  source: { sha256: "b".repeat(64) },
  target: { collectionCounts: { accounts: 1 } },
  diagnostics: { blockingCount: 0 }
} as unknown as import("./legacy-migration-safety").MigrationDryRunManifest;

describe("legacy import recovery panel", () => {
  beforeEach(() => {
    mocks.records = [record("unknown")];
    mocks.listJournals.mockImplementation(async () => mocks.records);
    mocks.readCheckpoint.mockResolvedValue({ id: "checkpoint-test", scope: "legacy-migration:owner-test:workspace-test", payload: "checkpoint" });
    mocks.verifyFingerprint.mockResolvedValue(true);
    mocks.parseSnapshot.mockReturnValue({ accounts: [], auditLog: [] });
    mocks.buildBody.mockReturnValue({ body: "exact-request-body", changeCount: 1 });
    mocks.hashRequest.mockResolvedValue(hash);
    mocks.getCurrentWorkspace.mockResolvedValue({ ownerId: "owner-test", role: "owner", workspaceId: "workspace-test", workspaceRevision: 9 });
    mocks.getIdempotencyResult.mockResolvedValue({ workspaceId: "workspace-test", idempotencyKey: "idem-test", status: "committed", requestSha256: hash });
    mocks.createRuntime.mockReturnValue({});
    mocks.createControls.mockReturnValue({ keepWorkspaceBlocked: vi.fn(), resumeWorkspace: vi.fn(), freezeWorkspace: vi.fn() });
    mocks.createPrepared.mockReturnValue(record("prepared"));
    mocks.execute.mockImplementation(async () => {
      mocks.records = [];
      return { status: "committed", journal: record("committed") };
    });
    mocks.inspectStartup.mockResolvedValue({ status: "clear" });
  });

  afterEach(() => cleanup());

  it("rebuilds matching source/checkpoint/request evidence and checks outcome without a new submission", async () => {
    render(<LegacyImportRecoveryPanel preview={preview} manifest={manifest} />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Check original server outcome" })).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Check original server outcome" }));
    await waitFor(() => expect(mocks.execute).toHaveBeenCalledTimes(1));
    expect(mocks.execute).toHaveBeenCalledWith(expect.objectContaining({
      exactRequestBody: "exact-request-body",
      changeCount: 1,
      record: expect.objectContaining({ status: "prepared" })
    }));
    expect(mocks.createRuntime).toHaveBeenCalled();
    await waitFor(() => expect(screen.getByText(/verified as committed/i)).toBeInTheDocument());
  });

  it("uses only a read-only server lookup when the local rollback checkpoint is missing", async () => {
    mocks.readCheckpoint.mockResolvedValue(null);
    render(<LegacyImportRecoveryPanel preview={preview} manifest={manifest} />);
    await waitFor(() => expect(screen.getByText(/server reports that the original request committed/i)).toBeInTheDocument());
    expect(mocks.getIdempotencyResult).toHaveBeenCalledWith("workspace-test", "idem-test");
    expect(mocks.execute).not.toHaveBeenCalled();
    expect(screen.getByText(/full reconciliation cannot be completed without the checkpoint/i)).toBeInTheDocument();
  });

  it("performs a read-only server lookup for a manual-recovery journal without retrying or unlocking", async () => {
    mocks.records = [{ ...record("needs_manual_recovery"), reason: "Checkpoint verification failed." }];
    render(<LegacyImportRecoveryPanel preview={preview} manifest={manifest} />);
    await waitFor(() => expect(screen.getByText(/manual-recovery journal inspected using a read-only server lookup/i)).toBeInTheDocument());
    expect(mocks.getIdempotencyResult).toHaveBeenCalledWith("workspace-test", "idem-test");
    expect(screen.getByText(/server reports that the original request committed/i)).toBeInTheDocument();
    expect(screen.getByText(/Saved recovery reason: Checkpoint verification failed/i)).toBeInTheDocument();
    expect(mocks.execute).not.toHaveBeenCalled();
    expect(mocks.createRuntime).not.toHaveBeenCalled();
  });

  it("does not offer an outcome check for a merely prepared journal", async () => {
    mocks.records = [record("prepared")];
    render(<LegacyImportRecoveryPanel preview={preview} manifest={manifest} />);
    await waitFor(() => expect(screen.getByText(/only prepared; no submission is recorded/i)).toBeInTheDocument());
    expect(screen.queryByRole("button", { name: "Check original server outcome" })).not.toBeInTheDocument();
    expect(mocks.execute).not.toHaveBeenCalled();
  });

  it("does not reconstruct recovery when the source fingerprint differs", async () => {
    const differentManifest = { ...manifest, source: { ...manifest.source, sha256: "d".repeat(64) } } as unknown as import("./legacy-migration-safety").MigrationDryRunManifest;
    render(<LegacyImportRecoveryPanel preview={preview} manifest={differentManifest} />);
    await waitFor(() => expect(screen.getByText(/does not match an unresolved import journal/i)).toBeInTheDocument());
    expect(mocks.execute).not.toHaveBeenCalled();
  });
});
