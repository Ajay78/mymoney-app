import { useMemo, useState, useSyncExternalStore } from "react";
import { deriveDataHealth, type DataHealthFinding, type DataHealthTarget } from "./data-health";
import { deleteTransaction } from "./ledger";
import { getWorkspaceSnapshot, setSharedDataHealthReviews, setSharedDuplicateReviews, setSharedTransactions, subscribeWorkspace } from "./store";
import "./data-health.css";

type Props = { onOpenTransaction: (id: string) => void; onOpenLoan: (loanId: string, repaymentId?: string) => void };
const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number.isFinite(value) ? value : 0);
const dateLabel = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "Undated";
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

function targetLabel(target: DataHealthTarget | null) {
  if (!target) return "No linked record";
  if (target.type === "transaction") return "Activity transaction";
  return target.type === "loan" ? "Personal Lending loan" : "Personal Lending repayment";
}

export default function DataHealth({ onOpenTransaction, onOpenLoan }: Props) {
  const workspace = useSyncExternalStore(subscribeWorkspace, getWorkspaceSnapshot, getWorkspaceSnapshot);
  const [message, setMessage] = useState("");
  const result = useMemo(() => deriveDataHealth(workspace, today()), [workspace]);
  const reviewKeys = new Set(workspace.dataHealthReviews.map(review => review.key));
  const active = result.findings.filter(finding => !reviewKeys.has(finding.key));
  const reviewed = workspace.dataHealthReviews.slice().sort((a, b) => b.reviewedAt.localeCompare(a.reviewedAt));
  const checks = active.filter(f => f.severity === "check").length;
  const suggestions = active.filter(f => f.severity === "review").length + result.duplicates.length;

  function openTarget(target: DataHealthTarget | null) {
    if (!target) return;
    if (target.type === "transaction") onOpenTransaction(target.id);
    else if (target.type === "loan") onOpenLoan(target.id);
    else onOpenLoan(target.loanId, target.repaymentId);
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
  function deleteDuplicate(transactionId: string) {
    const current = getWorkspaceSnapshot().transactions;
    const transaction = current.find(item => item.id === transactionId);
    if (!transaction) {
      setMessage("This transaction is no longer available. Refresh Data Health and review again.");
      return;
    }
    if (transaction.systemManaged || transaction.linkedRecordType) {
      setMessage("This transaction is managed by a linked feature and cannot be deleted here.");
      return;
    }
    if (!window.confirm(`Delete “${transaction.title || transaction.kind}”? This will update the account balance and cannot be undone.`)) return;
    try {
      setSharedTransactions(deleteTransaction(transaction.id, current), "Deleted a possible duplicate after explicit Data Health review.");
      setMessage("Transaction deleted. The duplicate checks have been refreshed.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "This transaction could not be deleted.");
    }
  }
  function keepBoth(pairKey: string) {
    try {
      if (!workspace.duplicateReviews.some(item => item.pairKey === pairKey && item.status === "intentional")) {
        setSharedDuplicateReviews([...workspace.duplicateReviews, { id: pairKey, pairKey, status: "intentional", reviewedAt: new Date().toISOString() }]);
      }
      setMessage("This pair is recorded as intentional. Neither transaction was changed.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save this decision."); }
  }

  const groups: DataHealthFinding["group"][] = ["Transactions", "Personal Lending"];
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
      <div><small>REVIEWED</small><strong>{reviewed.length}</strong></div>
    </div>
    <p className="data-health-note">These checks never edit, delete, restore or upload records. A finding can be marked expected or dismissed; the decision remains available under Reviewed checks.</p>
    {groups.map(group => {
      const rows = active.filter(finding => finding.group === group);
      return <section className="data-health-group" key={group}>
        <h2>{group}</h2>
        {!rows.length ? <p className="data-health-empty">No active flags from these checks.</p> : rows.map(finding => <article className="data-health-finding" key={finding.key}>
          <div className="data-health-finding-copy">
            <strong>{finding.title}</strong>
            <span>{finding.detail}</span>
            <small>{targetLabel(finding.target)}</small>
          </div>
          <div className="data-health-actions">
            {finding.target && <button type="button" className="ds-button ds-button--secondary" onClick={() => openTarget(finding.target)}>Open record</button>}
            <button type="button" className="ds-button ds-button--secondary" onClick={() => reviewFinding(finding, "expected")}>Mark expected</button>
            <button type="button" className="ds-button ds-button--ghost" onClick={() => reviewFinding(finding, "dismissed")}>Dismiss</button>
          </div>
        </article>)}
      </section>;
    })}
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
            <button type="button" className="ds-button ds-button--ghost" disabled={Boolean(pair.a.systemManaged || pair.a.linkedRecordType)} onClick={() => deleteDuplicate(pair.a.id)}>Delete A</button>
            <button type="button" className="ds-button ds-button--ghost" disabled={Boolean(pair.b.systemManaged || pair.b.linkedRecordType)} onClick={() => deleteDuplicate(pair.b.id)}>Delete B</button>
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
    <p className="data-health-footnote">Possible duplicates are suggestions, not proof. Open either entry to edit it, or delete an eligible ordinary transaction only after confirmation. Linked/system-managed transactions cannot be deleted here. “Keep both” records that the pair is intentional and does not change either transaction. Payment commitments and recurring-template checks will be connected when those canonical modules are implemented; they are not inferred from unavailable collections.</p>
  </section>;
}
