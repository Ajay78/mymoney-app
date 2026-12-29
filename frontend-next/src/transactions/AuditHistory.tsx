import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { getCurrentWorkspace, getWorkspaceAuditEvents } from "../auth/workspace-api";
import { getWorkspaceSnapshot, subscribeWorkspace, type AuditEvent } from "./store";
import "./audit-history.css";

const fieldNames: Record<string, string> = {
  name: "Account name", institution: "Institution", type: "Account type", purpose: "Purpose",
  notes: "Notes", openingBalance: "Opening balance", openingDate: "Opening date",
  title: "Description", kind: "Type", amount: "Amount", date: "Date", category: "Category",
  holdingId: "Investment holding", outstandingPaise: "Outstanding balance", annualRateBasisPoints: "Annual interest rate", emiPaise: "Monthly EMI", monthlyExtraPaise: "Monthly extra prepayment", annualExtraPaise: "Annual extra prepayment", remainingMonths: "Remaining months", recurringTemplateId: "Linked EMI reminder", balanceHistory: "Balance history", baseline: "Progress baseline", amountPaise: "Observed balance",
  openingInvestedPaise: "Opening invested amount", openingValuePaise: "Opening value", openingValuationDate: "Opening valuation date", effectiveDate: "Valuation date", valuePaise: "Valuation amount", deltaPaise: "Invested-basis adjustment",
  accountId: "Account", toAccountId: "Destination account", paymentMode: "Payment mode",
  direction: "Direction", reason: "Reason", walletId: "Cash Wallet", cashBalanceTreatment: "Cash balance treatment", key: "Historical entry", status: "Review decision", reviewedAt: "Reviewed at", borrower: "Borrower", borrowerPhone: "Mobile number", principal: "Principal", monthlyInterestRate: "Monthly interest rate", interest: "Interest received", interestDue: "Interest due", interestMonths: "Interest months", balanceAffecting: "Balance treatment", actualBalance: "Statement / counted balance",
  appBalance: "App balance", difference: "Difference", month: "Budget month", target: "Goal target", saved: "Amount saved", ledgerOpeningBalance: "Goal opening balance", ledgerStartDate: "Goal ledger start date", goalId: "Savings goal", targetDate: "Target date", monthlyContribution: "Monthly contribution", nextDue: "Next due date", startDate: "Start date", endDate: "End date", dueDate: "Due date", templateId: "Recurring template", transactionId: "Linked transaction", transactionIds: "Linked transactions", paidAt: "Paid date", frequency: "Frequency", endMode: "End condition",
};

const entityNames: Record<AuditEvent["entityType"], string> = {
  account: "Account", transaction: "Transaction", "cash-adjustment": "Balance adjustment",
  reconciliation: "Reconciliation", "lending-loan": "Lending loan", "lending-pool-fund": "Lending Pool funding", "lending-pool-adjustment": "Lending Pool adjustment", "lending-pool-opening": "Lending Pool opening balance", "lending-pool-reconciliation": "Lending Pool reconciliation", "cash-legacy-review": "Historical Cash review",
  budget: "Budget", goal: "Savings goal", "goal-entry": "Goal activity", "recurring-template": "Recurring template", "recurring-occurrence": "Recurring occurrence", "payment-commitment": "Payment commitment",
  "investment-holding": "Investment holding", "investment-valuation": "Investment valuation", "investment-contribution": "Investment contribution", "investment-basis-adjustment": "Invested-basis correction", liability: "Loan / liability", "manual-asset": "Manual asset", "wealth-account-classification": "Broker cash classification", workspace: "Workspace", "data-health-review": "Data Health review", "duplicate-review": "Duplicate review",
};

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function displayValue(key: string, value: unknown, accountNames: Map<string, string>): string {
  if (value === null || value === undefined || value === "") return "—";
  if (key === "annualRateBasisPoints" && typeof value === "number") return `${(value / 100).toFixed(2)}%`;
  if (key === "accountId" || key === "toAccountId" || key === "walletId") return accountNames.get(String(value)) ?? "Account unavailable";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number" && key.endsWith("Paise")) {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value / 100);
  }
  if (typeof value === "number" && /amount|balance|difference|principal|interest/i.test(key)) {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value);
  }
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}
function eventChanges(event: AuditEvent): { key: string; label: string; before: unknown; after: unknown }[] {
  const before = record(event.before);
  const after = record(event.after);
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((key) => key !== "id");
  if (event.action === "create") return keys.filter((key) => after[key] !== undefined).map((key) => ({ key, label: fieldNames[key] ?? key, before: null, after: after[key] }));
  if (event.action === "delete") return keys.filter((key) => before[key] !== undefined).map((key) => ({ key, label: fieldNames[key] ?? key, before: before[key], after: null }));
  return keys.filter((key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]))
    .map((key) => ({ key, label: fieldNames[key] ?? key, before: before[key], after: after[key] }));
}
function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+@\-\t\r]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}
function csvText(rows: unknown[][]): string {
  return "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}
function exportAuditCsv(events: AuditEvent[], accountNames: Map<string, string>, format: "summary" | "detailed") {
  const ordered = events.slice().sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  const recordReferences = new Map<string, string>();
  ordered.forEach((event) => {
    const snapshot = record(event.after ?? event.before);
    const rawId = typeof snapshot.id === "string" ? snapshot.id : "";
    if (rawId && !recordReferences.has(rawId)) recordReferences.set(rawId, "Record " + String(recordReferences.size + 1).padStart(3, "0"));
  });
  const headers = format === "summary"
    ? ["Event ID", "Action", "Record type", "Record details", "Record date", "Account / destination", "Event summary"]
    : ["Event ID", "Record reference", "Date & time", "Action", "Record type", "Record details", "Record date", "Account / destination", "What changed", "Previous value", "New value"];
  const rows: unknown[][] = [headers];
  ordered.forEach((event, index) => {
    const before = record(event.before);
    const after = record(event.after);
    const context = Object.keys(after).length ? after : before;
    const account = context.accountId ? accountNames.get(String(context.accountId)) ?? "Account unavailable" : "";
    const destination = context.toAccountId ? accountNames.get(String(context.toAccountId)) ?? "Account unavailable" : "";
    const stamp = new Date(event.timestamp);
    const dateTime = Number.isNaN(stamp.getTime()) ? event.timestamp : stamp.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
    const date = typeof context.date === "string" ? context.date : typeof context.openingDate === "string" ? context.openingDate : "";
    const changes = eventChanges(event);
    const eventId = "Event " + String(index + 1).padStart(3, "0");
    const rawRecordId = typeof context.id === "string" ? context.id : "";
    const recordReference = recordReferences.get(rawRecordId) ?? "Record unavailable";
    const accountContext = [account, destination].filter(Boolean).join(" → ");
    const changeSummary = changes.map((change) => {
      const previous = displayValue(change.key, change.before, accountNames);
      const next = displayValue(change.key, change.after, accountNames);
      if (event.action === "create") return change.label + ": " + next;
      if (event.action === "delete") return change.label + ": " + previous + " (deleted)";
      return change.label + ": " + previous + " → " + next;
    }).join("; ");
    if (format === "summary") {
      rows.push([eventId, event.action, entityNames[event.entityType], event.label, date, accountContext,
        (event.action === "create" ? "Created" : event.action === "delete" ? "Deleted" : "Updated") + " " + entityNames[event.entityType].toLowerCase() + (changeSummary ? " — " + changeSummary : "")]);
      return;
    }
    (changes.length ? changes : [{ key: "", label: "Record event", before: "", after: event.label }]).forEach((change) => {
      rows.push([eventId, recordReference, dateTime, event.action, entityNames[event.entityType], event.label, date, accountContext,
        change.label, displayValue(change.key, change.before, accountNames), displayValue(change.key, change.after, accountNames)]);
    });
  });
  const blob = new Blob([csvText(rows)], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "my-money-audit-" + format + "-" + new Date().toISOString().slice(0, 10) + ".csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function AuditHistory({ onBack }: { onBack: () => void }) {
  const workspace = useSyncExternalStore(subscribeWorkspace, getWorkspaceSnapshot, getWorkspaceSnapshot);
  const [visibleCount, setVisibleCount] = useState(30);
  const [remoteEvents, setRemoteEvents] = useState<AuditEvent[] | null>(null);
  useEffect(() => {
    let active = true;
    void getCurrentWorkspace()
      .then(current => getWorkspaceAuditEvents(current.workspaceId, 200))
      .then(result => {
        if (!active) return;
        const types: Record<string, AuditEvent["entityType"]> = {
          accounts: "account", transactions: "transaction", cashAdjustments: "cash-adjustment",
          reconciliations: "reconciliation", lendingLoans: "lending-loan", lendingPoolFunds: "lending-pool-fund",
          lendingPoolAdjustments: "lending-pool-adjustment", lendingPoolReconciliations: "lending-pool-reconciliation",
          cashLegacyReviews: "cash-legacy-review", dataHealthReviews: "data-health-review", duplicateReviews: "duplicate-review",
          budgets: "budget", goals: "goal", goalEntries: "goal-entry", recurringTemplates: "recurring-template",
          recurringOccurrences: "recurring-occurrence", paymentCommitments: "payment-commitment",
          investmentHoldings: "investment-holding", investmentValuations: "investment-valuation",
          investmentContributions: "investment-contribution", investmentBasisAdjustments: "investment-basis-adjustment",
          liabilities: "liability", manualAssets: "manual-asset", "workspace-setting": "workspace"
        };
        setRemoteEvents(result.events.flatMap(event => {
          const entityType = types[event.entityType];
          if (!entityType || !["create", "update", "delete"].includes(event.action)) return [];
          return [{
            id: event.id, timestamp: event.timestamp, action: event.action,
            entityType, entityId: event.entityId, label: event.entityId,
            before: event.before, after: event.after
          } as AuditEvent];
        }));
      })
      .catch(() => { if (active) setRemoteEvents(null); });
    return () => { active = false; };
  }, []);
  const accountNames = useMemo(() => new Map(workspace.accounts.map((account) => [account.id, account.name] as const)), [workspace.accounts]);
  const events = useMemo(() => (remoteEvents ?? workspace.auditLog).slice().sort((a, b) => b.timestamp.localeCompare(a.timestamp)), [remoteEvents, workspace.auditLog]);
  return <section className="section-workspace audit-workspace">
    <button type="button" className="workspace-back-link" onClick={onBack}>← Back to More</button>
    <div className="section-heading">
      <p className="eyebrow">RECORD HISTORY</p>
      <h1>Audit history</h1>
      <p className="welcome-copy">A read-only timeline of account, transaction, lending, pool, cash adjustment and reconciliation changes.</p>
    </div>
    <div className="audit-toolbar">
      <div><strong>{events.length}</strong><span> retained events · newest first · maximum 250</span></div>
      <div className="audit-export-actions">
        <button type="button" className="ds-button ds-button--secondary" disabled={!events.length} onClick={() => exportAuditCsv(events, accountNames, "summary")}>Export summary CSV</button>
        <button type="button" className="ds-button ds-button--secondary" disabled={!events.length} onClick={() => exportAuditCsv(events, accountNames, "detailed")}>Export detailed CSV</button>
      </div>
    </div>
    {!events.length ? <div className="panel audit-empty"><span aria-hidden="true">✓</span><h2>No audit events yet</h2><p>Changes to accounts, transactions, lending, pool, cash adjustments and reconciliations will appear here.</p></div> :
      <div className="audit-list">{events.slice(0, visibleCount).map((event) => {
        const changes = eventChanges(event);
        return <article className="panel audit-event" key={event.id}>
          <div className="audit-event-heading">
            <div><span className={"audit-action audit-action--" + event.action}>{event.action}</span><strong>{entityNames[event.entityType]}</strong><span className="audit-event-label">{event.label}</span></div>
            <time dateTime={event.timestamp}>{new Date(event.timestamp).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time>
          </div>
          {event.reason && <p className="audit-reason"><strong>Reason:</strong> {event.reason}</p>}
          <div className="audit-change-list">{changes.map((change) => <div className="audit-change" key={change.key}>
            <strong>{change.label}</strong><span>{displayValue(change.key, change.before, accountNames)}</span><i aria-hidden="true">→</i><span>{displayValue(change.key, change.after, accountNames)}</span>
          </div>)}</div>
          <details className="audit-snapshots"><summary>View before / after snapshots</summary>
            <div className="audit-snapshot-grid"><div><strong>Before</strong><pre>{event.before === null ? "No previous record" : JSON.stringify(event.before, null, 2)}</pre></div>
              <div><strong>After</strong><pre>{event.after === null ? "Record deleted" : JSON.stringify(event.after, null, 2)}</pre></div></div>
          </details>
        </article>;
      })}</div>}
    {events.length > visibleCount && <button type="button" className="ds-button ds-button--secondary audit-load-more" onClick={() => setVisibleCount((count) => count + 30)}>Load 30 more events</button>}
    <p className="tw-disclaimer">Audit history is read-only and does not affect account balances. When signed in, this view loads the protected server audit history; otherwise it shows locally retained device history. Use synthetic data only in staging.</p>
  </section>;
}
