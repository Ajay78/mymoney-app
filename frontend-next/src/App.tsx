import { useMemo, useState } from "react";

type Period = "overall" | "monthly";

type DashboardTotals = {
  income: number;
  expenses: number;
  investments: number;
};

const overallTotals: DashboardTotals = { income: 845000, expenses: 382500, investments: 165000 };
const monthlyTotals: Record<string, DashboardTotals> = {
  "Dec 2026": { income: 100000, expenses: 46280, investments: 20000 },
  "Nov 2026": { income: 92000, expenses: 43800, investments: 18000 },
  "Oct 2026": { income: 98000, expenses: 51000, investments: 22000 },
  "Sep 2026": { income: 88000, expenses: 44000, investments: 18000 },
  "Aug 2026": { income: 90000, expenses: 48000, investments: 20000 },
  "Jul 2026": { income: 85000, expenses: 42000, investments: 16000 },
};

const money = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const surplus = ({ income, expenses, investments }: DashboardTotals) =>
  income - expenses - investments;

const activity = [
  { title: "Monthly salary", detail: "Primary account · Income", date: "Today, 9:42 AM", amount: 100000, kind: "income" },
  { title: "Groceries", detail: "Household · HDFC Bank", date: "Yesterday", amount: -2840, kind: "expense" },
  { title: "Mutual fund SIP", detail: "Investments · Auto debit", date: "21 Dec 2026", amount: -10000, kind: "investment" },
  { title: "Electricity bill", detail: "Utilities · UPI", date: "19 Dec 2026", amount: -1250, kind: "expense" },
];

const months = [
  { label: "Jul", income: 68, expenses: 42 },
  { label: "Aug", income: 74, expenses: 48 },
  { label: "Sep", income: 72, expenses: 44 },
  { label: "Oct", income: 82, expenses: 51 },
  { label: "Nov", income: 76, expenses: 46 },
  { label: "Dec", income: 100, expenses: 46 },
];

function App() {
  const [period, setPeriod] = useState<Period>("monthly");
  const [selectedMonth, setSelectedMonth] = useState("Dec 2026");
  const [healthOpen, setHealthOpen] = useState(false);
  const current = period === "overall" ? overallTotals : monthlyTotals[selectedMonth];
  const currentSurplus = useMemo(() => surplus(current), [current]);
  const isOverall = period === "overall";

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="My Money home">
          <span className="brand-symbol">m</span>
          <span>my money<span className="brand-light">.</span></span>
        </a>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          <a className="nav-link active" href="#dashboard" aria-current="page"><span className="nav-icon">⌂</span>Dashboard</a>
          <span className="nav-link muted"><span className="nav-icon">↔</span>Transactions</span>
          <span className="nav-link muted"><span className="nav-icon">▤</span>Budgets</span>
          <span className="nav-link muted"><span className="nav-icon">◈</span>Wealth</span>
          <span className="nav-link muted"><span className="nav-icon">◷</span>Lending</span>
          <span className="nav-link muted"><span className="nav-icon">•••</span>More</span>
        </nav>
        <div className="sidebar-bottom">
          <div className="demo-note"><span className="demo-dot" />Mock environment</div>
          <div className="profile-row"><span className="avatar">A</span><span><strong>My workspace</strong><small>Preview account</small></span><span className="profile-more">···</span></div>
        </div>
      </aside>

      <section className="main-area" id="dashboard">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-symbol">m</span><strong>my money<span className="brand-light">.</span></strong></div>
          <div className="breadcrumb">Workspace <span>/</span> <strong>Dashboard</strong></div>
          <div className="top-actions">{!isOverall && <label className="date-chip">◷ &nbsp;<select aria-label="Select month" value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)}>{Object.keys(monthlyTotals).map((month) => <option key={month} value={month}>{month}</option>)}</select></label>}<button className="icon-button" aria-label="Notifications">♧</button><span className="avatar top-avatar">A</span></div>
        </header>

        <div className="content">
          <section className="welcome-row">
            <div><p className="eyebrow">WEDNESDAY, 23 DECEMBER 2026</p><h1>Your money, in focus.</h1><p className="welcome-copy">A simple view of where things stand and where they're going.</p></div>
            <div className="period-control" role="group" aria-label="Dashboard time period">
              <button className={period === "overall" ? "selected" : ""} onClick={() => setPeriod("overall")} aria-pressed={period === "overall"}>Overall</button>
              <button className={period === "monthly" ? "selected" : ""} onClick={() => setPeriod("monthly")} aria-pressed={period === "monthly"}>Monthly</button>
            </div>
          </section>

          <section className="summary-grid" aria-label={isOverall ? "Overall financial summary" : "Monthly financial summary"}>
            <article className="summary-card income-card"><div className="card-label"><span>Income</span><span className="metric-icon income-icon">↗</span></div><strong>{money(current.income)}</strong><small>{isOverall ? "Across all recorded time" : "Received this month"}</small></article>
            <article className="summary-card expense-card"><div className="card-label"><span>Expenses</span><span className="metric-icon expense-icon">↘</span></div><strong>{money(current.expenses)}</strong><small>{isOverall ? "Across all recorded time" : "Spent this month"}</small></article>
            <article className="summary-card invest-card"><div className="card-label"><span>Investments</span><span className="metric-icon invest-icon">◇</span></div><strong>{money(current.investments)}</strong><small>{isOverall ? "Total contributions" : "Contributed this month"}</small></article>
            <article className="summary-card surplus-card"><div className="card-label"><span>Surplus</span><span className="metric-icon surplus-icon">＝</span></div><strong>{money(currentSurplus)}</strong><small>Income − expenses − investments</small></article>
          </section>

          <section className="balance-strip">
            <div className="balance-intro"><span className="balance-mark">⌁</span><div><small>CURRENT BALANCES</small><strong>What you have today</strong></div></div>
            <div className="balance-item"><small>Bank accounts</small><strong>{money(234500)}</strong></div>
            <div className="balance-item"><small>Cash wallet</small><strong>{money(8650)}</strong></div>
            <div className="balance-item"><small>Investments value</small><strong>{money(312400)}</strong></div>
            <div className="balance-item"><small>Lending receivable</small><strong>{money(28000)}</strong></div>
            <div className="balance-total"><small>Total assets</small><strong>{money(583550)}</strong></div>
          </section>

          <div className="dashboard-grid">
            <section className="panel cashflow-panel">
              <div className="panel-heading"><div><h2>Cash flow</h2><p>Income and expenses over the last 6 months</p></div><button className="text-action" type="button">View report <span>↗</span></button></div>
              <div className="chart-legend"><span><i className="legend-income" />Income</span><span><i className="legend-expense" />Expenses</span></div>
              <div className="bar-chart" role="img" aria-label="Illustrative six-month income and expense comparison">
                {months.map((month) => <div className="month-column" key={month.label}><div className="bars"><span className="bar income-bar" style={{ height: `${month.income}%` }} /><span className="bar expense-bar" style={{ height: `${month.expenses}%` }} /></div><small>{month.label}</small></div>)}
              </div>
              <div className="chart-footnote">Illustrative sample activity · values shown in thousands</div>
            </section>

            <section className="panel spending-panel">
              <div className="panel-heading"><div><h2>Where it goes</h2><p>Expense breakdown · {selectedMonth}</p></div><button className="more-button" aria-label="More spending options">···</button></div>
              <div className="spending-total"><strong>{money(46280)}</strong><span>total spent</span></div>
              <div className="spend-list">
                <div className="spend-row"><span className="spend-dot home-dot" /><span className="spend-name">Home & bills</span><strong>{money(18400)}</strong><small>40%</small></div>
                <div className="spend-track"><i style={{ width: "40%" }} /></div>
                <div className="spend-row"><span className="spend-dot life-dot" /><span className="spend-name">Daily living</span><strong>{money(13900)}</strong><small>30%</small></div>
                <div className="spend-track"><i style={{ width: "30%" }} /></div>
                <div className="spend-row"><span className="spend-dot travel-dot" /><span className="spend-name">Transport</span><strong>{money(8330)}</strong><small>18%</small></div>
                <div className="spend-track"><i style={{ width: "18%" }} /></div>
                <div className="spend-row"><span className="spend-dot other-dot" /><span className="spend-name">Other</span><strong>{money(5650)}</strong><small>12%</small></div>
                <div className="spend-track"><i style={{ width: "12%" }} /></div>
              </div>
            </section>

            <section className="panel activity-panel">
              <div className="panel-heading"><div><h2>Recent activity</h2><p>Your latest money movements</p></div><button className="text-action" type="button">See all <span>↗</span></button></div>
              <div className="activity-list">
                {activity.map((item) => <div className="activity-row" key={item.title}><span className={`activity-icon ${item.kind}`}>{item.kind === "income" ? "↙" : item.kind === "investment" ? "◇" : "↗"}</span><span className="activity-description"><strong>{item.title}</strong><small>{item.detail}</small></span><span className="activity-date">{item.date}</span><strong className={item.amount > 0 ? "amount-positive" : "amount-negative"}>{item.amount > 0 ? "+" : "−"}{money(Math.abs(item.amount))}</strong></div>)}
              </div>
            </section>

            <section className="panel upcoming-panel">
              <div className="panel-heading"><div><h2>Coming up</h2><p>Payments to keep on your radar</p></div><button className="more-button" aria-label="More upcoming payments">···</button></div>
              <div className="upcoming-list">
                <div className="upcoming-row"><span className="due-date"><strong>25</strong><small>DEC</small></span><span><strong>Home loan EMI</strong><small>Tomorrow · Monthly repayment</small></span><b>{money(24600)}</b></div>
                <div className="upcoming-row"><span className="due-date"><strong>28</strong><small>DEC</small></span><span><strong>Solar EMI</strong><small>In 5 days · Loan payment</small></span><b>{money(3250)}</b></div>
                <div className="upcoming-row"><span className="due-date"><strong>30</strong><small>DEC</small></span><span><strong>Credit card bill</strong><small>In 7 days · Card payment</small></span><b>{money(6700)}</b></div>
              </div>
            </section>
          </div>

          <section className="health-panel">
            <button className="health-toggle" onClick={() => setHealthOpen(!healthOpen)} aria-expanded={healthOpen}><span className="health-symbol">✳</span><span><strong>Financial health</strong><small>A quick pulse check on your money habits</small></span><span className="health-status">Looking steady</span><span className="chevron">{healthOpen ? "⌃" : "⌄"}</span></button>
            {healthOpen && <div className="health-details"><div><small>Monthly savings rate</small><strong>33.7%</strong><span>Surplus as a share of income</span></div><div><small>Budget status</small><strong>Within plan</strong><span>Sample budget tracking</span></div><div><small>Upcoming commitments</small><strong>{money(34550)}</strong><span>Next 7 days · sample data</span></div></div>}
          </section>
          <footer className="page-footer"><span>My Money Next</span><span>Sample data only · No account connected</span></footer>
        </div>
      </section>
    </main>
  );
}

export default App;
