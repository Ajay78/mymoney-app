import { useMemo, useState } from "react";
import TransactionsWorkspace from "./transactions/TransactionsWorkspace";
import AuditHistory from "./transactions/AuditHistory";
import LendingWorkspace from "./transactions/LendingWorkspace";
import DashboardPrototype from "./dashboard/DashboardPrototype";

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


type SectionId = "dashboard" | "activity" | "accounts" | "more" | "investments" | "lending" | "recurring" | "reports" | "budgets" | "goals" | "calendar" | "wealth" | "datahealth" | "settings";
const primaryNav: { id: SectionId; label: string; icon: string }[] = [
  { id: "dashboard", label: "Home", icon: "⌂" },
  { id: "activity", label: "Activity", icon: "↕" },
  { id: "accounts", label: "Accounts", icon: "▤" },
  { id: "more", label: "More", icon: "•••" },
];
const moreNav = [{"id":"investments","label":"Investments","icon":"₹","description":"Portfolio value and returns"},{"id":"lending","label":"Personal Lending","icon":"↔","description":"Money lent, repayments and interest"},{"id":"recurring","label":"Payments & Recurring","icon":"↻","description":"One-time payments and regular reminders"},{"id":"reports","label":"Reports","icon":"▥","description":"Cash flow, spending and monthly trends"},{"id":"budgets","label":"Budgets","icon":"◷","description":"Monthly limits and alerts"},{"id":"goals","label":"Savings Goals","icon":"◎","description":"Targets and progress"},{"id":"calendar","label":"Calendar","icon":"▦","description":"Daily transaction timeline"},{"id":"wealth","label":"Wealth","icon":"◈","description":"Assets and liabilities"},{"id":"datahealth","label":"Data Health","icon":"✓","description":"Review possible record inconsistencies"},{"id":"settings","label":"Settings & Backups","icon":"⚙","description":"Export, restore and Google Drive"}];
const isDashboardSection = (section: SectionId): boolean => section === "dashboard";
const sectionDescriptions: Record<string, string> = {
  activity: "Income, expenses, investments and transfers in one clear timeline.",
  accounts: "Your bank accounts and separate cash wallet, together in one place.",
  investments: "Review your manually maintained investment portfolio and valuations.",
  lending: "Track borrowers, principal, repayments, interest and the lending pool.",
  recurring: "Keep one-time commitments and recurring payment reminders organised.",
  reports: "Understand cash flow, spending patterns and monthly trends.",
  budgets: "Set monthly spending limits and keep an eye on progress.",
  goals: "Set savings targets and review progress towards each goal.",
  calendar: "Explore money movements by day and month.",
  wealth: "See assets, liabilities and your estimated overall financial position.",
  datahealth: "Review data-quality checks and possible record inconsistencies.",
  settings: "Manage exports, backups and app preferences.",
};
function SectionWorkspace({ section, onNavigate }: { section: SectionId; onNavigate: (section: SectionId) => void }) {
  const selected = moreNav.find((item) => item.id === section);
  if (section === "more") return <section className="section-workspace">
    <div className="section-heading"><p className="eyebrow">YOUR FINANCIAL TOOLKIT</p><h1>More</h1><p className="welcome-copy">Planning, reports and specialist tools, all easy to reach.</p></div>
    <div className="more-menu-grid">{moreNav.map((item) => <button type="button" className="more-menu-card" key={item.id} onClick={() => onNavigate(item.id as SectionId)}><span className="more-menu-icon" aria-hidden="true">{item.icon}</span><span className="more-menu-copy"><strong>{item.label}</strong><small>{item.description}</small></span><span className="more-menu-arrow" aria-hidden="true">›</span></button>)}</div>
  </section>;
  if (section === "activity") return <TransactionsWorkspace mode="activity" />;
  if (section === "accounts") return <TransactionsWorkspace mode="accounts" />;
  if (section === "datahealth") return <AuditHistory onBack={() => onNavigate("more")} />;
  if (section === "lending") return <LendingWorkspace onBack={() => onNavigate("more")} />;
  return <section className="section-workspace">
    <div className="section-heading"><p className="eyebrow">MY MONEY · WORKSPACE</p><h1>{selected?.label ?? "Section"}</h1><p className="welcome-copy">{sectionDescriptions[section] ?? selected?.description}</p></div>
    <div className="panel workspace-panel"><div className="workspace-empty-icon" aria-hidden="true">{selected?.icon ?? "•"}</div><h2>{selected?.label ?? "Section"} workspace</h2><p>This section is now part of the navigation. Its full functionality will be implemented and tested as a separate milestone.</p><span className="panel-context">Navigation ready · Module not implemented</span></div>
    <button type="button" className="workspace-back-link" onClick={() => onNavigate("more")}>← Back to More</button>
  </section>;
}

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
  const [activeSection, setActiveSection] = useState<SectionId>(() => {
    const requested = new URLSearchParams(window.location.search).get("section");
    const allowed: SectionId[] = ["dashboard", "activity", "accounts", "more", "investments", "lending", "recurring", "reports", "budgets", "goals", "calendar", "wealth", "datahealth", "settings"];
    return requested && allowed.includes(requested as SectionId) ? requested as SectionId : "dashboard";
  });
  const [lastMoreSection, setLastMoreSection] = useState<SectionId | null>(null);
  const moreSectionActive = moreNav.some((item) => item.id === activeSection);
  function navigateTo(section: SectionId) {
    if (moreNav.some((item) => item.id === section)) setLastMoreSection(section);
    setActiveSection(section);
  }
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
        <nav className="side-nav" aria-label="Workspace navigation">
          {primaryNav.map((item) => <button type="button" key={item.id} className={"nav-link" + (activeSection === item.id || (item.id === "more" && moreSectionActive) ? " active" : "")} onClick={() => setActiveSection(item.id)} aria-current={activeSection === item.id ? "page" : undefined}><span className="nav-icon" aria-hidden="true">{item.icon}</span>{item.label}</button>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="demo-note"><span className="demo-dot" />Mock environment</div>
          <div className="profile-row"><span className="avatar" aria-hidden="true">M</span><span><strong>Demo workspace</strong><small>Preview account</small></span></div>
        </div>
      </aside>

      <section className="main-area" id="dashboard">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-symbol">m</span><strong>my money<span className="brand-light">.</span></strong></div>
          <div className="breadcrumb">Workspace <span>/</span> <strong>{activeSection === "dashboard" ? "Home" : activeSection === "more" ? "More" : moreNav.find((item) => item.id === activeSection)?.label ?? (activeSection === "activity" ? "Activity" : "Accounts")}</strong></div>
          <div className="top-actions">
            {!isOverall && <label className="date-chip">◷ &nbsp;<select aria-label="Select month" value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)}>{Object.keys(monthlyTotals).map((month) => <option key={month} value={month}>{month}</option>)}</select></label>}
            <span className="avatar top-avatar" aria-label="Demo workspace">M</span>
          </div>
        </header>

        <div className="content">
          {activeSection === "dashboard" ? <DashboardPrototype onNavigate={navigateTo} /> : <SectionWorkspace section={activeSection} onNavigate={navigateTo} />}
        </div>
      </section>
      <nav className="mobile-tabs" aria-label="Main navigation">
        <button type="button" className={activeSection === "dashboard" ? "active" : ""} onClick={() => setActiveSection("dashboard")} aria-current={activeSection === "dashboard" ? "page" : undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 10.5 12 3.5l8.5 7v10h-6v-6h-5v6h-6z" /></svg><b>Home</b></button>
        <button type="button" className={activeSection === "activity" ? "active" : ""} onClick={() => setActiveSection("activity")} aria-current={activeSection === "activity" ? "page" : undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V5m0 14h16M8 15l3-4 3 2 5-7" /></svg><b>Activity</b></button>
        <button type="button" className={activeSection === "accounts" ? "active" : ""} onClick={() => setActiveSection("accounts")} aria-current={activeSection === "accounts" ? "page" : undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2" /><path d="M3.5 9h17M7 15h4" /></svg><b>Accounts</b></button>
        <button type="button" className={activeSection === "more" ? "active" : ""} onClick={() => setActiveSection("more")} aria-current={activeSection === "more" ? "page" : undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></svg><b>More</b></button>
      </nav>
    </main>
  );
}
export default App;
