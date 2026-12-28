import {
  WorkspaceAccessError, authorizeWorkspaceAction, requireVerifiedPrincipal, requireWorkspaceId
} from "./workspace-access.js";

function fail(code, message, status) {
  throw new WorkspaceAccessError(code, message, status);
}

/**
 * Permanently fences one exact workspace mutation key. This is safe against
 * delayed requests because migration 0008 rejects any later idempotency insert
 * for the fenced composite key. D1 serializes the fence statement with the
 * original atomic mutation batch.
 */
export async function terminalizeWorkspaceMutation({
  db, principal, workspaceId, idempotencyKey, requestSha256,
  expectedWorkspaceRevision, now = new Date().toISOString()
}) {
  if (!db || typeof db.prepare !== "function") {
    throw new TypeError("A D1-compatible database binding is required.");
  }
  const verified = requireVerifiedPrincipal(principal);
  requireWorkspaceId(workspaceId);
  if (typeof idempotencyKey !== "string" || !idempotencyKey.trim() || idempotencyKey.length > 200) {
    fail("invalid_request", "A valid idempotency key is required.", 400);
  }
  if (typeof requestSha256 !== "string" || !/^[a-f0-9]{64}$/.test(requestSha256)) {
    fail("invalid_request", "A valid request SHA-256 is required.", 400);
  }
  if (!Number.isSafeInteger(expectedWorkspaceRevision) || expectedWorkspaceRevision < 1) {
    fail("revision_required", "A positive pre-import workspace revision is required.", 428);
  }
  if (typeof now !== "string" || !Number.isFinite(Date.parse(now))) {
    fail("invalid_request", "A valid timestamp is required.", 400);
  }

  const membership = await db.prepare(
    "SELECT workspace_id,principal_id,role FROM workspace_memberships WHERE workspace_id=? AND principal_id=?"
  ).bind(workspaceId, verified.id).first();
  const access = authorizeWorkspaceAction({ principal, workspaceId, membership: membership ?? null, action: "manage" });

  const lookup = () => db.prepare(
    "SELECT operation,request_hash,state,response_json FROM idempotency_keys WHERE workspace_id=? AND principal_id=? AND idempotency_key=?"
  ).bind(access.workspaceId, verified.id, idempotencyKey).first();

  const existingFence = await db.prepare(
    "SELECT request_hash,expected_workspace_revision,terminal_code FROM workspace_mutation_fences WHERE workspace_id=? AND principal_id=? AND idempotency_key=?"
  ).bind(access.workspaceId, verified.id, idempotencyKey).first();
  if (existingFence) {
    if (existingFence.request_hash !== requestSha256
      || existingFence.expected_workspace_revision !== expectedWorkspaceRevision
      || existingFence.terminal_code !== "import_not_committed") {
      fail("idempotency_conflict", "The import key is already terminalized for different recovery evidence.", 409);
    }
    return { workspaceId, idempotencyKey, requestSha256, status: "rejected", terminalCode: "import_not_committed" };
  }

  const prior = await lookup();
  if (prior) {
    if (prior.operation !== "workspace.mutate" || prior.request_hash !== requestSha256) {
      fail("idempotency_conflict", "The idempotency key is already bound to a different request.", 409);
    }
    return prior.state === "completed"
      ? { workspaceId, idempotencyKey, requestSha256, status: "committed" }
      : { workspaceId, idempotencyKey, requestSha256, status: "in_progress" };
  }

  // One conditional SQL write is the linearization point. If the original
  // mutation batch commits first, its idempotency row makes this insert a no-op.
  // If this insert wins first, migration 0008's trigger rejects the delayed
  // mutation before any statement in its batch can commit.
  const inserted = await db.prepare(
    `INSERT OR IGNORE INTO workspace_mutation_fences
      (workspace_id,principal_id,idempotency_key,request_hash,expected_workspace_revision,terminal_code,created_at)
     SELECT ?,?,?,?,?,'import_not_committed',?
     WHERE EXISTS (
       SELECT 1 FROM workspaces w JOIN workspace_memberships m ON m.workspace_id=w.id
       WHERE w.id=? AND w.revision=? AND m.principal_id=? AND m.role='owner'
     )
     AND NOT EXISTS (
       SELECT 1 FROM idempotency_keys k
       WHERE k.workspace_id=? AND k.principal_id=? AND k.idempotency_key=?
     )`
  ).bind(
    workspaceId, verified.id, idempotencyKey, requestSha256, expectedWorkspaceRevision, now,
    workspaceId, expectedWorkspaceRevision, verified.id,
    workspaceId, verified.id, idempotencyKey
  ).run();

  if (inserted?.success === false) fail("storage_write_failed", "The recovery fence could not be stored.", 503);
  if (Number(inserted?.meta?.changes ?? inserted?.changes ?? 0) === 1) {
    return { workspaceId, idempotencyKey, requestSha256, status: "rejected", terminalCode: "import_not_committed" };
  }

  const raced = await lookup();
  if (raced) {
    if (raced.operation !== "workspace.mutate" || raced.request_hash !== requestSha256) {
      fail("idempotency_conflict", "The idempotency key is bound to a different request.", 409);
    }
    return raced.state === "completed"
      ? { workspaceId, idempotencyKey, requestSha256, status: "committed" }
      : { workspaceId, idempotencyKey, requestSha256, status: "in_progress" };
  }
  const racedFence = await db.prepare(
    "SELECT request_hash,expected_workspace_revision,terminal_code FROM workspace_mutation_fences WHERE workspace_id=? AND principal_id=? AND idempotency_key=?"
  ).bind(access.workspaceId, verified.id, idempotencyKey).first();
  if (racedFence) {
    if (racedFence.request_hash !== requestSha256
      || racedFence.expected_workspace_revision !== expectedWorkspaceRevision
      || racedFence.terminal_code !== "import_not_committed") {
      fail("idempotency_conflict", "The import key was concurrently terminalized for different recovery evidence.", 409);
    }
    return { workspaceId, idempotencyKey, requestSha256, status: "rejected", terminalCode: "import_not_committed" };
  }
  const workspace = await db.prepare("SELECT revision FROM workspaces WHERE id=?").bind(workspaceId).first();
  if (!workspace) fail("workspace_not_found", "The workspace could not be found.", 404);
  if (workspace.revision !== expectedWorkspaceRevision) {
    return { workspaceId, idempotencyKey, requestSha256, status: "revision_changed", workspaceRevision: workspace.revision };
  }
  return { workspaceId, idempotencyKey, requestSha256, status: "not_fenced" };
}
