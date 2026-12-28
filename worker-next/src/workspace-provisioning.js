import { requireVerifiedPrincipal, WorkspaceAccessError } from "./workspace-access.js";
function fail(code, message, status) { throw new WorkspaceAccessError(code, message, status); }
export async function ensureOwnerWorkspace({ db, principal, now = new Date().toISOString(), id = `ws_${crypto.randomUUID()}` }) {
  if (!db || typeof db.prepare !== "function" || typeof db.batch !== "function") throw new TypeError("A Cloudflare D1-compatible database binding is required.");
  const verified = requireVerifiedPrincipal(principal);
  if (typeof now !== "string" || !Number.isFinite(Date.parse(now))) throw new TypeError("A valid workspace creation timestamp is required.");
  const owner = await db.prepare("SELECT owner_id FROM auth_owner LIMIT 1").first();
  if (!owner || owner.owner_id !== verified.id) fail("workspace_forbidden", "Only the provisioned owner can initialize this workspace.", 403);
  const readMemberships = async () => {
    const result = await db.prepare("SELECT w.id AS workspace_id,w.revision,m.role FROM workspace_memberships m JOIN workspaces w ON w.id=m.workspace_id WHERE m.principal_id=? AND m.role='owner' ORDER BY w.created_at LIMIT 2").bind(verified.id).all();
    if (!result || result.success === false || !Array.isArray(result.results)) fail("storage_read_failed", "Workspace identity could not be loaded.", 500);
    return result.results;
  };
  let memberships = await readMemberships();
  if (memberships.length > 1) fail("workspace_unavailable", "More than one owner workspace exists. Contact support before continuing.", 503);
  if (memberships.length === 0) {
    if (typeof id !== "string" || !/^ws_[A-Za-z0-9_-]{16,80}$/.test(id)) throw new TypeError("A valid generated workspace ID is required.");
    await db.batch([
      db.prepare("INSERT INTO workspaces (id,name,schema_version,created_at,updated_at) VALUES (?, 'My Money', 1, ?, ?) ON CONFLICT(id) DO NOTHING").bind(id, now, now),
      db.prepare("INSERT OR IGNORE INTO workspace_memberships (workspace_id,principal_id,role,created_at) VALUES (?,?,'owner',?)").bind(id, verified.id, now),
      db.prepare("DELETE FROM workspaces WHERE id=? AND NOT EXISTS (SELECT 1 FROM workspace_memberships WHERE workspace_id=? AND principal_id=? AND role='owner')").bind(id, id, verified.id)
    ]);
    memberships = await readMemberships();
  }
  if (memberships.length !== 1) fail("workspace_unavailable", "The owner workspace could not be initialized. Retry safely.", 503);
  const row = memberships[0];
  if (typeof row.workspace_id !== "string" || !Number.isSafeInteger(row.revision) || row.revision < 1 || row.role !== "owner") fail("workspace_unavailable", "The owner workspace is not ready.", 503);
  return row;
}
