import { useMemo, useState, useSyncExternalStore } from "react";
import { minorUnitsToRupees, rupeesToMinorUnits } from "../domain/money";
import { selectUpcomingCommitments, selectWealthModel } from "../domain/wealth";
import { getWorkspaceSnapshot, setSharedManualAssets, subscribeWorkspace } from "./store";
import LiabilitiesWorkspace from "./LiabilitiesWorkspace";
import type { ManualAsset } from "../domain/wealth";
import "./wealth-workspace.css";

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const makeId = () => `asset-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const money = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(minorUnitsToRupees(paise as never)));

type AssetRow = { key: string; label: string; description: string; value: number; icon: string; tone: string };

export default function WealthWorkspace({ onNavigate }: { onNavigate: (section: "investments" | "recurring") => void }) {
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
  const upcoming = useMemo(() => selectUpcomingCommitments(data, today()), [data]);
  const nextMonthLabel = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(new Date(`${today()}T00:00:00+05:30`).getFullYear(), new Date(`${today()}T00:00:00+05:30`).getMonth() + 1, 1));

  const assetRows: AssetRow[] = [
    { key: "bank", label: "Bank & Cash", description: "Your bank accounts and cash wallet", value: model.bankCashPaise, icon: "▤", tone: "bank" },
    { key: "investments", label: "Investments", description: "Your recorded portfolio valuations", value: model.holdingsPaise, icon: "↗", tone: "investments" },
    { key: "lending", label: "Money lent", description: "Outstanding borrower principal", value: model.lendingReceivablesPaise, icon: "↔", tone: "lending" },
    { key: "other", label: "Property & other", description: "Assets you have added manually", value: model.manualAssetsPaise, icon: "⌂", tone: "other" },
  ].filter(item => item.value > 0);
  const assetsTotal = assetRows.reduce((sum, item) => sum + item.value, 0);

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

  if (view === "liabilities") return <section className="section-workspace wealth-workspace"><button className="workspace-back-link" type="button" onClick={() => setView("overview")}>← Back to Wealth</button><LiabilitiesWorkspace /></section>;

  return <section className="section-workspace wealth-workspace wealth-modern">
    <header className="wealth-page-heading">
      <div><p className="eyebrow">YOUR MONEY, IN ONE VIEW</p><h1>Wealth</h1><p>See what you own, what you owe and where you stand.</p></div>
      <span className="wealth-asof">Updated {model.asOfDate}</span>
    </header>

    <section className="wealth-hero" aria-label="Net worth summary">
      <div className="wealth-hero-top"><span>YOUR NET WORTH</span><span className={`wealth-health-pill ${model.totals.partial ? "is-review" : "is-ready"}`}><i />{model.totals.partial ? "Needs review" : "Up to date"}</span></div>
      <strong className="wealth-hero-value">{money(model.totals.netWorthPaise)}</strong>
      <div className="wealth-hero-divider" />
      <div className="wealth-hero-stats">
        <div><span><i className="wealth-stat-dot assets-dot" />Total assets</span><strong>{money(model.totals.assetsPaise)}</strong></div>
        <div><span><i className="wealth-stat-dot liabilities-dot" />Total liabilities</span><strong>{money(model.liabilitiesPaise)}</strong></div>
      </div>
      <div className="wealth-hero-orb" aria-hidden="true" />
    </section>

    {model.issues.length > 0 && <section className="wealth-review-card" role="status"><span className="wealth-review-icon">!</span><div><strong>A few records need attention</strong><p>{model.issues.join(" ")}</p></div></section>}

    <section className="wealth-content-card">
      <div className="wealth-card-heading"><div><h2>Your assets</h2><p>A breakdown of your recorded wealth</p></div><strong>{money(model.totals.assetsPaise)}</strong></div>
      {assetsTotal > 0 ? <>
        <div className="wealth-allocation-track" role="img" aria-label={assetRows.map(item => `${item.label}: ${Math.round(item.value / assetsTotal * 100)} percent`).join(", ")}>
          {assetRows.map(item => <span key={item.key} className={`wealth-allocation-segment ${item.tone}`} style={{ width: `${item.value / assetsTotal * 100}%` }} />)}
        </div>
        <div className="wealth-asset-list">{assetRows.map(item => <article className="wealth-asset-row" key={item.key}>
          <span className={`wealth-asset-icon ${item.tone}`}>{item.icon}</span>
          <div className="wealth-asset-copy"><strong>{item.label}</strong><small>{item.description}</small></div>
          <div className="wealth-asset-value"><strong>{money(item.value)}</strong><small>{Math.round(item.value / assetsTotal * 100)}%</small></div>
        </article>)}</div>
      </> : <div className="wealth-empty-state"><span>◈</span><strong>Your wealth overview starts here</strong><p>Add account balances, investment holdings or other assets to see your financial picture.</p></div>}
    </section>

    <section className="wealth-liability-card">
      <div className="wealth-liability-symbol">−</div>
      <div className="wealth-liability-copy"><span>WHAT YOU OWE</span><strong>{money(model.liabilitiesPaise)}</strong><small>{model.liabilities.length} {model.liabilities.length === 1 ? "liability" : "liabilities"} recorded</small></div>
      <button type="button" onClick={() => setView("liabilities")}>View details <span>→</span></button>
    </section>

    <section className="wealth-manual-card">
      <div className="wealth-card-heading"><div><h2>All assets</h2><p>Every recorded holding and manually valued asset, in one place.</p></div><button type="button" className="wealth-add-button" onClick={() => { resetForm(); setShowForm(true); }}>＋ Add asset</button></div>
      {notice && <p className="wealth-notice" role="status">{notice}</p>}{error && <p className="wealth-error" role="alert">{error}</p>}
      {showForm && <form className="wealth-asset-form" onSubmit={saveAsset}>
        <h3>{editing ? "Edit asset" : "Add an asset"}</h3>
        <label>Asset name<input value={name} onChange={event => setName(event.target.value)} required placeholder="e.g. Residential property" /></label>
        <label>Category<select value={category} onChange={event => setCategory(event.target.value as "Property" | "Other")}><option>Property</option><option>Other</option></select></label>
        <label>Current value (₹)<input type="number" inputMode="decimal" min="0" step="0.01" value={value} onChange={event => setValue(event.target.value)} required /></label>
        <label>Valuation date<input type="date" max={today()} value={valuationDate} onChange={event => setValuationDate(event.target.value)} required /></label>
        <label>Note (optional)<input value={note} onChange={event => setNote(event.target.value)} placeholder="Source or valuation context" /></label>
        <div><button type="submit">Save asset</button><button type="button" onClick={resetForm}>Cancel</button></div>
      </form>}
      <div className="wealth-unified-list">
        {model.holdings.map(holding => <article className="wealth-unified-row" key={`holding-${holding.id}`}>
          <span className="wealth-unified-icon investment">↗</span><div className="wealth-unified-copy"><strong>{holding.name}</strong><small>{holding.type} · Invested {money(holding.investedPaise)}{holding.valuationDate ? ` · Valued ${holding.valuationDate}` : ""}</small></div>
          <b>{money(holding.valuePaise)}</b><button type="button" onClick={() => onNavigate("investments")}>Manage</button>
        </article>)}
        {model.manualAssets.map(asset => <article className="wealth-unified-row" key={`manual-${asset.id}`}>
          <span className="wealth-unified-icon manual">⌂</span><div className="wealth-unified-copy"><strong>{asset.name}</strong><small>{asset.category}{asset.valuationDate ? ` · Valued ${asset.valuationDate}` : ""}{asset.note ? ` · ${asset.note}` : ""}</small></div>
          <b>{money(asset.valuePaise)}</b><span className="wealth-record-actions"><button type="button" onClick={() => startEdit(asset)}>Edit</button><button type="button" onClick={() => deleteAsset(asset)}>Delete</button></span>
        </article>)}
        {model.holdings.length === 0 && model.manualAssets.length === 0 && <p className="wealth-inline-empty">No investment holdings or manually added assets yet.</p>}
      </div>
    </section>

    <section className="wealth-commitments-card">
      <div className="wealth-card-heading"><div><h2>Upcoming commitments</h2><p>Planned payments for {nextMonthLabel}. Not included in net worth.</p></div><button type="button" className="wealth-add-button" onClick={() => onNavigate("recurring")}>Manage</button></div>
      <div className="wealth-commitment-groups">
        <div><div className="wealth-commitment-heading"><strong>One-time payments</strong><span>{upcoming.filter(item => item.source === "one-time").length}</span></div>
          {upcoming.filter(item => item.source === "one-time").map(item => <article className="wealth-commitment-row" key={item.id}><div><strong>{item.name}</strong><small>{item.category} · Due {item.dueDate}</small></div><b>{money(rupeesToMinorUnits(item.remainingAmount))}</b></article>)}
          {!upcoming.some(item => item.source === "one-time") && <p className="wealth-inline-empty">No unpaid one-time payments due next month.</p>}
        </div>
        <div><div className="wealth-commitment-heading"><strong>Recurring expenses</strong><span>{upcoming.filter(item => item.source === "recurring").length}</span></div>
          {upcoming.filter(item => item.source === "recurring").map(item => <article className="wealth-commitment-row" key={item.id}><div><strong>{item.name}</strong><small>{item.category} · Due {item.dueDate}</small></div><b>{money(rupeesToMinorUnits(item.remainingAmount))}</b></article>)}
          {!upcoming.some(item => item.source === "recurring") && <p className="wealth-inline-empty">No active recurring expenses due next month.</p>}
        </div>
      </div>
    </section>

    <details className="wealth-explain">
      <summary>How your net worth is calculated</summary>
      <p>Net worth = bank and Cash Wallet balances + investment holding values + outstanding Personal Lending principal + manually valued assets − recorded liabilities. Investment account balances are not counted separately; investments are valued from the holdings recorded in Investments, avoiding double counting. Planned payments and the Lending Pool are excluded.</p>
    </details>
  </section>;
}
