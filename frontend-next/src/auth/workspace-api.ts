export interface WorkspaceSnapshotResponse {
  workspaceId: string;
  role: "owner" | "editor" | "viewer";
  workspaceRevision: number;
  collections: Record<string, unknown[]>;
  revisions: Record<string, number>;
  settings?: Record<string, unknown>;
  diagnostics?: {
    valid?: boolean;
    structural?: unknown[];
    financial?: unknown[];
  };
}

export interface WorkspaceMutationRequest {
  expectedWorkspaceRevision: number;
  changes: unknown[];
  settings?: Array<{ key: "brokerCashAccountIds" | "lendingPoolOpeningBalance"; operation: "upsert" | "delete"; expectedPresent: boolean; expectedValue?: unknown; value?: unknown }>;
  idempotencyKey: string;
}

function csrfToken(): string {
  const prefix = "__Host-mymoney_csrf=";
  const value = document.cookie.split(";").map(part => part.trim())
    .find(part => part.startsWith(prefix))?.slice(prefix.length);
  if (!value) throw new Error("The security token is missing. Refresh and try again.");
  try {
    return decodeURIComponent(value);
  } catch {
    throw new Error("The security token is invalid. Refresh and try again.");
  }
}

async function request<T>(path: string, init: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    credentials: "same-origin",
    cache: "no-store"
  });
  const payload = await response.json().catch(() => ({})) as Record<string, unknown>;
  if (!response.ok) {
    const message = typeof payload.message === "string"
      ? payload.message
      : "The secure workspace service is unavailable.";
    throw Object.assign(new Error(message), { status: response.status, code: payload.error });
  }
  return payload as T;
}

export function getWorkspaceSnapshot<T = WorkspaceSnapshotResponse>(workspaceId: string): Promise<T> {
  if (!workspaceId || workspaceId.length > 200) throw new TypeError("A valid workspace ID is required.");
  return request<T>(`/api/workspaces/${encodeURIComponent(workspaceId)}`, {
    method: "GET",
    headers: {}
  });
}

export async function mutateWorkspace<T = unknown>(
  workspaceId: string,
  mutation: WorkspaceMutationRequest
): Promise<T> {
  if (!workspaceId || workspaceId.length > 200) throw new TypeError("A valid workspace ID is required.");
  if (!Number.isSafeInteger(mutation.expectedWorkspaceRevision) || mutation.expectedWorkspaceRevision < 1) {
    throw new TypeError("A valid workspace revision is required.");
  }
  if (!Array.isArray(mutation.changes) || !Array.isArray(mutation.settings ?? []) || mutation.changes.length + (mutation.settings?.length ?? 0) < 1 || mutation.changes.length + (mutation.settings?.length ?? 0) > 100) {
    throw new TypeError("A workspace mutation must contain between 1 and 100 record and settings changes.");
  }
  if (typeof mutation.idempotencyKey !== "string" || !mutation.idempotencyKey.trim() || mutation.idempotencyKey.length > 200) {
    throw new TypeError("A valid idempotency key is required.");
  }
  return request<T>(`/api/workspaces/${encodeURIComponent(workspaceId)}/mutations`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-MyMoney-CSRF": csrfToken()
    },
    body: JSON.stringify(mutation)
  });
}


export interface WorkspaceIdempotencyResponse {
  workspaceId: string;
  status: "not_found_now" | "expired" | "in_progress" | "committed" | "rejected";
  idempotencyKey: string;
  requestSha256?: string;
  expiresAt?: string;
  response?: unknown;
}

export interface WorkspaceImportFenceResponse {
  workspaceId: string;
  idempotencyKey: string;
  requestSha256: string;
  status: "rejected" | "committed" | "in_progress" | "revision_changed" | "not_fenced";
  terminalCode?: "import_not_committed";
  workspaceRevision?: number;
}

/** Permanently fences a specific unresolved import key; it never changes financial records. */
export function terminalizeWorkspaceImport(
  workspaceId: string,
  idempotencyKey: string,
  requestSha256: string,
  expectedWorkspaceRevision: number
): Promise<WorkspaceImportFenceResponse> {
  if (!workspaceId || workspaceId.length > 200) throw new TypeError("A valid workspace ID is required.");
  if (!idempotencyKey || idempotencyKey.length > 200) throw new TypeError("A valid idempotency key is required.");
  if (!/^[a-f0-9]{64}$/.test(requestSha256)) throw new TypeError("A valid request SHA-256 is required.");
  if (!Number.isSafeInteger(expectedWorkspaceRevision) || expectedWorkspaceRevision < 1) throw new TypeError("A valid pre-import revision is required.");
  return request<WorkspaceImportFenceResponse>(
    `/api/workspaces/${encodeURIComponent(workspaceId)}/import-recovery/${encodeURIComponent(idempotencyKey)}/terminalize`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-MyMoney-CSRF": csrfToken() },
      body: JSON.stringify({ requestSha256, expectedWorkspaceRevision })
    }
  );
}

export function getWorkspaceIdempotencyResult(
  workspaceId: string,
  idempotencyKey: string
): Promise<WorkspaceIdempotencyResponse> {
  if (!workspaceId || workspaceId.length > 200) throw new TypeError("A valid workspace ID is required.");
  if (!idempotencyKey || idempotencyKey.length > 200) throw new TypeError("A valid idempotency key is required.");
  return request<WorkspaceIdempotencyResponse>(
    `/api/workspaces/${encodeURIComponent(workspaceId)}/idempotency/${encodeURIComponent(idempotencyKey)}`,
    { method: "GET", headers: {} }
  );
}

/** Sends an already fingerprinted mutation body byte-for-byte without reserializing it. */
export async function mutateWorkspaceExact(workspaceId: string, exactRequestBody: string): Promise<unknown> {
  if (!workspaceId || workspaceId.length > 200) throw new TypeError("A valid workspace ID is required.");
  const byteLength = new TextEncoder().encode(exactRequestBody).byteLength;
  if (!byteLength || byteLength > 256 * 1024) throw new TypeError("The exact workspace mutation body is empty or too large.");
  let mutation: unknown;
  try { mutation = JSON.parse(exactRequestBody); } catch { throw new TypeError("The exact workspace mutation body must be valid JSON."); }
  if (!mutation || typeof mutation !== "object" || Array.isArray(mutation)) throw new TypeError("A workspace mutation object is required.");
  const value = mutation as Record<string, unknown>;
  const changes = value.changes;
  const settings = value.settings ?? [];
  if (!Number.isSafeInteger(value.expectedWorkspaceRevision) || Number(value.expectedWorkspaceRevision) < 1) {
    throw new TypeError("A valid workspace revision is required.");
  }
  if (!Array.isArray(changes) || !Array.isArray(settings) || changes.length + settings.length < 1 || changes.length + settings.length > 100) {
    throw new TypeError("A workspace mutation must contain between 1 and 100 record and settings changes.");
  }
  if (typeof value.idempotencyKey !== "string" || !value.idempotencyKey.trim() || value.idempotencyKey.length > 200) {
    throw new TypeError("A valid idempotency key is required.");
  }
  return request<unknown>(`/api/workspaces/${encodeURIComponent(workspaceId)}/mutations`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-MyMoney-CSRF": csrfToken() },
    body: exactRequestBody
  });
}

export interface CurrentWorkspaceResponse {
  ownerId: string;
  workspaceId: string;
  role: "owner" | "editor" | "viewer";
  workspaceRevision: number;
}

export function getCurrentWorkspace(): Promise<CurrentWorkspaceResponse> {
  return request<CurrentWorkspaceResponse>("/api/workspaces/current", {
    method: "GET",
    headers: {}
  });
}

export interface WorkspaceAuditEvent {
  id: string;
  timestamp: string;
  action: "create" | "update" | "delete";
  entityType: string;
  entityId: string;
  before: unknown | null;
  after: unknown | null;
}
export interface WorkspaceAuditResponse {
  workspaceId: string;
  events: WorkspaceAuditEvent[];
}
export function getWorkspaceAuditEvents(workspaceId: string, limit = 100): Promise<WorkspaceAuditResponse> {
  if (!workspaceId || workspaceId.length > 200) throw new TypeError("A valid workspace ID is required.");
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 200) throw new TypeError("Audit history limit must be between 1 and 200.");
  return request<WorkspaceAuditResponse>(`/api/workspaces/${encodeURIComponent(workspaceId)}/audit?limit=${limit}`, {
    method: "GET",
    headers: {}
  });
}
