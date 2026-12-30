import { useMemo, useState, useSyncExternalStore } from "react";
import GoalsWorkspace from "./GoalsWorkspace";
import { expenseCategoryGroups } from "./TransactionsWorkspace";
import { budgetActual, budgetPerformance } from "../domain/planning";
import { getWorkspaceSnapshot, setSharedPlanningRecords, subscribeWorkspace } from "./store";
import type { PlanningSourceRecord } from "./store";
import "./planning-workspace.css";

type Props = { mode: "budgets" | "goals"; onOpenTransaction?: (id: string) => void };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const currentMonth = () => today().slice(0, 7);
const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const monthDays = (month: string) => { const [year, number] = month.split("-").map(Number); return new Date(year, number, 0).getDate(); };
const previousMonth = (month: string) => { const [year, number] = month.split("-").map(Number); const date = new Date(year, number - 2, 1); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`; };
const monthLabel = (month: string) => new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });

export default function PlanningWorkspace({ mode, onOpenTransaction }: Props) {
  const workspace = useSyncExternalStore(subscribeWorkspace, getWorkspaceSnapshot, getWorkspaceSnapshot);
  const asOfDate = today();
  const [month, setMonth] = useState(currentMonth());
  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);
  const [expandedBudgetId, setExpandedBudgetId] = useState<string | null>(null);
  const [showBudgetForm, setShowBudgetForm] = useState(false);
  const [showCopyPreview, setShowCopyPreview] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const budgets = workspace.budgets.filter((item) => item.month === month);
  const categories = useMemo(() => Array.from(new Set([...expenseCategoryGroups.flatMap((group) => group.categories), ...workspace.transactions
    .filter((item) => item.kind === "Expense")
    .flatMap((item) => [item.category, ...(item.allocations ?? []).map((part) => part.category)])
    .map((value) => value.trim()).filter(Boolean)])).sort(), [workspace.transactions]);
  const overall = budgets.find((item) => item.category === "__overall__");
  const overallLimit = Number(overall?.amount ?? 0);
  const overallActual = budgetActual(workspace.transactions, month, "__overall__", asOfDate);
  const overallPerformance = overallLimit > 0 ? budgetPerformance(overallActual, overallLimit) : null;
  const priorMonth = previousMonth(month);
  const previousActual = budgetActual(workspace.transactions, priorMonth, "__overall__", asOfDate);
  const monthToDate = today().slice(0, 7) === month;
  const futureMonth = month > currentMonth();
  const elapsedDays = futureMonth ? 0 : monthToDate ? Number(today().slice(8, 10)) : monthDays(month);
  const dailyAverage = elapsedDays > 0 ? overallActual / elapsedDays : 0;
  const forecast = monthToDate && elapsedDays > 0 ? dailyAverage * monthDays(month) : null;
  const spendingChange = previousActual > 0 ? ((overallActual - previousActual) / previousActual) * 100 : null;
  const budgetAlerts = budgets.map((item) => {
    const actual = budgetActual(workspace.transactions, month, String(item.category ?? ""), asOfDate);
    const performance = budgetPerformance(actual, Number(item.amount ?? 0));
    return { id: item.id, label: item.category === "__overall__" ? "Overall budget" : String(item.category), actual, limit: Number(item.amount ?? 0), performance };
  }).filter((item) => ["near-limit", "limit-reached", "over-budget"].includes(item.performance.status));

  const copyPlan = useMemo(() => {
    const source = workspace.budgets.filter((item) => item.month === priorMonth && Boolean(item.category) && Number.isFinite(Number(item.amount)) && Number(item.amount) > 0);
    const existing = new Set(budgets.map((item) => String(item.category ?? "")));
    const seen = new Set<string>();
    const toCopy = source.filter((item) => {
      const key = String(item.category ?? "");
      if (!key || existing.has(key) || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return { source, toCopy, skipped: source.length - toCopy.length };
  }, [workspace.budgets, budgets, priorMonth]);

  function saveBudget(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = Number(amount);
    const key = category.trim() || "__overall__";
    if (!Number.isFinite(parsed) || parsed <= 0 || Math.round(parsed * 100) !== parsed * 100) { setError("Enter a valid budget amount (up to 2 decimal places)."); return; }
    if (key !== "__overall__" && !key) { setError("Choose or enter a category."); return; }
    const duplicate = workspace.budgets.find((item) => item.month === month && item.category === key && item.id !== editingBudgetId);
    if (duplicate) { setError("A budget already exists for this month and category. Edit that limit instead."); return; }
    const next: PlanningSourceRecord[] = editingBudgetId
      ? workspace.budgets.map((item) => item.id === editingBudgetId ? { ...item, month, category: key, amount: parsed } : item)
      : [...workspace.budgets, { id: makeId("budget"), month, category: key, amount: parsed }];
    try { setSharedPlanningRecords({ budgets: next }, "Budget limit saved."); setCategory(""); setAmount(""); setEditingBudgetId(null); setShowBudgetForm(false); setError(""); setNotice("Budget saved."); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not save this budget."); }
  }
  function editBudget(item: PlanningSourceRecord) { setShowBudgetForm(true); setShowCopyPreview(false); setEditingBudgetId(item.id); setCategory(String(item.category ?? "") === "__overall__" ? "" : String(item.category ?? "")); setAmount(String(item.amount ?? "")); setError(""); setNotice(""); }
  function deleteBudget(item: PlanningSourceRecord) {
    if (!window.confirm(`Delete the ${item.category === "__overall__" ? "overall" : String(item.category)} budget for ${month}? Transactions will remain unchanged.`)) return;
    try { setSharedPlanningRecords({ budgets: workspace.budgets.filter((entry) => entry.id !== item.id) }, "Budget limit deleted."); setNotice("Budget deleted."); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not delete this budget."); }
  }
  function changeBudgetMonth(delta: number) { const [year, monthNumber] = month.split("-").map(Number); const date = new Date(year, monthNumber - 1 + delta, 1); const next = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`; setMonth(next); setEditingBudgetId(null); setShowCopyPreview(false); setNotice(""); }
  function copyPreviousMonth() {
    if (!copyPlan.toCopy.length) { setShowCopyPreview(false); setNotice(copyPlan.source.length ? "All previous-month budgets already exist. Nothing was changed." : `No budgets found in ${monthLabel(priorMonth)}.`); return; }
    try {
      setSharedPlanningRecords({ budgets: [...workspace.budgets, ...copyPlan.toCopy.map((item) => ({ ...item, id: makeId("budget"), month }))] }, "Missing budgets copied from previous month.");
      setShowCopyPreview(false);
      setNotice(`Copied ${copyPlan.toCopy.length} budget(s). Existing limits were left unchanged.`);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not copy budgets."); }
  }

  if (mode === "budgets") return <section className="section-workspace planning-workspace budgets-workspace">
    <div className="section-heading"><p className="eyebrow">PLAN YOUR SPENDING</p><h1>Budgets</h1><p className="welcome-copy">Set your limits, understand your pace and stay ahead of the month.</p></div>
    <div className="planning-toolbar"><div className="planning-month-control"><span>Budget month</span><div className="planning-month-picker"><button type="button" aria-label="Previous month" onClick={() => changeBudgetMonth(-1)}>‹</button><input aria-label="Budget month" type="month" value={month} onChange={(e) => { setMonth(e.target.value); setEditingBudgetId(null); setShowCopyPreview(false); setNotice(""); }} /><button type="button" aria-label="Next month" onClick={() => changeBudgetMonth(1)}>›</button><button type="button" className="planning-current-month" onClick={() => { setMonth(currentMonth()); setEditingBudgetId(null); setShowCopyPreview(false); setNotice(""); }}>This month</button></div></div><button type="button" className="planning-secondary" onClick={() => { setShowCopyPreview(!showCopyPreview); setShowBudgetForm(false); setNotice(""); setError(""); }}>Copy previous month</button></div>

    {showCopyPreview && <section className="budget-copy-preview" aria-label="Previous month copy preview"><div className="budget-copy-heading"><div><h2>Review budgets to copy</h2><p>{monthLabel(priorMonth)} → {monthLabel(month)}</p></div><span>{copyPlan.toCopy.length} to add</span></div>{copyPlan.toCopy.length ? <div className="budget-copy-list">{copyPlan.toCopy.map((item) => <div key={item.id}><span>{String(item.category ?? "") === "__overall__" ? "Overall monthly budget" : String(item.category ?? "")}</span><strong>{money(Number(item.amount))}</strong></div>)}</div> : <p className="budget-copy-empty">{copyPlan.source.length ? "All previous-month budget categories already have limits this month." : "No valid budgets were found in the previous month."}</p>}{copyPlan.skipped > 0 && <p className="budget-copy-note">{copyPlan.skipped} existing or duplicate limit(s) will be left unchanged.</p>}<div className="planning-form-actions"><button type="button" className="planning-primary" disabled={!copyPlan.toCopy.length} onClick={copyPreviousMonth}>Copy {copyPlan.toCopy.length} budget(s)</button><button type="button" className="planning-secondary" onClick={() => setShowCopyPreview(false)}>Cancel</button></div></section>}

    <div className="planning-summary-grid budgets-summary-grid">
      <article className="planning-summary"><span>Actual expenses</span><strong>{money(overallActual)}</strong><small>Recorded expenses only</small></article>
      <article className="planning-summary"><span>Overall limit</span><strong>{overallLimit ? money(overallLimit) : "Not set"}</strong><small>{overallPerformance ? `${Math.round(overallPerformance.percentUsed ?? 0)}% used` : "Set a monthly spending limit"}</small></article>
      <article className="planning-summary"><span>Remaining</span><strong>{overallPerformance ? money(overallPerformance.remaining ?? 0) : "—"}</strong><small>{overallPerformance?.status === "over-budget" ? "Over limit" : overallPerformance?.status === "limit-reached" ? "Limit reached" : overallPerformance?.status === "near-limit" ? "Near your limit" : "Based on recorded expenses"}</small></article>
      <article className="planning-summary"><span>Month-end estimate</span><strong>{forecast === null ? futureMonth ? "—" : money(overallActual) : money(forecast)}</strong><small>{forecast === null ? futureMonth ? "Month has not started" : "Final recorded actual" : `At ${money(dailyAverage)} per day`}</small></article>
    </div>

    <section className="budget-insights-panel" aria-label="Monthly spending insights"><div className="budget-insights-main"><div><span className="budget-section-kicker">SPENDING PACE</span><strong>{elapsedDays ? money(dailyAverage) : "—"}</strong><small>Average per day · {elapsedDays ? `${elapsedDays} of ${monthDays(month)} days` : "No days elapsed"}</small></div><div><span className="budget-section-kicker">VS PREVIOUS MONTH</span><strong>{previousActual > 0 ? `${spendingChange! > 0 ? "+" : ""}${spendingChange!.toFixed(0)}%` : overallActual > 0 ? "New activity" : "—"}</strong><small>{money(overallActual)} now · {money(previousActual)} in {monthLabel(priorMonth)}</small></div></div>{previousActual > 0 && <p className={spendingChange! > 0 ? "budget-comparison-up" : spendingChange! < 0 ? "budget-comparison-down" : "budget-comparison-flat"}>{spendingChange! > 0 ? "Spending is higher" : spendingChange! < 0 ? "Spending is lower" : "Spending is unchanged"} than the previous month. This compares recorded expense totals, not budget limits.</p>}{forecast !== null && <p className="budget-forecast-note">Estimate assumes the current average daily spend continues for the rest of the month. It is not a prediction of future transactions.</p>}</section>

    {budgetAlerts.length > 0 && <section className="budget-attention-panel" aria-label="Budgets needing attention"><div className="budget-attention-heading"><h2>Needs attention</h2><span>{budgetAlerts.length}</span></div>{budgetAlerts.map((item) => <div className="budget-attention-row" key={item.id}><span><strong>{item.label}</strong><small>{money(item.actual)} of {money(item.limit)} used</small></span><b className={item.performance.status}>{item.performance.status === "over-budget" ? "Over limit" : item.performance.status === "limit-reached" ? "Limit reached" : "Near limit"}</b></div>)}</section>}

    <div className="budgets-add-action"><button type="button" className="planning-primary" onClick={() => { setEditingBudgetId(null); setCategory(""); setAmount(""); setError(""); setShowCopyPreview(false); setShowBudgetForm(true); }}>＋ Add budget</button></div>
    {showBudgetForm && <form className="planning-form-panel budgets-form-panel" onSubmit={saveBudget}><div><h2>{editingBudgetId ? "Edit budget" : "Add a budget"}</h2><p>Limits apply to expenses in the selected month.</p></div>
      <label>Category <span className="planning-optional">Choose a category or overall budget</span><select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}><option value="">Overall monthly budget</option>{Array.from(new Set([...categories, ...budgets.map((item) => String(item.category ?? "")).filter((value) => value && value !== "__overall__")])).sort().map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
      <label>Monthly limit (₹)<input inputMode="decimal" type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 30000" required /></label>
      {error && <p className="planning-error" role="alert">{error}</p>}<div className="planning-form-actions"><button type="submit" className="planning-primary">{editingBudgetId ? "Save changes" : "Save budget"}</button><button type="button" className="planning-secondary" onClick={() => { setShowBudgetForm(false); setEditingBudgetId(null); setCategory(""); setAmount(""); setError(""); }}>Cancel</button></div>
    </form>}
    <div className="planning-layout budgets-layout"><div className="planning-list-panel"><div className="planning-panel-heading"><div><h2>Monthly limits</h2><p>Overall spending and category budgets</p></div><span>{budgets.length} set</span></div>
      {budgets.length === 0 ? <div className="planning-empty"><strong>No budgets for this month yet</strong><p>Start with an overall limit, then add categories you want to keep an eye on.</p></div> : <div className="planning-record-list">{[...budgets].sort((a,b) => a.category === "__overall__" ? -1 : b.category === "__overall__" ? 1 : String(a.category).localeCompare(String(b.category))).map((item) => {
        const key = String(item.category ?? "");
        const limit = Number(item.amount ?? 0);
        const actual = budgetActual(workspace.transactions, month, key, asOfDate);
        const performance = budgetPerformance(actual, limit);
        const pct = Math.min(100, Math.max(0, performance.percentUsed ?? 0));
        const priorCategoryActual = budgetActual(workspace.transactions, priorMonth, key, asOfDate);
        const categoryChange = priorCategoryActual > 0 ? ((actual - priorCategoryActual) / priorCategoryActual) * 100 : null;
        const matches = workspace.transactions.filter(tx => tx.kind === "Expense" && tx.date.slice(0, 7) === month && tx.date <= asOfDate && (key === "__overall__" || (tx.allocations?.length ? tx.allocations.some(part => part.category.trim() === key) : tx.category.trim() === key)));
        return <article className="planning-record budget-record" key={item.id}><div className="planning-record-top"><div><strong>{key === "__overall__" ? "Overall monthly budget" : key}</strong><small>{money(actual)} spent of {money(limit)}</small></div><div className="planning-record-actions"><span className={`planning-status ${performance.status}`}>{performance.status === "over-budget" ? "Over limit" : performance.status === "limit-reached" ? "Limit reached" : performance.status === "near-limit" ? "Near limit" : "On track"}</span><button type="button" onClick={() => editBudget(item)}>Edit</button><button type="button" onClick={() => deleteBudget(item)}>Delete</button></div></div><div className="planning-progress"><i style={{ width: `${pct}%` }} /></div><div className="budget-record-foot"><small className="planning-remaining">{performance.remaining! >= 0 ? `${money(performance.remaining!)} remaining` : `${money(Math.abs(performance.remaining!))} over limit`}</small>{categoryChange !== null && <small className={categoryChange > 0 ? "budget-change-up" : categoryChange < 0 ? "budget-change-down" : "budget-change-flat"}>{categoryChange > 0 ? "+" : ""}{categoryChange.toFixed(0)}% vs last month</small>}</div><button type="button" className="planning-drilldown-toggle" aria-expanded={expandedBudgetId === item.id} onClick={() => setExpandedBudgetId(expandedBudgetId === item.id ? null : item.id)}>{expandedBudgetId === item.id ? "Hide transactions" : `View ${matches.length} transaction(s)`}</button>{expandedBudgetId === item.id && <div className="planning-budget-transactions">{matches.map(tx => { const allocation = key !== "__overall__" && tx.allocations?.length ? tx.allocations.filter(part => part.category.trim() === key).reduce((sum, part) => sum + Number(part.amount), 0) : tx.amount; return <div className="planning-budget-transaction" key={tx.id}><span><strong>{tx.title}</strong><small>{tx.date}{tx.allocations?.length && key !== "__overall__" ? " · Split allocation" : ""}</small></span><strong>{money(allocation)}</strong>{onOpenTransaction && <button type="button" onClick={() => onOpenTransaction(tx.id)}>Open Activity</button>}</div>; })}{!matches.length && <small>No matching expense transactions in this month.</small>}</div>}</article>;
      })}</div>}
    </div></div>
    <p className="planning-footnote">Split expenses are allocated to their selected categories; the overall budget counts each receipt once. Month-end estimates use recorded spending pace only. Budgets never change account balances.</p>
    {error && !showBudgetForm && <p className="planning-error" role="alert">{error}</p>}{notice && <p className="planning-notice" role="status">{notice}</p>}
  </section>;

  return <GoalsWorkspace />;
}
