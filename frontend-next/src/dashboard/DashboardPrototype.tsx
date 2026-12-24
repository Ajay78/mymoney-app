import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "../design-system/components";
import { dateOnlyFromInstant } from "../domain/dates";
import { assertMinorUnits, minorUnitsToRupeeNumber } from "../domain/money";
import { getStorageError, getWorkspaceSnapshot, subscribeWorkspace } from "../transactions/store";
import { selectDashboardExpenseCategories, selectDashboardModel, selectDashboardSixMonthFlow, type DashboardPeriod } from "./selectors";
import "./DashboardPrototype.css";

const money = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
const moneyMinor = (value: number | null) => value === null ? "Not available" : money(minorUnitsToRupeeNumber(assertMinorUnits(value)));
const today = dateOnlyFromInstant(Date.now(), "Asia/Kolkata");
const todayLabel = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date()).toLocaleUpperCase("en-IN");
const periods: DashboardPeriod[] = ["This month", "Previous month", "Overall"];
type SectionKey = "assets" | "flow" | "attention" | "goals" | "activity";
const moduleShortcuts = [
  { id: "investments", label: "Investments", description: "Portfolio value and returns", icon: "₹" },
  { id: "lending", label: "Personal Lending", description: "Loans, repayments and Pool", icon: "↔" },
  { id: "recurring", label: "Payments & Recurring", description: "Upcoming commitments", icon: "↻" },
  { id: "reports", label: "Reports", description: "Cash flow and spending trends", icon: "▥" },
  { id: "budgets", label: "Budgets", description: "Monthly limits and alerts", icon: "◷" },
  { id: "goals", label: "Savings Goals", description: "Targets and progress", icon: "◎" },
  { id: "calendar", label: "Calendar", description: "Daily money timeline", icon: "▦" },
  { id: "wealth", label: "Wealth", description: "Assets and liabilities", icon: "◈" },
  { id: "datahealth", label: "Data Health", description: "Record consistency checks", icon: "✓" },
  { id: "settings", label: "Settings & Backups", description: "Preferences and backups", icon: "⚙" },
] as const;
type ModuleKey = typeof moduleShortcuts[number]["id"];
const defaultModuleVisibility = Object.fromEntries(moduleShortcuts.map((item) => [item.id, true])) as Record<ModuleKey, boolean>;
const sectionLabels: Record<SectionKey, string> = { assets: "Financial position", flow: "Monthly money flow", attention: "On your radar", goals: "Goals & progress", activity: "Recent activity" };
const dateLabel = (value: string) => new Date(`${value}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const signedActivityAmount = (value: number, tone: string) => {
  const amount = money(Math.abs(minorUnitsToRupeeNumber(assertMinorUnits(value))));
  return tone === "transfer" ? `↔ ${amount}` : value >= 0 ? `+${amount}` : `−${amount}`;
};

export default function DashboardPrototype({ onNavigate = (section) => { window.location.assign(section === "dashboard" ? "/" : `/?section=${section}`); }, theme = "light", onThemeChange = () => undefined }: { onNavigate?: (section: "dashboard" | "activity" | "accounts" | "more" | ModuleKey) => void; theme?: "light" | "dark"; onThemeChange?: (theme: "light" | "dark") => void } = {}) {
  const workspace = useSyncExternalStore(subscribeWorkspace, getWorkspaceSnapshot, getWorkspaceSnapshot);
  const storageError = getStorageError();
  const [period, setPeriod] = useState<DashboardPeriod>("This month");
  const [hideBalances, setHideBalances] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [showAllActivity, setShowAllActivity] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);
  const [selectedQuickType, setSelectedQuickType] = useState<string | null>(null);
  const [visibleSections, setVisibleSections] = useState<Record<SectionKey, boolean>>(() => { try { const saved = JSON.parse(localStorage.getItem("mymoney-dashboard-layout-v1") ?? "{}"); return { assets: true, flow: true, attention: true, goals: true, activity: true, ...(saved.sections ?? {}) }; } catch { return { assets: true, flow: true, attention: true, goals: true, activity: true }; } });
  const [visibleModules, setVisibleModules] = useState<Record<ModuleKey, boolean>>(() => { try { const saved = JSON.parse(localStorage.getItem("mymoney-dashboard-layout-v1") ?? "{}"); return { ...defaultModuleVisibility, ...(saved.modules ?? {}) }; } catch { return defaultModuleVisibility; } });
  useEffect(() => { try { localStorage.setItem("mymoney-dashboard-layout-v1", JSON.stringify({ sections: visibleSections, modules: visibleModules })); } catch { /* Preferences remain usable for this session if storage is unavailable. */ } }, [visibleSections, visibleModules]);
  useEffect(() => {
    if (!showCustomize) return;
    const dismissOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setShowCustomize(false); };
    window.addEventListener("keydown", dismissOnEscape);
    return () => window.removeEventListener("keydown", dismissOnEscape);
  }, [showCustomize]);
  const toggleSection = (key: SectionKey) => setVisibleSections((current) => ({ ...current, [key]: !current[key] }));
  const model = selectDashboardModel(workspace, period, today);
  const income = minorUnitsToRupeeNumber(model.totals.incomeMinor);
  const expenses = minorUnitsToRupeeNumber(model.totals.expensesMinor);
  const investments = minorUnitsToRupeeNumber(model.totals.investmentsMinor);
  const surplus = minorUnitsToRupeeNumber(model.totals.surplusMinor);
  const retainedRate = income > 0 ? (surplus / income) * 100 : 0;
  const mask = (value: string) => hideBalances ? "••••••" : value;
  const bank = minorUnitsToRupeeNumber(model.bankBalanceMinor);
  const cash = minorUnitsToRupeeNumber(model.cashBalanceMinor);
  const investmentAccounts = minorUnitsToRupeeNumber(model.investmentAccountBalanceMinor);
  const tracked = minorUnitsToRupeeNumber(model.trackedAccountTotalMinor);
  const positiveMix = [Math.max(0, bank), Math.max(0, investmentAccounts), Math.max(0, cash)];
  const mixTotal = positiveMix.reduce((sum, value) => sum + value, 0);
  const widths = positiveMix.map((value) => mixTotal > 0 ? value / mixTotal * 100 : 0);
  const denominator = Math.max(income, expenses + investments, 1);
  const flowWidths = [expenses / denominator * 100, investments / denominator * 100, Math.max(0, surplus) / denominator * 100];
  const activity = showAllActivity ? model.recentActivity : model.recentActivity.slice(0, 4);

  return (
    <div className="dashboard-prototype" data-theme={theme}>

      {showCustomize && <section className="dp-customise" id="dp-customise-panel" aria-label="Customise dashboard sections"><div className="dp-customise-heading"><div><strong>Make this space yours</strong><p>Choose which dashboard sections and module shortcuts appear here. Your choices are saved on this device.</p></div><button type="button" className="dp-customise-close" aria-label="Close customise panel" onClick={() => setShowCustomize(false)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button></div><div className="dp-appearance-row"><span><strong>Appearance</strong><small>Applies across every module in this workspace</small></span><Button size="sm" variant="secondary" onClick={() => onThemeChange(theme === "light" ? "dark" : "light")}>{theme === "dark" ? "Switch to light" : "Switch to dark"}</Button></div><div className="dp-customise-options">{(Object.keys(sectionLabels) as SectionKey[]).map((key) => <label key={key}><input type="checkbox" checked={visibleSections[key]} onChange={() => toggleSection(key)} />{sectionLabels[key]}</label>)}</div><div className="dp-customise-subheading">Dashboard sections</div><div className="dp-customise-options">{(Object.keys(sectionLabels) as SectionKey[]).map((key) => <label key={key}><input type="checkbox" checked={visibleSections[key]} onChange={() => toggleSection(key)} />{sectionLabels[key]}</label>)}</div><div className="dp-customise-subheading">All workspace modules</div><div className="dp-customise-options dp-customise-modules">{moduleShortcuts.map((item) => <label key={item.id}><input type="checkbox" checked={visibleModules[item.id]} onChange={() => setVisibleModules((current) => ({ ...current, [item.id]: !current[item.id] }))} />{item.label}</label>)}</div><Button size="sm" variant="ghost" onClick={() => { setVisibleSections({ assets: true, flow: true, attention: true, goals: true, activity: true }); setVisibleModules(defaultModuleVisibility); }}>Reset layout</Button></section>}

      <div className="dp-content" id="dp-home">
        <section className="dp-intro">
          <div><p className="dp-eyebrow">{todayLabel} <span>·</span> YOUR FINANCIAL SPACE</p><h1>See the whole picture.</h1><p>Know where you stand. Understand what changed. Decide what’s next.</p></div>
          <div className="dp-intro-actions">
            <Button onClick={() => { setSelectedQuickType(null); setQuickAddOpen(true); }}>＋ Add a record</Button>
            <button type="button" className="dp-privacy-toggle" onClick={() => setHideBalances((v) => !v)} aria-label={hideBalances ? "Show amounts" : "Hide amounts"} aria-pressed={hideBalances} title={hideBalances ? "Show amounts" : "Hide amounts"}>
              <svg viewBox="0 0 24 24" aria-hidden="true">{hideBalances ? <><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5.2 0 9 5.5 9 7s-1.1 2.8-2.7 4.1M6.2 6.2C3.8 7.7 3 10.5 3 12c0 .8 1 2.3 2.7 3.8"/></> : <><path d="M2.5 12s3.3-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.3 6.5-9.5 6.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.5"/></>}</svg>
              <span>{hideBalances ? "Show amounts" : "Hide amounts"}</span>
            </button>
            <Button variant="secondary" onClick={() => setShowCustomize((v) => !v)} aria-expanded={showCustomize} aria-controls="dp-customise-panel"><span aria-hidden="true">☷</span> Customize</Button>
          </div>
        </section>

        {storageError && <div className="dp-projection-warning" role="alert">Staging workspace is read-only because storage needs attention: {storageError}</div>}
        {model.projectionIssueCount > 0 && <div className="dp-projection-warning" role="status">{model.projectionIssueCount} source record issue(s) need review. The Dashboard has not guessed missing amounts, dates or account links.</div>}

        {visibleSections.assets && <><section className="dp-hero" aria-labelledby="dp-position-title">
          <div className="dp-hero-copy">
            <div className="dp-hero-kicker"><span className="dp-live-dot" /> FINANCIAL POSITION <span className="dp-hero-period">AS OF {model.asOfDate}</span></div>
            <span className="dp-hero-label">Tracked account balances</span>
            <h2 id="dp-position-title">{mask(money(tracked))}</h2>
            <p className="dp-hero-caption">Derived from this browser’s staging workspace and date-effective account projection. This is not a net-worth calculation.</p>
            <div className="dp-hero-foot"><span>↗ <b>{model.accounts.length} tracked account{model.accounts.length === 1 ? "" : "s"}</b></span><span>Portfolio values & liabilities not connected</span></div>
          </div>
          <div className="dp-asset-visual" aria-label="Tracked account balance mix">
            <div className="dp-asset-ring" style={{ background: `conic-gradient(#86a85a 0 ${widths[0]}%, #7298a8 ${widths[0]}% ${widths[0] + widths[1]}%, #d3ad72 ${widths[0] + widths[1]}% 100%)` }}><div><span>ACCOUNTS</span><strong>{mask(money(tracked))}</strong><small>staging projection</small></div></div>
            <div className="dp-ring-legend"><span><i className="bank" />Bank</span><span><i className="invest" />Investment accounts</span><span><i className="cash" />Cash</span></div>
          </div>
        </section>

        <section className="dp-asset-strip" aria-label="Account balance breakdown">
          {[{ label: "Bank accounts", value: model.bankBalanceMinor, tone: "bank" }, { label: "Investment accounts", value: model.investmentAccountBalanceMinor, tone: "invest" }, { label: "Cash Wallet", value: model.cashBalanceMinor, tone: "cash" }].map((item) => <div className="dp-asset-item" key={item.label}><span className={"dp-asset-dot " + item.tone} /><span className="dp-asset-name">{item.label}</span><strong>{mask(moneyMinor(item.value))}</strong></div>)}
          {model.poolBalanceMinor !== null && <div className="dp-asset-item"><span className="dp-asset-dot lend" /><span className="dp-asset-name">Lending Pool (separate)</span><strong>{mask(moneyMinor(model.poolBalanceMinor))}</strong></div>}
          <p>Account balances only · investment holdings and liabilities are not included · Lending Pool is shown separately and not added to account totals.</p>
        </section></>}

        <div className="dp-main-grid">
          {visibleSections.flow && <section className="dp-flow" aria-labelledby="dp-flow-title">
            <div className="dp-section-top"><div><p className="dp-eyebrow">MONEY IN MOTION</p><h2 id="dp-flow-title">{period === "Overall" ? "Your money, decoded." : "Your month, decoded."}</h2><p>Actual recorded movements through {model.asOfDate}.</p></div><label className="dp-select-label"><span className="dp-sr-only">Period</span><select value={period} onChange={(e) => setPeriod(e.target.value as DashboardPeriod)} aria-label="Period">{periods.map((p) => <option key={p}>{p}</option>)}</select></label></div>
            <div className="dp-flow-total"><div><span>Income received</span><strong>{mask(money(income))}</strong></div><div className="dp-surplus-pill"><span>{surplus >= 0 ? "Left after outflow" : "Over income"}</span><strong>{mask(money(surplus))}</strong></div></div>
            <div className="dp-flow-track" role="img" aria-label="Recorded income allocation between expenses, investment contributions and remaining surplus"><span className="expense" style={{ width: flowWidths[0] + "%" }} /><span className="investment" style={{ width: flowWidths[1] + "%" }} /><span className="surplus" style={{ width: flowWidths[2] + "%" }} /></div>
            <div className="dp-flow-breakdown">
              <div><i className="expense" /><span>Spent</span><strong>{mask(money(expenses))}</strong><small>{income > 0 ? (expenses / income * 100).toFixed(0) : "0"}%</small></div>
              <div><i className="investment" /><span>Invested</span><strong>{mask(money(investments))}</strong><small>{income > 0 ? (investments / income * 100).toFixed(0) : "0"}%</small></div>
              <div><i className="surplus" /><span>Surplus</span><strong>{mask(money(surplus))}</strong><small>{income > 0 ? (surplus / income * 100).toFixed(0) : "0"}%</small></div>
            </div>
            <p className="dp-flow-note">Surplus = recorded income − expenses − investment contributions. Transfers are excluded; investments are not counted as expenses.</p>
            <div className="dp-insight" aria-label="Calculated money insight"><span>WORKSPACE INSIGHT</span><strong>{retainedRate.toFixed(1)}% stayed available</strong><p>After recorded spending and investment contributions, {mask(money(surplus))} remains from {mask(money(income))} of income.</p><small>Calculation: surplus ÷ income. Descriptive calculation, not financial advice.</small></div>
            {!model.hasActivity && <p className="dp-empty-state">No dated transactions have been recorded for this workspace yet.</p>}
          </section>}

          {visibleSections.attention && <section className="dp-attention" aria-labelledby="dp-attention-title">
            <div className="dp-attention-heading"><div><p className="dp-eyebrow">ON YOUR RADAR</p><h2 id="dp-attention-title">Worth a look.</h2></div><span className="dp-attention-count">—</span></div>
            <article className="dp-empty-state"><strong>Commitments & alerts aren’t connected yet</strong><p>Upcoming payments and reminders will appear here when the Payments & Recurring module is integrated. No sample alerts are shown.</p></article>
            <button className="dp-text-link" type="button" onClick={() => onNavigate("activity")}>Review your money activity <span>↗</span></button>
          </section>}
        </div>

        {visibleSections.flow && <section className="dp-history" aria-labelledby="dp-history-title">
          <div className="dp-section-top"><div><p className="dp-eyebrow">THE BIGGER PICTURE</p><h2 id="dp-history-title">Six months at a glance.</h2><p>Recorded income and expenses by calendar month. The current month is partial through {model.asOfDate}.</p></div><span className="dp-muted-tag">LAST 6 MONTHS</span></div>
          {(() => {
            const months = selectDashboardSixMonthFlow(workspace, today);
            const maxValue = Math.max(1, ...months.flatMap((item) => [item.incomeMinor, item.expensesMinor]));
            return <div className="dp-history-grid" aria-label="Six-month income and expense trend">
              {months.map((item) => {
                const label = new Intl.DateTimeFormat("en-IN", { month: "short", year: "2-digit", timeZone: "UTC" }).format(new Date(item.month + "-01T00:00:00Z"));
                const incomeHeight = item.incomeMinor / maxValue * 100;
                const expenseHeight = item.expensesMinor / maxValue * 100;
                return <div className="dp-history-month" key={item.month}>
                  <div className="dp-history-bars" role="img" aria-label={label + ": income " + moneyMinor(item.incomeMinor) + ", expenses " + moneyMinor(item.expensesMinor)}>
                    <span className="income" style={{ height: Math.max(item.incomeMinor > 0 ? 3 : 0, incomeHeight) + "%" }} />
                    <span className="expense" style={{ height: Math.max(item.expensesMinor > 0 ? 3 : 0, expenseHeight) + "%" }} />
                  </div>
                  <strong>{label}</strong>{item.isPartial && <small>To date</small>}
                </div>;
              })}
            </div>;
          })()}
          <div className="dp-history-legend"><span><i className="income" />Income</span><span><i className="expense" />Expenses</span></div>
          <p className="dp-flow-note">Only valid, dated Income and Expense transactions are included. Transfers and investment contributions are excluded; empty months remain visible as zero.</p>
        </section>}

        {visibleSections.flow && <section className="dp-categories" aria-labelledby="dp-categories-title">
          <div className="dp-section-top"><div><p className="dp-eyebrow">SPENDING BREAKDOWN</p><h2 id="dp-categories-title">Where it goes.</h2><p>Expense categories for {period.toLowerCase()}, using recorded transactions.</p></div></div>
          {(() => {
            const categories = selectDashboardExpenseCategories(workspace, period, today);
            const categoryTotal = categories.reduce((sum, item) => sum + item.amountMinor, 0);
            const expectedTotal = model.totals.expensesMinor;
            return <>
              {categories.length ? <div className="dp-category-list">
                {categories.map((item) => {
                  const share = categoryTotal > 0 ? item.amountMinor / categoryTotal * 100 : 0;
                  return <div className="dp-category-row" key={item.category}>
                    <div className="dp-category-heading"><strong>{item.category}</strong><b>{mask(moneyMinor(item.amountMinor))}</b></div>
                    <div className="dp-category-track" role="img" aria-label={item.category + ": " + share.toFixed(1) + "% of recorded expenses"}><span style={{ width: share + "%" }} /></div>
                    <small>{share.toFixed(1)}%</small>
                  </div>;
                })}
              </div> : <p className="dp-empty-state">No recorded expenses in this period yet.</p>}
              <div className="dp-category-total"><span>Total recorded expenses</span><strong>{mask(moneyMinor(categoryTotal))}</strong></div>
              <p className="dp-flow-note">{categoryTotal === expectedTotal ? "Category totals reconcile with the Dashboard expense total." : "Category data does not fully reconcile with the current Dashboard projection; review source records before relying on this breakdown."} Blank category names are shown as Uncategorised.</p>
            </>;
          })()}
        </section>}

        {visibleSections.goals && <section className="dp-goals" aria-labelledby="dp-goals-title">
          <div className="dp-section-top"><div><p className="dp-eyebrow">INTENTIONAL MONEY</p><h2 id="dp-goals-title">Progress with a purpose.</h2></div><span className="dp-muted-tag">NOT CONNECTED</span></div>
          <div className="dp-empty-state"><strong>Savings goals aren’t connected yet</strong><p>Goal targets and progress will appear here when the Budgets & Savings Goals module provides a canonical workspace source. No illustrative progress is mixed into your figures.</p></div>
        </section>}

        {visibleSections.activity && <section className="dp-activity" id="dp-activity" aria-labelledby="dp-activity-title">
          <div className="dp-section-top"><div><p className="dp-eyebrow">THE PAPER TRAIL</p><h2 id="dp-activity-title">Recently moved.</h2><p>Transactions and principal movements, in date order.</p></div><div className="dp-activity-actions"><Button variant="ghost" size="sm" onClick={() => setShowAllActivity((v) => !v)}>{showAllActivity ? "Show less" : "Show more"} ↗</Button><button className="dp-text-link" type="button" onClick={() => onNavigate("activity")}>All activity</button></div></div>
          <div className="dp-activity-list">{activity.length ? activity.map((item, index) => <article className="dp-activity-row" key={item.id}><span className={"dp-activity-index " + item.tone}>{String(index + 1).padStart(2, "0")}</span><div className="dp-activity-description"><strong>{item.title}</strong><small>{item.detail}</small></div><time dateTime={item.date}>{dateLabel(item.date)}</time><b className={item.tone}>{mask(signedActivityAmount(item.amountMinor, item.tone))}</b></article>) : <p className="dp-empty-state">No recent activity recorded yet.</p>}</div>
        </section>}

        {moduleShortcuts.some((item) => visibleModules[item.id]) && <section className="dp-module-launcher" aria-labelledby="dp-module-launcher-title"><div className="dp-section-top"><div><p className="dp-eyebrow">YOUR FINANCIAL TOOLKIT</p><h2 id="dp-module-launcher-title">Your modules.</h2><p>Jump straight into any workspace.</p></div><button className="dp-text-link" type="button" onClick={() => onNavigate("more")}>All modules ↗</button></div><div className="dp-module-grid">{moduleShortcuts.filter((item) => visibleModules[item.id]).map((item) => <button type="button" className="dp-module-card" key={item.id} onClick={() => onNavigate(item.id)}><span>{item.icon}</span><strong>{item.label}</strong><small>{item.description}</small><i aria-hidden="true">↗</i></button>)}</div></section>}

        <footer className="dp-footer"><span>MY MONEY <i>·</i> READ-ONLY DASHBOARD</span><span>Staging workspace · Values derived from source records</span></footer>
      </div>

      {quickAddOpen && <div className="dp-sheet-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setQuickAddOpen(false); }}><section className="dp-sheet" role="dialog" aria-modal="true" aria-labelledby="dp-sheet-title"><div className="dp-sheet-handle" /><div className="dp-section-top"><div><p className="dp-eyebrow">QUICK CAPTURE</p><h2 id="dp-sheet-title">What are we recording?</h2></div><Button variant="ghost" size="sm" onClick={() => { setQuickAddOpen(false); setSelectedQuickType(null); }}>Close</Button></div><div className="dp-quick-grid">{["Expense", "Income", "Investment", "Transfer", "Lending repayment"].map((item, index) => <button type="button" key={item} aria-pressed={selectedQuickType === item} onClick={() => setSelectedQuickType(item)}><span>{["−", "+", "↗", "⇄", "↩"][index]}</span>{item}</button>)}</div>{selectedQuickType ? <div className="dp-quick-preview"><strong>{selectedQuickType} selected</strong><p>Continue in the existing Activity workflow. The Dashboard does not create a parallel save path.</p><button className="dp-continue-link" type="button" onClick={() => onNavigate("activity")}>Continue to Activity <span>↗</span></button></div> : <p className="dp-flow-note">Choose an action to continue to the existing Activity workflow. Nothing is saved from this sheet.</p>}</section></div>}

    </div>
  );
}
