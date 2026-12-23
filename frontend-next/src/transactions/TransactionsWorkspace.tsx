import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Badge } from "../design-system/components";
import { accountBalance, createTransaction, sampleAccounts, sampleTransactions, type Account, type AccountType, type Transaction, type TransactionKind } from "./ledger";
import "./transactions.css";

type Mode = "accounts" | "activity";
const formatMoney = (amount: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
const today = "2026-12-23";

export default function TransactionsWorkspace({ mode }: { mode: Mode }) {
  const [accounts, setAccounts] = useState<Account[]>(sampleAccounts);
  const [transactions, setTransactions] = useState<Transaction[]>(sampleTransactions);
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [showTransactionForm, setShowTransactionForm] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState("All");
  const [accountName, setAccountName] = useState("");
  const [institution, setInstitution] = useState("");
  const [accountType, setAccountType] = useState<AccountType>("Bank");
  const [openingBalance, setOpeningBalance] = useState("0");
  const [openingDate, setOpeningDate] = useState(today);
  const [transactionKind, setTransactionKind] = useState<TransactionKind>("Expense");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [sourceId, setSourceId] = useState(sampleAccounts[0].id);
  const [destinationId, setDestinationId] = useState(sampleAccounts[1].id);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    setShowAccountForm(false);
    setShowTransactionForm(false);
    setFormError("");
  }, [mode]);

  const filteredTransactions = useMemo(() => transactions.filter((transaction) => {
    const account = accounts.find((item) => item.id === transaction.accountId);
    const destination = accounts.find((item) => item.id === transaction.toAccountId);
    const matchesQuery = [transaction.title, transaction.category, transaction.notes, account?.name, destination?.name].join(" ").toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (kindFilter === "All" || transaction.kind === kindFilter);
  }).sort((a, b) => b.date.localeCompare(a.date)), [transactions, accounts, query, kindFilter]);

  function submitAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const balance = Number(openingBalance);
    if (!accountName.trim() || !Number.isFinite(balance) || balance < 0 || !openingDate || openingDate > today) {
      setFormError("Enter an account name, a valid non-negative opening balance and a valid opening date.");
      return;
    }
    if (accounts.some((account) => account.name.toLowerCase() === accountName.trim().toLowerCase())) {
      setFormError("An account with this name already exists.");
      return;
    }
    const account: Account = { id: `acc-${Date.now()}`, name: accountName.trim(), institution: accountType === "Cash" ? "Cash" : institution.trim() || "Other", type: accountType, openingBalance: balance, openingDate, purpose: accountType === "Cash" ? "Physical cash" : "General" };
    setAccounts((current) => [...current, account]);
    setAccountName(""); setInstitution(""); setOpeningBalance("0"); setAccountType("Bank"); setShowAccountForm(false); setFormError("");
  }

  function submitTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const transaction = createTransaction({ kind: transactionKind, amount: Number(amount), date, title, category, accountId: sourceId, ...(transactionKind === "Transfer" ? { toAccountId: destinationId } : {}) }, accounts);
      setTransactions((current) => [...current, transaction]);
      setAmount(""); setTitle(""); setCategory(""); setShowTransactionForm(false); setFormError("");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Check the transaction details.");
    }
  }

  const bankTotal = accounts.filter((account) => account.type !== "Cash").reduce((sum, account) => sum + accountBalance(account, transactions), 0);
  const cashTotal = accounts.filter((account) => account.type === "Cash").reduce((sum, account) => sum + accountBalance(account, transactions), 0);

  return <section className="section-workspace transactions-workspace">
    <div className="section-heading"><p className="eyebrow">{mode === "accounts" ? "WHERE YOUR MONEY LIVES" : "YOUR MONEY MOVEMENT"}</p><h1>{mode === "accounts" ? "Accounts" : "Activity"}</h1><p className="welcome-copy">{mode === "accounts" ? "Manage accounts and keep your Cash Wallet separate." : "Search and review income, expenses, investments and transfers."}</p></div>
    <div className="tw-balance-grid">
      <article className="tw-balance-card"><span>Bank & other accounts</span><strong>{formatMoney(bankTotal)}</strong></article>
      <article className="tw-balance-card"><span>Cash Wallet</span><strong>{formatMoney(cashTotal)}</strong></article>
      <article className="tw-balance-card tw-balance-total"><span>Total account balances</span><strong>{formatMoney(bankTotal + cashTotal)}</strong></article>
    </div>
    <div className="tw-toolbar">
      <div><h2>{mode === "accounts" ? "Your accounts" : "Transaction activity"}</h2><p>Sample workspace · changes stay in this preview session</p></div>
      <div className="tw-actions">
        {mode === "accounts" && <button className="ds-button ds-button--secondary" type="button" onClick={() => { setShowAccountForm((value) => !value); setFormError(""); }}>＋ Add account</button>}
        {mode === "activity" && <button className="ds-button ds-button--primary" type="button" onClick={() => { setShowTransactionForm((value) => !value); setFormError(""); }}>＋ Add transaction</button>}
      </div>
    </div>

    {formError && <p className="tw-error" role="alert">{formError}</p>}

    {mode === "accounts" && showAccountForm && <form className="tw-form" onSubmit={submitAccount}>
      <div className="tw-form-heading"><h3>New account</h3><Badge tone="info">Preview only</Badge></div>
      <div className="tw-form-grid">
        <label>Account name<input className="ds-input" value={accountName} onChange={(event) => setAccountName(event.target.value)} placeholder="e.g. Salary account" required /></label>
        <label>Account type<select className="ds-input" value={accountType} onChange={(event) => setAccountType(event.target.value as AccountType)}><option>Bank</option><option>Cash</option><option>Other</option></select></label>
        {accountType !== "Cash" && <label>Bank / institution<input className="ds-input" value={institution} onChange={(event) => setInstitution(event.target.value)} placeholder="e.g. HDFC Bank" /></label>}
        <label>Opening balance (₹)<input className="ds-input" type="number" min="0" step="0.01" value={openingBalance} onChange={(event) => setOpeningBalance(event.target.value)} required /></label>
        <label>Opening balance date<input className="ds-input" type="date" max={today} value={openingDate} onChange={(event) => setOpeningDate(event.target.value)} required /></label>
      </div>
      <div className="tw-form-actions"><button className="ds-button ds-button--ghost" type="button" onClick={() => setShowAccountForm(false)}>Cancel</button><button className="ds-button ds-button--primary" type="submit">Save account</button></div>
    </form>}

    {mode === "activity" && showTransactionForm && <form className="tw-form" onSubmit={submitTransaction}>
      <div className="tw-form-heading"><h3>New transaction</h3><Badge tone="info">Preview only</Badge></div>
      <div className="tw-form-grid">
        <label>Type<select className="ds-input" value={transactionKind} onChange={(event) => setTransactionKind(event.target.value as TransactionKind)}><option>Income</option><option>Expense</option><option>Investment</option><option>Transfer</option></select></label>
        <label>Amount (₹)<input className="ds-input" type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" required /></label>
        <label>Description<input className="ds-input" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What was this for?" required /></label>
        <label>Date<input className="ds-input" type="date" max={today} value={date} onChange={(event) => setDate(event.target.value)} required /></label>
        <label>Category<input className="ds-input" value={category} onChange={(event) => setCategory(event.target.value)} placeholder="e.g. Household" /></label>
        <label>{transactionKind === "Transfer" ? "From account" : "Account"}<select className="ds-input" value={sourceId} onChange={(event) => setSourceId(event.target.value)}>{accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</select></label>
        {transactionKind === "Transfer" && <label>To account<select className="ds-input" value={destinationId} onChange={(event) => setDestinationId(event.target.value)}>{accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</select></label>}
      </div>
      <p className="tw-form-hint">Transfers move money between accounts. They do not count as income or expense.</p>
      <div className="tw-form-actions"><button className="ds-button ds-button--ghost" type="button" onClick={() => setShowTransactionForm(false)}>Cancel</button><button className="ds-button ds-button--primary" type="submit">Save transaction</button></div>
    </form>}

    {mode === "accounts" && <div className="tw-account-list">{accounts.map((account) => <article className="tw-account-card" key={account.id}>
      <div className="tw-account-icon" aria-hidden="true">{account.type === "Cash" ? "▣" : "▤"}</div>
      <div className="tw-account-main"><div className="tw-account-name"><strong>{account.name}</strong><Badge tone={account.type === "Cash" ? "positive" : "neutral"}>{account.type === "Cash" ? "Cash Wallet" : account.type}</Badge></div><small>{account.institution} · Opening {formatMoney(account.openingBalance)}</small></div>
      <div className="tw-account-value"><strong>{formatMoney(accountBalance(account, transactions))}</strong><button type="button" onClick={() => setSelectedAccount(selectedAccount === account.id ? null : account.id)} aria-expanded={selectedAccount === account.id}>Details</button></div>
      {selectedAccount === account.id && <div className="tw-account-detail"><span>Opening date: {account.openingDate}</span><span>Purpose: {account.purpose}</span><span>{transactions.filter((transaction) => transaction.accountId === account.id || transaction.toAccountId === account.id).length} linked transactions</span></div>}
    </article>)}</div>}

    {mode === "activity" && <>
      <div className="tw-filters"><label>Search<input className="ds-input" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Description, category or account" /></label><label>Type<select className="ds-input" value={kindFilter} onChange={(event) => setKindFilter(event.target.value)}><option>All</option><option>Income</option><option>Expense</option><option>Investment</option><option>Transfer</option></select></label></div>
      <div className="tw-activity-list">{filteredTransactions.length ? filteredTransactions.map((transaction) => {
        const source = accounts.find((account) => account.id === transaction.accountId);
        const destination = accounts.find((account) => account.id === transaction.toAccountId);
        return <article className="tw-transaction-row" key={transaction.id}><span className={`tw-kind-icon tw-kind-${transaction.kind.toLowerCase()}`}>{transaction.kind === "Income" ? "↙" : transaction.kind === "Transfer" ? "⇄" : transaction.kind === "Investment" ? "◇" : "↗"}</span><span className="tw-transaction-copy"><strong>{transaction.title}</strong><small>{transaction.category} · {transaction.date} · {source?.name ?? "Unknown account"}{destination ? ` → ${destination.name}` : ""}</small></span><strong className={transaction.kind === "Income" ? "tw-positive" : "tw-negative"}>{transaction.kind === "Income" ? "+" : transaction.kind === "Transfer" ? "↔ " : "−"}{formatMoney(transaction.amount)}</strong></article>;
      }) : <div className="tw-empty"><strong>No matching activity</strong><span>Try a different search or transaction type.</span></div>}</div>
    </>}
    <p className="tw-disclaimer">Synthetic sample data only. Nothing is saved to your device, bank, backup or production account.</p>
  </section>;
}
