import {
  WorkspaceAccessError,
  authorizeWorkspaceAction,
  hashIdempotencyRequest,
  requireExpectedRevision,
  requireVerifiedPrincipal,
  requireWorkspaceId,
  validateRecordIdentity
} from "./workspace-access.js";

const OPERATION = "record.update";

function fail(code, message, status) {
  throw new WorkspaceAccessError(code, message, status);
}
function validateToken(value, label, maxLength = 200) {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    fail("invalid_request", `A valid ${label} is required.`, 400);
  }
  return value;
}
function parseStoredJson(value, label) {
  try { return JSON.parse(value); }
  catch { fail("storage_corrupt", `Stored ${label} data is invalid JSON.`, 500); }
}
function statement(db, sql, values) {
  return db.prepare(sql).bind(...values);
}

/**
 * Update one existing workspace record with D1 batch atomicity.
 *
 * The principal must come from the future cryptographically verified session
 * resolver. This module is deliberately not wired to HTTP routes.
 */
export async function updateWorkspaceRecord({
  db,
  principal,
  workspaceId,
  collection,
  recordId,
  payload,
  expectedRevision,
  idempotencyKey,
  eventId = crypto.randomUUID(),
  now = new Date().toISOString(),
  expiresAt = new Date(Date.parse(now) + 24 * 60 * 60 * 1000).toISOString()
}) {
  if (!db || typeof db.prepare !== "function" || typeof db.batch !== "function") {
    throw new TypeError("A Cloudflare D1-compatible database binding is required.");
  }
  const verified = requireVerifiedPrincipal(principal);
  requireWorkspaceId(workspaceId);
  requireExpectedRevision(expectedRevision);
  validateToken(idempotencyKey, "idempotency key");
  validateToken(eventId, "audit event ID");
  validateToken(collection, "collection name", 80);
  validateToken(recordId, "record ID");
  validateRecordIdentity(collection, recordId, payload);
  if (typeof now !== "string" || !Number.isFinite(Date.parse(now)) ||
      typeof expiresAt !== "string" || !Number.isFinite(Date.parse(expiresAt)) ||
      Date.parse(expiresAt) <= Date.parse(now)) {
    fail("invalid_timestamp", "Valid current and future expiry timestamps are required.", 400);
  }

  const membership = await statement(db,
    "SELECT workspace_id, principal_id, role FROM workspace_memberships WHERE workspace_id = ? AND principal_id = ?",
    [workspaceId, verified.id]).first();
  const access = authorizeWorkspaceAction({
    principal,
    workspaceId,
    membership,
    action: "write"
  });

  const requestBody = { workspaceId, collection, recordId, expectedRevision, payload };
  const requestHash = await hashIdempotencyRequest(OPERATION, requestBody);
  const keyLookup = async () => statement(db,
    "SELECT request_hash, state, response_json FROM idempotency_keys WHERE workspace_id = ? AND principal_id = ? AND idempotency_key = ?",
    [access.workspaceId, access.principalId, idempotencyKey]).first();

  const existingKey = await keyLookup();
  if (existingKey) {
    if (existingKey.request_hash !== requestHash) {
      fail("idempotency_conflict", "This idempotency key was already used for a different request.", 409);
    }
    if (existingKey.state === "completed" && existingKey.response_json) {
      return { replayed: true, response: parseStoredJson(existingKey.response_json, "idempotency response") };
    }
    fail("idempotency_in_progress", "A request with this idempotency key is already in progress. Retry shortly.", 409);
  }

  const workspaceState = await statement(db,
    "SELECT revision FROM workspaces WHERE id = ?",
    [workspaceId]).first();
  if (!workspaceState || !Number.isSafeInteger(workspaceState.revision) || workspaceState.revision < 1) {
    fail("workspace_not_found", "The workspace does not exist or its revision is invalid.", 404);
  }

  const existingRecord = await statement(db,
    "SELECT payload_json, revision FROM workspace_records WHERE workspace_id = ? AND collection = ? AND record_id = ?",
    [workspaceId, collection, recordId]).first();
  if (!existingRecord) fail("record_not_found", "The workspace record does not exist.", 404);
  if (existingRecord.revision !== expectedRevision) {
    fail("revision_conflict", "This record changed elsewhere. Reload it before saving.", 409);
  }

  const before = parseStoredJson(existingRecord.payload_json, "workspace record");
  const response = {
    workspaceId, collection, recordId,
    revision: expectedRevision + 1,
    workspaceRevision: workspaceState.revision + 1,
    payload
  };
  const auditEvent = {
    id: eventId,
    timestamp: now,
    action: "update",
    entityType: collection,
    entityId: recordId,
    before,
    after: payload
  };
  const responseJson = JSON.stringify(response);
  const auditJson = JSON.stringify(auditEvent);

  const batch = [
    statement(db,
      `INSERT INTO idempotency_keys
        (workspace_id, principal_id, idempotency_key, operation, request_hash, state, response_json, created_at, expires_at)
       SELECT ?, ?, ?, ?, ?, 'processing', NULL, ?, ?
       WHERE EXISTS (
         SELECT 1 FROM workspace_memberships
         WHERE workspace_id = ? AND principal_id = ? AND role IN ('owner', 'editor')
       )`,
      [workspaceId, access.principalId, idempotencyKey, OPERATION, requestHash, now, expiresAt, workspaceId, access.principalId]),
    statement(db,
      `INSERT INTO workspace_write_guards
        (workspace_id, principal_id, idempotency_key, request_hash, collection, record_id, expected_revision, event_id, valid, created_at, expected_workspace_revision)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      [workspaceId, access.principalId, idempotencyKey, requestHash, collection, recordId, expectedRevision, eventId, now, workspaceState.revision]),
    statement(db,
      `UPDATE workspace_records
       SET payload_json = ?, revision = revision + 1, updated_at = ?
       WHERE workspace_id = ? AND collection = ? AND record_id = ? AND revision = ?
         AND EXISTS (
           SELECT 1 FROM workspace_write_guards
           WHERE workspace_id = ? AND principal_id = ? AND idempotency_key = ?
         )`,
      [JSON.stringify(payload), now, workspaceId, collection, recordId, expectedRevision, workspaceId, access.principalId, idempotencyKey]),
    statement(db,
      "INSERT INTO workspace_audit_events (workspace_id, event_id, actor_principal_id, event_json, created_at) VALUES (?, ?, ?, ?, ?)",
      [workspaceId, eventId, access.principalId, auditJson, now]),
    statement(db,
      `UPDATE idempotency_keys SET state = 'completed', response_json = ?
       WHERE workspace_id = ? AND principal_id = ? AND idempotency_key = ? AND state = 'processing'`,
      [responseJson, workspaceId, access.principalId, idempotencyKey]),
    statement(db,
      "DELETE FROM workspace_write_guards WHERE workspace_id = ? AND principal_id = ? AND idempotency_key = ?",
      [workspaceId, access.principalId, idempotencyKey])
  ];

  try {
    await db.batch(batch);
    return { replayed: false, response };
  } catch (error) {
    // A concurrent identical request may have won the unique idempotency key.
    // Re-read only after D1 has rolled the failed batch back.
    const racedKey = await keyLookup();
    if (racedKey) {
      if (racedKey.request_hash !== requestHash) {
        fail("idempotency_conflict", "This idempotency key was concurrently used for a different request.", 409);
      }
      if (racedKey.state === "completed" && racedKey.response_json) {
        return { replayed: true, response: parseStoredJson(racedKey.response_json, "idempotency response") };
      }
      fail("idempotency_in_progress", "A request with this idempotency key is already in progress. Retry shortly.", 409);
    }
    throw error;
  }
}
