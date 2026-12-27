import { useMemo, useState, useSyncExternalStore } from "react";
import { minorUnitsToRupees, rupeesToMinorUnits } from "../domain/money";
import { selectWealthModel } from "../domain/wealth";
import { getWorkspaceSnapshot, setBrokerCashClassification, setSharedManualAssets, subscribeWorkspace } from "./store";
import LiabilitiesWorkspace from "./LiabilitiesWorkspace";
import type { ManualAsset } from "../domain/wealth";
import "./wealth-workspace.css";

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const makeId = () => `asset-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const money = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(minorUnitsToRupees(paise as never)));

export default function WealthWorkspace() {
  const data = useSyncExternalStore(subscribeWorkspace, getWorkspaceSnapshot, getWorkspaceSnapshot);
  const [view, setView] = useState<"overview" | "liabilities">("overview");
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<"Property" | "Other">("Property");
  const [value, setValue] = useState("");
  const [valuationDate, setValuationDate] = useState(today());
  const [note, setNote] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const model = useMemo(() => selectWealthModel(data, today()), [data]);
  const assetMix = [
    { label: "Bank & Cash", value: model.bankCashPaise },
    { label: "Broker cash", value: model.brokerCashPaise },
    { label: "Investments", value: model.holdingsPaise },
    { label: "Personal Lending", value: model.lendingReceivablesPaise },
    { label: "Property & Other", value: model.manualAssetsPaise },
  ].filter(item => item.value > 0);
  const assetMixTotal = assetMix.reduce((sum, item) => sum + item.value, 0);

  function resetForm() { setShowForm(false); setEditing(null); setName(""); setCategory("Property"); setValue(""); setValuationDate(today()); setNote(""); setError(""); }
  function startEdit(asset: ManualAsset) { setEditing(asset.id); setName(asset.name); setCategory(asset.category); setValue(String(minorUnitsToRupees(asset.valuePaise))); setValuationDate(asset.valuationDate ?? today()); setNote(asset.note ?? ""); setShowForm(true); setError(""); }
  function saveAsset(event: React.FormEvent) {
    event.preventDefault();
    try {
      if (!name.trim()) throw new Error("Enter an asset name.");
      const valuePaise = rupeesToMinorUnits(value);
      if (valuePaise < 0) throw new Error("Asset value cannot be negative.");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(valuationDate)) throw new Error("Choose a valid valuation date.");
      const next: ManualAsset = { id: editing ?? makeId(), name: name.trim(), category, valuePaise, valuationDate, ...(note.trim() ? { note: note.trim() } : {}) };
      setSharedManualAssets(editing ? data.manualAssets.map(item => item.id === editing ? next : item) : [...data.manualAssets, next], editing ? "Wealth · Update manual asset" : "Wealth · Add manual asset");
      setNotice(editing ? "Asset updated." : "Asset added."); resetForm();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save this asset."); }
  }
  function deleteAsset(asset: ManualAsset) {
    if (!window.confirm(`Delete ${asset.name}? This removes only the manual asset record; no account or transaction changes.`)) return;
    try { setSharedManualAssets(data.manualAssets.filter(item => item.id !== asset.id), "Wealth · Delete manual asset"); setNotice("Asset deleted."); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not delete this asset."); }
  }
  function classifyBrokerCash(accountId: string, classified: boolean) {
    try { setBrokerCashClassification(accountId, classified); setNotice(classified ? "Investment account is now counted as broker cash only." : "Investment account is excluded from Wealth totals until reviewed again."); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update account classification."); }
  }
  if (view === "liabilities") return <section className="section-workspace wealth-workspace"><button className="workspace-back-link" type="button" onClick={() => setView("overview")}>← Back to Wealth</button><LiabilitiesWorkspace /></section>;

  return <section className="section-workspace wealth-workspace">
    <div className="section-heading"><p className="eyebrow">YOUR FINANCIAL POSITION</p><h1>Wealth</h1><p className="welcome-copy">A consolidated view of recorded assets and liabilities. Values are based on your latest saved balances and manual valuations.</p></div>
    <div className="wealth-networth-card">
      <span>Estimated net worth</span><strong>{money(model.totals.netWorthPaise)}</strong>
      <small>As of {model.asOfDate} · {model.totals.partial ? "Partial · review required" : "All included sources available"}</small>
    </div>
    {model.issues.length > 0 && <div className="wealth-review-note" role="status"><strong>Some values need review</strong><ul>{model.issues.map(issue => <li key={issue}>{issue}</li>)}</ul></div>}
    <div className="wealth-summary-grid">
      <article><span>Total assets</span><strong>{money(model.totals.assetsPaise)}</strong></article>
      <article><span>Total liabilities</span><strong>{money(model.liabilitiesPaise)}</strong></article>
    </div>
    <section className="wealth-section wealth-mix-section">
      <div className="wealth-section-heading"><div><h2>Asset allocation</h2><p>Where your recorded assets are held.</p></div></div>
      {assetMix.length === 0 ? <p className="wealth-empty">Add balances or holdings to see your asset mix.</p> : <>
        <div className="wealth-mix-bar" role="img" aria-label={assetMix.map(item => `${item.label} ${Math.round(item.value / assetMixTotal * 100)} percent`).join(", ")}>
          {assetMix.map(item => <span key={item.label} className={`wealth-mix-segment wealth-mix-${item.label.toLowerCase().replace(/[^a-z]+/g, "-")}`} style={{ width: `${item.value / assetMixTotal * 100}%` }} />)}
        </div>
        <div className="wealth-mix-legend">{assetMix.map(item => <div key={item.label}><span><i className={`wealth-mix-dot wealth-mix-${item.label.toLowerCase().replace(/[^a-z]+/g, "-")}`} />{item.label}</span><strong>{Math.round(item.value / assetMixTotal * 100)}%</strong></div>)}</div>
      </>}
    </section>
    <div className="wealth-breakdown-grid">
      <article className="wealth-breakdown-card"><div><span>Bank &amp; Cash</span><strong>{money(model.bankCashPaise)}</strong></div><small>Calculated account balances and Cash Wallet · counted once</small></article>
      <article className="wealth-breakdown-card"><div><span>Investment holdings</span><strong>{money(model.holdingsPaise)}</strong></div><small>Latest manual valuations plus explicitly linked later contributions</small></article>
      <article className="wealth-breakdown-card"><div><span>Broker cash</span><strong>{money(model.brokerCashPaise)}</strong></div><small>Investment accounts confirmed as uninvested cash only</small></article>
      <article className="wealth-breakdown-card"><div><span>Other assets</span><strong>{money(model.manualAssetsPaise)}</strong></div><small>Manual Property / Other records</small></article>
      <article className="wealth-breakdown-card"><div><span>Personal Lending</span><strong>{money(model.lendingReceivablesPaise)}</strong></div><small>Outstanding borrower principal · Lending Pool excluded</small></article>
    </div>
    <section className="wealth-section">
      <div className="wealth-section-heading"><div><h2>Manual assets</h2><p>Property and other assets you value manually.</p></div><button type="button" onClick={() => { resetForm(); setShowForm(true); }}>＋ Add asset</button></div>
      {notice && <p className="wealth-notice" role="status">{notice}</p>}{error && <p className="wealth-error" role="alert">{error}</p>}
      {showForm && <form className="wealth-asset-form" onSubmit={saveAsset}>
        <h3>{editing ? "Edit asset" : "Add manual asset"}</h3>
        <label>Asset name<input value={name} onChange={event => setName(event.target.value)} required placeholder="e.g. Residential property" /></label>
        <label>Category<select value={category} onChange={event => setCategory(event.target.value as "Property" | "Other")}><option>Property</option><option>Other</option></select></label>
        <label>Current value (₹)<input type="number" inputMode="decimal" min="0" step="0.01" value={value} onChange={event => setValue(event.target.value)} required /></label>
        <label>Valuation date<input type="date" max={today()} value={valuationDate} onChange={event => setValuationDate(event.target.value)} required /></label>
        <label>Note (optional)<input value={note} onChange={event => setNote(event.target.value)} placeholder="Source or valuation context" /></label>
        <div><button type="submit">Save asset</button><button type="button" onClick={resetForm}>Cancel</button></div>
      </form>}
      {model.manualAssets.length === 0 ? <p className="wealth-empty">No manual assets added yet.</p> : <div className="wealth-record-list">{model.manualAssets.map(asset => <article key={asset.id}><div><span>{asset.category}{asset.valuationDate ? ` · ${asset.valuationDate}` : ""}</span><strong>{asset.name}</strong>{asset.note && <small>{asset.note}</small>}</div><b>{money(asset.valuePaise)}</b><div className="wealth-record-actions"><button type="button" onClick={() => startEdit(asset)}>Edit</button><button type="button" onClick={() => deleteAsset(asset)}>Delete</button></div></article>)}</div>}
    </section>
    <section className="wealth-section">
      <div className="wealth-section-heading"><div><h2>Investment holdings</h2><p>Manual portfolio valuations; no live market data.</p></div></div>
      {model.holdings.length === 0 ? <p className="wealth-empty">No investment holdings recorded.</p> : <div className="wealth-record-list">{model.holdings.map(item => <article key={item.id}><div><span>{item.type}{item.valuationDate ? ` · ${item.valuationDate}` : " · Undated opening value"}</span><strong>{item.name}</strong><small>Invested {money(item.investedPaise)}</small></div><b>{money(item.valuePaise)}</b></article>)}</div>}
    </section>
    <section className="wealth-section">
      <div className="wealth-section-heading"><div><h2>Broker account balances</h2><p>Included only when confirmed as uninvested broker cash.</p></div></div>
      {model.brokerAccounts.length === 0 ? <p className="wealth-empty">No Investment-type accounts.</p> : <div className="wealth-record-list">{model.brokerAccounts.map(account => <article key={account.id}><div><span>{account.classified ? "Included · Broker cash" : "Excluded · Needs review"}</span><strong>{account.name}</strong></div><b>{money(account.balancePaise)}</b><div className="wealth-record-actions"><button type="button" onClick={() => classifyBrokerCash(account.id, !account.classified)}>{account.classified ? "Exclude" : "Confirm cash"}</button></div></article>)}</div>}
    </section>
    <section className="wealth-section">
      <div className="wealth-section-heading"><div><h2>Liabilities</h2><p>Outstanding balances entered manually.</p></div><button type="button" onClick={() => setView("liabilities")}>Manage loans &amp; liabilities</button></div>
      {model.liabilities.length === 0 ? <p className="wealth-empty">No liabilities recorded.</p> : <div className="wealth-record-list">{model.liabilities.map(item => <article key={item.id}><div><span>{item.type}</span><strong>{item.name}</strong></div><b>{money(item.outstandingPaise)}</b></article>)}</div>}
    </section>
    <p className="wealth-disclaimer">Wealth is a read-only projection of saved records, not a bank statement or audited net-worth certificate. Lending receivables include principal only. Payoff estimates, upcoming commitments and the Lending Pool are not counted as assets or liabilities.</p>
  </section>;
}
