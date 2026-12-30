import { useEffect, useState, useSyncExternalStore } from "react";
import { getWorkspaceSnapshot, linkExistingRecurringInvestment, markRecurringOccurrenceMissed, materializeRecurringOccurrences, recordPlannedPayment, removePlannedPayment, setSharedPlanningRecords, subscribeWorkspace } from "./store";
import type { PlanningSourceRecord } from "./store";
import "./planning-workspace.css";

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const id = () => `plan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const money = (v: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(v);

export default function PaymentsWorkspace() {
  const data = useSyncExternalStore(subscribeWorkspace, getWorkspaceSnapshot, getWorkspaceSnapshot);
  const [tab, setTab] = useState<"commitments" | "recurring">("commitments");
  const [showAllUpcoming, setShowAllUpcoming] = useState(false);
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
  const [paymentSource, setPaymentSource] = useState<"account" | "external">("account");
  const [paymentId, setPaymentId] = useState("");
  const [linkingOccurrenceId, setLinkingOccurrenceId] = useState<string | null>(null);
  const [existingTransactionId, setExistingTransactionId] = useState("");
  const [existingLinkId, setExistingLinkId] = useState("");
  const accounts = data.accounts.filter(a => a.type !== "Cash" || a.id);
  const templates = data.recurringTemplates;
  const commitments = data.paymentCommitments;
  const occurrences = data.recurringOccurrences;
  const occurrenceHistory = occurrences.filter(item => item.status === "paid" || item.status === "partial" || item.status === "missed" || Number(item.paidAmount ?? 0) > 0 || (Array.isArray(item.payments) && item.payments.length > 0) || (Array.isArray(item.transactionIds) && item.transactionIds.length > 0));
  const actionableOccurrences = occurrences.filter(item => item.status !== "paid" && item.status !== "missed" && Number(item.paidAmount ?? 0) < Number(item.amount ?? 0));
  const upcomingCutoff = new Date(today() + "T00:00:00Z");
  upcomingCutoff.setUTCDate(upcomingCutoff.getUTCDate() + 30);
  const upcomingCutoffDate = upcomingCutoff.toISOString().slice(0, 10);
  const visibleActionableOccurrences = actionableOccurrences.filter(item => showAllUpcoming || String(item.dueDate ?? "") <= upcomingCutoffDate);
  const hiddenUpcomingCount = actionableOccurrences.length - visibleActionableOccurrences.length;
  useEffect(() => {
    const horizon = new Date(today() + "T00:00:00Z");
    horizon.setUTCDate(horizon.getUTCDate() + 90);
    materializeRecurringOccurrences(horizon.toISOString().slice(0, 10));
  }, [data]);
  function startPayment(target: "commitment" | "occurrence", record: PlanningSourceRecord) {
    setPaying({ target, recordId: record.id, name: String(record.name ?? "Planned payment") });
    setPaymentAmount(String(Math.max(0, Number(record.amount ?? 0) - Number(record.paidAmount ?? 0))));
    setPaymentDate(today()); setPaymentAccountId(""); setPaymentSource("account"); setPaymentId(`planned-${record.id}-${Date.now()}-${Math.random().toString(36).slice(2,7)}`);
    setError("");
  }
  function renderOccurrencePaymentForm(recordId: string) {
    if (!paying || paying.target !== "occurrence" || paying.recordId !== recordId) return null;
    return <form className="planning-form-panel occurrence-payment-form" onSubmit={savePayment}>
      <div><h3>Record payment · {paying.name}</h3><p>Choose the source that actually paid this occurrence. Partial payments are supported.</p></div>
      <div className="planning-two-fields"><label>Amount paid (₹)<input type="number" min="0.01" step="0.01" value={paymentAmount} onChange={e => setPaymentAmount(e.target.value)} required /></label><label>Payment date<input type="date" value={paymentDate} onChange={e => setPaymentDate(e.target.value)} required /></label></div>
      {String(occurrences.find(item => item.id === recordId)?.kind ?? "Expense") === "Expense" && <label>Actual payment source<select value={paymentSource} onChange={e => setPaymentSource(e.target.value as "account" | "external")}><option value="account">My Money account</option><option value="external">External (e.g. credit card paid outside My Money)</option></select></label>}
      {paymentSource === "account" && <label>Paid from<select value={paymentAccountId} onChange={e => setPaymentAccountId(e.target.value)} required><option value="">Choose the account that actually paid</option>{accounts.filter(a => String(occurrences.find(item => item.id === recordId)?.kind ?? "Expense") !== "Investment" || a.type !== "Cash").map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>}
      {paymentSource === "external" && <p className="planning-help">This records the bill payment only; it does not debit an account or create a card balance.</p>}
      {error && paying.recordId === recordId && <p className="planning-error" role="alert">{error}</p>}
      <div className="planning-form-actions"><button className="planning-primary" type="submit">Record payment</button><button className="planning-secondary" type="button" onClick={() => { setPaying(null); setError(""); }}>Cancel</button></div>
    </form>;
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
    if (!id || !window.confirm("Undo this payment record? If it was paid from a My Money account, its linked Activity transaction and balance will also be reversed.")) return;
    try { removePlannedPayment(id); setNotice("Payment reversed. The bill history was updated; any linked account transaction was reversed too."); }
    catch (error) { setError(error instanceof Error ? error.message : "Could not reverse this payment."); }
  }
  function savePayment(e: React.FormEvent) {
    e.preventDefault();
    if (!paying) return;
    const request = { target: paying.target, recordId: paying.recordId, paymentId, amount: Number(paymentAmount), date: paymentDate, paymentSource, ...(paymentSource === "account" ? { accountId: paymentAccountId, paymentMode: accounts.find(a => a.id === paymentAccountId)?.type === "Cash" ? "Cash" as const : "Account" as const } : {}) };
    try {
      recordPlannedPayment(request);
      setPaying(null); setPaymentAmount(""); setPaymentId(""); setNotice(paymentSource === "external" ? "External payment recorded. The bill history was updated; no My Money account balance or Activity transaction was changed." : "Payment recorded and linked. The selected account balance and Activity now include this transaction.");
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
  function paymentHistory(payments: unknown, legacyTransactionIds?: unknown) {
    const rows = Array.isArray(payments) ? [...payments] : [];
    const represented = new Set(rows.map(raw => raw && typeof raw === "object" ? String((raw as Record<string, unknown>).transactionId ?? "") : "").filter(Boolean));
    if (Array.isArray(legacyTransactionIds)) {
      for (const transactionId of legacyTransactionIds) {
        if (represented.has(String(transactionId))) continue;
        const tx = data.transactions.find(item => item.id === transactionId);
        if (tx) rows.push({ transactionId: tx.id, paymentId: tx.plannedPaymentId, amount: tx.amount, date: tx.date, source: "account" });
      }
    }
    if (rows.length === 0) return null;
    return <details className="planning-payment-history">
      <summary>Payment history · {rows.length}</summary>
      <div className="planning-record-list">{rows.map((raw, index) => {
        const payment = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
        const tx = data.transactions.find(item => item.id === payment.transactionId);
        const reference = String(payment.paymentId ?? tx?.plannedPaymentId ?? "");
        const external = payment.source === "external";
        const account = tx ? data.accounts.find(item => item.id === tx.accountId) : undefined;
        return <div className="planning-record" key={reference || String(payment.transactionId ?? index)}>
          <div className="planning-record-top"><div>
            <strong>{money(Number(payment.amount ?? tx?.amount ?? 0))}</strong>
            <small>{String(payment.date ?? tx?.date ?? "Date unavailable")} · {external ? "External payment" : account?.name ?? (tx?.linkedExistingTransaction ? "Existing Activity investment" : "My Money account")}</small>
          </div>
          {reference && <div className="planning-record-actions"><button type="button" onClick={() => undoPayment(reference)}>{tx?.linkedExistingTransaction ? "Unlink" : "Undo payment"}</button></div>}
          </div>
        </div>;
      })}</div>
    </details>;
  }
  return <section className="section-workspace planning-workspace payments-workspace">
    <div className="section-heading"><p className="eyebrow">PLAN AHEAD</p><h1>Payments &amp; Recurring</h1><p className="welcome-copy">Keep upcoming bills and regular reminders organised without posting transactions automatically.</p></div>
    <div className="planning-tabs" role="tablist" aria-label="Payment planning"><button type="button" role="tab" aria-selected={tab === "commitments"} onClick={() => { setTab("commitments"); reset(); }}>One-time payments</button><button type="button" role="tab" aria-selected={tab === "recurring"} onClick={() => { setTab("recurring"); reset(); }}>Recurring reminders</button></div>
    <div className="goals-toolbar"><button type="button" className="planning-primary" onClick={() => { reset(); setShowForm(true); }}>＋ {tab === "commitments" ? "Add payment" : "Add recurring reminder"}</button></div>
    {paying && paying.target === "commitment" && <form className="planning-form-panel" onSubmit={savePayment}><div><h2>Record payment · {paying.name}</h2><p>Choose the source that actually paid the bill. Partial payments are supported.</p></div><div className="planning-two-fields"><label>Amount paid (₹)<input type="number" min="0.01" step="0.01" value={paymentAmount} onChange={e => setPaymentAmount(e.target.value)} required /></label><label>Payment date<input type="date" value={paymentDate} onChange={e => setPaymentDate(e.target.value)} required /></label></div>{(paying.target === "commitment" || String(occurrences.find(item => item.id === paying.recordId)?.kind ?? "Expense") === "Expense") && <label>Actual payment source<select value={paymentSource} onChange={e => setPaymentSource(e.target.value as "account" | "external")}><option value="account">My Money account</option><option value="external">External (e.g. credit card paid outside My Money)</option></select></label>}{paymentSource === "account" && <label>Paid from<select value={paymentAccountId} onChange={e => setPaymentAccountId(e.target.value)} required><option value="">Choose the account that actually paid</option>{accounts.filter(a => paying.target !== "occurrence" || String(occurrences.find(item => item.id === paying.recordId)?.kind ?? "Expense") !== "Investment" || a.type !== "Cash").map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>}{paymentSource === "external" && <p className="planning-help">Use this when the bill was paid outside My Money, such as by a credit card. This records the payment against the bill only; it does not debit a bank account or create a card balance.</p>}{error && <p className="planning-error" role="alert">{error}</p>}<div className="planning-form-actions"><button className="planning-primary" type="submit">Record payment</button><button className="planning-secondary" type="button" onClick={() => setPaying(null)}>Cancel</button></div></form>}
    {linkingOccurrenceId && <form className="planning-form-panel" onSubmit={saveExistingInvestmentLink}><div><h2>Link an existing SIP transaction</h2><p>Select an Investment already recorded in Activity. This only links the records; it does not post money again.</p></div><label>Existing Investment<select value={existingTransactionId} onChange={e => setExistingTransactionId(e.target.value)} required><option value="">Choose transaction</option>{data.transactions.filter(tx => tx.kind === "Investment" && !tx.systemManaged && !tx.linkedRecordType && !tx.plannedPaymentId && !tx.recurringTemplateId && !tx.recurringOccurrenceId).map(tx => <option key={tx.id} value={tx.id}>{tx.date} · {tx.title} · {money(tx.amount)}</option>)}</select></label>{error && <p className="planning-error" role="alert">{error}</p>}<div className="planning-form-actions"><button className="planning-primary" type="submit">Confirm link</button><button className="planning-secondary" type="button" onClick={() => setLinkingOccurrenceId(null)}>Cancel</button></div></form>}
    {showForm && <form className="planning-form-panel" onSubmit={save}><div><h2>{editing ? "Edit" : "Create"} {tab === "commitments" ? "payment commitment" : "recurring reminder"}</h2><p>Planning only. Saving does not create a transaction or change an account balance.</p></div>
      <label>Description<input value={name} onChange={e => setName(e.target.value)} required placeholder="e.g. Electricity bill" /></label>
      <div className="planning-two-fields"><label>Amount (₹)<input type="number" min="0.01" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} required /></label><label>{tab === "commitments" ? "Due date" : "Next due date"}<input type="date" value={date} onChange={e => setDate(e.target.value)} required /></label></div>
      {tab === "recurring" && <div className="planning-two-fields"><label>Type<select value={kind} onChange={e => setKind(e.target.value)}><option>Expense</option><option>Income</option><option>Investment</option></select></label><label>Frequency<select value={frequency} onChange={e => setFrequency(e.target.value)}><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="quarterly">Quarterly</option><option value="yearly">Yearly</option></select></label></div>}
      {tab === "recurring" && <><label>End condition<select value={endMode} onChange={e => setEndMode(e.target.value as "forever" | "duration" | "date")}><option value="forever">Ongoing</option><option value="duration">After a set duration</option><option value="date">On a specific date</option></select></label>{endMode === "duration" && (frequency === "weekly" ? <label>Number of weeks (1–520)<input type="number" min="1" max="520" step="1" value={durationWeeks} onChange={e => setDurationWeeks(e.target.value)} /></label> : frequency === "quarterly" ? <label>Number of quarters (1–200)<input type="number" min="1" max="200" step="1" value={durationQuarters} onChange={e => setDurationQuarters(e.target.value)} /></label> : frequency === "yearly" ? <label>Number of years (1–100)<input type="number" min="1" max="100" step="1" value={durationYears} onChange={e => setDurationYears(e.target.value)} /></label> : <label>Number of months (1–600)<input type="number" min="1" max="600" step="1" value={durationMonths} onChange={e => setDurationMonths(e.target.value)} /></label>)}{endMode === "date" && <label>End date<input type="date" min={date} value={endDate} onChange={e => setEndDate(e.target.value)} required /></label>}</>}
      <label>Category<input value={category} onChange={e => setCategory(e.target.value)} placeholder="Optional" /></label>
      <label>Funding / reserve account (optional)<select value={accountId} onChange={e => setAccountId(e.target.value)}><option value="">Choose later</option>{accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label><p className="planning-help">This is for planning only. When recording a payment, you will separately choose the account that actually paid or mark it as paid externally.</p>
      <label>Notes<textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} /></label>
      {error && <p className="planning-error" role="alert">{error}</p>}<div className="planning-form-actions"><button className="planning-primary" type="submit">{editing ? "Save changes" : "Save"}</button><button className="planning-secondary" type="button" onClick={reset}>Cancel</button></div>
    </form>}
    <div className="planning-list-panel"><div className="planning-panel-heading"><div><h2>{tab === "commitments" ? "Upcoming one-time payments" : "Recurring reminders"}</h2><p>{tab === "commitments" ? "Pending commitments and their due dates" : "Your saved income, expense and investment schedules"}</p></div><span>{records.length} saved</span></div>
      {!records.length ? <div className="planning-empty"><strong>Nothing here yet</strong><p>Add a {tab === "commitments" ? "payment commitment" : "recurring reminder"} to start planning.</p></div> : <div className="planning-record-list">{[...records].sort((a,b) => String(a.dueDate ?? a.nextDueDate).localeCompare(String(b.dueDate ?? b.nextDueDate))).map(record => <article className="planning-record" key={record.id}><div className="planning-record-top"><div><strong>{String(record.name ?? "Untitled")}</strong><small>{money(Number(record.amount ?? 0))}{tab === "commitments" && Number(record.paidAmount ?? 0) > 0 ? ` · ${money(Number(record.paidAmount))} paid` : ""} · {String(record.category || (tab === "recurring" ? record.kind : "Uncategorised"))}</small><small>{tab === "commitments" ? "Due" : "Next due"}: {String(record.dueDate ?? record.nextDueDate ?? "—")}{tab === "recurring" ? ` · ${String(record.frequency ?? "monthly")}` : ""}</small></div><div className="planning-record-actions"><span className={`planning-status ${record.status === "paid" ? "completed" : "on-track"}`}>{String(record.status ?? (record.active === false ? "Paused" : "Upcoming"))}</span>{(tab === "commitments" && Number(record.paidAmount ?? 0) < Number(record.amount ?? 0)) && <button type="button" onClick={() => startPayment("commitment", record)}>Record payment</button>}{tab === "recurring" && <button type="button" onClick={() => toggleTemplateActive(record)}>{record.active === false ? "Resume" : "Pause"}</button>}<button type="button" onClick={() => startEdit(record)}>Edit</button><button type="button" onClick={() => remove(record)}>Delete</button>{paymentHistory(record.payments, record.paymentTransactionIds)}</div></div></article>)}</div>}
    </div>
    {tab === "recurring" && <><div className="planning-list-panel"><div className="planning-panel-heading"><div><h2>Due &amp; upcoming occurrences</h2><p>Each scheduled date can be paid, partially paid, or marked missed independently. Showing all overdue dates and the next 30 days. Later dates remain available in Calendar or under View all upcoming.</p></div><span>{actionableOccurrences.length} open</span></div>{!actionableOccurrences.length ? <div className="planning-empty"><strong>No open occurrences</strong><p>Active recurring reminders will appear here as their due dates enter the 90-day window.</p></div> : <><div className="planning-record-list">{[...visibleActionableOccurrences].sort((a,b) => String(a.dueDate).localeCompare(String(b.dueDate))).map(item => { const remaining = Math.max(0, Number(item.amount ?? 0) - Number(item.paidAmount ?? 0)); const due = String(item.dueDate ?? ""); const status = item.status === "partial" ? "Partial" : due < today() ? "Overdue" : due === today() ? "Due today" : "Upcoming"; return <article className="planning-record" key={item.id}><div className="planning-record-top"><div><strong>{String(item.name ?? "Recurring payment")}</strong><small>{money(remaining)} remaining of {money(Number(item.amount ?? 0))} · {String(item.category ?? item.kind ?? "")}</small><small>Due: {due}</small></div><div className="planning-record-actions"><span className={`planning-status ${status === "Overdue" ? "over-budget" : item.status === "partial" ? "on-track" : ""}`}>{status}</span><button type="button" onClick={() => startPayment("occurrence", item)}>Make payment</button>{item.kind === "Investment" && <button type="button" onClick={() => startLinkInvestment(item)}>Link existing SIP</button>}{item.status !== "partial" && due <= today() && <button type="button" onClick={() => markMissed(item)}>Mark missed</button>}{paymentHistory(item.payments, item.transactionIds)}</div></div>{renderOccurrencePaymentForm(item.id)}</article>; })}</div>{hiddenUpcomingCount > 0 && <div className="planning-form-actions"><button type="button" className="planning-secondary" onClick={() => setShowAllUpcoming(value => !value)}>{showAllUpcoming ? "Show next 30 days" : `View all upcoming (${hiddenUpcomingCount} more)`}</button></div>}</>}</div><div className="planning-list-panel"><div className="planning-panel-heading"><div><h2>Occurrence history</h2><p>Payments, partial payments and missed dates recorded against your reminders.</p></div><span>{occurrenceHistory.length} records</span></div>{!occurrenceHistory.length ? <div className="planning-empty"><strong>No occurrence history yet</strong><p>Upcoming dates appear automatically in Calendar. Your history starts when you record a payment or mark a date missed.</p></div> : <div className="planning-record-list">{[...occurrenceHistory].sort((a,b) => String(b.dueDate).localeCompare(String(a.dueDate))).map(item => <article className="planning-record" key={item.id}><div className="planning-record-top"><div><strong>{String(item.name ?? "Recurring payment")}</strong><small>{money(Number(item.paidAmount ?? 0))} paid of {money(Number(item.amount ?? 0))} · {String(item.category ?? item.kind ?? "")}</small><small>Due: {String(item.dueDate ?? "—")}</small></div><div className="planning-record-actions"><span className="planning-status">{String(item.status ?? "upcoming")}</span>{item.status !== "paid" && item.status !== "missed" && <button type="button" onClick={() => startPayment("occurrence", item)}>Make payment</button>}{item.kind === "Investment" && item.status !== "paid" && item.status !== "missed" && <button type="button" onClick={() => startLinkInvestment(item)}>Link existing SIP</button>}{item.status !== "paid" && item.status !== "partial" && item.status !== "missed" && String(item.dueDate ?? "") <= today() && <button type="button" onClick={() => markMissed(item)}>Mark missed</button>}{paymentHistory(item.payments, item.transactionIds)}</div></div>{renderOccurrencePaymentForm(item.id)}</article>)}</div>}</div></>}
    {notice && <p className="planning-notice" role="status">{notice}</p>}
  </section>;
}
