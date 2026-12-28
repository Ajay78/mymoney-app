import {
  freezeWorkspaceSyncForExclusiveOperation,
  keepWorkspaceSyncBlockedForExclusiveOperation,
  resumeWorkspaceSyncAfterExclusiveOperation
} from "../auth/workspace-sync-runtime";
import { acquireWorkspaceWriteLock } from "../auth/workspace-write-gate";
import type { LegacyImportWorkspaceControls } from "./legacy-import-runtime";

export type LegacyImportExclusiveControlDependencies = Readonly<{
  acquireWriteLock?: (reason: string) => () => void;
  freezeSync?: (reason: string) => Promise<void>;
  resumeSync?: () => Promise<void>;
  keepSyncBlocked?: (reason: string) => Promise<void>;
}>;

/**
 * Creates the only supported lock ordering for an import attempt:
 * acquire the shared write lock first, then freeze sync. A failed/ambiguous
 * operation retains both locks; only a verified terminal result may resume
 * sync and release local writes.
 *
 * This is deliberately not connected to Settings or personal-data import.
 */
export function createLegacyImportExclusiveControls(
  reason: string,
  dependencies: LegacyImportExclusiveControlDependencies = {}
): LegacyImportWorkspaceControls {
  const detail = reason.trim();
  if (!detail) throw new TypeError("An exclusive import-operation reason is required.");
  const acquire = dependencies.acquireWriteLock ?? acquireWorkspaceWriteLock;
  const freeze = dependencies.freezeSync ?? freezeWorkspaceSyncForExclusiveOperation;
  const resume = dependencies.resumeSync ?? resumeWorkspaceSyncAfterExclusiveOperation;
  const keepBlocked = dependencies.keepSyncBlocked ?? keepWorkspaceSyncBlockedForExclusiveOperation;
  let releaseWriteLock: (() => void) | null = null;

  return {
    async freezeWorkspace() {
      try {
        if (!releaseWriteLock) releaseWriteLock = acquire(detail);
        await freeze(detail);
      } catch (error) {
        try { await keepBlocked("The import could not safely freeze workspace sync."); } catch { /* keep the write lock held */ }
        throw error;
      }
    },

    async resumeWorkspace() {
      if (!releaseWriteLock) throw new Error("The exclusive import write lock is not held.");
      try {
        await resume();
      } catch (error) {
        try { await keepBlocked("Workspace sync could not safely resume after import verification."); } catch { /* keep the write lock held */ }
        throw error;
      }
      releaseWriteLock();
      releaseWriteLock = null;
    },

    async keepWorkspaceBlocked(blockReason: string) {
      try {
        if (!releaseWriteLock) releaseWriteLock = acquire(detail);
      } catch (error) {
        await keepBlocked(blockReason);
        throw error;
      }
      await keepBlocked(blockReason);
    }
  };
}
