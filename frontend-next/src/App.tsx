import { useMemo, useState } from "react";

type Period = "overall" | "monthly";
type Category = { name: string; amount: number; tone: "home" | "life" | "travel" | "other" };
type DashboardTotals = { income: number; expenses: number; investments: number; categories: Category[] };

const overallTotals: DashboardTotals = {
  income: 845000, expenses: 382500, investments: 165000,
  categories: [
    { name: "Home & bills", amount: 153000, tone: "home" },
    { name: "Daily living", amount: 114750, tone: "life" },
    { name: "Transport", amount: 68850, tone: "travel" },
    { name: "Other", amount: 45900, tone: "other" },
  ],
};
const monthlyTotals: Record<string, DashboardTotals> = {
  "Dec 2026": { income: 100000, expenses: 46280, investments: 20000, categories: [
    { name: "Home & bills", amount: 18400, tone: "home" }, { name: "Daily living", amount: 13900, tone: "life" }, { name: "Transport", amount: 8330, tone: "travel" }, { name: "Other", amount: 5650, tone: "other" },
  ] },
  "Nov 2026": { income: 92000, expenses: 43800, investments: 18000, categories: [
    { name: "Home & bills", amount: 17520, tone: "home" }, { name: "Daily living", amount: 13140, tone: "life" }, { name: "Transport", amount: 7884, tone: "travel" }, { name: "Other", amount: 5256, tone: "other" },
  ] },
  "Oct 2026": { income: 98000, expenses: 51000, investments: 22000, categories: [
    { name: "Home & bills", amount: 20400, tone: "home" }, { name: "Daily living", amount: 15300, tone: "life" }, { name: "Transport", amount: 9180, tone: "travel" }, { name: "Other", amount: 6120, tone: "other" },
  ] },
  "Sep 2026": { income: 88000, expenses: 44000, investments: 18000, categories: [
    { name: "Home & bills", amount: 17600, tone: "home" }, { name: "Daily living", amount: 13200, tone: "life" }, { name: "Transport", amount: 7920, tone: "travel" }, { name: "Other", amount: 5280, tone: "other" },
  ] },
  "Aug 2026": { income: 90000, expenses: 48000, investments: 20000, categories: [
    { name: "Home & bills", amount: 19200, tone: "home" }, { name: "Daily living", amount: 14400, tone: "life" }, { name: "Transport", amount: 8640, tone: "travel" }, { name: "Other", amount: 5760, tone: "other" },
  ] },
  "Jul 2026": { income: 85000, expenses: 42000, investments: 16000, categories: [
    { name: "Home & bills", amount: 16800, tone: "home" }, { name: "Daily living", amount: 12600, tone: "life" }, { name: "Transport", amount: 7560, tone: "travel" }, { name: "Other", amount: 5040, tone: "other" },
  ] },
};

const money = (amount: number) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0,
}).format(amount);
const surplus = ({ income, expenses, investments }: DashboardTotals) => income - expenses - investments;
const monthEntries = Object.entries(monthlyTotals);
const chartMax = Math.max(...monthEntries.map(([, value]) => value.income));
const chartMonths = monthEntries.slice().reverse().map(([label, value]) => ({
  label: label.slice(0, 3), income: value.income / chartMax * 100, expenses: value.expenses / chartMax * 100,
}));
const activity = [
  { title: "Monthly salary", detail: "Primary account · Income", date: "23 Dec · 9:42 AM", amount: 100000, kind: "income" },
  { title: "Groceries", detail: "Household · Bank transfer", date: "22 Dec 2026", amount: -2840, kind: "expense" },
  { title: "Mutual fund SIP", detail: "Investments · Auto debit", date: "21 Dec 2026", amount: -10000, kind: "investment" },
  { title: "Electricity bill", detail: "Utilities · UPI", date: "19 Dec 2026", amount: -1250, kind: "expense" },
];
const upcoming = [
  { day: "25", month: "DEC", title: "Home loan EMI", note: "In 2 days · Monthly repayment", amount: 24600 },
  { day: "28", month: "DEC", title: "Solar EMI", note: "In 5 days · Loan payment", amount: 3250 },
  { day: "30", month: "DEC", title: "Credit card bill", note: "In 7 days · Card payment", amount: 6700 },
];

function App() {
  const [period, setPeriod] = useState<Period>("monthly");
  const [selectedMonth, setSelectedMonth] = useState("Dec 2026");
  const [healthOpen, setHealthOpen] = useState(false);
  const current = period === "overall" ? overallTotals : monthlyTotals[selectedMonth];
  const currentSurplus = useMemo(() => surplus(current), [current]);
  const isOverall = period === "overall";
  const categoryTotal = current.categories.reduce((sum, category) => sum + category.amount, 0);

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#dashboard" aria-label="My Money dashboard"><span className="brand-symbol">m</span><span>my money<span className="brand-light">.</span></span></a>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          <a className="nav-link active" href="#dashboard" aria-current="page"><span className="nav-icon" aria-hidden="true">⌂</span>Dashboard</a>
          <span className="nav-link muted" aria-disabled="true"><span className="nav-icon" aria-hidden="true">↔</span>Transactions</span>
          <span className="nav-link muted" aria-disabled="true"><span className="nav-icon" aria-hidden="true">▤</span>Budgets</span>
          <span className="nav-link muted" aria-disabled="true"><span className="nav-icon" aria-hidden="true">◈</span>Wealth</span>
          <span className="nav-link muted" aria-disabled="true"><span className="nav-icon" aria-hidden="true">◷</span>Lending</span>
          <span className="nav-link muted" aria-disabled="true"><span className="nav-icon" aria-hidden="true">•••</span>More</span>
        </nav>
        <div className="sidebar-bottom">
          <div className="demo-note"><span className="demo-dot" />Mock environment</div>
          <div className="profile-row"><span className="avatar" aria-hidden="true">M</span><span><strong>Demo workspace</strong><small>Preview account</small></span></div>
        </div>
      </aside>

      <section className="main-area" id="dashboard">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-symbol">m</span><strong>my money<span className="brand-light">.</span></strong></div>
          <div className="breadcrumb">Workspace <span>/</span> <strong>Dashboard</strong></div>
          <div className="top-actions">
            {!isOverall && <label className="date-chip">◷ &nbsp;<select aria-label="Select month" value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)}>{Object.keys(monthlyTotals).map((month) => <option key={month} value={month}>{month}</option>)}</select></label>}
            <span className="avatar top-avatar" aria-label="Demo workspace">M</span>
          </div>
        </header>

        <div className="content">
          <section className="welcome-row">
            <div><p className="eyebrow">WEDNESDAY, 23 DECEMBER 2026</p><h1>Your money, in focus.</h1><p className="welcome-copy">A simple view of where things stand and where they're going.</p></div>
            <div className="period-control" role="group" aria-label="Dashboard time period">
              <button type="button" className={period === "overall" ? "selected" : ""} onClick={() => setPeriod("overall")} aria-pressed={period === "overall"}>Overall</button>
              <button type="button" className={period === "monthly" ? "selected" : ""} onClick={() => setPeriod("monthly")} aria-pressed={period === "monthly"}>Monthly</button>
            </div>
          </section>

          <section className="summary-grid" aria-label={isOverall ? "Overall financial summary" : "Monthly financial summary"}>
            <article className="summary-card income-card"><div className="card-label"><span>Income</span><span className="metric-icon income-icon" aria-hidden="true">↗</span></div><strong>{money(current.income)}</strong><small>{isOverall ? "Across all recorded time" : "Received in " + selectedMonth}</small></article>
            <article className="summary-card expense-card"><div className="card-label"><span>Expenses</span><span className="metric-icon expense-icon" aria-hidden="true">↘</span></div><strong>{money(current.expenses)}</strong><small>{isOverall ? "Across all recorded time" : "Spent in " + selectedMonth}</small></article>
            <article className="summary-card invest-card"><div className="card-label"><span>Investments</span><span className="metric-icon invest-icon" aria-hidden="true">◇</span></div><strong>{money(current.investments)}</strong><small>{isOverall ? "Total contributions" : "Contributed in " + selectedMonth}</small></article>
            <article className="summary-card surplus-card"><div className="card-label"><span>Surplus</span><span className="metric-icon surplus-icon" aria-hidden="true">＝</span></div><strong>{money(currentSurplus)}</strong><small>Income − expenses − investments</small></article>
          </section>

          <section className="balance-strip" aria-label="Current sample balances">
            <div className="balance-intro"><span className="balance-mark" aria-hidden="true">⌁</span><div><small>CURRENT BALANCES</small><strong>What you have today</strong></div></div>
            <div className="balance-item"><small>Bank accounts</small><strong>{money(234500)}</strong></div>
            <div className="balance-item"><small>Cash wallet</small><strong>{money(8650)}</strong></div>
            <div className="balance-item"><small>Investments value</small><strong>{money(312400)}</strong></div>
            <div className="balance-item"><small>Lending receivable</small><strong>{money(28000)}</strong></div>
            <div className="balance-total"><small>Total assets</small><strong>{money(583550)}</strong></div>
          </section>

          <div className="dashboard-grid">
            <section className="panel cashflow-panel">
              <div className="panel-heading"><div><h2>Cash flow</h2><p>Income and expenses over the last 6 months</p></div><span className="panel-context">Sample</span></div>
              <div className="chart-legend"><span><i className="legend-income" />Income</span><span><i className="legend-expense" />Expenses</span></div>
              <div className="bar-chart" role="img" aria-label="Illustrative six-month income and expense comparison">
                {chartMonths.map((month) => <div className="month-column" key={month.label}><div className="bars"><span className="bar income-bar" style={{ height: month.income + "%" }} /><span className="bar expense-bar" style={{ height: month.expenses + "%" }} /></div><small>{month.label}</small></div>)}
              </div>
              <div className="chart-footnote">Illustrative sample activity · scaled against highest monthly income</div>
            </section>

            <section className="panel spending-panel">
              <div className="panel-heading"><div><h2>Where it goes</h2><p>Expense breakdown · {isOverall ? "Overall" : selectedMonth}</p></div><span className="panel-context">Sample</span></div>
              <div className="spending-total"><strong>{money(categoryTotal)}</strong><span>of {money(current.expenses)} expenses</span></div>
              <div className="spend-list">
                {current.categories.map((category) => {
                  const share = current.expenses === 0 ? 0 : category.amount / current.expenses * 100;
                  return <div className="spend-item" key={category.name}>
                    <div className="spend-row"><span className={"spend-dot " + category.tone + "-dot"} /><span className="spend-name">{category.name}</span><strong>{money(category.amount)}</strong><small>{Math.round(share)}%</small></div>
                    <div className="spend-track"><i style={{ width: share + "%" }} /></div>
                  </div>;
                })}
              </div>
              <div className="chart-footnote">Category totals reconcile to the selected expense total.</div>
            </section>

            <section className="panel activity-panel">
              <div className="panel-heading"><div><h2>Recent activity</h2><p>Latest sample money movements</p></div><span className="panel-context">Preview</span></div>
              <div className="activity-list">
                {activity.map((item) => <div className="activity-row" key={item.title}><span className={"activity-icon " + item.kind} aria-hidden="true">{item.kind === "income" ? "↙" : item.kind === "investment" ? "◇" : "↗"}</span><span className="activity-description"><strong>{item.title}</strong><small>{item.detail}</small></span><span className="activity-date">{item.date}</span><strong className={item.amount > 0 ? "amount-positive" : "amount-negative"}>{item.amount > 0 ? "+" : "−"}{money(Math.abs(item.amount))}</strong></div>)}
              </div>
            </section>

            <section className="panel upcoming-panel">
              <div className="panel-heading"><div><h2>Coming up</h2><p>Sample payment reminders · as of 23 Dec</p></div><span className="panel-context">Preview</span></div>
              <div className="upcoming-list">
                {upcoming.map((item) => <div className="upcoming-row" key={item.title}><span className="due-date"><strong>{item.day}</strong><small>{item.month}</small></span><span><strong>{item.title}</strong><small>{item.note}</small></span><b>{money(item.amount)}</b></div>)}
              </div>
            </section>
          </div>

          <section className="health-panel">
            <button className="health-toggle" type="button" onClick={() => setHealthOpen((open) => !open)} aria-expanded={healthOpen} aria-controls="health-details"><span className="health-symbol" aria-hidden="true">✳</span><span><strong>Financial health</strong><small>A quick pulse check on sample money habits</small></span><span className="health-status">Illustrative</span><span className="chevron" aria-hidden="true">{healthOpen ? "⌃" : "⌄"}</span></button>
            {healthOpen && <div className="health-details" id="health-details"><div><small>Monthly savings rate</small><strong>{current.income > 0 ? (currentSurplus / current.income * 100).toFixed(1) : "0.0"}%</strong><span>Surplus as a share of income</span></div><div><small>Budget status</small><strong>Sample only</strong><span>No real budget is connected</span></div><div><small>Upcoming commitments</small><strong>{money(upcoming.reduce((sum, item) => sum + item.amount, 0))}</strong><span>Next 7 days · sample data</span></div></div>}
          </section>
          <footer className="page-footer"><span>My Money Next</span><span>Sample data only · No account connected</span></footer>
        </div>
      </section>
    </main>
  );
}
export default App;
