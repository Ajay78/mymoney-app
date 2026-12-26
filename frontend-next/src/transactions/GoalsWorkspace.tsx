import { useMemo, useState, useSyncExternalStore } from "react";
import { calculateGoalLedgerBalance, calculateGoalLedgerSummary, validateGoalLedger, type GoalActivityEntry, type GoalActivityKind } from "../domain/goal-ledger";
import { getWorkspaceSnapshot, setSharedPlanningRecords, subscribeWorkspace } from "./store";
import type { PlanningSourceRecord } from "./store";

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(value);
const makeId = () => `goal-entry-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const activityLabels: Record<GoalActivityKind, string> = {
  contribution: "Contribution", withdrawal: "Withdrawal",
  "adjustment-increase": "Balance adjustment · Increase",
  "adjustment-decrease": "Balance adjustment · Decrease",
};
const signed = (entry: GoalActivityEntry) => entry.kind === "contribution" || entry.kind === "adjustment-increase" ? 1 : -1;

export default function GoalsWorkspace() {
  const workspace = useSyncExternalStore(subscribeWorkspace, getWorkspaceSnapshot, getWorkspaceSnapshot);
  const asOf = today();
  const entries = workspace.goalEntries as unknown as GoalActivityEntry[];
  const [goalName, setGoalName] = useState("");
  const [target, setTarget] = useState("");
  const [saved, setSaved] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [monthly, setMonthly] = useState("");
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [activeGoalId, setActiveGoalId] = useState<string | null>(null);
  const [activityGoalId, setActivityGoalId] = useState<string | null>(null);
  const [activityKind, setActivityKind] = useState<GoalActivityKind>("contribution");
  const [activityMode, setActivityMode] = useState<"manual" | "transaction">("manual");
  const [activityAmount, setActivityAmount] = useState("");
  const [activityDate, setActivityDate] = useState(asOf);
  const [activityNote, setActivityNote] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const summaries = useMemo(() => new Map(workspace.goals.map(goal => [
    goal.id, calculateGoalLedgerSummary(goal, entries, asOf),
  ])), [workspace.goals, entries, asOf]);
  const totalTarget = workspace.goals.reduce((sum, goal) => sum + Number(goal.target ?? 0), 0);
  const totalSaved = workspace.goals.reduce((sum, goal) => sum + (summaries.get(goal.id)?.saved ?? Number(goal.saved ?? 0)), 0);
  const totalRemaining = workspace.goals.reduce((sum, goal) => sum + (summaries.get(goal.id)?.remaining ?? 0), 0);
  const selectedTransaction = workspace.transactions.find(item => item.id === transactionId);
  const linkedIds = new Set(entries.map(item => item.transactionId).filter((id): id is string => Boolean(id)));
  const activityGoal = workspace.goals.find(item => item.id === activityGoalId);
  const ledgerStartForActivity = typeof activityGoal?.ledgerStartDate === "string" ? String(activityGoal.ledgerStartDate) : asOf;
  const availableTransactions = workspace.transactions.filter(item =>
    item.date >= ledgerStartForActivity && item.date <= asOf && ["Income", "Expense", "Investment", "Transfer"].includes(item.kind) && !item.systemManaged && !item.linkedRecordType && !item.plannedPaymentId
    && !item.recurringTemplateId && !item.recurringOccurrenceId && !linkedIds.has(item.id));

  function resetGoalForm() {
    setShowGoalForm(false); setEditingGoalId(null); setGoalName(""); setTarget(""); setSaved("");
    setTargetDate(""); setMonthly(""); setError("");
  }
  function editGoal(goal: PlanningSourceRecord) {
    setEditingGoalId(goal.id); setGoalName(String(goal.name ?? "")); setTarget(String(goal.target ?? ""));
    setSaved(String(summaries.get(goal.id)?.saved ?? goal.saved ?? 0)); setTargetDate(String(goal.targetDate ?? ""));
    setMonthly(String(goal.monthlyContribution ?? "")); setShowGoalForm(true); setError(""); setNotice("");
  }
  function saveGoal(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const targetValue = Number(target), monthlyValue = monthly === "" ? 0 : Number(monthly);
    const existing = workspace.goals.find(item => item.id === editingGoalId);
    const savedValue = existing ? summaries.get(existing.id)?.saved ?? Number(existing.saved ?? 0) : Number(saved);
    if (!goalName.trim() || goalName.trim().length > 80 || !Number.isFinite(targetValue) || targetValue <= 0
      || !Number.isFinite(savedValue) || savedValue < 0 || !Number.isFinite(monthlyValue) || monthlyValue < 0
      || Math.round(targetValue * 100) !== targetValue * 100 || Math.round(monthlyValue * 100) !== monthlyValue * 100) {
      setError("Enter a goal name (up to 80 characters), a positive target, and valid saved/monthly amounts."); return;
    }
    const changedPlan = !existing || Number(existing.monthlyContribution ?? 0) !== monthlyValue;
    const id = editingGoalId ?? makeId();
    const record: PlanningSourceRecord = {
      ...(existing ?? {}), id, name: goalName.trim(), target: targetValue, saved: savedValue,
      monthlyContribution: monthlyValue,
      ...(existing ? {} : { ledgerOpeningBalance: savedValue, ledgerStartDate: asOf, ledgerOpeningSource: "initial-saved" }),
      ...(changedPlan ? { planStartDate: asOf, planStartSaved: savedValue } : {}),
    };
    if (targetDate) record.targetDate = targetDate; else delete record.targetDate;
    const next = editingGoalId ? workspace.goals.map(item => item.id === editingGoalId ? record : item) : [...workspace.goals, record];
    try {
      setSharedPlanningRecords({ goals: next }, editingGoalId ? "Savings goal details updated." : "Savings goal created.");
      resetGoalForm(); setNotice(existing ? "Goal details updated. Activity history and saved balance were preserved." : "Goal created. Its initial saved amount is recorded as the opening balance.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save this goal."); }
  }
  function openActivity(goal: PlanningSourceRecord, kind: GoalActivityKind, mode: "manual" | "transaction" = "manual") {
    setActivityGoalId(goal.id); setActivityKind(kind); setActivityMode(mode); setActivityAmount(""); setActivityDate(asOf);
    setActivityNote(""); setTransactionId(""); setEditingEntryId(null); setError(""); setNotice("");
  }
  function editActivity(entry: GoalActivityEntry) {
    if (entry.source === "transaction") { setError("Unlink this Activity transaction before editing its goal entry."); return; }
    setActivityGoalId(entry.goalId); setActivityKind(entry.kind); setActivityMode("manual"); setActivityAmount(String(entry.amount));
    setActivityDate(entry.date); setActivityNote(entry.note ?? ""); setTransactionId(""); setEditingEntryId(entry.id); setError(""); setNotice("");
  }
  function closeActivity() {
    setActivityGoalId(null); setActivityAmount(""); setActivityNote(""); setTransactionId("");
    setEditingEntryId(null); setError("");
  }
  function saveActivity(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const goal = workspace.goals.find(item => item.id === activityGoalId);
    if (!goal) { setError("This goal could not be found. Refresh and try again."); return; }
    if (activityMode === "manual" && (!Number.isFinite(Number(activityAmount)) || Number(activityAmount) <= 0 || Math.round(Number(activityAmount) * 100) !== Number(activityAmount) * 100)) {
      setError("Enter an amount greater than zero with up to two decimal places."); return;
    }
    if (activityMode === "manual" && (!/^\d{4}-\d{2}-\d{2}$/.test(activityDate) || activityDate > asOf)) {
      setError("Choose a valid activity date that is not in the future."); return;
    }
    const sourceTx = activityMode === "transaction" ? workspace.transactions.find(item => item.id === transactionId) : undefined;
    if (activityMode === "transaction" && (!sourceTx || !availableTransactions.some(item => item.id === sourceTx.id))) {
      setError("Choose an eligible, unlinked Activity transaction."); return;
    }
    const date = sourceTx?.date ?? activityDate;
    const amount = sourceTx?.amount ?? Number(activityAmount);
    const existingLedger = typeof goal.ledgerOpeningBalance === "number";
    const baseGoal: PlanningSourceRecord = existingLedger ? goal : {
      ...goal, ledgerOpeningBalance: Number(goal.saved ?? 0), ledgerStartDate: asOf, ledgerOpeningSource: "legacy-saved",
    };
    const newEntry: GoalActivityEntry = {
      id: editingEntryId ?? makeId(), goalId: goal.id, kind: activityKind, amount, date,
      source: activityMode === "transaction" ? "transaction" : "manual",
      ...(activityNote.trim() ? { note: activityNote.trim() } : {}),
      ...(sourceTx ? { transactionId: sourceTx.id } : {}),
    };
    const nextEntries = editingEntryId
      ? entries.map(item => item.id === editingEntryId ? newEntry : item)
      : [...entries, newEntry];
    try {
      validateGoalLedger(baseGoal, nextEntries);
      const nextSaved = calculateGoalLedgerBalance(baseGoal, nextEntries, asOf);
      const nextGoals = workspace.goals.map(item => item.id === goal.id ? { ...baseGoal, saved: nextSaved } : item);
      setSharedPlanningRecords({ goals: nextGoals, goalEntries: nextEntries as unknown as PlanningSourceRecord[] },
        editingEntryId ? "Goal activity entry edited." : sourceTx ? "Existing Activity transaction linked to goal." : "Manual goal activity recorded.");
      closeActivity();
      setNotice(sourceTx ? "Existing transaction linked. No duplicate transaction or account balance change." : "Goal activity saved. No account balance or transaction was changed.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save goal activity."); }
  }
  function removeActivity(entry: GoalActivityEntry) {
    if (!window.confirm("Delete this goal activity entry? The original Activity transaction, if linked, will remain unchanged.")) return;
    const goal = workspace.goals.find(item => item.id === entry.goalId);
    if (!goal) return;
    const nextEntries = entries.filter(item => item.id !== entry.id);
    try {
      const savedValue = calculateGoalLedgerBalance(goal, nextEntries, asOf);
      const nextGoals = workspace.goals.map(item => item.id === goal.id ? { ...item, saved: savedValue } : item);
      setSharedPlanningRecords({ goals: nextGoals, goalEntries: nextEntries as unknown as PlanningSourceRecord[] }, "Goal activity entry deleted.");
      setNotice("Goal activity removed. Any linked Activity transaction was preserved.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not delete goal activity."); }
  }
  function unlinkActivity(entry: GoalActivityEntry) {
    if (!window.confirm("Unlink this Activity transaction? Its goal contribution/withdrawal will remain as a manual entry with the same amount and date.")) return;
    const nextEntries = entries.map(item => item.id === entry.id ? { ...item, source: "manual" as const, transactionId: undefined } : item);
    try {
      setSharedPlanningRecords({ goalEntries: nextEntries as unknown as PlanningSourceRecord[] }, "Goal activity unlinked from Activity transaction.");
      setNotice("Transaction unlinked. The goal activity remains recorded manually.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not unlink transaction."); }
  }
  function deleteGoal(goal: PlanningSourceRecord) {
    if (!window.confirm(`Delete “${String(goal.name ?? "savings goal")}” and its goal activity history? Any linked Activity transactions will remain unchanged.`)) return;
    try {
      setSharedPlanningRecords({ goals: workspace.goals.filter(item => item.id !== goal.id) }, "Savings goal and its activity history deleted.");
      setNotice("Goal deleted. Activity transactions and account balances were not changed.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not delete this goal."); }
  }
  function displayDate(value: string) {
    return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }

  return <section className="section-workspace planning-workspace goals-v2-workspace">
    <div className="section-heading"><p className="eyebrow">SAVE WITH INTENTION</p><h1>Savings Goals</h1><p className="welcome-copy">Track what you save, what you withdraw and how your actual progress compares with your dated plan.</p></div>
    <div className="goals-toolbar"><div><strong>{workspace.goals.length} {workspace.goals.length === 1 ? "goal" : "goals"}</strong><small>{workspace.goals.filter(goal => (summaries.get(goal.id)?.remaining ?? 0) === 0).length} completed</small></div><button type="button" className="planning-primary" onClick={() => { resetGoalForm(); setShowGoalForm(true); }}>＋ Create goal</button></div>
    <div className="goals-summary-grid">
      <article className="planning-summary"><span>Total target</span><strong>{money(totalTarget)}</strong><small>Across all goals</small></article>
      <article className="planning-summary"><span>Total saved</span><strong>{money(totalSaved)}</strong><small>Opening balances and recorded activity</small></article>
      <article className="planning-summary"><span>Remaining</span><strong>{money(totalRemaining)}</strong><small>Across incomplete goals</small></article>
    </div>
    {showGoalForm && <form className="planning-form-panel" onSubmit={saveGoal}>
      <div><h2>{editingGoalId ? "Edit savings goal" : "Create a goal"}</h2><p>{editingGoalId ? "Change the target or plan without changing the activity ledger." : "The initial saved amount becomes the opening balance."}</p></div>
      <label>Goal name<input maxLength={80} value={goalName} onChange={e => setGoalName(e.target.value)} placeholder="e.g. Emergency fund" required /></label>
      <div className="planning-two-fields"><label>Target amount (₹)<input type="number" min="0.01" step="0.01" value={target} onChange={e => setTarget(e.target.value)} required /></label>{!editingGoalId && <label>Already saved (₹)<input type="number" min="0" step="0.01" value={saved} onChange={e => setSaved(e.target.value)} required /></label>}</div>
      <label>Target date <span className="planning-optional">Optional · past dates are retained</span><input type="date" value={targetDate} onChange={e => setTargetDate(e.target.value)} /></label>
      <label>Monthly contribution plan (₹) <span className="planning-optional">Optional</span><input type="number" min="0" step="0.01" value={monthly} onChange={e => setMonthly(e.target.value)} placeholder="e.g. 5000" /></label>
      {error && <p className="planning-error" role="alert">{error}</p>}
      <div className="planning-form-actions"><button type="submit" className="planning-primary">{editingGoalId ? "Save changes" : "Create goal"}</button><button type="button" className="planning-secondary" onClick={resetGoalForm}>Close</button></div>
      <p className="planning-form-note">Goal activity never creates a transaction or moves money between accounts.</p>
    </form>}
    <div className="planning-layout goals-layout"><div className="planning-list-panel"><div className="planning-panel-heading"><div><h2>Your goals</h2><p>Actual balances, dated plan progress and activity history</p></div><span>{workspace.goals.length} total</span></div>
      {workspace.goals.length === 0 ? <div className="planning-empty"><strong>No savings goals yet</strong><p>Create a target to track contributions and withdrawals over time.</p></div> : <div className="planning-record-list">{workspace.goals.map(goal => {
        const summary = summaries.get(goal.id)!;
        const goalEntries = entries.filter(item => item.goalId === goal.id).sort((a,b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
        const opening = Number(goal.ledgerOpeningBalance ?? goal.saved ?? 0);
        const openingDate = typeof goal.ledgerStartDate === "string" ? goal.ledgerStartDate : null;
        return <article className="planning-record goal-record goal-v2-record" key={goal.id}>
          <div className="planning-record-top"><div><strong>{String(goal.name ?? "Savings goal")}</strong><small>{money(summary.saved)} saved of {money(summary.target)}</small></div><div className="planning-record-actions"><span className={`planning-status ${summary.planStatus}`}>{summary.planStatus === "behind-plan" ? "Behind plan" : summary.planStatus === "completed" ? "Completed" : summary.planStatus === "on-track" ? "On track" : "No plan"}</span><button type="button" onClick={() => editGoal(goal)}>Edit goal</button><button type="button" onClick={() => deleteGoal(goal)}>Delete</button></div></div>
          <div className="planning-progress"><i style={{ width: `${summary.percentComplete}%` }} /></div>
          <div className="goal-metrics"><span><small>Remaining</small><strong>{money(summary.remaining)}</strong></span><span><small>Monthly plan</small><strong>{Number(goal.monthlyContribution) > 0 ? money(Number(goal.monthlyContribution)) : "Not set"}</strong></span><span><small>Target date</small><strong>{typeof goal.targetDate === "string" ? displayDate(goal.targetDate) : "Not set"}</strong></span></div>
          {typeof goal.targetDate === "string" && goal.targetDate < asOf && <small className="planning-date-warning">Target date passed{summary.remaining > 0 ? ` · ${money(summary.remaining)} still remaining` : " · goal completed"}</small>}
          {Number(goal.monthlyContribution) > 0 && <div className="goal-v2-plan-panel">
            <div><span>Expected by plan</span><strong>{money(summary.expectedSaved)}</strong></div>
            <div><span>{(summary.varianceFromPlan ?? 0) >= 0 ? "Ahead of plan" : "Behind plan"}</span><strong className={(summary.varianceFromPlan ?? 0) >= 0 ? "ahead" : "behind"}>{money(Math.abs(summary.varianceFromPlan ?? 0))}</strong></div>
            <div><span>Next contribution date</span><strong>{summary.nextContributionDate ? displayDate(summary.nextContributionDate) : "Not scheduled"}</strong></div>
            <div><span>Estimated completion</span><strong>{summary.projectedCompletion ? displayDate(summary.projectedCompletion) : "Not available"}</strong></div>
            <small>Plan comparisons use the monthly schedule, not bank balances. Contributions between due dates affect actual saved progress immediately.</small>
          </div>}
          {summary.requiredMonthly !== null && <small className="planning-remaining">{money(summary.requiredMonthly)} needed per remaining monthly date ({summary.requiredContributionCount} dates) to meet target date.</small>}
          {typeof goal.targetDate === "string" && goal.targetDate > asOf && summary.requiredContributionCount === 0 && summary.remaining > 0 && <small className="planning-date-warning">No monthly plan dates remain before the target date. A separate one-off amount of {money(summary.remaining)} is needed.</small>}
          <div className="goal-v2-actions"><button type="button" className="planning-primary" onClick={() => openActivity(goal, "contribution")}>＋ Add contribution</button><button type="button" className="planning-secondary" onClick={() => openActivity(goal, "withdrawal")}>Record withdrawal</button><button type="button" className="planning-secondary" onClick={() => openActivity(goal, "adjustment-increase")}>Adjust balance</button><button type="button" className="planning-secondary" onClick={() => openActivity(goal, "contribution", "transaction")}>Link Activity transaction</button></div>
          {activityGoalId === goal.id && <form className="goal-v2-activity-form" onSubmit={saveActivity}>
            <h3>{editingEntryId ? "Edit goal activity" : activityMode === "transaction" ? "Link existing Activity transaction" : activityLabels[activityKind]}</h3>
            <label>Activity type<select value={activityKind} onChange={e => setActivityKind(e.target.value as GoalActivityKind)}><option value="contribution">Contribution</option><option value="withdrawal">Withdrawal</option><option value="adjustment-increase">Balance adjustment · Increase</option><option value="adjustment-decrease">Balance adjustment · Decrease</option></select></label>
            {!editingEntryId && <div className="goal-v2-mode-switch"><button type="button" className={activityMode === "manual" ? "selected" : ""} onClick={() => { setActivityMode("manual"); setTransactionId(""); }}>Manual entry</button><button type="button" className={activityMode === "transaction" ? "selected" : ""} onClick={() => setActivityMode("transaction")}>Use existing transaction</button></div>}
            {activityMode === "manual" ? <><div className="planning-two-fields"><label>Amount (₹)<input type="number" min="0.01" step="0.01" value={activityAmount} onChange={e => setActivityAmount(e.target.value)} required /></label><label>Date<input type="date" min={typeof goal.ledgerStartDate === "string" ? String(goal.ledgerStartDate) : asOf} max={asOf} value={activityDate} onChange={e => setActivityDate(e.target.value)} required /></label></div></> : <><label>Existing Activity transaction<select value={transactionId} onChange={e => setTransactionId(e.target.value)} required><option value="">Choose a transaction</option>{availableTransactions.map(tx => <option key={tx.id} value={tx.id}>{displayDate(tx.date)} · {tx.title} · {money(tx.amount)} · {tx.kind}</option>)}</select></label>{selectedTransaction && <p className="goal-v2-link-note">This links the full {money(selectedTransaction.amount)} transaction dated {displayDate(selectedTransaction.date)}. It will not create or change a transaction or account balance. For a partial contribution, use a manual entry.</p>}</>}
            <label>Note <span className="planning-optional">Optional</span><input value={activityNote} onChange={e => setActivityNote(e.target.value)} placeholder="e.g. Monthly savings" /></label>
            {error && <p className="planning-error" role="alert">{error}</p>}
            <div className="planning-form-actions"><button type="submit" className="planning-primary">{editingEntryId ? "Save activity" : activityMode === "transaction" ? "Link transaction" : "Save activity"}</button><button type="button" className="planning-secondary" onClick={closeActivity}>Cancel</button></div>
          </form>}
          <button type="button" className="goal-v2-history-toggle" aria-expanded={activeGoalId === goal.id} onClick={() => setActiveGoalId(activeGoalId === goal.id ? null : goal.id)}>{activeGoalId === goal.id ? "Hide activity history" : `View activity history · ${goalEntries.length + (openingDate ? 1 : 0)} entries`}</button>
          {activeGoalId === goal.id && <div className="goal-v2-history">
            {!openingDate && <div className="goal-v2-history-row"><span><strong>Existing saved balance</strong><small>Legacy opening balance · tracking starts when you add the first entry</small></span><strong>{money(opening)}</strong></div>}
            {openingDate && <div className="goal-v2-history-row"><span><strong>{goal.ledgerOpeningSource === "legacy-saved" ? "Existing saved balance carried forward" : "Opening balance"}</strong><small>Ledger started · {displayDate(openingDate)} · earlier activity was not backfilled</small></span><strong>{money(opening)}</strong></div>}
            {goalEntries.map(entry => <div className="goal-v2-history-row" key={entry.id}><span><strong>{activityLabels[entry.kind]}</strong><small>{displayDate(entry.date)}{entry.note ? ` · ${entry.note}` : ""}{entry.source === "transaction" ? " · Linked to Activity" : " · Manual"}</small></span><strong className={signed(entry) > 0 ? "positive" : "negative"}>{signed(entry) > 0 ? "+" : "−"}{money(entry.amount)}</strong><div className="goal-v2-entry-actions">{entry.source === "transaction" && <button type="button" onClick={() => unlinkActivity(entry)}>Unlink</button>}{entry.source === "manual" && <button type="button" onClick={() => editActivity(entry)}>Edit</button>}<button type="button" onClick={() => removeActivity(entry)}>Delete</button></div></div>)}
            {goalEntries.length === 0 && <small>No activity entries yet. Add a contribution or link an existing transaction to begin your history.</small>}
          </div>}
        </article>;
      })}</div>}
    </div></div>
    {error && !activityGoalId && <p className="planning-error" role="alert">{error}</p>}
    {notice && <p className="planning-notice" role="status">{notice}</p>}
    <p className="planning-footnote">Goal activity is a planning ledger only. Linking an existing transaction does not duplicate it or change account balances. Transaction deletions are blocked until linked goal activity is unlinked or removed.</p>
  </section>;
}
