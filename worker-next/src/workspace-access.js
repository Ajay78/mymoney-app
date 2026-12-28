const ROLE_PERMISSIONS = Object.freeze({
  viewer: new Set(["read"]),
  editor: new Set(["read", "write"]),
  owner: new Set(["read", "write", "manage"])
});

const PRINCIPAL_ISSUER = "mymoney-next-verified-session";

export class WorkspaceAccessError extends Error {
  constructor(code, message, status) {
    super(message);
    this.name = "WorkspaceAccessError";
    this.code = code;
    this.status = status;
  }
}

/**
 * Accept only the principal object emitted by the future verified-session
 * resolver. Never build this object from request JSON, query parameters or
 * caller-supplied workspace/principal IDs.
 */
export function requireVerifiedPrincipal(principal) {
  if (
    !principal ||
    principal.issuer !== PRINCIPAL_ISSUER ||
    typeof principal.id !== "string" ||
    principal.id.trim().length === 0 ||
    principal.id.length > 200
  ) {
    throw new WorkspaceAccessError(
      "authentication_required",
      "A verified session is required.",
      401
    );
  }
  return Object.freeze({ id: principal.id });
}

export function requireWorkspaceId(workspaceId) {
  if (
    typeof workspaceId !== "string" ||
    workspaceId.trim().length === 0 ||
    workspaceId.length > 200
  ) {
    throw new WorkspaceAccessError(
      "invalid_workspace",
      "A valid workspace identifier is required.",
      400
    );
  }
  return workspaceId;
}

export function authorizeWorkspaceAction({ principal, workspaceId, membership, action }) {
  const verified = requireVerifiedPrincipal(principal);
  requireWorkspaceId(workspaceId);

  if (!membership || membership.workspace_id !== workspaceId ||
      membership.principal_id !== verified.id) {
    throw new WorkspaceAccessError(
      "workspace_forbidden",
      "The authenticated user is not a member of this workspace.",
      403
    );
  }

  const allowed = ROLE_PERMISSIONS[membership.role];
  if (!allowed || !allowed.has(action)) {
    throw new WorkspaceAccessError(
      "workspace_forbidden",
      "The workspace role does not permit this action.",
      403
    );
  }

  return Object.freeze({
    workspaceId,
    principalId: verified.id,
    role: membership.role
  });
}

export function requireExpectedRevision(expectedRevision) {
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 1) {
    throw new WorkspaceAccessError(
      "revision_required",
      "A positive expected revision is required for this write.",
      428
    );
  }
  return expectedRevision;
}

export function assertRevisionMatches(actualRevision, expectedRevision) {
  requireExpectedRevision(expectedRevision);
  if (actualRevision !== expectedRevision) {
    throw new WorkspaceAccessError(
      "revision_conflict",
      "This record changed elsewhere. Reload it before saving.",
      409
    );
  }
}

export function validateRecordIdentity(collection, recordId, payload) {
  if (typeof recordId !== "string" || recordId.trim().length === 0 ||
      recordId.length > 200 || !payload || typeof payload !== "object" ||
      Array.isArray(payload)) {
    throw new WorkspaceAccessError(
      "invalid_record",
      "A record must have a valid identifier and object payload.",
      400
    );
  }

  const identity = collection === "dataHealthReviews" ? payload.key : payload.id;
  if (identity !== recordId) {
    throw new WorkspaceAccessError(
      "record_identity_mismatch",
      "The payload identity must match the record identifier.",
      400
    );
  }
}

/**
 * Stable JSON encoding for idempotency request hashes. Object keys are sorted;
 * array order is preserved. Unsupported JSON values are rejected.
 */
export function canonicalJson(value) {
  if (value === null || typeof value === "string" || typeof value === "boolean") {
    return JSON.stringify(value);
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new TypeError("Non-finite numbers are not valid request data.");
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(canonicalJson).join(",")}]`;
  }
  if (typeof value === "object") {
    const keys = Object.keys(value).sort();
    return `{${keys.map(key => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(",")}}`;
  }
  throw new TypeError("Request data must contain only JSON values.");
}

export async function hashIdempotencyRequest(operation, requestBody) {
  if (typeof operation !== "string" || operation.trim().length === 0 || operation.length > 120) {
    throw new TypeError("A valid idempotency operation is required.");
  }
  const input = new TextEncoder().encode(canonicalJson({ operation, requestBody }));
  const digest = await crypto.subtle.digest("SHA-256", input);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

export const VERIFIED_PRINCIPAL_ISSUER = PRINCIPAL_ISSUER;
