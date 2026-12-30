import { requireVerifiedPrincipal, authorizeWorkspaceAction } from "./workspace-access.js";
import { sanitizeFinancialAggregate } from "./assistant-financial-intelligence.js";
const TIME_ZONE = "Asia/Kolkata";
function localParts(value) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(value);
  return Object.fromEntries(parts.filter(part => part.type !== "literal").map(part => [part.type, part.value]));
}
function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
function amountToMinor(value) {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "number" && !Number.isFinite(value)) return null;
  const match = /^([+-]?)(\\d+)(?:\\.(\\d*))?(?:[eE]([+-]?\\d+))?$/.exec(String(value));
  if (!match) return null;
  const exponent = Number(match[4] ?? "0");
  if (!Number.isSafeInteger(exponent) || Math.abs(exponent) > 1000) return null;
  const digits = BigInt(`${match[2]}${match[3] ?? ""}`);
  const power = 2 + exponent - (match[3] ?? "").length;
  let absolute;
  if (power >= 0) {
    if (power > 18) return null;
    absolute = digits * (10n ** BigInt(power));
  } else {
    const divisorPower = -power;
    if (divisorPower > 1000) return digits === 0n ? 0 : null;
    const divisor = 10n ** BigInt(divisorPower);
    if (digits % divisor !== 0n) return null;
    absolute = digits / divisor;
  }
  const minor = absolute * (match[1] === "-" ? -1n : 1n);
  if (minor > BigInt(Number.MAX_SAFE_INTEGER) || minor < BigInt(Number.MIN_SAFE_INTEGER)) return null;
  return Number(minor);
}
function rowsFrom(result) {
  if (!result || result.success === false || !Array.isArray(result.results)) throw Object.assign(new Error("Financial records could not be read."), { code: "financial_read_failed", status: 500 });
  return result.results;
}
export async function readMonthlySpendingAggregate({ db, principal, now = new Date() }) {
  if (!db || typeof db.prepare !== "function") throw new TypeError("A D1-compatible database binding is required.");
  const verified = requireVerifiedPrincipal(principal);
  const memberships = rowsFrom(await db.prepare("SELECT workspace_id, role FROM workspace_memberships WHERE principal_id = ? ORDER BY workspace_id LIMIT 2").bind(verified.id).all());
  if (memberships.length !== 1 || memberships[0].role !== "owner" || typeof memberships[0].workspace_id !== "string" || !memberships[0].workspace_id) {
    throw Object.assign(new Error("The owner workspace is missing or ambiguous."), { code: "workspace_unavailable", status: 503 });
  }
  const workspaceId = memberships[0].workspace_id;
  authorizeWorkspaceAction({ principal: verified, workspaceId, membership: { workspace_id: workspaceId, principal_id: verified.id, role: "owner" }, action: "read" });
  const parts = localParts(now), period = `${parts.year}-${parts.month}`, asOfDate = `${parts.year}-${parts.month}-${parts.day}`;
  const transactions = rowsFrom(await db.prepare("SELECT record_id, payload_json FROM workspace_records WHERE workspace_id = ? AND collection = 'transactions' ORDER BY record_id").bind(workspaceId).all());
  let amountMinor = 0, complete = true;
  for (const stored of transactions) {
    let transaction;
    try { transaction = JSON.parse(stored.payload_json); } catch { complete = false; continue; }
    if (!transaction || typeof transaction !== "object" || Array.isArray(transaction) || transaction.id !== stored.record_id) { complete = false; continue; }
    if (transaction.kind !== "Expense") continue;
    if (!validDate(transaction.date)) { complete = false; continue; }
    if (transaction.date.slice(0, 7) !== period || transaction.date > asOfDate) continue;
    const minor = amountToMinor(transaction.amount);
    if (minor === null || !Number.isSafeInteger(amountMinor + minor)) { complete = false; continue; }
    amountMinor += minor;
  }
  return sanitizeFinancialAggregate({ intent: "monthly_spending", label: "Recorded expenses", amountMinor, currency: "INR", period, asOfDate, complete, limitations: complete ? [] : ["Some stored transaction data was invalid; the total may be incomplete."], calculationVersion: "v1" });
}
