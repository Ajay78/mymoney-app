import { useMemo, useState } from "react";
import "./TransactionsAccountsPrototype.css";

type Kind = "Income" | "Expense" | "Investment" | "Transfer" | "Lending";
type AccountType = "Savings" | "Current" | "Cash" | "Investment";
type Account = { id: string; name: string; institution: string; type: AccountType; purpose: string; opening: number; balance: number; openingDate: string };
type Event = { id: string; date: string; kind: Kind; title: string; category: string; accountId: string; amount: number; direction: "in" | "out" | "neutral"; notes: string; destinationId?: string };
const accounts: Account[] = [
  { id: "hdfc", name: "Salary & Bills", institution: "HDFC", type: "Savings", purpose: "Salary account", opening: 155400, balance: 160000, openingDate: "2026-01-01" },
  { id: "au", name: "Emergency Fund", institution: "AU", type: "Savings", purpose: "Emergency savings", opening: 64500, balance: 74500, openingDate: "2026-01-01" },
  { id: "cash", name: "Cash Wallet", institution: "Cash", type: "Cash", purpose: "Physical cash", opening: 8500, balance: 8650, openingDate: "2026-01-01" },
];
const events: Event[] = [
  { id: "e1", date: "2026-12-24", kind: "Income", title: "Monthly salary", category: "Salary", accountId: "hdfc", amount: 50000, direction: "in", notes: "December salary credit." },
  { id: "e2", date: "2026-12-23", kind: "Expense", title: "Household groceries", category: "Groceries", accountId: "hdfc", amount: 15500, direction: "out", notes: "Monthly household shopping." },
  { id: "e3", date: "2026-12-21", kind: "Investment", title: "Mutual fund SIP", category: "Mutual Funds / SIP", accountId: "hdfc", amount: 12000, direction: "out", notes: "Monthly investment contribution." },
  { id: "e4", date: "2026-12-20", kind: "Transfer", title: "Emergency fund top-up", category: "Transfer", accountId: "hdfc", destinationId: "au", amount: 10000, direction: "neutral", notes: "Internal movement between accounts." },
  { id: "e5", date: "2026-12-18", kind: "Lending", title: "Lent to Ravi", category: "Personal Lending", accountId: "hdfc", amount: 10000, direction: "out", notes: "Principal movement; not an expense or income." },
  { id: "e6", date: "2026-12-16", kind: "Lending", title: "Principal received from Ravi", category: "Personal Lending", accountId: "hdfc", amount: 2000, direction: "in", notes: "Principal repayment; interest is recorded separately." },
  { id: "e7", date: "2026-12-16", kind: "Income", title: "Interest from Ravi", category: "Interest Received", accountId: "hdfc", amount: 100, direction: "in", notes: "Linked interest income, represented once." },
  { id: "e8", date: "2026-12-14", kind: "Expense", title: "Coffee & snacks", category: "Food & Dining", accountId: "cash", amount: 350, direction: "out", notes: "Paid from Cash Wallet." },
  { id: "e9", date: "2026-12-10", kind: "Expense", title: "Electricity bill", category: "Utilities & Bills", accountId: "hdfc", amount: 2400, direction: "out", notes: "Monthly utility bill." },
  { id: "e10", date: "2026-12-05", kind: "Income", title: "Cashback", category: "Cashback / Rewards", accountId: "hdfc", amount: 250, direction: "in", notes: "Card reward." },
];
const kindOptions: Array<Kind | "All"> = ["All", "Expense", "Income", "Investment", "Transfer", "Lending"];
const categories = ["All", "Salary", "Groceries", "Mutual Funds / SIP", "Personal Lending", "Interest Received", "Food & Dining", "Utilities & Bills", "Cashback / Rewards"];
const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
const dateLabel = (value: string) => new Date(`${value}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const accountName = (id: string) => accounts.find((account) => account.id === id)?.name ?? "Account unavailable";
const accountTypeLabel = (type: AccountType) => type === "Cash" ? "Cash Wallet" : type === "Investment" ? "Investment account" : `${type} account`;
const kindIcon: Record<Kind, string> = { Income: "↙", Expense: "↗", Investment: "◈", Transfer: "⇄", Lending: "↔" };
const kindTone: Record<Kind, string> = { Income: "income", Expense: "expense", Investment: "investment", Transfer: "transfer", Lending: "lending" };
const signed = (event: Event) => event.direction === "neutral" ? money(event.amount) : `${event.direction === "in" ? "+" : "−"}${money(event.amount)}`;

export default function TransactionsAccountsPrototype() {
  const [page, setPage] = useState<"activity" | "accounts">("activity");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<Kind | "All">("All");
  const [accountFilter, setAccountFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [period, setPeriod] = useState("This month");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickKind, setQuickKind] = useState<Kind>("Expense");
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [cashAction, setCashAction] = useState<"adjust" | "reconcile" | null>(null);
  const [accountTypeFilter, setAccountTypeFilter] = useState<"All" | "Bank" | "Cash" | "Investment">("All");
  const [showMore, setShowMore] = useState(false);

  const filteredEvents = useMemo(() => events.filter((event) => {
    const matchesQuery = [event.title, event.category, event.notes, event.kind, accountName(event.accountId), event.destinationId ? accountName(event.destinationId) : ""].join(" ").toLowerCase().includes(query.trim().toLowerCase());
    const matchesKind = kind === "All" || event.kind === kind;
    const matchesAccount = accountFilter === "All" || event.accountId === accountFilter || event.destinationId === accountFilter;
    const matchesCategory = categoryFilter === "All" || event.category === categoryFilter;
    const matchesAmount = (minAmount === "" || event.amount >= Number(minAmount)) && (maxAmount === "" || event.amount <= Number(maxAmount));
    const matchesPeriod = period === "All time" || (period === "Previous month" ? event.date.startsWith("2026-11") : event.date.startsWith("2026-12"));
    const matchesDate = (!dateFrom || event.date >= dateFrom) && (!dateTo || event.date <= dateTo);
    return matchesQuery && matchesKind && matchesAccount && matchesCategory && matchesAmount && matchesPeriod && matchesDate;
  }).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)), [query, kind, accountFilter, categoryFilter, minAmount, maxAmount, period, dateFrom, dateTo]);
  const income = filteredEvents.filter((event) => event.kind === "Income").reduce((sum, event) => sum + event.amount, 0);
  const expenses = filteredEvents.filter((event) => event.kind === "Expense").reduce((sum, event) => sum + event.amount, 0);
  const invested = filteredEvents.filter((event) => event.kind === "Investment").reduce((sum, event) => sum + event.amount, 0);
  const visibleEvents = showMore ? filteredEvents : filteredEvents.slice(0, 6);
  const totalAccounts = accounts.reduce((sum, account) => sum + account.balance, 0);
  const displayedAccounts = accounts.filter((account) => accountTypeFilter === "All"
    || (accountTypeFilter === "Bank" && (account.type === "Savings" || account.type === "Current"))
    || account.type === accountTypeFilter);
  const activeFilterCount = Number(accountFilter !== "All") + Number(categoryFilter !== "All") + Number(minAmount !== "") + Number(maxAmount !== "") + Number(Boolean(dateFrom || dateTo));

  const clearFilters = () => { setKind("All"); setAccountFilter("All"); setCategoryFilter("All"); setMinAmount(""); setMaxAmount(""); setDateFrom(""); setDateTo(""); setQuery(""); setPeriod("This month"); };

  return (
    <main className="ta-prototype" data-theme={theme}>
      <header className="ta-header">
        <a className="ta-brand" href="#ta-top" aria-label="My Money"><span className="ta-brand-mark">m</span><span>my money<span>.</span></span></a>
        <div className="ta-header-center"><span className="ta-preview-dot" /> MODULE CONCEPT <span className="ta-header-divider">/</span> TRANSACTIONS & ACCOUNTS</div>
        <div className="ta-header-actions"><button className="ta-icon-button" type="button" onClick={() => setTheme((value) => value === "light" ? "dark" : "light")} aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"} aria-pressed={theme === "dark"}>{theme === "light" ? "☾" : "☀"}</button><span className="ta-preview-pill">SYNTHETIC DATA</span></div>
      </header>

      <div className="ta-shell" id="ta-top">
        <div className="ta-page-tabs" role="tablist" aria-label="Transactions and accounts">
          <button role="tab" aria-selected={page === "activity"} className={page === "activity" ? "active" : ""} onClick={() => setPage("activity")}>Activity <span>01</span></button>
          <button role="tab" aria-selected={page === "accounts"} className={page === "accounts" ? "active" : ""} onClick={() => setPage("accounts")}>Accounts <span>02</span></button>
        </div>

        {page === "activity" ? <>
          <section className="ta-page-heading">
            <div><p className="ta-eyebrow">YOUR MONEY, IN MOTION</p><h1>Activity<span>.</span></h1><p>Every movement, in one clear timeline.</p></div>
            <div className="ta-heading-actions"><label className="ta-period"><span className="ta-sr-only">Activity period</span><select value={period} onChange={(event) => setPeriod(event.target.value)}><option>This month</option><option>Previous month</option><option>All time</option></select></label><button className="ta-primary" onClick={() => setQuickAddOpen(true)}>＋ Add transaction</button></div>
          </section>

          <section className="ta-summary-row" aria-label="Activity summary">
            <article className="ta-summary-card"><span>INCOME</span><strong className="positive">{money(income)}</strong><small>Recorded inflows</small></article>
            <article className="ta-summary-card"><span>EXPENSES</span><strong>{money(expenses)}</strong><small>Recorded outflows</small></article>
            <article className="ta-summary-card"><span>INVESTED</span><strong>{money(invested)}</strong><small>Investment contributions</small></article>
          </section>

          <section className="ta-activity-panel">
            <div className="ta-search-row"><label className="ta-search"><span>⌕</span><input aria-label="Search activity" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search transactions, notes or accounts" />{query && <button type="button" aria-label="Clear search" onClick={() => setQuery("")}>×</button>}</label><button className={"ta-filter-button " + (filterOpen ? "active" : "")} aria-expanded={filterOpen} onClick={() => setFilterOpen(true)}>☷ Filters {activeFilterCount > 0 && <b>{activeFilterCount}</b>}</button></div>
            <div className="ta-filter-chips" role="group" aria-label="Transaction type filter">{kindOptions.map((option) => <button type="button" key={option} className={kind === option ? "selected" : ""} aria-pressed={kind === option} onClick={() => setKind(option)}>{option === "All" ? "All activity" : option}</button>)}</div>
            <div className="ta-list-heading"><div><strong>{filteredEvents.length} items</strong><span>{period === "This month" ? "December 2026" : period}</span></div><button type="button" className="ta-text-button" onClick={clearFilters}>Clear filters</button></div>
            <div className="ta-event-list">
              {visibleEvents.length ? visibleEvents.map((event) => <button type="button" className="ta-event-row" key={event.id} onClick={() => setSelectedEvent(event)}>
                <span className={"ta-event-icon " + kindTone[event.kind]}>{kindIcon[event.kind]}</span>
                <span className="ta-event-main"><strong>{event.title}</strong><small>{event.category} <i>·</i> {accountName(event.accountId)}{event.destinationId ? ` → ${accountName(event.destinationId)}` : ""}</small></span>
                <span className="ta-event-date">{dateLabel(event.date)}</span>
                <strong className={"ta-event-amount " + (event.direction === "in" ? "positive" : event.direction === "out" ? "negative" : "neutral")}>{signed(event)}</strong>
                <span className="ta-row-chevron">›</span>
              </button>) : <div className="ta-empty"><span>⌕</span><strong>No activity found</strong><p>Try changing your search or clearing a filter.</p><button onClick={clearFilters}>Clear all filters</button></div>}
            </div>
            {filteredEvents.length > 6 && <button className="ta-show-more" aria-expanded={showMore} onClick={() => setShowMore((value) => !value)}>{showMore ? "Show less" : "Show all activity"} <span>↓</span></button>}
          </section>
          <p className="ta-footnote">Transfers are internal movements. Lending principal is not income or expense; linked interest is shown separately. This concept uses synthetic records only.</p>
        </> : <>
          <section className="ta-page-heading">
            <div><p className="ta-eyebrow">YOUR FINANCIAL FOUNDATION</p><h1>Accounts<span>.</span></h1><p>Every balance, with its own place and purpose.</p></div>
            <div className="ta-heading-actions"><button className="ta-primary" onClick={() => { setEditingAccount(null); setShowAccountForm(true); }}>＋ Add account</button></div>
          </section>
          <section className="ta-account-overview">
            <div><span>TRACKED ACCOUNT BALANCES</span><strong>{money(totalAccounts)}</strong><small>As of 24 December 2026 · Not a net-worth total</small></div>
            <div className="ta-account-overview-side"><span>3 ACCOUNTS</span><p>Bank & savings <b>{money(234500)}</b></p><p>Cash Wallet <b>{money(8650)}</b></p></div>
          </section>
          <div className="ta-account-toolbar"><div className="ta-filter-chips" role="group" aria-label="Account type filter">{(["All", "Bank", "Cash", "Investment"] as const).map((option) => <button type="button" key={option} className={accountTypeFilter === option ? "selected" : ""} aria-pressed={accountTypeFilter === option} onClick={() => setAccountTypeFilter(option)}>{option === "All" ? "All accounts" : option}</button>)}</div><label className="ta-account-search"><span>⌕</span><input aria-label="Search accounts" placeholder="Find an account" onChange={(event) => setQuery(event.target.value)} /></label></div>
          <section className="ta-account-grid" aria-label="Accounts list">
            {displayedAccounts.filter((account) => [account.name, account.institution, account.purpose].join(" ").toLowerCase().includes(query.toLowerCase())).map((account) => <button type="button" className={"ta-account-card " + (account.type === "Cash" ? "cash-card" : "")} key={account.id} onClick={() => setSelectedAccount(account)}>
              <div className="ta-account-card-top"><span className={"ta-bank-mark " + account.institution.toLowerCase().replaceAll(" ", "-")}>{account.institution === "Cash" ? "₹" : account.institution.slice(0, 1)}</span><span className="ta-account-type">{accountTypeLabel(account.type)}</span><span className="ta-row-chevron">↗</span></div>
              <div className="ta-account-card-name"><strong>{account.name}</strong><small>{account.purpose}</small></div>
              <div className="ta-account-card-bottom"><strong>{money(account.balance)}</strong><span>Current balance</span></div>
            </button>)}
          </section>
          <p className="ta-footnote">Cash Wallet is a separate physical-cash account. Investment holdings and liabilities are not included in this tracked-account total.</p>
        </>}
      </div>

      {filterOpen && <div className="ta-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setFilterOpen(false); }}><section className="ta-sheet" role="dialog" aria-modal="true" aria-labelledby="ta-filter-title"><div className="ta-sheet-top"><div><p className="ta-eyebrow">NARROW IT DOWN</p><h2 id="ta-filter-title">Filters</h2></div><button className="ta-close" onClick={() => setFilterOpen(false)} aria-label="Close filters">×</button></div><div className="ta-form-grid"><label>Account<select value={accountFilter} onChange={(event) => setAccountFilter(event.target.value)}><option>All</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</select></label><label>Category<select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label><label>Minimum amount (₹)<input type="number" min="0" value={minAmount} onChange={(event) => setMinAmount(event.target.value)} placeholder="Any" /></label><label>Maximum amount (₹)<input type="number" min="0" value={maxAmount} onChange={(event) => setMaxAmount(event.target.value)} placeholder="Any" /></label><label>From date<input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} /></label><label>To date<input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} /></label></div><div className="ta-sheet-actions"><button className="ta-secondary" onClick={clearFilters}>Reset</button><button className="ta-primary" onClick={() => setFilterOpen(false)}>Show {filteredEvents.length} results</button></div></section></div>}

      {selectedEvent && <div className="ta-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedEvent(null); }}><section className="ta-sheet" role="dialog" aria-modal="true" aria-labelledby="ta-detail-title"><div className="ta-sheet-top"><div><p className="ta-eyebrow">TRANSACTION DETAILS</p><h2 id="ta-detail-title">{selectedEvent.title}</h2></div><button className="ta-close" onClick={() => setSelectedEvent(null)} aria-label="Close details">×</button></div><div className="ta-detail-amount"><span>{selectedEvent.kind} · {dateLabel(selectedEvent.date)}</span><strong className={selectedEvent.direction === "in" ? "positive" : selectedEvent.direction === "out" ? "negative" : ""}>{signed(selectedEvent)}</strong></div><div className="ta-detail-grid"><div><span>Category</span><strong>{selectedEvent.category}</strong></div><div><span>Account</span><strong>{accountName(selectedEvent.accountId)}</strong></div>{selectedEvent.destinationId && <div><span>Destination</span><strong>{accountName(selectedEvent.destinationId)}</strong></div>}<div><span>Record type</span><strong>{selectedEvent.kind === "Lending" ? "Linked Lending event" : selectedEvent.id === "e7" ? "Linked interest income" : selectedEvent.kind}</strong></div></div><p className="ta-detail-note">{selectedEvent.notes}</p><div className="ta-linked-note">This is a concept detail view. Linked/system-managed records will expose their source and safe available actions in the implementation.</div><button className="ta-secondary ta-full" onClick={() => setSelectedEvent(null)}>Close details</button></section></div>}

      {selectedAccount && <div className="ta-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedAccount(null); }}><section className="ta-sheet ta-account-sheet" role="dialog" aria-modal="true" aria-labelledby="ta-account-title"><div className="ta-sheet-top"><div><p className="ta-eyebrow">ACCOUNT DETAILS · {accountTypeLabel(selectedAccount.type).toUpperCase()}</p><h2 id="ta-account-title">{selectedAccount.name}</h2></div><button className="ta-close" onClick={() => setSelectedAccount(null)} aria-label="Close account details">×</button></div><div className="ta-detail-amount"><span>Current projected balance</span><strong>{money(selectedAccount.balance)}</strong></div><div className="ta-detail-grid"><div><span>Institution</span><strong>{selectedAccount.institution}</strong></div><div><span>Purpose</span><strong>{selectedAccount.purpose}</strong></div><div><span>Opening balance</span><strong>{money(selectedAccount.opening)}</strong></div><div><span>Opening date</span><strong>{dateLabel(selectedAccount.openingDate)}</strong></div></div><div className="ta-breakdown"><h3>Balance breakdown <span>ILLUSTRATIVE</span></h3><div><span>Opening balance</span><b>{money(selectedAccount.opening)}</b></div>{selectedAccount.id === "hdfc" ? <><div><span>Income received</span><b className="positive">+{money(50100)}</b></div><div><span>Principal repaid</span><b className="positive">+{money(2000)}</b></div><div><span>Expenses & investments</span><b className="negative">−{money(27500)}</b></div><div><span>Principal lent</span><b className="negative">−{money(10000)}</b></div><div><span>Transfer to AU Emergency</span><b className="negative">−{money(10000)}</b></div></> : selectedAccount.id === "au" ? <div><span>Transfer from HDFC Salary</span><b className="positive">+{money(10000)}</b></div> : <><div><span>Cash spending</span><b className="negative">−{money(350)}</b></div><div><span>Physical-cash adjustment</span><b className="positive">+{money(500)}</b></div></>}</div><div className="ta-breakdown ta-history"><h3>Recent activity <span>LINKED EVENTS</span></h3>{events.filter((event) => event.accountId === selectedAccount.id || event.destinationId === selectedAccount.id).slice(0, 4).map((event) => <div key={event.id}><span>{event.title} · {dateLabel(event.date)}</span><b className={event.direction === "in" ? "positive" : event.direction === "out" ? "negative" : ""}>{signed(event)}</b></div>)}</div><div className="ta-breakdown ta-history"><h3>Reconciliation history <span>SNAPSHOT ONLY</span></h3><div><span>30 Nov 2026 · Last statement check</span><b>Difference +₹200</b></div><p>Reconciliation records a comparison; it never creates a transaction or changes the ledger balance.</p></div><div className="ta-account-sheet-actions"><button className="ta-secondary" onClick={() => { setEditingAccount(selectedAccount); setSelectedAccount(null); setShowAccountForm(true); }}>Edit details</button>{selectedAccount.type === "Cash" && <button className="ta-secondary" onClick={() => setCashAction("adjust")}>Adjust physical cash</button>}<button className="ta-secondary" onClick={() => setCashAction("reconcile")}>Reconcile</button><button className="ta-primary" onClick={() => { setAccountFilter(selectedAccount.id); setPage("activity"); setSelectedAccount(null); }}>View activity</button></div><div className="ta-linked-note">Account deletion stays blocked while transactions, Lending, Pool, Cash adjustments or reconciliation records still reference this account. The implementation will show the exact blocking records.</div></section></div>}

      {quickAddOpen && <div className="ta-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setQuickAddOpen(false); }}><section className="ta-sheet" role="dialog" aria-modal="true" aria-labelledby="ta-add-title"><div className="ta-sheet-top"><div><p className="ta-eyebrow">QUICK CAPTURE</p><h2 id="ta-add-title">What are you recording?</h2></div><button className="ta-close" onClick={() => setQuickAddOpen(false)} aria-label="Close quick capture">×</button></div><div className="ta-kind-grid">{(["Expense", "Income", "Investment", "Transfer", "Lending"] as Kind[]).map((option) => <button key={option} className={quickKind === option ? "selected" : ""} aria-pressed={quickKind === option} onClick={() => setQuickKind(option)}><span>{kindIcon[option]}</span>{option}</button>)}</div><div className="ta-linked-note">Quick Capture will open the existing validated Activity form. No record is saved in this concept prototype.</div><a className="ta-primary ta-full ta-link-button" href="/?section=activity">Continue to Activity <span>↗</span></a></section></div>}

      {showAccountForm && <div className="ta-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowAccountForm(false); }}><section className="ta-sheet" role="dialog" aria-modal="true" aria-labelledby="ta-account-add-title"><div className="ta-sheet-top"><div><p className="ta-eyebrow">NEW ACCOUNT</p><h2 id="ta-account-add-title">{editingAccount ? "Edit account details." : "Give this account a place."}</h2></div><button className="ta-close" onClick={() => setShowAccountForm(false)} aria-label="Close account form">×</button></div><div className="ta-form-grid"><label>Account name<input defaultValue={editingAccount?.name ?? ""} placeholder="e.g. Travel savings" /></label><label>Institution<select defaultValue={editingAccount?.institution ?? "HDFC"}><option>HDFC</option><option>AU</option><option>Axis</option><option>Other</option><option>Cash</option></select></label><label>Account type<select defaultValue={editingAccount?.type ?? "Savings"}><option>Savings</option><option>Current</option><option>Cash</option><option>Investment</option></select></label><label>Opening balance (₹)<input type="number" defaultValue={editingAccount?.opening ?? ""} placeholder="0.00" /></label><label>Opening date<input type="date" defaultValue={editingAccount?.openingDate ?? "2026-12-24"} /></label><label>Purpose<input defaultValue={editingAccount?.purpose ?? ""} placeholder="What is this account for?" /></label></div><div className="ta-linked-note">The implementation will validate account identity and opening-date rules. This prototype does not save.</div><button className="ta-primary ta-full" onClick={() => setShowAccountForm(false)}>Close preview</button></section></div>}

      {cashAction && <div className="ta-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCashAction(null); }}><section className="ta-sheet" role="dialog" aria-modal="true" aria-labelledby="ta-cash-title"><div className="ta-sheet-top"><div><p className="ta-eyebrow">CASH WALLET</p><h2 id="ta-cash-title">{cashAction === "adjust" ? "Adjust physical cash" : "Reconcile Cash Wallet"}</h2></div><button className="ta-close" onClick={() => setCashAction(null)} aria-label="Close cash action">×</button></div><div className="ta-form-grid"><label>{cashAction === "adjust" ? "Adjustment" : "Statement / count date"}<select><option>{cashAction === "adjust" ? "Increase wallet balance" : "24 Dec 2026"}</option><option>{cashAction === "adjust" ? "Decrease wallet balance" : "30 Nov 2026"}</option></select></label><label>{cashAction === "adjust" ? "Amount (₹)" : "Actual balance (₹)"}<input type="number" placeholder="0.00" /></label>{cashAction === "adjust" && <label>Reason<input placeholder="Why is cash being adjusted?" /></label>}</div><div className="ta-linked-note">A real adjustment or reconciliation requires a dated projection, validation and explicit confirmation. Nothing is saved in this prototype.</div><button className="ta-primary ta-full" onClick={() => setCashAction(null)}>Close preview</button></section></div>}
    </main>
  );
}
