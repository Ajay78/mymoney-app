import { useMemo, useState, useSyncExternalStore } from "react";
import GoalsWorkspace from "./GoalsWorkspace";
import { budgetActual, budgetPerformance, savingsGoalProgress } from "../domain/planning";
import { getWorkspaceSnapshot, setSharedPlanningRecords, subscribeWorkspace } from "./store";
import type { PlanningSourceRecord } from "./store";
import "./planning-workspace.css";

type Props = { mode: "budgets" | "goals"; onOpenTransaction?: (id: string) => void };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const currentMonth = () => today().slice(0, 7);
const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export default function PlanningWorkspace({ mode, onOpenTransaction }: Props) {
  const workspace = useSyncExternalStore(subscribeWorkspace, getWorkspaceSnapshot, getWorkspaceSnapshot);
  const [month, setMonth] = useState(currentMonth());
  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);
  const [expandedBudgetId, setExpandedBudgetId] = useState<string | null>(null);
  const [showBudgetForm, setShowBudgetForm] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const budgets = workspace.budgets.filter((item) => item.month === month);
  const categories = useMemo(() => Array.from(new Set(workspace.transactions
    .filter((item) => item.kind === "Expense")
    .flatMap((item) => [item.category, ...(item.allocations ?? []).map((part) => part.category)])
    .map((value) => value.trim()).filter(Boolean))).sort(), [workspace.transactions]);
  const overall = budgets.find((item) => item.category === "__overall__");
  const overallLimit = Number(overall?.amount ?? 0);
  const overallActual = budgetActual(workspace.transactions, month, "__overall__");
  const overallPerformance = overallLimit > 0 ? budgetPerformance(overallActual, overallLimit) : null;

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
  function editBudget(item: PlanningSourceRecord) { setShowBudgetForm(true); setEditingBudgetId(item.id); setCategory(String(item.category ?? "") === "__overall__" ? "" : String(item.category ?? "")); setAmount(String(item.amount ?? "")); setError(""); setNotice(""); }
  function deleteBudget(item: PlanningSourceRecord) {
    if (!window.confirm(`Delete the ${item.category === "__overall__" ? "overall" : String(item.category)} budget for ${month}? Transactions will remain unchanged.`)) return;
    try { setSharedPlanningRecords({ budgets: workspace.budgets.filter((entry) => entry.id !== item.id) }, "Budget limit deleted."); setNotice("Budget deleted."); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not delete this budget."); }
  }
  function changeBudgetMonth(delta: number) { const [year, monthNumber] = month.split("-").map(Number); const date = new Date(year, monthNumber - 1 + delta, 1); const next = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`; setMonth(next); setEditingBudgetId(null); setNotice(""); }
  function copyPreviousMonth() {
    const [year, m] = month.split("-").map(Number);
    const previous = new Date(Date.UTC(year, m - 2, 1)).toISOString().slice(0, 7);
    const source = workspace.budgets.filter((item) => item.month === previous && Boolean(item.category) && Number.isFinite(Number(item.amount)) && Number(item.amount) > 0);
    const existing = new Set(budgets.map((item) => String(item.category ?? "")));
    const seen = new Set<string>();
    const toCopy = source.filter((item) => {
      const key = String(item.category ?? "");
      if (!key || existing.has(key) || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    if (!toCopy.length) { setNotice(source.length ? "This month already has all previous-month budget categories." : "No budgets found in the previous month."); return; }
    if (!window.confirm(`Copy ${toCopy.length} budget(s) from ${previous}? Existing limits in ${month} will not be overwritten.`)) return;
    try { setSharedPlanningRecords({ budgets: [...workspace.budgets, ...toCopy.map((item) => ({ ...item, id: makeId("budget"), month }))] }, "Missing budgets copied from previous month."); setNotice(`Copied ${toCopy.length} budget(s). Existing limits were left unchanged.`); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not copy budgets."); }
  }

  if (mode === "budgets") return <section className="section-workspace planning-workspace budgets-workspace">
    <div className="section-heading"><p className="eyebrow">PLAN YOUR SPENDING</p><h1>Budgets</h1><p className="welcome-copy">Monthly limits, actual expenses and a clearer view of what remains.</p></div>
    <div className="planning-toolbar"><div className="planning-month-control"><span>Budget month</span><div className="planning-month-picker"><button type="button" aria-label="Previous month" onClick={() => changeBudgetMonth(-1)}>‹</button><input aria-label="Budget month" type="month" value={month} onChange={(e) => { setMonth(e.target.value); setEditingBudgetId(null); setNotice(""); }} /><button type="button" aria-label="Next month" onClick={() => changeBudgetMonth(1)}>›</button><button type="button" className="planning-current-month" onClick={() => { setMonth(currentMonth()); setEditingBudgetId(null); setNotice(""); }}>This month</button></div></div><button type="button" className="planning-secondary" onClick={copyPreviousMonth}>Copy previous month</button></div>
    <div className="planning-summary-grid">
      <article className="planning-summary"><span>Actual expenses</span><strong>{money(overallActual)}</strong><small>Expense transactions only</small></article>
      <article className="planning-summary"><span>Overall limit</span><strong>{overallLimit ? money(overallLimit) : "Not set"}</strong><small>{overallPerformance ? `${Math.round(overallPerformance.percentUsed ?? 0)}% used` : "Set a monthly spending limit"}</small></article>
      <article className="planning-summary"><span>Remaining</span><strong>{overallPerformance ? money(overallPerformance.remaining ?? 0) : "—"}</strong><small>{overallPerformance?.status === "over-budget" ? "Over budget" : overallPerformance?.status === "limit-reached" ? "Limit reached" : overallPerformance?.status === "near-limit" ? "Near your limit" : "Based on recorded expenses"}</small></article>
    </div>
    <div className="budgets-add-action"><button type="button" className="planning-primary" onClick={() => { setEditingBudgetId(null); setCategory(""); setAmount(""); setError(""); setShowBudgetForm(true); }}>＋ Add budget</button></div>

        {showBudgetForm && <form className="planning-form-panel budgets-form-panel" onSubmit={saveBudget}><div><h2>{editingBudgetId ? "Edit budget" : "Add a budget"}</h2><p>Limits apply to expenses in the selected month.</p></div>
    <label>Category <span className="planning-optional">Leave blank for overall budget</span><input list="planning-budget-categories" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Overall monthly budget" /><datalist id="planning-budget-categories">{Array.from(new Set([...categories, ...budgets.map((item) => String(item.category ?? "")).filter((value) => value && value !== "__overall__")])).sort().map((value) => <option key={value} value={value} />)}</datalist></label>
    <label>Monthly limit (₹)<input inputMode="decimal" type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 30000" required /></label>
    {error && <p className="planning-error" role="alert">{error}</p>}<div className="planning-form-actions"><button type="submit" className="planning-primary">{editingBudgetId ? "Save changes" : "Save budget"}</button><button type="button" className="planning-secondary" onClick={() => { setShowBudgetForm(false); setEditingBudgetId(null); setCategory(""); setAmount(""); setError(""); }}>Cancel</button></div>
      </form>}
    <div className="planning-layout budgets-layout">
      <div className="planning-list-panel"><div className="planning-panel-heading"><div><h2>Monthly limits</h2><p>Overall spending and category budgets</p></div><span>{budgets.length} set</span></div>
        {budgets.length === 0 ? <div className="planning-empty"><strong>No budgets for this month yet</strong><p>Start with an overall limit, then add categories you want to keep an eye on.</p></div> : <div className="planning-record-list">{[...budgets].sort((a,b) => a.category === "__overall__" ? -1 : b.category === "__overall__" ? 1 : String(a.category).localeCompare(String(b.category))).map((item) => {
          const key = String(item.category ?? "");
          const limit = Number(item.amount ?? 0);
          const actual = budgetActual(workspace.transactions, month, key);
          const performance = budgetPerformance(actual, limit);
          const pct = Math.min(100, Math.max(0, performance.percentUsed ?? 0));
          return <article className="planning-record" key={item.id}><div className="planning-record-top"><div><strong>{key === "__overall__" ? "Overall monthly budget" : key}</strong><small>{money(actual)} spent of {money(limit)}</small></div><div className="planning-record-actions"><span className={`planning-status ${performance.status}`}>{performance.status === "over-budget" ? "Over limit" : performance.status === "limit-reached" ? "Limit reached" : performance.status === "near-limit" ? "Near limit" : "On track"}</span><button type="button" onClick={() => editBudget(item)}>Edit</button><button type="button" onClick={() => deleteBudget(item)}>Delete</button></div></div><div className="planning-progress"><i style={{ width: `${pct}%` }} /></div><small className="planning-remaining">{performance.remaining! >= 0 ? `${money(performance.remaining!)} remaining` : `${money(Math.abs(performance.remaining!))} over limit`}</small><button type="button" className="planning-drilldown-toggle" aria-expanded={expandedBudgetId === item.id} onClick={() => setExpandedBudgetId(expandedBudgetId === item.id ? null : item.id)}>{expandedBudgetId === item.id ? "Hide transactions" : "View transactions"}</button>{expandedBudgetId === item.id && <div className="planning-budget-transactions">{workspace.transactions.filter(tx => tx.kind === "Expense" && tx.date.slice(0, 7) === month && (key === "__overall__" || (tx.allocations?.length ? tx.allocations.some(part => part.category === key) : tx.category === key))).map(tx => { const allocation = key !== "__overall__" && tx.allocations?.length ? tx.allocations.find(part => part.category === key)?.amount ?? 0 : tx.amount; return <div className="planning-budget-transaction" key={tx.id}><span><strong>{tx.title}</strong><small>{tx.date}{tx.allocations?.length && key !== "__overall__" ? " · Split allocation" : ""}</small></span><strong>{money(allocation)}</strong>{onOpenTransaction && <button type="button" onClick={() => onOpenTransaction(tx.id)}>Open Activity</button>}</div>; })}{!workspace.transactions.some(tx => tx.kind === "Expense" && tx.date.slice(0, 7) === month && (key === "__overall__" || (tx.allocations?.length ? tx.allocations.some(part => part.category === key) : tx.category === key))) && <small>No matching expense transactions in this month.</small>}</div>}</article>;
        })}</div>}

      </div>
    </div>
    <p className="planning-footnote">Split expenses are allocated to their selected categories; the overall budget counts each receipt once. Budgets never change account balances.</p>
    {notice && <p className="planning-notice" role="status">{notice}</p>}
  </section>;

  return <GoalsWorkspace />;
}
