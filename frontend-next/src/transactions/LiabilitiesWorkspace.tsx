import { useMemo, useState, useSyncExternalStore } from "react";
import {
  estimateLiabilityPayoff, projectLiabilityBalance, upsertLiabilityBalanceSnapshot,
  type LiabilityRecord, type LiabilityType,
} from "../domain/liabilities";
import { minorUnitsToRupees, rupeesToMinorUnits } from "../domain/money";
import { getWorkspaceSnapshot, setSharedLiabilityRecords, subscribeWorkspace } from "./store";
import "./liabilities-workspace.css";

const liabilityTypes: LiabilityType[] = ["Home loan", "Personal loan", "Vehicle loan", "Credit card", "Other"];
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const money = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(minorUnitsToRupees(paise as never)));
const inputAmount = (paise: number) => String(minorUnitsToRupees(paise as never));
const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(value + "T00:00:00.000Z").getTime()) && new Date(value + "T00:00:00.000Z").toISOString().slice(0, 10) === value;
const elapsedMonths = (from: string, to: string) => Math.max(0, (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + Number(to.slice(5, 7)) - Number(from.slice(5, 7)));

export default function LiabilitiesWorkspace() {
  const data = useSyncExternalStore(subscribeWorkspace, getWorkspaceSnapshot, getWorkspaceSnapshot);
  const liabilities = data.liabilities;
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<LiabilityType>("Home loan");
  const [outstanding, setOutstanding] = useState("");
  const [rate, setRate] = useState("");
  const [emi, setEmi] = useState("");
  const [remainingMonths, setRemainingMonths] = useState("");
  const [monthlyExtra, setMonthlyExtra] = useState("0");
  const [annualExtra, setAnnualExtra] = useState("0");
  const [recurringTemplateId, setRecurringTemplateId] = useState("");
  const [balanceForId, setBalanceForId] = useState<string | null>(null);
  const [balanceDate, setBalanceDate] = useState(today());
  const [balanceAmount, setBalanceAmount] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const totals = useMemo(() => liabilities.reduce((sum, item) => ({
    outstanding: sum.outstanding + item.outstandingPaise,
    emi: sum.emi + item.emiPaise,
  }), { outstanding: 0, emi: 0 }), [liabilities]);

  function clearMessages() { setError(""); setNotice(""); }
  function resetForm() {
    setShowForm(false); setEditingId(null); setName(""); setType("Home loan");
    setOutstanding(""); setRate(""); setEmi(""); setRemainingMonths("");
    setMonthlyExtra("0"); setAnnualExtra("0"); setRecurringTemplateId(""); clearMessages();
  }
  function startCreate() { resetForm(); setShowForm(true); }
  function startEdit(item: LiabilityRecord) {
    setEditingId(item.id); setName(item.name); setType(item.type);
    setOutstanding(inputAmount(item.outstandingPaise)); setRate((item.annualRateBasisPoints / 100).toFixed(2));
    setEmi(inputAmount(item.emiPaise)); setRemainingMonths(String(item.remainingMonths));
    setMonthlyExtra(inputAmount(item.monthlyExtraPaise)); setAnnualExtra(inputAmount(item.annualExtraPaise));
    setRecurringTemplateId(item.recurringTemplateId ?? ""); setShowForm(true); clearMessages();
  }
  function saveLiability(event: React.FormEvent) {
    event.preventDefault();
    try {
      if (!name.trim()) throw new Error("Enter a loan or liability name.");
      const outstandingPaise = rupeesToMinorUnits(outstanding);
      const emiPaise = rupeesToMinorUnits(emi);
      const monthlyExtraPaise = rupeesToMinorUnits(monthlyExtra || "0");
      const annualExtraPaise = rupeesToMinorUnits(annualExtra || "0");
      const annualRateBasisPoints = Math.round(Number(rate) * 100);
      const months = Number(remainingMonths);
      if ([outstandingPaise, emiPaise, monthlyExtraPaise, annualExtraPaise].some(value => value < 0)) throw new Error("Amounts cannot be negative.");
      if (!Number.isFinite(Number(rate)) || Number(rate) < 0 || !Number.isSafeInteger(annualRateBasisPoints)) throw new Error("Enter a valid annual interest rate.");
      if (!Number.isInteger(months) || months < 0 || months > 1200) throw new Error("Remaining months must be a whole number from 0 to 1,200.");
      const existing = liabilities.find(item => item.id === editingId);
      const next: LiabilityRecord = {
        ...(existing ?? {}), id: editingId ?? makeId("liability"), name: name.trim(), type,
        outstandingPaise, annualRateBasisPoints, emiPaise, remainingMonths: months,
        monthlyExtraPaise, annualExtraPaise, balanceHistory: existing?.balanceHistory ?? [],
        ...(existing?.baseline ? { baseline: existing.baseline } : {}),
        ...(recurringTemplateId ? { recurringTemplateId } : {}),
      };
      setSharedLiabilityRecords(editingId ? liabilities.map(item => item.id === editingId ? next : item) : [...liabilities, next],
        editingId ? "Liability terms updated. Existing balance observations and original progress baseline were preserved." : "Liability created.");
      setNotice(editingId ? "Liability updated." : "Liability added.");
      resetForm();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save liability."); }
  }
  function startBalance(item: LiabilityRecord) {
    setBalanceForId(item.id); setBalanceDate(today()); setBalanceAmount(inputAmount(item.outstandingPaise)); clearMessages();
  }
  function saveBalance(event: React.FormEvent) {
    event.preventDefault();
    const item = liabilities.find(row => row.id === balanceForId);
    if (!item) return;
    try {
      if (!validDate(balanceDate)) throw new Error("Choose a valid balance date.");
      const amountPaise = rupeesToMinorUnits(balanceAmount);
      if (amountPaise < 0) throw new Error("Outstanding balance cannot be negative.");
      const history = upsertLiabilityBalanceSnapshot(item.balanceHistory, { id: makeId("balance"), date: balanceDate, amountPaise });
      const baseline = item.baseline ?? {
        date: balanceDate,
        openingOutstandingPaise: amountPaise,
        terms: {
          outstandingPaise: amountPaise,
          annualRateBasisPoints: item.annualRateBasisPoints,
          emiPaise: item.emiPaise,
          monthlyExtraPaise: item.monthlyExtraPaise,
          annualExtraPaise: item.annualExtraPaise,
        },
      };
      const next = { ...item, outstandingPaise: amountPaise, balanceHistory: history, baseline };
      setSharedLiabilityRecords(liabilities.map(row => row.id === item.id ? next : row),
        "Manual liability balance observation saved. No Activity transaction or account/Cash balance changed.");
      setBalanceForId(null); setNotice("Balance observation saved. It does not create a payment or change an account balance.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save balance observation."); }
  }
  function deleteLiability(item: LiabilityRecord) {
    if (!window.confirm(`Delete ${item.name}? Its linked recurring reminder will remain, with the liability link cleared. No transaction or account balance will change.`)) return;
    try {
      setSharedLiabilityRecords(liabilities.filter(row => row.id !== item.id), `Deleted liability: ${item.name}. Any linked recurring reminder was preserved.`);
      setNotice("Liability deleted. The recurring reminder, if linked, was kept.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not delete liability."); }
  }

  return <section className="section-workspace liabilities-workspace">
    <div className="section-heading liabilities-heading">
      <p className="eyebrow">WEALTH · LIABILITIES</p>
      <h1>Loans &amp; Liabilities</h1>
      <p className="welcome-copy">Track outstanding balances and explore payoff scenarios. Estimates are planning tools, not lender amortisation schedules.</p>
    </div>
    <div className="liability-summary-grid">
      <article className="liability-summary-card"><span>Total outstanding</span><strong>{money(totals.outstanding)}</strong><small>{liabilities.length} active {liabilities.length === 1 ? "liability" : "liabilities"}</small></article>
      <article className="liability-summary-card"><span>Monthly EMI commitments</span><strong>{money(totals.emi)}</strong><small>Entered regular EMI amounts</small></article>
    </div>
    <div className="liability-toolbar"><div><h2>Your liabilities</h2><p>Manual records · No automatic payments</p></div><button className="liability-primary-button" type="button" onClick={startCreate}>＋ Add liability</button></div>
    {notice && <p className="liability-notice" role="status">{notice}</p>}
    {error && <p className="liability-error" role="alert">{error}</p>}
    {showForm && <form className="liability-form-panel" onSubmit={saveLiability}>
      <div className="liability-form-heading"><h2>{editingId ? "Edit liability" : "Add a liability"}</h2><button type="button" className="liability-text-button" onClick={resetForm}>Cancel</button></div>
      <div className="liability-form-grid">
        <label>Loan / liability name<input value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Home loan" required /></label>
        <label>Type<select value={type} onChange={event => setType(event.target.value as LiabilityType)}>{liabilityTypes.map(value => <option key={value}>{value}</option>)}</select></label>
        <label>Outstanding balance (₹)<input inputMode="decimal" type="number" min="0" step="0.01" value={outstanding} onChange={event => setOutstanding(event.target.value)} required /></label>
        <label>Annual interest rate (%)<input inputMode="decimal" type="number" min="0" step="0.01" value={rate} onChange={event => setRate(event.target.value)} required /></label>
        <label>Monthly EMI (₹)<input inputMode="decimal" type="number" min="0" step="0.01" value={emi} onChange={event => setEmi(event.target.value)} required /></label>
        <label>Remaining months<input inputMode="numeric" type="number" min="0" max="1200" step="1" value={remainingMonths} onChange={event => setRemainingMonths(event.target.value)} required /></label>
        <label>Extra prepayment / month (₹)<input inputMode="decimal" type="number" min="0" step="0.01" value={monthlyExtra} onChange={event => setMonthlyExtra(event.target.value)} /></label>
        <label>Extra prepayment / year (₹)<input inputMode="decimal" type="number" min="0" step="0.01" value={annualExtra} onChange={event => setAnnualExtra(event.target.value)} /></label>
        <label className="liability-full-field">Link existing EMI reminder<select value={recurringTemplateId} onChange={event => setRecurringTemplateId(event.target.value)}><option value="">No linked reminder</option>{data.recurringTemplates.filter(item => item.kind === "Expense" && (!item.liabilityId || item.liabilityId === editingId)).map(item => <option key={item.id} value={item.id}>{String(item.name ?? item.title ?? "Expense reminder")} · {money(Math.round(Number(item.amount ?? 0) * 100))}</option>)}</select><small>Links an existing Expense reminder only. It will not create another reminder or a payment.</small></label>
      </div>
      <div className="liability-form-actions"><button className="liability-primary-button" type="submit">Save liability</button></div>
    </form>}
    {balanceForId && <form className="liability-form-panel liability-balance-form" onSubmit={saveBalance}>
      <div className="liability-form-heading"><h2>Record outstanding balance</h2><button type="button" className="liability-text-button" onClick={() => setBalanceForId(null)}>Cancel</button></div>
      <div className="liability-form-grid"><label>Balance date<input type="date" value={balanceDate} onChange={event => setBalanceDate(event.target.value)} required /></label><label>Outstanding balance (₹)<input inputMode="decimal" type="number" min="0" step="0.01" value={balanceAmount} onChange={event => setBalanceAmount(event.target.value)} required /></label></div>
      <p className="liability-form-hint">This is a manual observation. The first observation becomes the progress baseline. No transaction or account balance is changed.</p>
      <div className="liability-form-actions"><button className="liability-primary-button" type="submit">Save balance</button></div>
    </form>}
    {liabilities.length === 0 && !showForm ? <div className="liability-empty"><span>₹</span><h2>No liabilities yet</h2><p>Add a loan or liability to track its balance and compare prepayment scenarios.</p><button className="liability-primary-button" type="button" onClick={startCreate}>Add your first liability</button></div> : null}
    <div className="liability-list">
      {liabilities.map(item => {
        const terms = { outstandingPaise: item.outstandingPaise, annualRateBasisPoints: item.annualRateBasisPoints, emiPaise: item.emiPaise, monthlyExtraPaise: item.monthlyExtraPaise, annualExtraPaise: item.annualExtraPaise };
        const estimate = estimateLiabilityPayoff(terms);
        const base = estimateLiabilityPayoff({ ...terms, monthlyExtraPaise: 0 as never, annualExtraPaise: 0 as never });
        const latest = [...item.balanceHistory].sort((a,b) => a.date.localeCompare(b.date)).at(-1);
        const progressMonths = item.baseline && latest ? elapsedMonths(item.baseline.date, latest.date) : 0;
        const projected = item.baseline ? projectLiabilityBalance(item.baseline.terms, progressMonths) : null;
        const variance = projected !== null && latest ? latest.amountPaise - projected : null;
        const linked = data.recurringTemplates.find(template => template.id === item.recurringTemplateId);
        return <article className="liability-card" key={item.id}>
          <div className="liability-card-top"><div><span className="liability-type">{item.type}</span><h3>{item.name}</h3><p>{item.remainingMonths} entered months remaining · {item.annualRateBasisPoints / 100}% p.a.</p></div><strong className="liability-outstanding">{money(item.outstandingPaise)}</strong></div>
          <div className="liability-metrics"><div><span>Monthly EMI</span><strong>{money(item.emiPaise)}</strong></div><div><span>Monthly extra</span><strong>{money(item.monthlyExtraPaise)}</strong></div><div><span>Annual extra</span><strong>{money(item.annualExtraPaise)}</strong></div></div>
          <div className="liability-estimate">
            {estimate.valid ? <><strong>Estimated payoff · {estimate.months} months</strong><span>Estimated interest {money(estimate.interestPaise ?? 0)}</span>{base.valid && estimate.months !== null && base.months !== null && (base.months > estimate.months || (base.interestPaise ?? 0) > (estimate.interestPaise ?? 0)) ? <small>Your current extra-payment assumptions save {base.months - estimate.months} months and {money((base.interestPaise ?? 0) - (estimate.interestPaise ?? 0))} in this scenario.</small> : null}</> : <><strong>Payoff estimate unavailable</strong><span>Check that EMI can cover monthly interest.</span></>}
          </div>
          {latest && item.baseline && variance !== null && <p className="liability-progress-note">Balance vs original baseline projection after {progressMonths} months: <strong>{variance <= 0 ? "Ahead" : "Behind"} by {money(Math.abs(variance))}</strong>. Model comparison only.</p>}
          <div className="liability-card-footer"><span>{linked ? `EMI reminder · ${String(linked.name ?? linked.title ?? "Linked")}` : "No EMI reminder linked"}</span><div><button type="button" onClick={() => startBalance(item)}>Update balance</button><button type="button" onClick={() => startEdit(item)}>Edit</button><button type="button" className="liability-delete-button" onClick={() => deleteLiability(item)}>Delete</button></div></div>
          {latest && <small className="liability-last-updated">Latest recorded balance · {latest.date}</small>}
        </article>;
      })}
    </div>
    <p className="liability-disclaimer">Payoff estimates use monthly interest, EMI and the entered extra-payment assumptions. Annual extra payments are applied after the regular payment on months 12, 24, 36, and so on. Actual lender balances and charges may differ.</p>
  </section>;
}
