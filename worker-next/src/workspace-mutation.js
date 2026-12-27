import {
  WorkspaceAccessError,
  authorizeWorkspaceAction,
  hashIdempotencyRequest,
  requireVerifiedPrincipal,
  requireWorkspaceId,
  validateRecordIdentity
} from "./workspace-access.js";
import { readWorkspaceSnapshot, WORKSPACE_COLLECTIONS } from "./workspace-read.js";
import { validateWorkspaceReferences } from "./workspace-domain.js";
import { validateFinancialEffects } from "./workspace-financial-effects.js";

const OPERATION = "workspace.mutate";

function fail(code, message, status) {
  throw new WorkspaceAccessError(code, message, status);
}
function statement(db, sql, values) {
  return db.prepare(sql).bind(...values);
}
function parseJson(value, label) {
  try { return JSON.parse(value); }
  catch { fail("storage_corrupt", `Stored ${label} data is invalid JSON.`, 500); }
}
function validateText(value, label, max = 200) {
  if (typeof value !== "string" || !value.trim() || value.length > max) {
    fail("invalid_request", `A valid ${label} is required.`, 400);
  }
  return value;
}
function cloneCollections(collections) {
  return Object.fromEntries(WORKSPACE_COLLECTIONS.map(name => [name, structuredClone(collections[name] ?? [])]));
}
function applyCandidate(collections, change) {
  const records = collections[change.collection];
  const index = records.findIndex(item => (change.collection === "dataHealthReviews" ? item.key : item.id) === change.recordId);
  if (change.operation === "insert") {
    if (index !== -1) fail("record_conflict", "A record with this identifier already exists.", 409);
    records.push(change.payload);
  } else if (change.operation === "update") {
    if (index === -1) fail("record_not_found", "The record to update does not exist.", 404);
    records[index] = change.payload;
  } else {
    if (index === -1) fail("record_not_found", "The record to delete does not exist.", 404);
    records.splice(index, 1);
  }
}

/**
 * Validate and atomically commit a complete multi-record workspace mutation.
 * The principal must originate from the future cryptographically verified
 * session resolver. This coordinator is not wired to HTTP routes.
 */
export async function mutateWorkspace({ db, principal, workspaceId, expectedWorkspaceRevision,
  changes, settingsChanges = [], idempotencyKey, now = new Date().toISOString(),
  expiresAt = new Date(Date.parse(now) + 24 * 60 * 60 * 1000).toISOString() }) {
  if (!db || typeof db.prepare !== "function" || typeof db.batch !== "function") {
    throw new TypeError("A Cloudflare D1-compatible database binding is required.");
  }
  const verified = requireVerifiedPrincipal(principal);
  requireWorkspaceId(workspaceId);
  validateText(idempotencyKey, "idempotency key");
  if (!Number.isSafeInteger(expectedWorkspaceRevision) || expectedWorkspaceRevision < 1) {
    fail("revision_required", "A positive workspace revision is required.", 428);
  }
  if (!Array.isArray(changes) || !Array.isArray(settingsChanges) || changes.length + settingsChanges.length < 1 || changes.length + settingsChanges.length > 100) {
    fail("invalid_mutation", "A mutation must contain between 1 and 100 total record and settings changes.", 400);
  }
  if (typeof now !== "string" || !Number.isFinite(Date.parse(now)) ||
      typeof expiresAt !== "string" || !Number.isFinite(Date.parse(expiresAt)) ||
      Date.parse(expiresAt) <= Date.parse(now)) {
    fail("invalid_timestamp", "Valid current and future expiry timestamps are required.", 400);
  }

  const normalized = [];
  const seen = new Set();
  for (const item of changes) {
    if (!item || !["insert", "update", "delete"].includes(item.operation) ||
        !WORKSPACE_COLLECTIONS.includes(item.collection)) {
      fail("invalid_mutation", "Every change must use a supported collection and insert, update or delete operation.", 400);
    }
    validateText(item.recordId, "record ID");
    const key = `${item.collection}:${item.recordId}`;
    if (seen.has(key)) fail("duplicate_mutation_target", "A record can appear only once in a mutation.", 400);
    seen.add(key);
    const expectedRevision = item.expectedRevision;
    if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0 ||
        (item.operation === "insert" ? expectedRevision !== 0 : expectedRevision < 1)) {
      fail("revision_required", "Each change requires revision 0 for insert or a positive current revision for update/delete.", 428);
    }
    if (item.operation === "delete") {
      if (item.payload !== undefined && item.payload !== null) fail("invalid_mutation", "Delete changes cannot include a payload.", 400);
      normalized.push({ ...item, payload: null });
    } else {
      validateRecordIdentity(item.collection, item.recordId, item.payload);
      normalized.push({ ...item });
    }
  }

  const normalizedSettings = [];
  const settingKeys = new Set();
  for (const item of settingsChanges) {
    if (!item || !["brokerCashAccountIds", "lendingPoolOpeningBalance"].includes(item.key) ||
        !["upsert", "delete"].includes(item.operation) || typeof item.expectedPresent !== "boolean") {
      fail("invalid_mutation", "Every settings change must target a supported key and use a valid operation.", 400);
    }
    if (settingKeys.has(item.key)) fail("duplicate_mutation_target", "A setting can appear only once in a mutation.", 400);
    settingKeys.add(item.key);
    if (item.operation === "upsert") {
      if (item.value === undefined) fail("invalid_mutation", "A settings upsert requires a value.", 400);
      let encoded;
      try { encoded = JSON.stringify(item.value); } catch { fail("invalid_mutation", "A settings value must be JSON serializable.", 400); }
      if (typeof encoded !== "string") fail("invalid_mutation", "A settings value must be JSON serializable.", 400);
      if (item.key === "brokerCashAccountIds" && (!Array.isArray(item.value) || !item.value.every(id => typeof id === "string") || new Set(item.value).size !== item.value.length)) {
        fail("invalid_mutation", "Broker cash classifications must be a unique list of account IDs.", 400);
      }
      if (item.key === "lendingPoolOpeningBalance" && item.value !== null && (!item.value || typeof item.value !== "object" || Array.isArray(item.value) || typeof item.value.id !== "string" || !item.value.id.trim())) {
        fail("invalid_mutation", "The Lending Pool opening balance must be null or a valid record.", 400);
      }
      normalizedSettings.push({ key: item.key, operation: "upsert", expectedPresent: item.expectedPresent, ...(item.expectedPresent ? { expectedValue: item.expectedValue } : {}), value: item.value });
    } else {
      if (item.expectedPresent !== true) fail("invalid_mutation", "A settings delete requires an existing value.", 400);
      normalizedSettings.push({ key: item.key, operation: "delete", expectedPresent: true, expectedValue: item.expectedValue });
    }
  }
  const requestBody = { workspaceId, expectedWorkspaceRevision, changes: normalized, settings: normalizedSettings };
  const requestHash = await hashIdempotencyRequest(OPERATION, requestBody);
  const keyLookup = () => statement(db,
    "SELECT request_hash,state,response_json FROM idempotency_keys WHERE workspace_id=? AND principal_id=? AND idempotency_key=?",
    [workspaceId, verified.id, idempotencyKey]).first();

  const membership = await statement(db,
    "SELECT workspace_id,principal_id,role FROM workspace_memberships WHERE workspace_id=? AND principal_id=?",
    [workspaceId, verified.id]).first();
  authorizeWorkspaceAction({ principal, workspaceId, membership, action: "write" });

  const prior = await keyLookup();
  if (prior) {
    if (prior.request_hash !== requestHash) fail("idempotency_conflict", "This idempotency key was used for a different request.", 409);
    if (prior.state === "completed" && prior.response_json) {
      return { replayed: true, response: parseJson(prior.response_json, "idempotency response") };
    }
    fail("idempotency_in_progress", "A matching mutation is already in progress. Retry shortly.", 409);
  }

  const snapshot = await readWorkspaceSnapshot({ db, principal, workspaceId });
  if (snapshot.workspaceRevision !== expectedWorkspaceRevision) {
    fail("workspace_revision_conflict", "The workspace changed. Reload it before saving this mutation.", 409);
  }
  const candidate = cloneCollections(snapshot.collections);
  const candidateSettings = { ...snapshot.settings };
  const revisions = { ...snapshot.revisions };
  for (const change of normalized) {
    const revisionKey = `${change.collection}:${change.recordId}`;
    const actual = revisions[revisionKey] ?? 0;
    if (actual !== change.expectedRevision) {
      fail("revision_conflict", `Record ${change.recordId} changed. Reload the workspace before saving.`, 409);
    }
    applyCandidate(candidate, change);
  }
  for (const setting of normalizedSettings) {
    const exists = Object.hasOwn(snapshot.settings, setting.key);
    const actual = snapshot.settings[setting.key];
    if (exists !== setting.expectedPresent || (exists && JSON.stringify(actual) !== JSON.stringify(setting.expectedValue))) {
      fail("revision_conflict", "Workspace setting " + setting.key + " changed. Reload the workspace before saving.", 409);
    }
    if (setting.operation === "delete") delete candidateSettings[setting.key];
    else candidateSettings[setting.key] = setting.value;
  }
  const brokerCashIds = candidateSettings.brokerCashAccountIds ?? [];
  if (!Array.isArray(brokerCashIds) || brokerCashIds.some(id => !candidate.accounts.some(item => item.id === id && item.type === "Investment"))) {
    fail("workspace_validation_failed", "Broker cash classifications must reference existing investment accounts.", 422);
  }
  const structuralIssues = validateWorkspaceReferences(candidate);
  const financialIssues = validateFinancialEffects(candidate, {
    poolOpening: candidateSettings.lendingPoolOpeningBalance ?? null
  });
  if (structuralIssues.length || financialIssues.length) {
    fail("workspace_validation_failed", "The proposed changes violate workspace references or financial-effect rules.", 422);
  }

  const events = normalized.map(change => {
    const before = snapshot.collections[change.collection].find(item =>
      (change.collection === "dataHealthReviews" ? item.key : item.id) === change.recordId) ?? null;
    return {
      ...change,
      eventId: crypto.randomUUID(),
      before,
      after: change.operation === "delete" ? null : change.payload
    };
  });
  const settingEvents = normalizedSettings.map(setting => ({
    ...setting, eventId: crypto.randomUUID(),
    before: setting.expectedPresent ? setting.expectedValue : null,
    after: setting.operation === "delete" ? null : setting.value
  }));
  const response = {
    workspaceId,
    workspaceRevision: expectedWorkspaceRevision + 1,
    changes: events.map(({ collection, recordId, operation, expectedRevision }) => ({
      collection, recordId, operation,
      revision: operation === "insert" ? 1 : operation === "delete" ? null : expectedRevision + 1
    })),
    settings: settingEvents.map(({ key, operation }) => ({ key, operation }))
  };

  const batch = [
    statement(db,
      `INSERT INTO idempotency_keys
       (workspace_id,principal_id,idempotency_key,operation,request_hash,state,response_json,created_at,expires_at)
       SELECT ?,?,?,?,?,'processing',NULL,?,?
       WHERE EXISTS (SELECT 1 FROM workspace_memberships WHERE workspace_id=? AND principal_id=? AND role IN ('owner','editor'))`,
      [workspaceId, verified.id, idempotencyKey, OPERATION, requestHash, now, expiresAt, workspaceId, verified.id]),
    statement(db,
      `INSERT INTO workspace_mutation_guards
       (workspace_id,principal_id,idempotency_key,request_hash,expected_workspace_revision,valid,created_at)
       VALUES (?,?,?,?,?,1,?)`,
      [workspaceId, verified.id, idempotencyKey, requestHash, expectedWorkspaceRevision, now])
  ];

  for (const event of settingEvents) {
    batch.push(statement(db,
      "INSERT INTO workspace_mutation_settings (workspace_id,principal_id,idempotency_key,setting_key,operation,expected_present,expected_value_json,value_json,event_id,applied) VALUES (?,?,?,?,?,?,?,?,?,0)",
      [workspaceId, verified.id, idempotencyKey, event.key, event.operation, event.expectedPresent ? 1 : 0,
        event.expectedPresent ? JSON.stringify(event.expectedValue) : null,
        event.operation === "upsert" ? JSON.stringify(event.value) : null, event.eventId]));
  }

  for (const event of events) {
    batch.push(statement(db,
      `INSERT INTO workspace_mutation_items
       (workspace_id,principal_id,idempotency_key,collection,record_id,operation,expected_revision,event_id,applied)
       VALUES (?,?,?,?,?,?,?,?,0)`,
      [workspaceId, verified.id, idempotencyKey, event.collection, event.recordId,
        event.operation, event.expectedRevision, event.eventId]));
  }

  for (const event of events) {
    if (event.operation === "insert") {
      batch.push(statement(db,
        `INSERT INTO workspace_records
         (workspace_id,collection,record_id,payload_json,revision,created_at,updated_at)
         VALUES (?,?,?,?,1,?,?)`,
        [workspaceId, event.collection, event.recordId, JSON.stringify(event.payload), now, now]));
    } else if (event.operation === "update") {
      batch.push(statement(db,
        `UPDATE workspace_records SET payload_json=?,revision=revision+1,updated_at=?
         WHERE workspace_id=? AND collection=? AND record_id=? AND revision=?`,
        [JSON.stringify(event.payload), now, workspaceId, event.collection, event.recordId, event.expectedRevision]));
    } else {
      batch.push(statement(db,
        `DELETE FROM workspace_records WHERE workspace_id=? AND collection=? AND record_id=? AND revision=?`,
        [workspaceId, event.collection, event.recordId, event.expectedRevision]));
    }
  }

  for (const event of events) {
    const audit = {
      id: event.eventId, timestamp: now, action: event.operation,
      entityType: event.collection, entityId: event.recordId,
      before: event.before, after: event.after
    };
    batch.push(statement(db,
      "INSERT INTO workspace_audit_events (workspace_id,event_id,actor_principal_id,event_json,created_at) VALUES (?,?,?,?,?)",
      [workspaceId, event.eventId, verified.id, JSON.stringify(audit), now]));
  }

  for (const setting of settingEvents) {
    if (setting.operation === "delete") {
      batch.push(statement(db, "DELETE FROM workspace_settings WHERE workspace_id=? AND setting_key=?", [workspaceId, setting.key]));
    } else {
      batch.push(statement(db,
        "INSERT INTO workspace_settings (workspace_id,setting_key,value_json,updated_at) VALUES (?,?,?,?) ON CONFLICT(workspace_id,setting_key) DO UPDATE SET value_json=excluded.value_json,updated_at=excluded.updated_at",
        [workspaceId, setting.key, JSON.stringify(setting.value), now]));
    }
  }

  for (const event of settingEvents) {
    const audit = {
      id: event.eventId, timestamp: now,
      action: event.operation === "delete" ? "delete" : event.expectedPresent ? "update" : "create",
      entityType: "workspace-setting", entityId: event.key, before: event.before, after: event.after
    };
    batch.push(statement(db,
      "INSERT INTO workspace_audit_events (workspace_id,event_id,actor_principal_id,event_json,created_at) VALUES (?,?,?,?,?)",
      [workspaceId, event.eventId, verified.id, JSON.stringify(audit), now]));
  }

  batch.push(
    statement(db, "UPDATE workspaces SET revision=revision+1,updated_at=? WHERE id=? AND revision=?",
      [now, workspaceId, expectedWorkspaceRevision]),
    statement(db,
      "UPDATE idempotency_keys SET state='completed',response_json=? WHERE workspace_id=? AND principal_id=? AND idempotency_key=? AND state='processing'",
      [JSON.stringify(response), workspaceId, verified.id, idempotencyKey]),
    statement(db,
      "DELETE FROM workspace_mutation_guards WHERE workspace_id=? AND principal_id=? AND idempotency_key=?",
      [workspaceId, verified.id, idempotencyKey])
  );

  try {
    await db.batch(batch);
    return { replayed: false, response };
  } catch (error) {
    const raced = await keyLookup();
    if (raced?.request_hash === requestHash && raced.state === "completed" && raced.response_json) {
      return { replayed: true, response: parseJson(raced.response_json, "idempotency response") };
    }
    if (raced && raced.request_hash !== requestHash) {
      fail("idempotency_conflict", "This idempotency key was concurrently used for a different request.", 409);
    }
    throw error;
  }
}
