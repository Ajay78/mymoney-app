import { authorizeWorkspaceAction, requireVerifiedPrincipal } from "./workspace-access.js";
import { readWorkspaceSnapshot, WORKSPACE_COLLECTIONS } from "./workspace-read.js";
import { sanitizeFinancialAggregate } from "./assistant-financial-intelligence.js";

function fail(code, message, status = 500) {
  throw Object.assign(new Error(message), { code, status });
}
function rowsFrom(result, label) {
  if (!result || result.success === false || !Array.isArray(result.results)) {
    fail("financial_read_failed", `Could not read authorised ${label} data.`);
  }
  return result.results;
}
function isDateOnly(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}
function rupeesToPaise(value) {
  if (typeof value !== "number" && typeof value !== "string") return null;
  const source = String(value);
  const match = /^([+-]?)(\d+)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(source);
  if (!match || (typeof value === "number" && !Number.isFinite(value))) return null;
  const exponent = Number(match[4] ?? "0");
  if (!Number.isSafeInteger(exponent) || Math.abs(exponent) > 100) return null;
  const digits = BigInt(`${match[2]}${match[3] ?? ""}`);
  const power = 2 + exponent - (match[3] ?? "").length;
  let minor;
  if (power >= 0) {
    if (power > 18) return null;
    minor = digits * (10n ** BigInt(power));
  } else {
    if (-power > 100 || digits % (10n ** BigInt(-power)) !== 0n) return null;
    minor = digits / (10n ** BigInt(-power));
  }
  if (match[1] === "-") minor = -minor;
  const number = Number(minor);
  return Number.isSafeInteger(number) ? number : null;
}
function indiaDate(now) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(now);
}

/**
 * Reads only the authenticated owner's transaction collection. It deliberately
 * does not call readWorkspaceSnapshot, which loads every financial collection.
 */
export async function readCurrentMonthSpending({ db, principal, now = new Date() }) {
  if (!db || typeof db.prepare !== "function") throw new TypeError("A D1 database binding is required.");
  const verified = requireVerifiedPrincipal(principal);
  const workspaceResult = await db.prepare(
    "SELECT w.id AS workspace_id, m.workspace_id AS member_workspace_id, m.principal_id, m.role " +
    "FROM workspace_memberships m JOIN workspaces w ON w.id = m.workspace_id " +
    "WHERE m.principal_id = ? ORDER BY w.created_at LIMIT 2"
  ).bind(verified.id).all();
  const workspaces = rowsFrom(workspaceResult, "workspace membership");
  if (workspaces.length !== 1) fail("financial_workspace_unavailable", "The owner workspace is missing or ambiguous.", 503);
  const workspace = workspaces[0];
  authorizeWorkspaceAction({
    principal,
    workspaceId: workspace.workspace_id,
    membership: {
      workspace_id: workspace.member_workspace_id,
      principal_id: workspace.principal_id,
      role: workspace.role
    },
    action: "read"
  });
  if (workspace.role !== "owner") fail("financial_workspace_forbidden", "Only the workspace owner can enable financial assistance.", 403);

  const result = await db.prepare(
    "SELECT record_id, payload_json, revision FROM workspace_records " +
    "WHERE workspace_id = ? AND collection = 'transactions' ORDER BY record_id"
  ).bind(workspace.workspace_id).all();
  const records = rowsFrom(result, "transaction");
  const asOfDate = indiaDate(now);
  const period = asOfDate.slice(0, 7);
  let amountMinor = 0;
  let invalidExpenseRows = 0;
  for (const row of records) {
    let transaction;
    try { transaction = JSON.parse(row.payload_json); }
    catch { fail("financial_storage_corrupt", "A stored transaction could not be verified."); }
    if (!transaction || typeof transaction !== "object" || Array.isArray(transaction) ||
        transaction.id !== row.record_id || !Number.isSafeInteger(row.revision) || row.revision < 1) {
      fail("financial_storage_corrupt", "A stored transaction identity or revision is invalid.");
    }
    if (transaction.kind !== "Expense") continue;
    if (!isDateOnly(transaction.date)) { invalidExpenseRows += 1; continue; }
    if (transaction.date.slice(0, 7) !== period || transaction.date > asOfDate) continue;
    const paise = rupeesToPaise(transaction.amount);
    if (paise === null || paise < 0) { invalidExpenseRows += 1; continue; }
    amountMinor += paise;
    if (!Number.isSafeInteger(amountMinor)) fail("financial_total_unsafe", "The monthly total exceeds the supported safe range.");
  }
  return sanitizeFinancialAggregate({
    intent: "monthly_spending",
    label: "Expenses recorded this month",
    amountMinor,
    currency: "INR",
    period,
    asOfDate,
    complete: invalidExpenseRows === 0,
    limitations: invalidExpenseRows ? ["Some expense records had invalid dates or amounts and were excluded."] : [],
    calculationVersion: "v1"
  });
}

export function isMonthlySpendingQuestion(message) {
  return typeof message === "string" && /\b(?:how much (?:did i (?:spend|spent)|have i spent)|my (?:monthly )?spending|monthly expenses|expenses? (?:for|in|this) (?:the )?current month|spent this month)\b/i.test(message);
}


/**
 * Broad read-only financial permission boundary for assistant intelligence.
 * The verified owner workspace is resolved server-side. The complete snapshot
 * stays inside the Worker; callers must derive a minimal answer before any
 * model invocation. Never pass this return value to the language model.
 */
export async function readAuthorizedFinancialWorkspace({ db, principal }) {
  if (!db || typeof db.prepare !== "function" || typeof db.batch !== "function") {
    throw new TypeError("A D1 database binding with batch support is required.");
  }
  const verified = requireVerifiedPrincipal(principal);
  const membershipResult = await db.prepare(
    "SELECT workspace_id, principal_id, role FROM workspace_memberships WHERE principal_id = ? ORDER BY workspace_id"
  ).bind(verified.id).all();
  const memberships = rowsFrom(membershipResult, "workspace membership");
  if (memberships.length !== 1) {
    fail("financial_workspace_unavailable", "The owner workspace is missing or ambiguous.", 503);
  }
  const membership = memberships[0];
  if (membership.principal_id !== verified.id || membership.role !== "owner") {
    fail("financial_workspace_forbidden", "Only the verified workspace owner can enable financial assistance.", 403);
  }
  const snapshot = await readWorkspaceSnapshot({
    db, principal, workspaceId: membership.workspace_id
  });
  if (snapshot.role !== "owner") {
    fail("financial_workspace_forbidden", "Only the verified workspace owner can enable financial assistance.", 403);
  }
  const collections = {};
  for (const name of WORKSPACE_COLLECTIONS) {
    collections[name] = snapshot.collections[name] ?? [];
  }
  return Object.freeze({
    workspaceRevision: snapshot.workspaceRevision,
    asOfDate: indiaDate(new Date()),
    collections: Object.freeze(collections),
    settings: Object.freeze({ ...snapshot.settings }),
    diagnostics: Object.freeze({
      valid: snapshot.diagnostics.valid,
      structuralIssueCount: snapshot.diagnostics.structural.length,
      financialIssueCount: snapshot.diagnostics.financial.length
    })
  });
}
