import { acquireWorkspaceWriteLock, getWorkspaceWriteLock } from "../auth/workspace-write-gate";
import {
  keepWorkspaceSyncBlockedForExclusiveOperation,
  resumeWorkspaceSyncAfterExclusiveOperation
} from "../auth/workspace-sync-runtime";
import { IndexedDbImportJournalStore, PersistentImportJournal, type ImportJournalRecord } from "./legacy-import-journal";

export type StartupImportRecoveryResult =
  | Readonly<{ status: "clear" }>
  | Readonly<{ status: "blocked"; unresolvedCount: number | null; reason: string }>;

export type StartupImportRecoveryDependencies = Readonly<{
  acquireWriteLock?: (reason: string) => () => void;
  getWriteLock?: () => { reason: string } | null;
  keepSyncBlocked?: (reason: string) => Promise<void>;
  resumeSync?: () => Promise<void>;
}>;

/**
 * Rehydrates the client-side safety barriers before authenticated workspace
 * sync can start. Any non-terminal durable journal (including prepared) or
 * journal-storage failure blocks editing and sync. Only an empty, successfully
 * enumerated journal may release a lock acquired by this gate.
 */
export class StartupImportRecoveryGate {
  private releaseWriteLock: (() => void) | null = null;
  private readonly acquire: (reason: string) => () => void;
  private readonly currentLock: () => { reason: string } | null;
  private readonly keepBlocked: (reason: string) => Promise<void>;
  private readonly resume: () => Promise<void>;

  constructor(
    private readonly listUnresolved: () => Promise<ImportJournalRecord[]>,
    dependencies: StartupImportRecoveryDependencies = {}
  ) {
    this.acquire = dependencies.acquireWriteLock ?? acquireWorkspaceWriteLock;
    this.currentLock = dependencies.getWriteLock ?? getWorkspaceWriteLock;
    this.keepBlocked = dependencies.keepSyncBlocked ?? keepWorkspaceSyncBlockedForExclusiveOperation;
    this.resume = dependencies.resumeSync ?? resumeWorkspaceSyncAfterExclusiveOperation;
  }

  async inspect(): Promise<StartupImportRecoveryResult> {
    let unresolved: ImportJournalRecord[];
    try {
      unresolved = await this.listUnresolved();
    } catch {
      return this.block(
        "Local import recovery records could not be inspected. Editing and sync remain paused until recovery storage is available.",
        null
      );
    }

    if (unresolved.length) {
      const latest = unresolved[0];
      const reason = "A previous import has an unresolved recovery journal (" + latest.status +
        "). Review its recovery evidence before editing or syncing.";
      return this.block(reason, unresolved.length);
    }

    if (this.releaseWriteLock) {
      try {
        await this.resume();
      } catch {
        const reason = "The import recovery journal is clear, but workspace sync could not safely resume. Editing remains paused.";
        try { await this.keepBlocked(reason); } catch { /* retain the write lock */ }
        return { status: "blocked", unresolvedCount: 0, reason };
      }
      this.releaseWriteLock();
      this.releaseWriteLock = null;
    }
    return { status: "clear" };
  }

  private async block(reason: string, unresolvedCount: number | null): Promise<StartupImportRecoveryResult> {
    if (!this.releaseWriteLock && !this.currentLock()) {
      try { this.releaseWriteLock = this.acquire(reason); }
      catch { /* another exclusive operation already owns the shared lock */ }
    }
    try {
      await this.keepBlocked(reason);
    } catch {
      return {
        status: "blocked",
        unresolvedCount,
        reason: reason + " The sync barrier also reported an error; keep this workspace closed to edits."
      };
    }
    return { status: "blocked", unresolvedCount, reason };
  }
}

export function listUnresolvedImportJournals(): Promise<ImportJournalRecord[]> {
  return new PersistentImportJournal(new IndexedDbImportJournalStore()).listUnresolved();
}

const startupRecoveryGate = new StartupImportRecoveryGate(listUnresolvedImportJournals);

/** Must complete before connectWorkspaceSync is allowed to hydrate or drain. */
export function inspectLegacyImportRecoveryAtStartup(): Promise<StartupImportRecoveryResult> {
  return startupRecoveryGate.inspect();
}
