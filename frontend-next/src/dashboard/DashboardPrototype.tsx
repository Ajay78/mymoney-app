import { useState } from "react";
import { Button } from "../design-system/components";
import "./DashboardPrototype.css";

const money = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
const todayLabel = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date()).toLocaleUpperCase("en-IN");
const periods = ["This month", "Previous month", "Overall"] as const;
type SectionKey = "assets" | "flow" | "attention" | "goals" | "activity";
const sectionLabels: Record<SectionKey, string> = { assets: "Financial position", flow: "Monthly money flow", attention: "On your radar", goals: "Goals & progress", activity: "Recent activity" };
type Period = typeof periods[number];
const samples: Record<Period, { income: number; expenses: number; investments: number; surplus: number }> = {
  "This month": { income: 100000, expenses: 46280, investments: 20000, surplus: 33720 },
  "Previous month": { income: 92000, expenses: 43800, investments: 18000, surplus: 30200 },
  Overall: { income: 845000, expenses: 382500, investments: 165000, surplus: 297500 },
};
const activity = [
  { title: "Salary credited", detail: "Income · Main account", date: "Today", amount: "+₹1,00,000", tone: "positive" },
  { title: "Weekly groceries", detail: "Everyday · UPI", date: "Yesterday", amount: "−₹2,840", tone: "negative" },
  { title: "Index fund contribution", detail: "Investments · Bank", date: "21 Dec", amount: "−₹10,000", tone: "investment" },
  { title: "Electricity", detail: "Home · UPI", date: "19 Dec", amount: "−₹1,250", tone: "negative" },
];

export default function DashboardPrototype() {
  const [period, setPeriod] = useState<Period>("This month");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [hideBalances, setHideBalances] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [showAllActivity, setShowAllActivity] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);
  const [selectedQuickType, setSelectedQuickType] = useState<string | null>(null);
  const [visibleSections, setVisibleSections] = useState<Record<SectionKey, boolean>>({ assets: true, flow: true, attention: true, goals: true, activity: true });
  const toggleSection = (key: SectionKey) => setVisibleSections((current) => ({ ...current, [key]: !current[key] }));
  const totals = samples[period];
  const retainedRate = totals.income > 0 ? (totals.surplus / totals.income) * 100 : 0;
  const mask = (value: string) => hideBalances ? "••••••" : value;
  const allocation = [
    { label: "Bank accounts", value: "₹2,34,500", width: "40%", tone: "bank" },
    { label: "Investments", value: "₹3,12,400", width: "54%", tone: "invest" },
    { label: "Cash wallet", value: "₹8,650", width: "2%", tone: "cash" },
    { label: "Lending receivable", value: "₹28,000", width: "4%", tone: "lend" },
  ];

  return (
    <main className="dashboard-prototype" data-theme={theme}>
      <header className="dp-header">
        <a className="dp-brand" href="#dp-home" aria-label="My Money concept home"><span className="dp-brand-mark">m</span><span>my money<span className="dp-brand-dot">.</span></span></a>
        <div className="dp-header-right"><span className="dp-preview-tag"><i /> CONCEPT PREVIEW</span><Button size="sm" variant="secondary" onClick={() => setTheme((current) => current === "light" ? "dark" : "light")} aria-pressed={theme === "dark"} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}>{theme === "dark" ? "☀ Light" : "☾ Dark"}</Button><Button size="sm" variant="secondary" onClick={() => setHideBalances((v) => !v)} aria-pressed={hideBalances}>{hideBalances ? "Show balances" : "Hide balances"}</Button><Button size="sm" variant="secondary" onClick={() => setShowCustomize((v) => !v)} aria-expanded={showCustomize} aria-label="Customise view">Layout</Button></div>
      </header>

      {showCustomize && <section className="dp-customise" aria-label="Customise dashboard sections"><div><strong>Make this space yours</strong><p>Choose what stays on your dashboard. This preview does not save preferences.</p></div><div className="dp-customise-options">{(Object.keys(sectionLabels) as SectionKey[]).map((key) => <label key={key}><input type="checkbox" checked={visibleSections[key]} onChange={() => toggleSection(key)} />{sectionLabels[key]}</label>)}</div><Button size="sm" variant="ghost" onClick={() => setVisibleSections({ assets: true, flow: true, attention: true, goals: true, activity: true })}>Reset layout</Button></section>}
      <div className="dp-content" id="dp-home">
        <section className="dp-intro">
          <div><p className="dp-eyebrow">{todayLabel} <span>·</span> YOUR FINANCIAL SPACE</p><h1>See the whole picture.</h1><p>Know where you stand. Understand what changed. Decide what’s next.</p></div>
          <Button onClick={() => { setSelectedQuickType(null); setQuickAddOpen(true); }}>＋ Add a record</Button>
        </section>

        {visibleSections.assets && <><section className="dp-hero" aria-labelledby="dp-position-title">
          <div className="dp-hero-copy">
            <div className="dp-hero-kicker"><span className="dp-live-dot" /> FINANCIAL POSITION <span className="dp-hero-period">AS OF TODAY</span></div>
            <span className="dp-hero-label">Estimated total assets</span>
            <h2 id="dp-position-title">{mask("₹5,83,550")}</h2>
            <p className="dp-hero-caption">An illustrative view across accounts, investments, cash and money owed to you.</p>
            <div className="dp-hero-foot"><span>↗ <b>4 asset groups</b></span><span>Liabilities not connected</span></div>
          </div>
          <div className="dp-asset-visual" aria-label="Illustrative asset mix">
            <div className="dp-asset-ring"><div><span>ASSET MIX</span><strong>{mask("₹5.8L")}</strong><small>illustrative</small></div></div>
            <div className="dp-ring-legend"><span><i className="bank" />Bank</span><span><i className="invest" />Investments</span><span><i className="cash" />Cash</span><span><i className="lend" />Receivable</span></div>
          </div>
        </section>

        <section className="dp-asset-strip" aria-label="Asset breakdown">
          {allocation.map((item) => <div className="dp-asset-item" key={item.label}><span className={"dp-asset-dot " + item.tone} /><span className="dp-asset-name">{item.label}</span><strong>{mask(item.value)}</strong></div>)}
          <p>Illustrative assets before liabilities · not a verified net-worth calculation.</p>
        </section></>}

        <div className="dp-main-grid">
          {visibleSections.flow && <section className="dp-flow" aria-labelledby="dp-flow-title">
            <div className="dp-section-top"><div><p className="dp-eyebrow">MONEY IN MOTION</p><h2 id="dp-flow-title">Your month, decoded.</h2><p>Every rupee has a direction.</p></div><label className="dp-select-label"><span className="dp-sr-only">Period</span><select value={period} onChange={(e) => setPeriod(e.target.value as Period)}>{periods.map((p) => <option key={p}>{p}</option>)}</select></label></div>
            <div className="dp-flow-total"><div><span>Income received</span><strong>{mask(money(totals.income))}</strong></div><div className="dp-surplus-pill"><span>Left after outflow</span><strong>{mask(money(totals.surplus))}</strong></div></div>
            <div className="dp-flow-track" role="img" aria-label="Illustrative split of income between expenses, investments and surplus"><span className="expense" style={{ width: (totals.expenses / totals.income * 100) + "%" }} /><span className="investment" style={{ width: (totals.investments / totals.income * 100) + "%" }} /><span className="surplus" style={{ width: (totals.surplus / totals.income * 100) + "%" }} /></div>
            <div className="dp-flow-breakdown">
              <div><i className="expense" /><span>Spent</span><strong>{mask(money(totals.expenses))}</strong><small>{(totals.expenses / totals.income * 100).toFixed(0)}%</small></div>
              <div><i className="investment" /><span>Invested</span><strong>{mask(money(totals.investments))}</strong><small>{(totals.investments / totals.income * 100).toFixed(0)}%</small></div>
              <div><i className="surplus" /><span>Surplus</span><strong>{mask(money(totals.surplus))}</strong><small>{(totals.surplus / totals.income * 100).toFixed(0)}%</small></div>
            </div>
            <p className="dp-flow-note">Surplus = income − expenses − investment contributions. Investments are not counted as expenses.</p>
            <div className="dp-insight" aria-label="Illustrative money insight"><span>INSIGHT PREVIEW</span><strong>{retainedRate.toFixed(1)}% stayed available</strong><p>After recorded spending and investment contributions, {mask(money(totals.surplus))} remains from {mask(money(totals.income))} of income.</p><small>Calculation: surplus ÷ income. Illustrative figures, not AI-generated advice.</small></div>
          </section>}

          {visibleSections.attention && <section className="dp-attention" aria-labelledby="dp-attention-title">
            <div className="dp-attention-heading"><div><p className="dp-eyebrow">ON YOUR RADAR</p><h2 id="dp-attention-title">Worth a look.</h2></div><span className="dp-attention-count">02</span></div>
            <article className="dp-priority priority-warm"><span className="dp-priority-symbol">↗</span><div><strong>Upcoming commitment</strong><p>Vehicle finance · Due in 3 days</p></div><b>{mask("₹8,400")}</b></article>
            <article className="dp-priority"><span className="dp-priority-symbol">◎</span><div><strong>Goal is moving</strong><p>Travel fund · 68% of target</p></div><b>68%</b></article>
            <a className="dp-text-link" href="#dp-activity">Review your money activity <span>↗</span></a>
            <p className="dp-flow-note">Sample prompts only. No real reminders or alerts are connected.</p>
          </section>}
        </div>

        {visibleSections.goals && <section className="dp-goals" aria-labelledby="dp-goals-title">
          <div className="dp-section-top"><div><p className="dp-eyebrow">INTENTIONAL MONEY</p><h2 id="dp-goals-title">Progress with a purpose.</h2></div><span className="dp-muted-tag">SAMPLE GOALS</span></div>
          <div className="dp-goal-row"><div className="dp-goal-name"><span className="dp-goal-icon">✳</span><div><strong>Rainy-day reserve</strong><small>Safety net · {mask("₹72,000 of ₹1,00,000")}</small></div></div><div className="dp-goal-progress"><div><span style={{ width: "72%" }} /></div><b>72%</b></div></div>
          <div className="dp-goal-row"><div className="dp-goal-name"><span className="dp-goal-icon goal-blue">⌂</span><div><strong>Home refresh</strong><small>Planned spend · {mask("₹46,000 of ₹80,000")}</small></div></div><div className="dp-goal-progress"><div><span style={{ width: "57.5%" }} /></div><b>58%</b></div></div>
        </section>}

        {visibleSections.activity && <section className="dp-activity" id="dp-activity" aria-labelledby="dp-activity-title">
          <div className="dp-section-top"><div><p className="dp-eyebrow">THE PAPER TRAIL</p><h2 id="dp-activity-title">Recently moved.</h2><p>Money movements, in the order they happened.</p></div><Button variant="ghost" size="sm" onClick={() => setShowAllActivity((v) => !v)}>{showAllActivity ? "Show less" : "See all"} ↗</Button></div>
          <div className="dp-activity-list">{(showAllActivity ? activity : activity.slice(0, 3)).map((item, index) => <article className="dp-activity-row" key={item.title}><span className={"dp-activity-index " + item.tone}>{String(index + 1).padStart(2, "0")}</span><div className="dp-activity-description"><strong>{item.title}</strong><small>{item.detail}</small></div><time>{item.date}</time><b className={item.tone}>{mask(item.amount)}</b></article>)}</div>
        </section>}

        <footer className="dp-footer"><span>MY MONEY <i>·</i> A MORE HUMAN WAY TO SEE YOUR FINANCES</span><span>Illustrative data only · No account connected</span></footer>
      </div>

      {quickAddOpen && <div className="dp-sheet-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setQuickAddOpen(false); }}><section className="dp-sheet" role="dialog" aria-modal="true" aria-labelledby="dp-sheet-title"><div className="dp-sheet-handle" /><div className="dp-section-top"><div><p className="dp-eyebrow">QUICK CAPTURE</p><h2 id="dp-sheet-title">What are we recording?</h2></div><Button variant="ghost" size="sm" onClick={() => { setQuickAddOpen(false); setSelectedQuickType(null); }}>Close</Button></div><div className="dp-quick-grid">{["Expense", "Income", "Investment", "Transfer", "Lending repayment"].map((item, index) => <button type="button" key={item} aria-pressed={selectedQuickType === item} onClick={() => setSelectedQuickType(item)}><span>{["−", "+", "↗", "⇄", "↩"][index]}</span>{item}</button>)}</div>{selectedQuickType ? <div className="dp-quick-preview"><strong>{selectedQuickType} selected</strong><p>A real {selectedQuickType.toLowerCase()} form would open here. This is a visual prototype only; no data is entered or saved.</p></div> : <p className="dp-flow-note">Choose an action to preview its next step. No transaction will be created or saved.</p>}</section></div>}
    </main>
  );
}
