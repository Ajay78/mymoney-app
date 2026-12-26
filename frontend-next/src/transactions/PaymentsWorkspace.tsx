import { useState, useSyncExternalStore } from "react";
import { getWorkspaceSnapshot, setSharedPlanningRecords, subscribeWorkspace } from "./store";
import type { PlanningSourceRecord } from "./store";
import "./planning-workspace.css";

const today = () => new Date().toISOString().slice(0, 10);
const id = () => `plan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const money = (v: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(v);

export default function PaymentsWorkspace() {
  const data = useSyncExternalStore(subscribeWorkspace, getWorkspaceSnapshot, getWorkspaceSnapshot);
  const [tab, setTab] = useState<"commitments" | "recurring">("commitments");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today());
  const [kind, setKind] = useState("Expense");
  const [frequency, setFrequency] = useState("monthly");
  const [category, setCategory] = useState("");
  const [accountId, setAccountId] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const accounts = data.accounts.filter(a => a.type !== "Cash" || a.id);
  const templates = data.recurringTemplates;
  const commitments = data.paymentCommitments;
  function reset() { setShowForm(false); setEditing(null); setName(""); setAmount(""); setDate(today()); setKind("Expense"); setFrequency("monthly"); setCategory(""); setAccountId(""); setNotes(""); setError(""); }
  function startEdit(record: PlanningSourceRecord) {
    setEditing(record.id); setName(String(record.name ?? "")); setAmount(String(record.amount ?? ""));
    setDate(String(record.nextDueDate ?? record.dueDate ?? today())); setKind(String(record.kind ?? "Expense"));
    setFrequency(String(record.frequency ?? "monthly")); setCategory(String(record.category ?? ""));
    setAccountId(String(record.accountId ?? "")); setNotes(String(record.notes ?? "")); setShowForm(true); setError("");
  }
  function save(e: React.FormEvent) {
    e.preventDefault(); const value = Number(amount);
    if (!name.trim() || !Number.isFinite(value) || value <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) { setError("Enter a description, valid amount and date."); return; }
    const record: PlanningSourceRecord = tab === "commitments"
      ? { id: editing ?? id(), name: name.trim(), amount: value, dueDate: date, category, accountId: accountId || null, notes, status: "pending" }
      : { id: editing ?? id(), name: name.trim(), amount: value, kind, nextDueDate: date, frequency, category, accountId: accountId || null, notes, active: true, startDate: date };
    try {
      if (tab === "commitments") setSharedPlanningRecords({ paymentCommitments: editing ? commitments.map(x => x.id === editing ? record : x) : [...commitments, record] }, "Payment commitment saved.");
      else setSharedPlanningRecords({ recurringTemplates: editing ? templates.map(x => x.id === editing ? record : x) : [...templates, record] }, "Recurring template saved.");
      reset(); setNotice(tab === "commitments" ? "Commitment saved. No transaction was posted." : "Recurring reminder saved. No transaction was posted.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save this item."); }
  }
  function remove(record: PlanningSourceRecord) {
    if (!window.confirm(`Delete “${String(record.name ?? "this item")}”? Existing transactions will remain unchanged.`)) return;
    try {
      if (tab === "commitments") setSharedPlanningRecords({ paymentCommitments: commitments.filter(x => x.id !== record.id) }, "Payment commitment deleted.");
      else setSharedPlanningRecords({ recurringTemplates: templates.filter(x => x.id !== record.id) }, "Recurring template deleted.");
      setNotice("Deleted. Existing transactions were not changed.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not delete this item."); }
  }
  const records = tab === "commitments" ? commitments : templates;
  return <section className="section-workspace planning-workspace">
    <div className="section-heading"><p className="eyebrow">PLAN AHEAD</p><h1>Payments &amp; Recurring</h1><p className="welcome-copy">Keep upcoming bills and regular reminders organised without posting transactions automatically.</p></div>
    <div className="planning-tabs" role="tablist" aria-label="Payment planning"><button type="button" role="tab" aria-selected={tab === "commitments"} onClick={() => { setTab("commitments"); reset(); }}>One-time payments</button><button type="button" role="tab" aria-selected={tab === "recurring"} onClick={() => { setTab("recurring"); reset(); }}>Recurring reminders</button></div>
    <div className="goals-toolbar"><button type="button" className="planning-primary" onClick={() => { reset(); setShowForm(true); }}>＋ {tab === "commitments" ? "Add payment" : "Add recurring reminder"}</button></div>
    {showForm && <form className="planning-form-panel" onSubmit={save}><div><h2>{editing ? "Edit" : "Create"} {tab === "commitments" ? "payment commitment" : "recurring reminder"}</h2><p>Planning only. Saving does not create a transaction or change an account balance.</p></div>
      <label>Description<input value={name} onChange={e => setName(e.target.value)} required placeholder="e.g. Electricity bill" /></label>
      <div className="planning-two-fields"><label>Amount (₹)<input type="number" min="0.01" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} required /></label><label>{tab === "commitments" ? "Due date" : "Next due date"}<input type="date" value={date} onChange={e => setDate(e.target.value)} required /></label></div>
      {tab === "recurring" && <div className="planning-two-fields"><label>Type<select value={kind} onChange={e => setKind(e.target.value)}><option>Expense</option><option>Income</option><option>Investment</option></select></label><label>Frequency<select value={frequency} onChange={e => setFrequency(e.target.value)}><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="quarterly">Quarterly</option><option value="yearly">Yearly</option></select></label></div>}
      <label>Category<input value={category} onChange={e => setCategory(e.target.value)} placeholder="Optional" /></label>
      <label>Account<select value={accountId} onChange={e => setAccountId(e.target.value)}><option value="">Choose later</option>{accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
      <label>Notes<textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} /></label>
      {error && <p className="planning-error" role="alert">{error}</p>}<div className="planning-form-actions"><button className="planning-primary" type="submit">{editing ? "Save changes" : "Save"}</button><button className="planning-secondary" type="button" onClick={reset}>Cancel</button></div>
    </form>}
    <div className="planning-list-panel"><div className="planning-panel-heading"><div><h2>{tab === "commitments" ? "Upcoming one-time payments" : "Recurring reminders"}</h2><p>{tab === "commitments" ? "Pending commitments and their due dates" : "Your saved income, expense and investment schedules"}</p></div><span>{records.length} saved</span></div>
      {!records.length ? <div className="planning-empty"><strong>Nothing here yet</strong><p>Add a {tab === "commitments" ? "payment commitment" : "recurring reminder"} to start planning.</p></div> : <div className="planning-record-list">{[...records].sort((a,b) => String(a.dueDate ?? a.nextDueDate).localeCompare(String(b.dueDate ?? b.nextDueDate))).map(record => <article className="planning-record" key={record.id}><div className="planning-record-top"><div><strong>{String(record.name ?? "Untitled")}</strong><small>{money(Number(record.amount ?? 0))} · {String(record.category || (tab === "recurring" ? record.kind : "Uncategorised"))}</small><small>{tab === "commitments" ? "Due" : "Next due"}: {String(record.dueDate ?? record.nextDueDate ?? "—")}{tab === "recurring" ? ` · ${String(record.frequency ?? "monthly")}` : ""}</small></div><div className="planning-record-actions"><span className={`planning-status ${record.status === "paid" ? "completed" : "on-track"}`}>{String(record.status ?? (record.active === false ? "Paused" : "Upcoming"))}</span><button type="button" onClick={() => startEdit(record)}>Edit</button><button type="button" onClick={() => remove(record)}>Delete</button></div></div></article>)}</div>}
    </div>
    {notice && <p className="planning-notice" role="status">{notice}</p>}
  </section>;
}
