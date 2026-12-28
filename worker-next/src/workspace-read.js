import {
  WorkspaceAccessError,
  authorizeWorkspaceAction,
  requireVerifiedPrincipal,
  requireWorkspaceId
} from "./workspace-access.js";
import { validateWorkspaceReferences } from "./workspace-domain.js";
import { validateFinancialEffects } from "./workspace-financial-effects.js";

export const WORKSPACE_COLLECTIONS = Object.freeze([
  "accounts", "transactions", "cashAdjustments", "reconciliations",
  "cashLegacyReviews", "dataHealthReviews", "duplicateReviews",
  "lendingLoans", "lendingPoolFunds", "lendingPoolAdjustments",
  "lendingPoolReconciliations", "budgets", "goals", "goalEntries",
  "recurringTemplates", "recurringOccurrences", "paymentCommitments",
  "investmentHoldings", "investmentValuations", "investmentContributions",
  "investmentBasisAdjustments", "liabilities", "manualAssets"
]);

function fail(code, message, status) {
  throw new WorkspaceAccessError(code, message, status);
}
function statement(db, sql, values) {
  return db.prepare(sql).bind(...values);
}
function rowsFrom(result, label) {
  if (!result || result.success === false || !Array.isArray(result.results)) {
    fail("storage_read_failed", `Could not read workspace ${label}.`, 500);
  }
  return result.results;
}
function parseJson(value, label) {
  try {
    return JSON.parse(value);
  } catch {
    fail("storage_corrupt", `Stored ${label} data is invalid JSON.`, 500);
  }
}

/**
 * Read a complete workspace in one D1 batch transaction. All record rows and
 * settings are read from the same database snapshot before domain diagnostics
 * run. Diagnostics are returned to callers; reads never mutate or post money.
 */
export async function readWorkspaceSnapshot({ db, principal, workspaceId }) {
  if (!db || typeof db.prepare !== "function" || typeof db.batch !== "function") {
    throw new TypeError("A Cloudflare D1-compatible database binding is required.");
  }
  const verified = requireVerifiedPrincipal(principal);
  requireWorkspaceId(workspaceId);

  const results = await db.batch([
    statement(db,
      "SELECT workspace_id, principal_id, role FROM workspace_memberships WHERE workspace_id = ? AND principal_id = ?",
      [workspaceId, verified.id]),
    statement(db,
      "SELECT collection, record_id, payload_json, revision, created_at, updated_at FROM workspace_records WHERE workspace_id = ? ORDER BY collection, record_id",
      [workspaceId]),
    statement(db,
      "SELECT setting_key, value_json, updated_at FROM workspace_settings WHERE workspace_id = ? ORDER BY setting_key",
      [workspaceId]),
    statement(db,
      "SELECT revision FROM workspaces WHERE id = ?",
      [workspaceId])
  ]);
  if (!Array.isArray(results) || results.length !== 4) {
    fail("storage_read_failed", "Workspace snapshot query did not return all expected result sets.", 500);
  }

  const membership = rowsFrom(results[0], "membership")[0] ?? null;
  const access = authorizeWorkspaceAction({
    principal,
    workspaceId,
    membership,
    action: "read"
  });

  const collections = Object.fromEntries(WORKSPACE_COLLECTIONS.map(name => [name, []]));
  const revisions = {};
  for (const row of rowsFrom(results[1], "records")) {
    if (!Object.hasOwn(collections, row.collection)) {
      fail("storage_corrupt", "Workspace contains an unsupported collection.", 500);
    }
    const payload = parseJson(row.payload_json, "workspace record");
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      fail("storage_corrupt", "A workspace record is not a JSON object.", 500);
    }
    const identity = row.collection === "dataHealthReviews" ? payload.key : payload.id;
    if (identity !== row.record_id || !Number.isSafeInteger(row.revision) || row.revision < 1) {
      fail("storage_corrupt", "A workspace record identity or revision is invalid.", 500);
    }
    collections[row.collection].push(payload);
    revisions[`${row.collection}:${row.record_id}`] = row.revision;
  }

  const settings = {};
  for (const row of rowsFrom(results[2], "settings")) {
    settings[row.setting_key] = parseJson(row.value_json, "workspace setting");
  }

  const workspaceRow = rowsFrom(results[3], "workspace revision")[0] ?? null;
  if (!workspaceRow || !Number.isSafeInteger(workspaceRow.revision) || workspaceRow.revision < 1) {
    fail("workspace_not_found", "The workspace does not exist or its revision is invalid.", 404);
  }

  const structuralIssues = validateWorkspaceReferences(collections);
  const financialIssues = validateFinancialEffects(collections, {
    poolOpening: settings.lendingPoolOpeningBalance ?? null
  });

  return {
    workspaceId: access.workspaceId,
    role: access.role,
    workspaceRevision: workspaceRow.revision,
    collections,
    settings,
    revisions,
    diagnostics: {
      valid: structuralIssues.length === 0 && financialIssues.length === 0,
      structural: structuralIssues,
      financial: financialIssues
    }
  };
}


/** Read-only, bounded server audit history for the verified workspace owner. */
export async function readWorkspaceAuditEvents({ db, principal, workspaceId, limit = 100 }) {
  if (!db || typeof db.prepare !== "function") {
    throw new TypeError("A Cloudflare D1-compatible database binding is required.");
  }
  const verified = requireVerifiedPrincipal(principal);
  requireWorkspaceId(workspaceId);
  const boundedLimit = Number.isSafeInteger(limit) ? Math.min(200, Math.max(1, limit)) : 100;
  const membershipResult = await db.prepare(
    "SELECT workspace_id, principal_id, role FROM workspace_memberships WHERE workspace_id=? AND principal_id=?"
  ).bind(workspaceId, verified.id).first();
  const access = authorizeWorkspaceAction({
    principal, workspaceId, membership: membershipResult ?? null, action: "read"
  });
  const result = await db.prepare(
    "SELECT event_id, event_json, created_at FROM workspace_audit_events WHERE workspace_id=? ORDER BY created_at DESC, event_id DESC LIMIT ?"
  ).bind(access.workspaceId, boundedLimit).all();
  if (!result || result.success === false || !Array.isArray(result.results)) {
    fail("storage_read_failed", "Could not read workspace audit history.", 500);
  }
  return {
    workspaceId: access.workspaceId,
    events: result.results.map(row => {
      const event = parseJson(row.event_json, "audit event");
      if (!event || typeof event !== "object" || Array.isArray(event)
        || event.id !== row.event_id || typeof event.timestamp !== "string"
        || !["create", "update", "delete"].includes(event.action)
        || typeof event.entityType !== "string") {
        fail("storage_corrupt", "A stored audit event is invalid.", 500);
      }
      return event;
    })
  };
}
