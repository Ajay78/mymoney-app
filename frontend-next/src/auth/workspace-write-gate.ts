export type WorkspaceWriteLock = { reason: string; acquiredAt: string };
type Listener = (lock: WorkspaceWriteLock | null) => void;

let active: WorkspaceWriteLock | null = null;
let owner: symbol | null = null;
let trustedWriteBypassDepth = 0;
const listeners = new Set<Listener>();

function publish() {
  for (const listener of listeners) listener(active);
}

export function getWorkspaceWriteLock(): WorkspaceWriteLock | null {
  return active;
}

export function subscribeWorkspaceWriteLock(listener: Listener): () => void {
  listeners.add(listener);
  listener(active);
  return () => listeners.delete(listener);
}

/** Acquire the single-owner write barrier. The returned release function is idempotent. */
export function acquireWorkspaceWriteLock(reason: string): () => void {
  const detail = reason.trim();
  if (!detail) throw new TypeError("A workspace write-lock reason is required.");
  if (active || owner) throw new Error("Another exclusive workspace operation already holds the write lock.");
  const token = Symbol(detail);
  owner = token;
  active = { reason: detail, acquiredAt: new Date().toISOString() };
  publish();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (owner !== token) return;
    owner = null;
    active = null;
    publish();
  };
}

/** Fail closed at the shared persistence boundary while an exclusive operation is active. */
/** Internal sync hydration may update the local mirror while user writes remain locked. */
export function withTrustedWorkspaceWrite<T>(operation: () => T): T {
  trustedWriteBypassDepth += 1;
  try { return operation(); }
  finally { trustedWriteBypassDepth -= 1; }
}

export function assertWorkspaceWritable(): void {
  if (active && trustedWriteBypassDepth === 0) {
    throw new Error("Workspace is temporarily read-only: " + active.reason + ". Try again when the exclusive operation has finished.");
  }
}
