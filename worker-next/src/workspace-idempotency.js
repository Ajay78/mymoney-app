import {
  WorkspaceAccessError, authorizeWorkspaceAction, requireVerifiedPrincipal, requireWorkspaceId,
} from "./workspace-access.js";

function fail(code, message, status) { throw new WorkspaceAccessError(code, message, status); }
function parseResponse(value) {
  try { return JSON.parse(value); }
  catch { fail("storage_corrupt", "Stored idempotency response is invalid JSON.", 500); }
}

/**
 * Read-only lookup for a mutation owned by the authenticated workspace member.
 * A missing row is deliberately only "not_found_now", never proof that an
 * in-flight request cannot commit after this read.
 */
export async function readWorkspaceIdempotencyResult({ db, principal, workspaceId, idempotencyKey, now = new Date().toISOString() }) {
  if (!db || typeof db.prepare !== "function") throw new TypeError("A D1-compatible database binding is required.");
  const verified = requireVerifiedPrincipal(principal);
  requireWorkspaceId(workspaceId);
  if (typeof idempotencyKey !== "string" || !idempotencyKey.trim() || idempotencyKey.length > 200) {
    fail("invalid_request", "A valid idempotency key is required.", 400);
  }
  const membership = await db.prepare(
    "SELECT workspace_id,principal_id,role FROM workspace_memberships WHERE workspace_id=? AND principal_id=?"
  ).bind(workspaceId, verified.id).first();
  const access = authorizeWorkspaceAction({ principal, workspaceId, membership: membership ?? null, action: "read" });
  const row = await db.prepare(
    "SELECT operation,request_hash,state,response_json,created_at,expires_at FROM idempotency_keys WHERE workspace_id=? AND principal_id=? AND idempotency_key=?"
  ).bind(access.workspaceId, verified.id, idempotencyKey).first();
  if (!row || row.operation !== "workspace.mutate") {
    const fence = await db.prepare(
      "SELECT request_hash,expected_workspace_revision,terminal_code,created_at FROM workspace_mutation_fences WHERE workspace_id=? AND principal_id=? AND idempotency_key=?"
    ).bind(access.workspaceId, verified.id, idempotencyKey).first();
    if (fence) {
      if (typeof fence.request_hash !== "string" || !/^[a-f0-9]{64}$/.test(fence.request_hash)
        || fence.terminal_code !== "import_not_committed"
        || !Number.isSafeInteger(fence.expected_workspace_revision)) {
        fail("storage_corrupt", "Stored terminal recovery evidence is invalid.", 500);
      }
      return {
        workspaceId: access.workspaceId, status: "rejected", idempotencyKey,
        requestSha256: fence.request_hash,
        expectedWorkspaceRevision: fence.expected_workspace_revision,
        terminalCode: fence.terminal_code
      };
    }
    return { workspaceId: access.workspaceId, status: "not_found_now", idempotencyKey };
  }
  if (typeof row.request_hash !== "string" || !/^[a-f0-9]{64}$/.test(row.request_hash)
    || !["processing", "completed"].includes(row.state)
    || typeof row.created_at !== "string" || typeof row.expires_at !== "string"
    || !Number.isFinite(Date.parse(row.expires_at))) {
    fail("storage_corrupt", "Stored idempotency metadata is invalid.", 500);
  }
  if (Date.parse(row.expires_at) <= Date.parse(now)) {
    return { workspaceId: access.workspaceId, status: "expired", idempotencyKey, requestSha256: row.request_hash, expiresAt: row.expires_at };
  }
  if (row.state === "processing") {
    if (row.response_json !== null) fail("storage_corrupt", "Processing idempotency result unexpectedly has a response.", 500);
    return { workspaceId: access.workspaceId, status: "in_progress", idempotencyKey, requestSha256: row.request_hash, expiresAt: row.expires_at };
  }
  if (typeof row.response_json !== "string") fail("storage_corrupt", "Completed idempotency result has no response.", 500);
  return {
    workspaceId: access.workspaceId, status: "committed", idempotencyKey,
    requestSha256: row.request_hash, response: parseResponse(row.response_json), expiresAt: row.expires_at,
  };
}
