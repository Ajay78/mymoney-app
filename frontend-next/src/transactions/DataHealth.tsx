import { useMemo, useState, useSyncExternalStore } from "react";
import { deriveDataHealth, type DataHealthFinding, type DataHealthTarget } from "./data-health";
import { getWorkspaceSnapshot, setSharedDataHealthReviews, setSharedDuplicateReviews, subscribeWorkspace } from "./store";
import "./data-health.css";

type Props = { onOpenTransaction: (id: string) => void; onOpenLoan: (loanId: string, repaymentId?: string) => void; onNavigate?: (section: string) => void };
const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number.isFinite(value) ? value : 0);
const dateLabel = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "Undated";
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

function targetLabel(target: DataHealthTarget | null) {
  if (!target) return "No linked record";
  if (target.type === "transaction") return "Activity transaction";
  if (target.type === "loan") return "Personal Lending loan";
  if (target.type === "repayment") return "Personal Lending repayment";
  return "Related workspace";
}

export default function DataHealth({ onOpenTransaction, onOpenLoan, onNavigate }: Props) {
  const workspace = useSyncExternalStore(subscribeWorkspace, getWorkspaceSnapshot, getWorkspaceSnapshot);
  const [message, setMessage] = useState("");
  const result = useMemo(() => deriveDataHealth(workspace, today()), [workspace]);
  const reviewKeys = new Set(workspace.dataHealthReviews.map(review => review.key));
  const active = result.findings.filter(finding => !reviewKeys.has(finding.key));
  const reviewed = workspace.dataHealthReviews.slice().sort((a, b) => b.reviewedAt.localeCompare(a.reviewedAt));
  const checks = active.filter(f => f.severity === "check").length;
  const suggestions = active.filter(f => f.severity === "review").length + result.duplicates.length;
  const reminders = active.filter(f => f.severity === "reminder").length;

  function openTarget(target: DataHealthTarget | null) {
    if (!target) return;
    if (target.type === "transaction") onOpenTransaction(target.id);
    else if (target.type === "loan") onOpenLoan(target.id);
    else if (target.type === "repayment") onOpenLoan(target.loanId, target.repaymentId);
    else onNavigate?.(target.section);
  }
  function reviewFinding(finding: DataHealthFinding, status: "expected" | "dismissed") {
    try {
      setSharedDataHealthReviews([
        ...workspace.dataHealthReviews.filter(item => item.key !== finding.key),
        { key: finding.key, status, group: finding.group, title: finding.title, detail: finding.detail, target: finding.target, reviewedAt: new Date().toISOString() },
      ]);
      setMessage(status === "expected" ? "Finding marked as expected." : "Finding dismissed from active checks.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save this review."); }
  }
  function showAgain(key: string) {
    try {
      setSharedDataHealthReviews(workspace.dataHealthReviews.filter(item => item.key !== key));
      setMessage("Finding returned to active checks.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not update this review."); }
  }
  function keepBoth(pairKey: string) {
    try {
      if (!workspace.duplicateReviews.some(item => item.pairKey === pairKey && item.status === "intentional")) {
        setSharedDuplicateReviews([...workspace.duplicateReviews, { id: pairKey, pairKey, status: "intentional", reviewedAt: new Date().toISOString() }]);
      }
      setMessage("This pair is recorded as intentional. Neither transaction was changed.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save this decision."); }
  }

  const groups: DataHealthFinding["group"][] = ["Transactions", "Accounts", "Personal Lending", "Planning", "Payments & Recurring", "Investments & Wealth", "Audit History"];
  const groupRecordCount = (group: DataHealthFinding["group"]) => {
    switch (group) {
      case "Transactions": return workspace.transactions.length;
      case "Accounts": return workspace.accounts.length;
      case "Personal Lending": return workspace.lendingLoans.length + workspace.lendingLoans.reduce((sum, loan) => sum + (Array.isArray(loan.repayments) ? loan.repayments.length : 0), 0);
      case "Planning": return workspace.budgets.length + workspace.goals.length + workspace.goalEntries.length;
      case "Payments & Recurring": return workspace.recurringTemplates.length + workspace.recurringOccurrences.length + workspace.paymentCommitments.length;
      case "Investments & Wealth": return workspace.investmentHoldings.length + workspace.investmentValuations.length + workspace.investmentContributions.length + workspace.investmentBasisAdjustments.length + workspace.liabilities.length + workspace.manualAssets.length;
      case "Audit History": return workspace.auditLog.length;
    }
  };
  return <section className="data-health-workspace" aria-labelledby="data-health-title">
    <div className="section-heading">
      <p className="eyebrow">RECORD QUALITY CHECK</p>
      <h1 id="data-health-title">Data Health</h1>
      <p className="welcome-copy">Read-only checks for record inconsistencies, broken references and possible duplicates. Review each suggestion before changing a record.</p>
    </div>
    {message && <p className="data-health-status" role="status">{message}</p>}
    <div className="data-health-stats">
      <div><small>DATA CHECKS</small><strong>{checks}</strong></div>
      <div><small>REVIEW SUGGESTIONS</small><strong>{suggestions}</strong></div>
      <div><small>REMINDERS</small><strong>{reminders}</strong></div>
      <div><small>REVIEWED</small><strong>{reviewed.length}</strong></div>
    </div>
    <p className="data-health-note">These checks never edit, delete, restore or upload records. A finding can be marked expected or dismissed; the decision remains available under Reviewed checks.</p>
    {groups.map(group => {
      const rows = active.filter(finding => finding.group === group);
      return <section className="data-health-group" key={group}>
        <h2>{group} <span className="data-health-count">{groupRecordCount(group)} records · {rows.length} findings</span></h2>
        {!rows.length ? <p className="data-health-empty">{groupRecordCount(group) === 0 ? "No records to check in this section yet. Load the synthetic test dataset above to explore the checks." : "No issues flagged across these records by the available checks."}</p> : rows.map(finding => <article className="data-health-finding" key={finding.key}>
          <div className="data-health-finding-copy">
            <strong>{finding.title}</strong>
            <span>{finding.detail}</span>
            <small>{targetLabel(finding.target)}</small>
          </div>
          <div className="data-health-actions">
            {finding.target && <button type="button" className="ds-button ds-button--secondary" onClick={() => openTarget(finding.target)}>{finding.target.type === "section" ? "Open workspace" : "Open record"}</button>}
            <button type="button" className="ds-button ds-button--secondary" onClick={() => reviewFinding(finding, "expected")}>Mark expected</button>
            <button type="button" className="ds-button ds-button--ghost" onClick={() => reviewFinding(finding, "dismissed")}>Dismiss</button>
          </div>
        </article>)}
      </section>;
    })}
    {active.length === 0 && result.duplicates.length === 0 && <p className="data-health-empty">No active issues flagged. Your records passed the available checks or the findings have been reviewed.</p>}
    <section className="data-health-group">
      <h2>Possible duplicate transactions <span className="data-health-count">{result.duplicates.length} to review</span></h2>
      {!result.duplicates.length ? <p className="data-health-empty">No possible duplicate pairs detected.</p> : result.duplicates.map((pair, index) => {
        const account = workspace.accounts.find(item => item.id === pair.a.accountId);
        const confidence = pair.score >= 85 ? "High" : pair.score >= 75 ? "Medium" : "Possible";
        return <article className="data-health-finding data-health-duplicate" key={pair.key}>
          <div className="data-health-finding-copy">
            <strong>Match {index + 1} · {confidence} confidence ({pair.score}/100)</strong>
            <span>A: {pair.a.title || pair.a.kind} · {dateLabel(pair.a.date)} · {money(pair.a.amount)}</span>
            <span>B: {pair.b.title || pair.b.kind} · {dateLabel(pair.b.date)} · {money(pair.b.amount)}</span>
            <small>{account?.name ?? (pair.a.paymentMode === "Cash" ? "Cash" : "Unknown account")} · {pair.reasons.join(" · ")}</small>
          </div>
          <div className="data-health-actions">
            <button type="button" className="ds-button ds-button--secondary" onClick={() => onOpenTransaction(pair.a.id)}>Open A</button>
            <button type="button" className="ds-button ds-button--secondary" onClick={() => onOpenTransaction(pair.b.id)}>Open B</button>
            <button type="button" className="ds-button ds-button--ghost" onClick={() => keepBoth(pair.key)}>Keep both</button>
          </div>
        </article>;
      })}
    </section>
    {reviewed.length > 0 && <details className="data-health-reviewed">
      <summary>Reviewed checks <span className="data-health-count">{reviewed.length}</span></summary>
      {reviewed.map(item => <article className="data-health-reviewed-item" key={item.key}>
        <div><strong>{item.title}</strong><span>{item.detail}</span><small>{item.status === "expected" ? "Marked expected" : "Dismissed"} · {new Date(item.reviewedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</small></div>
        <button type="button" className="ds-button ds-button--secondary" onClick={() => showAgain(item.key)}>Show again</button>
      </article>)}
    </details>}
    <p className="data-health-footnote">Possible duplicates are suggestions, not proof. Compare both entries before editing or deleting. “Keep both” records that the pair is intentional and does not change either transaction. Checks cover the available canonical workspace collections. Open the owning module to review a finding; no source record is changed automatically.</p>
  </section>;
}
