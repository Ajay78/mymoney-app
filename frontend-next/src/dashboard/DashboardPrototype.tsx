import { useState } from "react";
import { Badge, Button } from "../design-system/components";
import { CollapsibleSection, FinancialMetric, InlineAlert, ProgressBar, TransactionRow } from "../design-system/financial-patterns";
import "./DashboardPrototype.css";

const money = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
const periods = ["This month", "Previous month", "Overall"] as const;
type Period = typeof periods[number];

const samples: Record<Period, { income: number; expenses: number; investments: number; surplus: number }> = {
  "This month": { income: 100000, expenses: 46280, investments: 20000, surplus: 33720 },
  "Previous month": { income: 92000, expenses: 43800, investments: 18000, surplus: 30200 },
  Overall: { income: 845000, expenses: 382500, investments: 165000, surplus: 297500 },
};

const activity = [
  { title: "Monthly salary", detail: "Income · Primary account", date: "Today", amount: "+₹1,00,000", tone: "positive" as const },
  { title: "Groceries", detail: "Household · UPI", date: "Yesterday", amount: "−₹2,840", tone: "negative" as const },
  { title: "Mutual fund SIP", detail: "Investment · Bank", date: "21 Dec", amount: "−₹10,000", tone: "negative" as const },
];

export default function DashboardPrototype() {
  const [period, setPeriod] = useState<Period>("This month");
  const [hideBalances, setHideBalances] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [showAllActivity, setShowAllActivity] = useState(false);
  const totals = samples[period];
  const mask = (value: string) => hideBalances ? "••••••" : value;

  return (
    <main className="dashboard-prototype">
      <header className="dp-header">
        <a className="dp-brand" href="#dp-home" aria-label="My Money prototype home"><span className="dp-brand-mark">m</span><span>my money<span className="dp-brand-dot">.</span></span></a>
        <div className="dp-header-right"><Badge tone="info">Design preview</Badge><Button size="sm" variant="secondary" onClick={() => setHideBalances((v) => !v)} aria-pressed={hideBalances}>{hideBalances ? "Show balances" : "Hide balances"}</Button></div>
      </header>

      <div className="dp-content" id="dp-home">
        <section className="dp-intro">
          <div><p className="dp-eyebrow">WEDNESDAY · 24 DECEMBER 2026</p><h1>Your money, in focus.</h1><p>One calm view of what you have, what’s moving and what needs attention.</p></div>
          <Button onClick={() => setQuickAddOpen(true)}>＋ Quick add</Button>
        </section>

        <section className="dp-position" aria-labelledby="dp-position-title">
          <div className="dp-position-top"><div><p className="dp-eyebrow">YOUR FINANCIAL POSITION</p><h2 id="dp-position-title">A clearer picture of today</h2></div><button className="dp-period" type="button" onClick={() => setHideBalances((v) => !v)} aria-label={hideBalances ? "Show financial values" : "Hide financial values"}>{hideBalances ? "◉ Show values" : "◉ Hide values"}</button></div>
          <div className="dp-position-main"><div><span className="dp-muted-label">Estimated net worth</span><strong className="dp-net-worth">{mask("₹5,83,550")}</strong><span className="dp-status"><i /> Illustrative · values need review</span></div><div className="dp-position-note">A combined view of liquid money, investments and receivables, less recorded liabilities. Sample values only.</div></div>
          <div className="dp-breakdown">
            <div><span>Bank accounts</span><strong>{mask("₹2,34,500")}</strong></div>
            <div><span>Cash wallet</span><strong>{mask("₹8,650")}</strong></div>
            <div><span>Investments</span><strong>{mask("₹3,12,400")}</strong></div>
            <div><span>Lending receivable</span><strong>{mask("₹28,000")}</strong></div>
            <div><span>Liabilities</span><strong>{mask("Not connected")}</strong></div>
          </div>
          <p className="dp-footnote">Illustrative assets total ₹5,83,550 before liabilities. Net worth is not yet a verified calculation.</p>
        </section>

        <section className="dp-flow" aria-labelledby="dp-flow-title">
          <div className="dp-section-heading"><div><p className="dp-eyebrow">MONTHLY MONEY FLOW</p><h2 id="dp-flow-title">Your month at a glance</h2></div><label className="dp-select-label"><span className="dp-sr-only">Period</span><select value={period} onChange={(e) => setPeriod(e.target.value as Period)}>{periods.map((p) => <option key={p}>{p}</option>)}</select></label></div>
          <div className="dp-metric-grid">
            <FinancialMetric label="Income received" value={mask(money(totals.income))} context={period} status="Money in" statusTone="positive" />
            <FinancialMetric label="Expenses spent" value={mask(money(totals.expenses))} context={period} status="Money out" statusTone="info" />
            <FinancialMetric label="Invested" value={mask(money(totals.investments))} context="Contributions · not expenses" status="Wealth building" statusTone="info" />
            <FinancialMetric label="Surplus" value={mask(money(totals.surplus))} context="Income − expenses − investments" status="Illustrative" statusTone="positive" />
          </div>
          <div className="dp-flow-bar" aria-label="Illustrative allocation of income"><span style={{ width: (totals.expenses / totals.income * 100) + "%" }} /><span style={{ width: (totals.investments / totals.income * 100) + "%" }} /><span style={{ width: (totals.surplus / totals.income * 100) + "%" }} /></div>
          <div className="dp-legend"><span><i className="dp-legend-expense" />Expenses</span><span><i className="dp-legend-invest" />Investments</span><span><i className="dp-legend-surplus" />Surplus</span></div>
        </section>

        <section className="dp-attention" aria-labelledby="dp-attention-title">
          <div className="dp-section-heading"><div><p className="dp-eyebrow">ATTENTION CENTRE</p><h2 id="dp-attention-title">A few things coming up</h2></div><Badge tone="warning">3 reminders</Badge></div>
          <div className="dp-alert-list">
            <article className="dp-alert-item"><span className="dp-alert-icon">↗</span><div><strong>Home loan EMI</strong><p>Due 27 Dec · Upcoming commitment</p></div><b>{mask("₹38,284")}</b></article>
            <article className="dp-alert-item"><span className="dp-alert-icon">◷</span><div><strong>Solar EMI</strong><p>Due 29 Dec · Upcoming commitment</p></div><b>{mask("₹6,350")}</b></article>
            <article className="dp-alert-item"><span className="dp-alert-icon">!</span><div><strong>Review account balances</strong><p>One sample account needs a balance check</p></div><Badge tone="info">Review</Badge></article>
          </div>
          <p className="dp-footnote">Reminders are examples, not actual scheduled payments or account alerts.</p>
        </section>

        <section className="dp-goals" aria-labelledby="dp-goals-title">
          <div className="dp-section-heading"><div><p className="dp-eyebrow">GOALS & PROGRESS</p><h2 id="dp-goals-title">Progress worth keeping an eye on</h2></div><Badge>Sample goals</Badge></div>
          <div className="dp-goal-grid">
            <article className="dp-goal-card"><div><strong>Emergency fund</strong><span>{mask("₹72,000")} <small>of {mask("₹1,00,000")}</small></span></div><ProgressBar label="Emergency fund progress" value={72000} max={100000} valueLabel="72% complete" tone="positive" /></article>
            <article className="dp-goal-card"><div><strong>Monthly household budget</strong><span>{mask("₹18,400")} <small>of {mask("₹25,000")} used</small></span></div><ProgressBar label="Household budget used" value={18400} max={25000} valueLabel="73.6% used" tone="warning" /></article>
          </div>
        </section>

        <section className="dp-activity" aria-labelledby="dp-activity-title">
          <div className="dp-section-heading"><div><p className="dp-eyebrow">RECENT ACTIVITY</p><h2 id="dp-activity-title">Your latest money movements</h2></div><Button variant="ghost" size="sm" onClick={() => setShowAllActivity((v) => !v)}>{showAllActivity ? "Show less" : "View all"} →</Button></div>
          <div className="dp-activity-list">{(showAllActivity ? [...activity, { title: "Electricity bill", detail: "Utilities · UPI", date: "19 Dec", amount: "−₹1,250", tone: "negative" as const }] : activity).map((item) => <TransactionRow key={item.title} title={item.title} detail={item.detail} date={item.date} amount={mask(item.amount)} amountTone={item.tone} />)}</div>
        </section>

        <section className="dp-disclosure"><CollapsibleSection title="How this dashboard is meant to work" description="Open to see the data and accuracy principles"><ul><li>Every summary should trace back to source records.</li><li>Actual balances must stay separate from future projections.</li><li>Investment contributions are separate from expenses.</li><li>Missing or stale values must be labelled, never guessed.</li><li>Internal transfers and Lending Pool movements must not inflate wealth.</li></ul></CollapsibleSection></section>
        <footer className="dp-footer"><span>MY MONEY · DASHBOARD CONCEPT</span><span>Illustrative data only · No account connected</span></footer>
      </div>

      {quickAddOpen && <div className="dp-sheet-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setQuickAddOpen(false); }}><section className="dp-sheet" role="dialog" aria-modal="true" aria-labelledby="dp-sheet-title"><div className="dp-sheet-handle" /><div className="dp-section-heading"><h2 id="dp-sheet-title">What would you like to add?</h2><Button variant="ghost" size="sm" onClick={() => setQuickAddOpen(false)}>Close</Button></div><div className="dp-quick-grid">{["Expense", "Income", "Investment", "Transfer", "Lending repayment"].map((item) => <button type="button" key={item} onClick={() => setQuickAddOpen(false)}><span>＋</span>{item}</button>)}</div><p className="dp-footnote">Prototype only. These actions do not open forms or create records.</p></section></div>}
    </main>
  );
}
