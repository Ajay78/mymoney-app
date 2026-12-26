import { useState, useSyncExternalStore } from "react";
import { getWorkspaceSnapshot, linkExistingRecurringInvestment, markRecurringOccurrenceMissed, recordPlannedPayment, removePlannedPayment, setSharedPlanningRecords, subscribeWorkspace } from "./store";
import { generateRecurringOccurrences } from "../domain/planning";
import type { PlanningSourceRecord } from "./store";
import "./planning-workspace.css";

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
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
  const [endMode, setEndMode] = useState<"forever" | "duration" | "date">("forever");
  const [durationMonths, setDurationMonths] = useState("12");
  const [durationQuarters, setDurationQuarters] = useState("4");
  const [durationWeeks, setDurationWeeks] = useState("12");
  const [durationYears, setDurationYears] = useState("1");
  const [endDate, setEndDate] = useState("");
  const [category, setCategory] = useState("");
  const [accountId, setAccountId] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [paying, setPaying] = useState<{ target: "commitment" | "occurrence"; recordId: string; name: string } | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(today());
  const [paymentAccountId, setPaymentAccountId] = useState("");
  const [paymentId, setPaymentId] = useState("");
  const [linkingOccurrenceId, setLinkingOccurrenceId] = useState<string | null>(null);
  const [existingTransactionId, setExistingTransactionId] = useState("");
  const [existingLinkId, setExistingLinkId] = useState("");
  const accounts = data.accounts.filter(a => a.type !== "Cash" || a.id);
  const templates = data.recurringTemplates;
  const commitments = data.paymentCommitments;
  const occurrences = data.recurringOccurrences;
  function generateUpcoming() {
    const horizon = new Date(`${today()}T00:00:00Z`); horizon.setUTCMonth(horizon.getUTCMonth() + 12);
    const throughDate = horizon.toISOString().slice(0, 10);
    const existingIds = occurrences.map(item => item.id);
    const generated = templates.flatMap(template => {
      try {
        return generateRecurringOccurrences({
          id: template.id, amount: Number(template.amount), nextDueDate: String(template.nextDueDate ?? ""), startDate: String(template.startDate ?? template.nextDueDate ?? ""),
          frequency: String(template.frequency ?? "monthly") as "weekly" | "monthly" | "quarterly" | "yearly",
          active: template.active !== false,
          endMode: template.endMode as "forever" | "duration" | "date" | undefined,
          durationMonths: Number(template.durationMonths), durationWeeks: typeof template.durationWeeks === "number" ? template.durationWeeks : undefined, durationYears: typeof template.durationYears === "number" ? template.durationYears : undefined, durationQuarters: typeof template.durationQuarters === "number" ? template.durationQuarters : undefined, endDate: String(template.endDate ?? ""),
        }, throughDate, existingIds).map(item => ({
          ...item, name: String(template.name ?? "Recurring item"), kind: String(template.kind ?? "Expense"),
          category: String(template.category ?? ""), accountId: template.accountId ?? null, notes: String(template.notes ?? ""),
        }));
      } catch (error) { setError(error instanceof Error ? error.message : "Could not generate occurrences."); return []; }
    });
    if (!generated.length) { setNotice("No new occurrences are due within the next 12 months."); return; }
    try { setSharedPlanningRecords({ recurringOccurrences: [...occurrences, ...generated] }, "Generate recurring schedule occurrences."); setNotice(`Generated ${generated.length} upcoming occurrence(s). No transactions or balances were changed.`); }
    catch (error) { setError(error instanceof Error ? error.message : "Could not save occurrences."); }
  }
  function startPayment(target: "commitment" | "occurrence", record: PlanningSourceRecord) {
    setPaying({ target, recordId: record.id, name: String(record.name ?? "Planned payment") });
    setPaymentAmount(String(Math.max(0, Number(record.amount ?? 0) - Number(record.paidAmount ?? 0))));
    const paymentKind = target === "occurrence" ? String(record.kind ?? "Expense") : "Expense";
    const eligibleAccounts = accounts.filter(a => paymentKind !== "Investment" || a.type !== "Cash");
    setPaymentDate(today()); setPaymentAccountId(String(record.accountId && eligibleAccounts.some(a => a.id === record.accountId) ? record.accountId : eligibleAccounts[0]?.id ?? "")); setPaymentId(`planned-${record.id}-${Date.now()}-${Math.random().toString(36).slice(2,7)}`);
    setError("");
  }
  function toggleTemplateActive(record: PlanningSourceRecord) {
    const next = templates.map(item => item.id === record.id ? { ...item, active: item.active === false } : item);
    try { setSharedPlanningRecords({ recurringTemplates: next }, record.active === false ? "Resume recurring template." : "Pause recurring template."); setNotice(record.active === false ? "Recurring reminder resumed. Existing occurrence history was kept." : "Recurring reminder paused. Existing occurrence history was kept."); }
    catch (error) { setError(error instanceof Error ? error.message : "Could not update reminder status."); }
  }
  function startLinkInvestment(record: PlanningSourceRecord) {
    setLinkingOccurrenceId(record.id); setExistingTransactionId("");
    setExistingLinkId(`sip-link-${record.id}-${Date.now()}-${Math.random().toString(36).slice(2,7)}`);
    setError("");
  }
  function saveExistingInvestmentLink(e: React.FormEvent) {
    e.preventDefault();
    if (!linkingOccurrenceId || !existingTransactionId) return;
    if (!window.confirm("This Investment transaction is already recorded. Link it to this SIP occurrence without creating another transaction or changing the account balance?")) return;
    try {
      linkExistingRecurringInvestment(linkingOccurrenceId, existingTransactionId, existingLinkId);
      setLinkingOccurrenceId(null); setExistingTransactionId(""); setExistingLinkId("");
      setNotice("Existing Investment linked to the SIP occurrence. No duplicate transaction was created.");
    } catch (error) { setError(error instanceof Error ? error.message : "Could not link this Investment."); }
  }
  function markMissed(record: PlanningSourceRecord) {
    if (!window.confirm("Mark this unpaid due occurrence as missed? No transaction or account balance will be changed.")) return;
    try { markRecurringOccurrenceMissed(record.id, today()); setNotice("Occurrence marked missed. No transaction or balance was changed."); }
    catch (error) { setError(error instanceof Error ? error.message : "Could not mark occurrence missed."); }
  }
  function undoPayment(id: string) {
    if (!id || !window.confirm("Remove this linked payment transaction and reverse its recorded amount? The account balance and Activity history will be updated together.")) return;
    try { removePlannedPayment(id); setNotice("Linked payment reversed. The planned amount and account transaction were updated together."); }
    catch (error) { setError(error instanceof Error ? error.message : "Could not reverse this payment."); }
  }
  function savePayment(e: React.FormEvent) {
    e.preventDefault();
    if (!paying) return;
    const request = { target: paying.target, recordId: paying.recordId, paymentId, amount: Number(paymentAmount), date: paymentDate, accountId: paymentAccountId, paymentMode: accounts.find(a => a.id === paymentAccountId)?.type === "Cash" ? "Cash" as const : "Account" as const };
    try {
      recordPlannedPayment(request);
      setPaying(null); setPaymentAmount(""); setPaymentId(""); setNotice("Payment recorded and linked. The account balance and Activity now include this transaction.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not record payment.";
      if (/Insufficient balance/.test(message) && window.confirm(`${message} Record it anyway? This may make the account balance negative.`)) {
        try { recordPlannedPayment({ ...request, allowNegativeBalance: true }); setPaying(null); setPaymentId(""); setNotice("Payment recorded with your insufficient-balance confirmation."); }
        catch (retryError) { setError(retryError instanceof Error ? retryError.message : "Could not record payment."); }
      } else setError(message);
    }
  }

  function reset() { setShowForm(false); setEditing(null); setName(""); setAmount(""); setDate(today()); setKind("Expense"); setFrequency("monthly"); setEndMode("forever"); setDurationMonths("12"); setDurationQuarters("4"); setDurationWeeks("12"); setDurationYears("1"); setEndDate(""); setCategory(""); setAccountId(""); setNotes(""); setError(""); }
  function startEdit(record: PlanningSourceRecord) {
    setEditing(record.id); setName(String(record.name ?? "")); setAmount(String(record.amount ?? ""));
    setDate(String(record.nextDueDate ?? record.dueDate ?? today())); setKind(String(record.kind ?? "Expense"));
    setFrequency(String(record.frequency ?? "monthly")); setEndMode((record.endMode === "duration" || record.endMode === "date" ? record.endMode : "forever")); setDurationMonths(String(record.durationMonths ?? 12)); setDurationQuarters(String(record.durationQuarters ?? (Math.floor(Number(record.durationMonths ?? 12) / 3) + 1))); setDurationWeeks(String(record.durationWeeks ?? Math.max(1, Math.ceil(Number(record.durationMonths ?? 3) * 30.4375 / 7)))); setDurationYears(String(record.durationYears ?? Math.max(1, Math.ceil(Number(record.durationMonths ?? 12) / 12)))); setEndDate(String(record.endDate ?? "")); setCategory(String(record.category ?? ""));
    setAccountId(String(record.accountId ?? "")); setNotes(String(record.notes ?? "")); setShowForm(true); setError("");
  }
  function save(e: React.FormEvent) {
    e.preventDefault(); const value = Number(amount);
    if (!name.trim() || !Number.isFinite(value) || value <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) { setError("Enter a description, valid amount and date."); return; }
    const existingRecord = editing ? (tab === "commitments" ? commitments.find(item => item.id === editing) : templates.find(item => item.id === editing)) : undefined;
    if (tab === "commitments" && value < Number(existingRecord?.paidAmount ?? 0)) { setError("The commitment amount cannot be lower than payments already recorded."); return; }
    if (tab === "recurring" && endMode === "duration" && frequency === "quarterly" && (!Number.isInteger(Number(durationQuarters)) || Number(durationQuarters) < 1 || Number(durationQuarters) > 200)) { setError("Enter a whole number from 1 to 200 quarters."); return; }
    if (tab === "recurring" && endMode === "duration" && frequency === "weekly" && (!Number.isInteger(Number(durationWeeks)) || Number(durationWeeks) < 1 || Number(durationWeeks) > 520)) { setError("Enter a whole number from 1 to 520 weeks."); return; }
    if (tab === "recurring" && endMode === "duration" && frequency === "yearly" && (!Number.isInteger(Number(durationYears)) || Number(durationYears) < 1 || Number(durationYears) > 100)) { setError("Enter a whole number from 1 to 100 years."); return; }
    if (tab === "recurring" && endMode === "duration" && frequency === "monthly" && (!Number.isInteger(Number(durationMonths)) || Number(durationMonths) < 1 || Number(durationMonths) > 600)) { setError("Enter a whole number from 1 to 600 months."); return; }
    if (tab === "recurring" && endMode === "date" && (!endDate || endDate < date)) { setError("Choose an end date on or after the next due date."); return; }
    const record: PlanningSourceRecord = tab === "commitments"
      ? { ...(existingRecord ?? {}), id: editing ?? id(), name: name.trim(), amount: value, dueDate: date, category, accountId: accountId || null, notes, paidAmount: Number(existingRecord?.paidAmount ?? 0), paymentTransactionIds: existingRecord?.paymentTransactionIds ?? [], status: Number(existingRecord?.paidAmount ?? 0) >= value ? "paid" : Number(existingRecord?.paidAmount ?? 0) > 0 ? "partial" : "pending" }
      : { ...(existingRecord ?? {}), id: editing ?? id(), name: name.trim(), amount: value, kind, nextDueDate: date, frequency, category, accountId: accountId || null, notes, active: existingRecord?.active !== false, startDate: existingRecord?.startDate ?? date, endMode, ...(endMode === "duration" ? (frequency === "weekly" ? { durationWeeks: Number(durationWeeks) } : frequency === "quarterly" ? { durationQuarters: Number(durationQuarters) } : frequency === "yearly" ? { durationYears: Number(durationYears) } : { durationMonths: Number(durationMonths) }) : {}), ...(endMode === "date" ? { endDate } : {}) };
    if (tab === "commitments" && record.status !== "paid") delete record.paidDate;
    try {
      if (tab === "commitments") setSharedPlanningRecords({ paymentCommitments: editing ? commitments.map(x => x.id === editing ? record : x) : [...commitments, record] }, "Payment commitment saved.");
      else setSharedPlanningRecords({ recurringTemplates: editing ? templates.map(x => x.id === editing ? record : x) : [...templates, record] }, "Recurring template saved.");
      reset(); setNotice(tab === "commitments" ? "Commitment saved. No transaction was posted." : "Recurring reminder saved. No transaction was posted.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save this item."); }
  }
  function remove(record: PlanningSourceRecord) {
    if (tab === "commitments" && (Number(record.paidAmount ?? 0) > 0 || (Array.isArray(record.paymentTransactionIds) && record.paymentTransactionIds.length > 0))) { setError("This commitment has linked payments. Reverse those payments first; its history will not be discarded."); return; }
    if (!window.confirm(`Delete “${String(record.name ?? "this item")}”? Existing transactions will remain unchanged.`)) return;
    try {
      if (tab === "commitments") setSharedPlanningRecords({ paymentCommitments: commitments.filter(x => x.id !== record.id) }, "Payment commitment deleted.");
      else setSharedPlanningRecords({ recurringTemplates: templates.filter(x => x.id !== record.id) }, "Recurring template deleted.");
      setNotice("Deleted. Existing transactions were not changed.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not delete this item."); }
  }
  const records = tab === "commitments" ? commitments : templates;
  return <section className="section-workspace planning-workspace payments-workspace">
    <div className="section-heading"><p className="eyebrow">PLAN AHEAD</p><h1>Payments &amp; Recurring</h1><p className="welcome-copy">Keep upcoming bills and regular reminders organised without posting transactions automatically.</p></div>
    <div className="planning-tabs" role="tablist" aria-label="Payment planning"><button type="button" role="tab" aria-selected={tab === "commitments"} onClick={() => { setTab("commitments"); reset(); }}>One-time payments</button><button type="button" role="tab" aria-selected={tab === "recurring"} onClick={() => { setTab("recurring"); reset(); }}>Recurring reminders</button></div>
    <div className="goals-toolbar"><button type="button" className="planning-primary" onClick={() => { reset(); setShowForm(true); }}>＋ {tab === "commitments" ? "Add payment" : "Add recurring reminder"}</button></div>
    {tab === "recurring" && <div className="goals-toolbar"><button type="button" className="planning-secondary" onClick={generateUpcoming}>Generate next 12 months</button></div>}
    {paying && <form className="planning-form-panel" onSubmit={savePayment}><div><h2>Record payment · {paying.name}</h2><p>This creates one linked Activity transaction. Partial payments are supported.</p></div><div className="planning-two-fields"><label>Amount paid (₹)<input type="number" min="0.01" step="0.01" value={paymentAmount} onChange={e => setPaymentAmount(e.target.value)} required /></label><label>Payment date<input type="date" value={paymentDate} onChange={e => setPaymentDate(e.target.value)} required /></label></div><label>Paid from<select value={paymentAccountId} onChange={e => setPaymentAccountId(e.target.value)} required><option value="">Choose account</option>{accounts.filter(a => paying.target !== "occurrence" || String(occurrences.find(item => item.id === paying.recordId)?.kind ?? "Expense") !== "Investment" || a.type !== "Cash").map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>{error && <p className="planning-error" role="alert">{error}</p>}<div className="planning-form-actions"><button className="planning-primary" type="submit">Record payment</button><button className="planning-secondary" type="button" onClick={() => setPaying(null)}>Cancel</button></div></form>}
    {linkingOccurrenceId && <form className="planning-form-panel" onSubmit={saveExistingInvestmentLink}><div><h2>Link an existing SIP transaction</h2><p>Select an Investment already recorded in Activity. This only links the records; it does not post money again.</p></div><label>Existing Investment<select value={existingTransactionId} onChange={e => setExistingTransactionId(e.target.value)} required><option value="">Choose transaction</option>{data.transactions.filter(tx => tx.kind === "Investment" && !tx.systemManaged && !tx.linkedRecordType && !tx.plannedPaymentId && !tx.recurringTemplateId && !tx.recurringOccurrenceId).map(tx => <option key={tx.id} value={tx.id}>{tx.date} · {tx.title} · {money(tx.amount)}</option>)}</select></label>{error && <p className="planning-error" role="alert">{error}</p>}<div className="planning-form-actions"><button className="planning-primary" type="submit">Confirm link</button><button className="planning-secondary" type="button" onClick={() => setLinkingOccurrenceId(null)}>Cancel</button></div></form>}
    {showForm && <form className="planning-form-panel" onSubmit={save}><div><h2>{editing ? "Edit" : "Create"} {tab === "commitments" ? "payment commitment" : "recurring reminder"}</h2><p>Planning only. Saving does not create a transaction or change an account balance.</p></div>
      <label>Description<input value={name} onChange={e => setName(e.target.value)} required placeholder="e.g. Electricity bill" /></label>
      <div className="planning-two-fields"><label>Amount (₹)<input type="number" min="0.01" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} required /></label><label>{tab === "commitments" ? "Due date" : "Next due date"}<input type="date" value={date} onChange={e => setDate(e.target.value)} required /></label></div>
      {tab === "recurring" && <div className="planning-two-fields"><label>Type<select value={kind} onChange={e => setKind(e.target.value)}><option>Expense</option><option>Income</option><option>Investment</option></select></label><label>Frequency<select value={frequency} onChange={e => setFrequency(e.target.value)}><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="quarterly">Quarterly</option><option value="yearly">Yearly</option></select></label></div>}
      {tab === "recurring" && <><label>End condition<select value={endMode} onChange={e => setEndMode(e.target.value as "forever" | "duration" | "date")}><option value="forever">Ongoing</option><option value="duration">After a set duration</option><option value="date">On a specific date</option></select></label>{endMode === "duration" && (frequency === "weekly" ? <label>Number of weeks (1–520)<input type="number" min="1" max="520" step="1" value={durationWeeks} onChange={e => setDurationWeeks(e.target.value)} /></label> : frequency === "quarterly" ? <label>Number of quarters (1–200)<input type="number" min="1" max="200" step="1" value={durationQuarters} onChange={e => setDurationQuarters(e.target.value)} /></label> : frequency === "yearly" ? <label>Number of years (1–100)<input type="number" min="1" max="100" step="1" value={durationYears} onChange={e => setDurationYears(e.target.value)} /></label> : <label>Number of months (1–600)<input type="number" min="1" max="600" step="1" value={durationMonths} onChange={e => setDurationMonths(e.target.value)} /></label>)}{endMode === "date" && <label>End date<input type="date" min={date} value={endDate} onChange={e => setEndDate(e.target.value)} required /></label>}</>}
      <label>Category<input value={category} onChange={e => setCategory(e.target.value)} placeholder="Optional" /></label>
      <label>Account<select value={accountId} onChange={e => setAccountId(e.target.value)}><option value="">Choose later</option>{accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
      <label>Notes<textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} /></label>
      {error && <p className="planning-error" role="alert">{error}</p>}<div className="planning-form-actions"><button className="planning-primary" type="submit">{editing ? "Save changes" : "Save"}</button><button className="planning-secondary" type="button" onClick={reset}>Cancel</button></div>
    </form>}
    <div className="planning-list-panel"><div className="planning-panel-heading"><div><h2>{tab === "commitments" ? "Upcoming one-time payments" : "Recurring reminders"}</h2><p>{tab === "commitments" ? "Pending commitments and their due dates" : "Your saved income, expense and investment schedules"}</p></div><span>{records.length} saved</span></div>
      {!records.length ? <div className="planning-empty"><strong>Nothing here yet</strong><p>Add a {tab === "commitments" ? "payment commitment" : "recurring reminder"} to start planning.</p></div> : <div className="planning-record-list">{[...records].sort((a,b) => String(a.dueDate ?? a.nextDueDate).localeCompare(String(b.dueDate ?? b.nextDueDate))).map(record => <article className="planning-record" key={record.id}><div className="planning-record-top"><div><strong>{String(record.name ?? "Untitled")}</strong><small>{money(Number(record.amount ?? 0))}{tab === "commitments" && Number(record.paidAmount ?? 0) > 0 ? ` · ${money(Number(record.paidAmount))} paid` : ""} · {String(record.category || (tab === "recurring" ? record.kind : "Uncategorised"))}</small><small>{tab === "commitments" ? "Due" : "Next due"}: {String(record.dueDate ?? record.nextDueDate ?? "—")}{tab === "recurring" ? ` · ${String(record.frequency ?? "monthly")}` : ""}</small></div><div className="planning-record-actions"><span className={`planning-status ${record.status === "paid" ? "completed" : "on-track"}`}>{String(record.status ?? (record.active === false ? "Paused" : "Upcoming"))}</span>{(tab === "commitments" && Number(record.paidAmount ?? 0) < Number(record.amount ?? 0)) && <button type="button" onClick={() => startPayment("commitment", record)}>Record payment</button>}{tab === "recurring" && <button type="button" onClick={() => toggleTemplateActive(record)}>{record.active === false ? "Resume" : "Pause"}</button>}<button type="button" onClick={() => startEdit(record)}>Edit</button><button type="button" onClick={() => remove(record)}>Delete</button>{Array.isArray(record.paymentTransactionIds) && record.paymentTransactionIds.length > 0 && (() => { const latestId = String(record.paymentTransactionIds[record.paymentTransactionIds.length - 1]); const latest = data.transactions.find(tx => tx.id === latestId); return latest ? <button type="button" onClick={() => undoPayment(String(latest.plannedPaymentId ?? ""))}>Undo latest payment</button> : null; })()}</div></div></article>)}</div>}
    </div>
    {tab === "recurring" && <div className="planning-list-panel"><div className="planning-panel-heading"><div><h2>Scheduled occurrences</h2><p>Upcoming instances generated from your reminders.</p></div><span>{occurrences.length} scheduled</span></div>{!occurrences.length ? <div className="planning-empty"><strong>No occurrences generated</strong><p>Use Generate next 12 months to create your upcoming schedule.</p></div> : <div className="planning-record-list">{[...occurrences].sort((a,b) => String(a.dueDate).localeCompare(String(b.dueDate))).map(item => <article className="planning-record" key={item.id}><div className="planning-record-top"><div><strong>{String(item.name ?? "Recurring payment")}</strong><small>{money(Number(item.paidAmount ?? 0))} paid of {money(Number(item.amount ?? 0))} · {String(item.category ?? item.kind ?? "")}</small><small>Due: {String(item.dueDate ?? "—")}</small></div><div className="planning-record-actions"><span className="planning-status">{String(item.status ?? "upcoming")}</span>{item.status !== "paid" && item.status !== "missed" && <button type="button" onClick={() => startPayment("occurrence", item)}>Record payment</button>}{item.kind === "Investment" && item.status !== "paid" && item.status !== "missed" && <button type="button" onClick={() => startLinkInvestment(item)}>Link existing SIP</button>}{item.status !== "paid" && item.status !== "partial" && item.status !== "missed" && String(item.dueDate ?? "") <= today() && <button type="button" onClick={() => markMissed(item)}>Mark missed</button>}{Array.isArray(item.transactionIds) && item.transactionIds.length > 0 && (() => { const latestId = String(item.transactionIds[item.transactionIds.length - 1]); const latest = data.transactions.find(tx => tx.id === latestId); return latest ? <button type="button" onClick={() => undoPayment(String(latest.plannedPaymentId ?? ""))}>{latest.linkedExistingTransaction ? "Unlink existing" : "Undo latest payment"}</button> : null; })()}</div></div></article>)}</div>}</div>}
    {notice && <p className="planning-notice" role="status">{notice}</p>}
  </section>;
}
