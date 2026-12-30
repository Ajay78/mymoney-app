import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { adaptLegacyAccount, adaptLegacyCashAdjustment, adaptLegacyTransaction } from "../domain/records";
import { findAccountReferences } from "../domain/account-references";
import { deriveWorkspaceAccountBalances } from "../domain/workspace-account-balances";
import { assessOutgoingTransactionBalance, type BalanceAssessment } from "../domain/balance-assessment";
import { Badge } from "../design-system/components";
import { createTransaction, deleteTransaction, updateTransaction, sampleAccounts, type Account, type AccountType, type CategoryAllocation, type Transaction, type TransactionKind } from "./ledger";
import { getSharedAccounts, getSharedTransactions, getSharedCashAdjustments, getSharedReconciliations, getWorkspaceSnapshot, subscribeWorkspace, getStorageError, setSharedAccounts, setSharedTransactions, setSharedCashAdjustments, setSharedReconciliations, type CashAdjustment, type Reconciliation } from "./store";
import { deriveLendingActivityEvents } from "./lending-activity";
import "./transactions.css";

type Mode = "accounts" | "activity";
const formatMoney = (amount: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
type DateRange = { from: string; to: string };
function shiftIsoDate(date: string, days: number) { const value = new Date(`${date}T00:00:00Z`); value.setUTCDate(value.getUTCDate() + days); return value.toISOString().slice(0, 10); }
function monthBounds(month: string): DateRange { const from = `${month}-01`; const next = new Date(`${from}T00:00:00Z`); next.setUTCMonth(next.getUTCMonth() + 1); return { from, to: shiftIsoDate(next.toISOString().slice(0, 10), -1) }; }
function getActivityDateRange(period: string, currentDate: string, customFrom: string, customTo: string): DateRange | null {
  if (period === "All") return null;
  if (period === "Today") return { from: currentDate, to: currentDate };
  if (period === "This week") { const weekday = new Date(`${currentDate}T00:00:00Z`).getUTCDay(); return { from: shiftIsoDate(currentDate, -((weekday + 6) % 7)), to: currentDate }; }
  if (period === "This month") return { from: `${currentDate.slice(0, 7)}-01`, to: currentDate };
  if (period === "Last month") return monthBounds(shiftIsoDate(`${currentDate.slice(0, 7)}-01`, -1).slice(0, 7));
  if (period === "Custom") return customFrom && customTo ? { from: customFrom, to: customTo } : null;
  if (/^\d{4}-\d{2}$/.test(period)) return monthBounds(period);
  return null;
}
function getPreviousActivityDateRange(period: string, current: DateRange | null): DateRange | null {
  if (!current || period === "All") return null;
  if (period === "This week") return { from: shiftIsoDate(current.from, -7), to: shiftIsoDate(current.to, -7) };
  if (period === "This month" || period === "Last month" || /^\d{4}-\d{2}$/.test(period)) {
    const previousMonth = shiftIsoDate(current.from, -1).slice(0, 7); const bounds = monthBounds(previousMonth);
    if (period === "This month") { const day = Number(current.to.slice(8, 10)); const lastDay = Number(bounds.to.slice(8, 10)); return { from: bounds.from, to: `${previousMonth}-${String(Math.min(day, lastDay)).padStart(2, "0")}` }; }
    return bounds;
  }
  const count = Math.round((Date.parse(`${current.to}T00:00:00Z`) - Date.parse(`${current.from}T00:00:00Z`)) / 86400000) + 1;
  const to = shiftIsoDate(current.from, -1); return { from: shiftIsoDate(to, -(count - 1)), to };
}
function formatPeriodChange(current: number, previous: number) { if (previous === 0) return current === 0 ? "No change" : "New"; const change = Math.round(((current - previous) / previous) * 100); return `${change > 0 ? "+" : ""}${change}%`; }
const banks = ["AU", "Axis", "HDFC", "Federal Bank", "SBI", "Bank of Maharashtra", "Kotak", "ICICI", "Other"];
const accountPurposeSuggestions = ["General", "Salary account", "Emergency fund", "Insurance fund", "Health insurance", "Home-loan prepayment", "Household expenses", "Daily spending", "Investments", "Travel savings", "Personal savings", "General savings"];
export const expenseCategoryGroups = [
  { label: "Everyday & Shopping", categories: ["Groceries", "Food & Dining", "Shopping", "Household Supplies", "Personal Care"] },
  { label: "Home & Bills", categories: ["Home & Rent", "Utilities & Bills", "Mobile & Internet", "Home Maintenance", "Vehicle Maintenance & Parking"] },
  { label: "Transport & Lifestyle", categories: ["Transport & Fuel", "Travel", "Entertainment", "Education", "Family & Gifts"] },
  { label: "Health & Financial", categories: ["Healthcare & Medicines", "Insurance", "EMI & Loan Payments", "Subscriptions", "Taxes & Fees"] },
  { label: "Other", categories: ["Other Expenses"] },
];
const transactionCategories: Record<Exclude<TransactionKind, "Transfer">, string[]> = {
  Expense: expenseCategoryGroups.flatMap((group) => group.categories),
  Income: ["Salary", "Bonus / Incentive", "Business Income", "Freelance / Consulting", "Interest Received", "Dividend", "Rental Income", "Cashback / Rewards", "Refund", "Gift", "Other Income"],
  Investment: ["Mutual Funds / SIP", "Stocks / ETFs", "Fixed Deposit / RD", "PPF / EPF / NPS", "Bonds", "Gold", "Real Estate", "Other Investment"],
};

const bankLogos: Record<string, string> = {
  AU: "aubl.svg", Axis: "axis.svg", HDFC: "hdfc.svg", "Federal Bank": "federal.svg",
  SBI: "sbi.svg", "Bank of Maharashtra": "bank-of-maharashtra.svg", Kotak: "kotak.svg", ICICI: "icici.svg",
};
function BankMark({ institution, cash = false }: { institution: string; cash?: boolean }) {
  if (cash) return <span className="tw-bank-fallback tw-cash-mark" role="img" aria-label="Cash wallet">₹</span>;
  const file = bankLogos[institution];
  return file
    ? <img className="tw-bank-logo" src={`/bank-logos/${file}`} alt={`${institution} logo`} onError={(event) => { event.currentTarget.style.display = "none"; }} />
    : <span className="tw-bank-fallback" aria-label={institution || "Other bank"}>BK</span>;
}

export default function TransactionsWorkspace({ mode, focusTransactionId = null, onFocusHandled, initialTransactionKind = null, onInitialTransactionKindHandled }: { mode: Mode; focusTransactionId?: string | null; onFocusHandled?: () => void; initialTransactionKind?: TransactionKind | null; onInitialTransactionKindHandled?: () => void }) {
  const [accounts, setAccountsState] = useState<Account[]>(getSharedAccounts);
  const [workspaceRevision, setWorkspaceRevision] = useState(0);
  const [transactions, setTransactionsState] = useState<Transaction[]>(getSharedTransactions);
  const [storageMessage] = useState(getStorageError);
  function setAccounts(update: Account[] | ((current: Account[]) => Account[])) {
    const next = typeof update === "function" ? update(accounts) : update;
    try { setSharedAccounts(next); setAccountsState(next); setFormError(""); }
    catch (error) { setFormError(error instanceof Error ? error.message : "Could not save account changes."); }
  }
  function setTransactions(update: Transaction[] | ((current: Transaction[]) => Transaction[]), reason?: string): boolean {
    const next = typeof update === "function" ? update(transactions) : update;
    try { setSharedTransactions(next, reason); setTransactionsState(next); setFormError(""); return true; }
    catch (error) { setFormError(error instanceof Error ? error.message : "Could not save transaction changes."); return false; }
  }
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [editAccountName, setEditAccountName] = useState("");
  const [editAccountPurpose, setEditAccountPurpose] = useState("General");
  const [editAccountPurposeOther, setEditAccountPurposeOther] = useState(false);
  const [editAccountCustomPurpose, setEditAccountCustomPurpose] = useState("");
  const [editAccountNotes, setEditAccountNotes] = useState("");
  const [accountAddMoneyTargetId, setAccountAddMoneyTargetId] = useState<string | null>(null);
  const [accountPurpose, setAccountPurpose] = useState("General");
  const [accountPurposeOther, setAccountPurposeOther] = useState(false);
  const [accountCustomPurpose, setAccountCustomPurpose] = useState("");
  const [accountNotes, setAccountNotes] = useState("");
  const [showTransactionForm, setShowTransactionForm] = useState(false);
  const transactionFormRef = useRef<HTMLFormElement>(null);
  const [editingTransactionId, setEditingTransactionId] = useState<string | null>(null);
  const [expandedTransactionId, setExpandedTransactionId] = useState<string | null>(null);
  const [selectedTransactionIds, setSelectedTransactionIds] = useState<string[]>([]);
  const [bulkCategory, setBulkCategory] = useState("");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [selectedAccount, setSelectedAccount] = useState<string | null>(null);
  const [showAllAccountActivity, setShowAllAccountActivity] = useState(false);
  const [accountActivityQuery, setAccountActivityQuery] = useState("");
  const [accountActivityDirection, setAccountActivityDirection] = useState<"all" | "inflow" | "outflow">("all");
  const [expandedAccountActivityId, setExpandedAccountActivityId] = useState<string | null>(null);
  const [accountQuery, setAccountQuery] = useState("");
  const [accountSort, setAccountSort] = useState<"balance-desc" | "balance-asc" | "name-asc">("balance-desc");
  const [cashAdjustments, setCashAdjustmentsState] = useState<CashAdjustment[]>(getSharedCashAdjustments);
  function setCashAdjustments(update: CashAdjustment[] | ((current: CashAdjustment[]) => CashAdjustment[]), reason?: string) {
    const next = typeof update === "function" ? update(cashAdjustments) : update;
    try { setSharedCashAdjustments(next, reason); setCashAdjustmentsState(next); setFormError(""); return true; }
    catch (error) { setFormError(error instanceof Error ? error.message : "Could not save balance adjustment."); return false; }
  }
  const [reconciliations, setReconciliationsState] = useState<Reconciliation[]>(getSharedReconciliations);
  function setReconciliations(update: Reconciliation[] | ((current: Reconciliation[]) => Reconciliation[])) {
    const next = typeof update === "function" ? update(reconciliations) : update;
    try { setSharedReconciliations(next); setReconciliationsState(next); setFormError(""); }
    catch (error) { setFormError(error instanceof Error ? error.message : "Could not save reconciliation."); }
  }
  const [cashAdjustmentOpen, setCashAdjustmentOpen] = useState(false);
  const [reconciliationOpen, setReconciliationOpen] = useState(false);
  const [adjustmentDirection, setAdjustmentDirection] = useState<"increase" | "decrease">("increase");
  const [adjustmentAmount, setAdjustmentAmount] = useState("");
  const [adjustmentDate, setAdjustmentDate] = useState(today);
  const [adjustmentReason, setAdjustmentReason] = useState("");
  const [reconciliationDate, setReconciliationDate] = useState(today);
  const [actualBalance, setActualBalance] = useState("");
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState("All");
  const [accountFilter, setAccountFilter] = useState("All");
  const [categoryFilters, setCategoryFilters] = useState<string[]>([]);
  const [paymentSourceFilter, setPaymentSourceFilter] = useState<"All" | "Account" | "Cash">("All");
  const [minimumAmount, setMinimumAmount] = useState("");
  const [maximumAmount, setMaximumAmount] = useState("");
  const [periodFilter, setPeriodFilter] = useState("All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [appliedDateFrom, setAppliedDateFrom] = useState("");
  const [appliedDateTo, setAppliedDateTo] = useState("");
  const [filterError, setFilterError] = useState("");
  const [showActivityFilters, setShowActivityFilters] = useState(false);
  const [accountName, setAccountName] = useState("");
  const [institution, setInstitution] = useState("AU");
  const [customInstitution, setCustomInstitution] = useState("");
  const [accountType, setAccountType] = useState<AccountType>("Savings");
  const [openingBalance, setOpeningBalance] = useState("0");
  const [openingDate, setOpeningDate] = useState(today);
  const [transactionKind, setTransactionKind] = useState<TransactionKind>("Expense");
  const [paymentMode, setPaymentMode] = useState<"Account" | "Cash">("Account");
  const [lastUsedPaymentMode, setLastUsedPaymentMode] = useState<"Account" | "Cash">("Account");
  const [lastUsedSourceId, setLastUsedSourceId] = useState<string | null>(null);
  const [isDuplicatingTransaction, setIsDuplicatingTransaction] = useState(false);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(transactionCategories.Expense[0]);
  const [splitExpense, setSplitExpense] = useState(false);
  const [allocationDrafts, setAllocationDrafts] = useState<{ category: string; amount: string }[]>([]);
  const [sourceId, setSourceId] = useState(sampleAccounts[0].id);
  const [destinationId, setDestinationId] = useState(sampleAccounts[1].id);
  const [formError, setFormError] = useState("");
  const [pendingBalanceConfirmation, setPendingBalanceConfirmation] = useState<{ input: Omit<Transaction, "id">; assessment: BalanceAssessment; editingId: string | null } | null>(null);
  const [duplicateMatch, setDuplicateMatch] = useState<Transaction | null>(null);
  const [duplicateWarningShown, setDuplicateWarningShown] = useState(false);
  const categoryOptions = transactionKind === "Transfer" ? [] : transactionCategories[transactionKind];
  const displayedCategoryOptions = (editingTransactionId || isDuplicatingTransaction) && category && !categoryOptions.includes(category) ? [...categoryOptions, category] : categoryOptions;
  const allocatedMinor = allocationDrafts.reduce((sum, item) => sum + Math.round((Number(item.amount) || 0) * 100), 0);
  const expenseTotalMinor = Math.round((Number(amount) || 0) * 100);
  const remainingMinor = expenseTotalMinor - allocatedMinor;
  const formatSplitMoney = (minor: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(minor / 100);

  useEffect(() => {
    const unsubscribe = subscribeWorkspace(() => {
      const workspace = getWorkspaceSnapshot();
      setAccountsState(workspace.accounts);
      setTransactionsState(workspace.transactions);
      setCashAdjustmentsState(workspace.cashAdjustments);
      setReconciliationsState(workspace.reconciliations);
      setWorkspaceRevision((revision) => revision + 1);
    });
    return () => { unsubscribe(); };
  }, []);

  useEffect(() => {
    setShowAccountForm(false);
    setEditingAccountId(null);
    setAccountAddMoneyTargetId(null);
    setShowTransactionForm(false);
    setEditingTransactionId(null);
    setIsDuplicatingTransaction(false);
    setPendingBalanceConfirmation(null);
    setExpandedTransactionId(null);
    setSelectedTransactionIds([]);
    setBulkCategory("");
    setFormError("");
  }, [mode]);

  useEffect(() => {
    if (mode !== "activity" || !initialTransactionKind) return;
    const preferredSources = initialTransactionKind === "Transfer" ? accounts : accounts.filter((account) => lastUsedPaymentMode === "Cash" ? account.type === "Cash" : account.type !== "Cash");
    const preferredSource = preferredSources.find((account) => account.id === lastUsedSourceId) ?? preferredSources[0];
    setPendingBalanceConfirmation(null);
    setEditingTransactionId(null);
    setIsDuplicatingTransaction(false);
    setAccountAddMoneyTargetId(null);
    setTransactionKind(initialTransactionKind);
    setPaymentMode(initialTransactionKind === "Income" || initialTransactionKind === "Expense" ? lastUsedPaymentMode : "Account");
    setSourceId(preferredSource?.id ?? "");
    setDestinationId(accounts.find((account) => account.id !== preferredSource?.id)?.id ?? "");
    setAmount("");
    setDate(today);
    setTitle("");
    setCategory(initialTransactionKind === "Transfer" ? "" : transactionCategories[initialTransactionKind][0]);
    setSplitExpense(false);
    setAllocationDrafts([]);
    setNotes("");
    setShowTransactionForm(true);
    setFormError("");
    onInitialTransactionKindHandled?.();
  }, [initialTransactionKind, mode, accounts, lastUsedPaymentMode, lastUsedSourceId, onInitialTransactionKindHandled]);

  useEffect(() => {
    if (!showTransactionForm) return;
    const form = transactionFormRef.current;
    if (form && typeof form.scrollIntoView === "function") {
      form.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [showTransactionForm]);

  const sourceOptions = transactionKind === "Transfer" ? accounts : accounts.filter((account) => paymentMode === "Cash" ? account.type === "Cash" : account.type !== "Cash");
  const destinationOptions = accounts;

  useEffect(() => {
    if (!sourceOptions.some((account) => account.id === sourceId)) { if (editingTransactionId) setSourceId(""); else setSourceId(sourceOptions[0]?.id ?? ""); }
    if (!destinationOptions.some((account) => account.id === destinationId)) setDestinationId(destinationOptions.find((account) => account.id !== sourceId)?.id ?? "");
  }, [accounts, sourceOptions, destinationOptions, sourceId, destinationId]);

  const lendingActivity = useMemo(() => deriveLendingActivityEvents(getWorkspaceSnapshot(), today), [workspaceRevision]);
  const activityMonths = useMemo(() => Array.from(new Set([...transactions.map((transaction) => transaction.date), ...lendingActivity.map((event) => event.date)].map((date) => date.slice(0, 7)).filter(Boolean))).sort((a, b) => b.localeCompare(a)), [transactions, lendingActivity]);
  const activityCategories = useMemo(() => Array.from(new Set([...transactions.flatMap((transaction) => [transaction.category.trim(), ...(transaction.allocations ?? []).map((item) => item.category.trim())]), ...lendingActivity.map((event) => event.category)].filter(Boolean))).sort((a, b) => a.localeCompare(b)), [transactions, lendingActivity]);
  const filteredTransactions = useMemo(() => transactions.filter((transaction) => {
    const account = accounts.find((item) => item.id === transaction.accountId);
    const destination = accounts.find((item) => item.id === transaction.toAccountId);
    const allocationText = (transaction.allocations ?? []).map((item) => `${item.category} ${item.amount}`).join(" ");
    const matchesQuery = [transaction.title, transaction.notes, transaction.category, allocationText, transaction.kind, account?.name, destination?.name, String(transaction.amount), formatMoney(transaction.amount)].join(" ").toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
    const range = getActivityDateRange(periodFilter, today, appliedDateFrom, appliedDateTo);
    const matchesPeriod = periodFilter === "Custom" && !range ? false : !range || (transaction.date >= range.from && transaction.date <= range.to);
    const matchesAccount = accountFilter === "All" || transaction.accountId === accountFilter || transaction.toAccountId === accountFilter;
    const matchesCategory = categoryFilters.length === 0 || categoryFilters.includes(transaction.category) || (transaction.allocations ?? []).some((item) => categoryFilters.includes(item.category));
    const source = transaction.paymentMode === "Cash" || account?.type === "Cash" ? "Cash" : "Account";
    const matchesPaymentSource = paymentSourceFilter === "All" || source === paymentSourceFilter;
    const matchesMinimum = minimumAmount === "" || transaction.amount >= Number(minimumAmount);
    const matchesMaximum = maximumAmount === "" || transaction.amount <= Number(maximumAmount);
    return matchesQuery && matchesPeriod && matchesAccount && matchesCategory && matchesPaymentSource
      && matchesMinimum && matchesMaximum && (kindFilter === "All" || transaction.kind === kindFilter);
  }).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)), [
    transactions, accounts, query, kindFilter, accountFilter, categoryFilters, paymentSourceFilter,
    minimumAmount, maximumAmount, periodFilter, appliedDateFrom, appliedDateTo,
  ]);

  const eligibleVisibleTransactions = filteredTransactions.filter((transaction) => !transaction.systemManaged && !transaction.linkedRecordType && ["Income", "Expense", "Investment", "Transfer"].includes(transaction.kind));
  const selectedEligibleTransactions = transactions.filter((transaction) => selectedTransactionIds.includes(transaction.id) && !transaction.systemManaged && !transaction.linkedRecordType && ["Income", "Expense", "Investment", "Transfer"].includes(transaction.kind));
  const selectedTransactionKinds = Array.from(new Set(selectedEligibleTransactions.map((transaction) => transaction.kind)));
  const bulkCategoryOptions = selectedTransactionKinds.length === 1 && selectedTransactionKinds[0] !== "Transfer" ? transactionCategories[selectedTransactionKinds[0] as Exclude<TransactionKind, "Transfer">] : [];

  const filteredLendingActivity = useMemo(() => lendingActivity.filter((event) => {
    const account = accounts.find((item) => item.id === event.accountId);
    const matchesQuery = [event.title, event.category, "Lending", account?.name, String(event.amount), formatMoney(event.amount)].join(" ").toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
    const range = getActivityDateRange(periodFilter, today, appliedDateFrom, appliedDateTo);
    const matchesPeriod = periodFilter === "Custom" && !range ? false : !range || (event.date >= range.from && event.date <= range.to);
    const matchesAccount = accountFilter === "All" || event.accountId === accountFilter;
    const matchesCategory = categoryFilters.length === 0 || categoryFilters.includes(event.category);
    const source = account?.type === "Cash" ? "Cash" : "Account";
    const matchesPaymentSource = paymentSourceFilter === "All" || source === paymentSourceFilter;
    const matchesMinimum = minimumAmount === "" || event.amount >= Number(minimumAmount);
    const matchesMaximum = maximumAmount === "" || event.amount <= Number(maximumAmount);
    return matchesQuery && matchesPeriod && matchesAccount && matchesCategory && matchesPaymentSource
      && matchesMinimum && matchesMaximum && (kindFilter === "All" || kindFilter === "Lending");
  }).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)), [
    lendingActivity, accounts, query, kindFilter, accountFilter, categoryFilters, paymentSourceFilter,
    minimumAmount, maximumAmount, periodFilter, appliedDateFrom, appliedDateTo,
  ]);
  const activityItems = useMemo(() => [
    ...filteredTransactions.map((transaction) => ({ type: "transaction" as const, id: transaction.id, date: transaction.date, transaction })),
    ...filteredLendingActivity.map((event) => ({ type: "lending" as const, id: event.id, date: event.date, event })),
  ].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)), [filteredTransactions, filteredLendingActivity]);
  const activityDays = useMemo(() => {
    const grouped = new Map<string, typeof activityItems>();
    activityItems.forEach((item) => {
      const items = grouped.get(item.date) ?? [];
      items.push(item);
      grouped.set(item.date, items);
    });
    return Array.from(grouped, ([date, items]) => ({ date, items }));
  }, [activityItems]);
  const activeFilterCount = [
    query.trim() !== "", kindFilter !== "All", accountFilter !== "All",
    categoryFilters.length > 0, paymentSourceFilter !== "All",
    minimumAmount !== "", maximumAmount !== "", periodFilter !== "All",
  ].filter(Boolean).length;

  function applyActivityDateRange() {
    if (!dateFrom || !dateTo || dateFrom > dateTo || dateTo > today) {
      setFilterError("Choose a valid date range. The start date must be on or before the end date, and dates cannot be in the future.");
      return;
    }
    setAppliedDateFrom(dateFrom);
    setAppliedDateTo(dateTo);
    setFilterError("");
  }

  function clearActivityFilters() {
    setQuery("");
    setKindFilter("All");
    setAccountFilter("All");
    setCategoryFilters([]);
    setPaymentSourceFilter("All");
    setMinimumAmount("");
    setMaximumAmount("");
    setPeriodFilter("All");
    setDateFrom("");
    setDateTo("");
    setAppliedDateFrom("");
    setAppliedDateTo("");
    setFilterError("");
  }

  function submitAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const balance = Number(openingBalance);
    const isCash = accountType === "Cash";
    const selectedInstitution = isCash ? "Cash" : institution === "Other" ? customInstitution.trim() : institution;
    const resolvedName = accountName.trim() || (isCash ? "Cash Wallet" : selectedInstitution);
    if (!selectedInstitution || (!isCash && institution === "Other" && !customInstitution.trim()) || (!isCash && accountPurposeOther && !accountCustomPurpose.trim()) || !Number.isFinite(balance) || balance < 0 || (!isCash && openingDate > today) || (isCash && (!openingDate || openingDate > today))) {
      setFormError("Choose a bank or enter a custom bank name, then enter a valid opening balance and date.");
      return;
    }
    if (accounts.some((account) => account.name.toLowerCase() === resolvedName.toLowerCase())) {
      setFormError("An account with this name already exists.");
      return;
    }
    const account: Account = { id: `acc-${Date.now()}`, name: resolvedName, institution: selectedInstitution, type: accountType, openingBalance: balance, openingDate: isCash ? openingDate : today, purpose: isCash ? "Physical cash" : accountPurposeOther ? accountCustomPurpose.trim() : accountPurpose, notes: accountNotes.trim() };
    setAccounts((current) => [...current, account]);
    setSourceId(account.id);
    setAccountName(""); setInstitution("AU"); setCustomInstitution(""); setOpeningBalance("0"); setAccountType("Savings"); setOpeningDate(today); setAccountPurpose("General"); setAccountPurposeOther(false); setAccountCustomPurpose(""); setAccountNotes(""); setShowAccountForm(false); setFormError("");
  }

  function startEditAccount(account: Account) {
    setAccountAddMoneyTargetId(null);
    setEditingAccountId(account.id);
    setEditAccountName(account.name);
    const purpose = account.purpose || (account.type === "Cash" ? "Physical cash" : "General");
    const knownPurpose = accountPurposeSuggestions.includes(purpose);
    setEditAccountPurpose(knownPurpose ? purpose : "Other");
    setEditAccountPurposeOther(!knownPurpose);
    setEditAccountCustomPurpose(knownPurpose ? "" : purpose);
    setEditAccountNotes(account.notes ?? "");
    setSelectedAccount(null);
    setCashAdjustmentOpen(false);
    setReconciliationOpen(false);
    setFormError("");
  }

  function submitAccountEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const existing = accounts.find((account) => account.id === editingAccountId);
    const name = editAccountName.trim();
    if (!existing) { setFormError("This account could not be found. Refresh and try again."); return; }
    if (!name) { setFormError("Enter an account name."); return; }
    const purpose = editAccountPurposeOther ? editAccountCustomPurpose.trim() : editAccountPurpose;
    if (!purpose) { setFormError("Choose or enter an account purpose."); return; }
    if (accounts.some((account) => account.id !== existing.id && account.name.trim().toLowerCase() === name.toLowerCase())) {
      setFormError("Another account already uses this name."); return;
    }
    setAccounts((current) => current.map((account) => account.id === existing.id
      ? { ...account, name, purpose, notes: editAccountNotes.trim() }
      : account));
    setEditingAccountId(null);
    setFormError("");
  }

  function startAddMoney(account: Account) {
    setAccountAddMoneyTargetId(account.id);
    setSelectedAccount(account.id);
    setCashAdjustmentOpen(false);
    setReconciliationOpen(false);
    setPendingBalanceConfirmation(null);
    setEditingTransactionId(null);
    setIsDuplicatingTransaction(false);
    setTransactionKind("Income");
    setPaymentMode(account.type === "Cash" ? "Cash" : "Account");
    setAmount("");
    setDate(today);
    setTitle("Money added");
    setCategory("Other Income");
    setSplitExpense(false);
    setAllocationDrafts([]);
    setSourceId(account.id);
    setDestinationId(accounts.find((candidate) => candidate.id !== account.id)?.id ?? "");
    setNotes("");
    setShowTransactionForm(true);
    setFormError("");
  }

  function removeBalanceAdjustment(account: Account, adjustment: CashAdjustment) {
    if (!window.confirm(`Delete this balance adjustment of ${formatMoney(adjustment.amount)} dated ${adjustment.date}? The account balance will be recalculated. This cannot be undone.`)) return;
    const saved = setCashAdjustments(
      (current) => current.filter((item) => item.id !== adjustment.id),
      `Deleted balance adjustment for ${account.name}: ${adjustment.reason}`,
    );
    if (saved) setFormError("");
  }

  function removeAccount(account: Account) {
    const workspace = getWorkspaceSnapshot();
    const linkedRecords = findAccountReferences(account.id, {
      transactions: workspace.transactions,
      cashAdjustments: workspace.cashAdjustments,
      reconciliations: workspace.reconciliations,
      lendingLoans: workspace.lendingLoans,
      lendingPoolFunds: workspace.lendingPoolFunds,
      recurringTemplates: workspace.recurringTemplates,
      recurringOccurrences: workspace.recurringOccurrences,
      paymentCommitments: workspace.paymentCommitments,
      cashLegacyReviews: workspace.cashLegacyReviews,
    });
    if (linkedRecords.length > 0) {
      const families = [...new Set(linkedRecords.map((reference) => reference.description))];
      setFormError(`This account has transaction history or linked records (${linkedRecords.length} reference(s): ${families.join(", ")}). Resolve those records first; none have been changed.`);
      return;
    }
    if (!window.confirm(`Delete “${account.name}”? This account has no linked transactions. This cannot be undone.`)) return;
    setAccounts((current) => current.filter((item) => item.id !== account.id));
    if (selectedAccount === account.id) setSelectedAccount(null);
    if (sourceId === account.id) setSourceId(accounts.find((item) => item.id !== account.id)?.id ?? "");
    if (destinationId === account.id) setDestinationId(accounts.find((item) => item.id !== account.id)?.id ?? "");
    setFormError("");
  }

  function cancelTransactionForm() {
    setPendingBalanceConfirmation(null);
    setShowTransactionForm(false);
    setAccountAddMoneyTargetId(null);
    setEditingTransactionId(null);
    setIsDuplicatingTransaction(false);
    setTransactionKind("Expense");
    setPaymentMode("Account");
    setAmount("");
    setDate(today);
    setTitle("");
    setCategory("");
    setSplitExpense(false); setAllocationDrafts([]);
    setNotes("");
    setFormError("");
  }

  function startEditTransaction(transaction: Transaction) {
    setPendingBalanceConfirmation(null);
    if (transaction.systemManaged || transaction.linkedRecordType) {
      setFormError("This transaction is managed by a linked feature and cannot be edited here.");
      return;
    }
    setAccountAddMoneyTargetId(null);
    setEditingTransactionId(transaction.id);
    setIsDuplicatingTransaction(false);
    if (!["Income", "Expense", "Investment", "Transfer"].includes(transaction.kind)) {
      setFormError("This historical transaction type is preserved for review and cannot be edited in the ordinary Activity form.");
      return;
    }
    if (!transaction.accountId && transaction.paymentMode === "Cash") {
      setFormError("This historical Cash transaction needs an explicit Link only / Link and include decision in Data Health before editing.");
      return;
    }
    setTransactionKind(transaction.kind as TransactionKind);
    setPaymentMode((transaction.paymentMode ?? "Account") as "Account" | "Cash");
    setAmount(String(transaction.amount));
    setDate(transaction.date);
    setTitle(transaction.title);
    setCategory(transaction.category || transactionCategories[transaction.kind as Exclude<TransactionKind, "Transfer">]?.[0] || "");
    setSplitExpense(Boolean(transaction.allocations?.length));
    setAllocationDrafts((transaction.allocations ?? []).map((item) => ({ category: item.category, amount: String(item.amount) })));
    setSourceId(transaction.accountId ?? "");
    setDestinationId(transaction.toAccountId ?? "");
    setNotes(transaction.notes ?? "");
    setShowTransactionForm(true);
    setFormError(transaction.accountId ? "" : "Choose the correct account before saving this historical record. No account has been assigned automatically.");
    setExpandedTransactionId(transaction.id);
  }

  function duplicateTransaction(transaction: Transaction) {
    if (transaction.systemManaged || transaction.linkedRecordType || !["Income", "Expense", "Investment", "Transfer"].includes(transaction.kind) || !transaction.accountId) {
      setFormError("This transaction cannot be duplicated here because it is managed by another feature or has incomplete source details.");
      return;
    }
    const source = accounts.find((account) => account.id === transaction.accountId);
    if (!source || (transaction.kind !== "Transfer" && ((transaction.paymentMode ?? "Account") === "Cash" ? source.type !== "Cash" : source.type === "Cash"))) {
      setFormError("The original source account is no longer valid. Review the transaction in Data Health before duplicating it.");
      return;
    }
    setPendingBalanceConfirmation(null);
    setAccountAddMoneyTargetId(null);
    setEditingTransactionId(null);
    setIsDuplicatingTransaction(true);
    setTransactionKind(transaction.kind as TransactionKind);
    setPaymentMode((transaction.paymentMode ?? "Account") as "Account" | "Cash");
    setAmount(String(transaction.amount));
    setDate(today);
    setTitle(transaction.title);
    setCategory(transaction.category || transactionCategories[transaction.kind as Exclude<TransactionKind, "Transfer">]?.[0] || "");
    setSplitExpense(Boolean(transaction.allocations?.length));
    setAllocationDrafts((transaction.allocations ?? []).map((item) => ({ category: item.category, amount: String(item.amount) })));
    setSourceId(transaction.accountId);
    setDestinationId(transaction.toAccountId ?? "");
    setNotes(transaction.notes ?? "");
    setShowTransactionForm(true);
    setFormError("");
    setExpandedTransactionId(null);
  }

  useEffect(() => {
    setDuplicateMatch(null);
    setDuplicateWarningShown(false);
  }, [transactionKind, amount, date, title, sourceId, destinationId]);

  useEffect(() => {
    if (mode !== "activity" || !focusTransactionId) return;
    const transaction = getSharedTransactions().find(item => item.id === focusTransactionId);
    if (transaction) {
      setQuery(""); setKindFilter("All"); setAccountFilter("All"); setCategoryFilters([]); setPaymentSourceFilter("All");
      setMinimumAmount(""); setMaximumAmount(""); setPeriodFilter("All");
      setDateFrom(""); setDateTo(""); setAppliedDateFrom(""); setAppliedDateTo(""); setFilterError("");
      setExpandedTransactionId(transaction.id);
      startEditTransaction(transaction);
    } else setFormError("This transaction is no longer available. Refresh Data Health and review again.");
    onFocusHandled?.();
  }, [focusTransactionId, mode, onFocusHandled]);

  function assessDraftBalance(input: Omit<Transaction, "id">, candidateId: string) {
    const priorVersion = transactions.find((item) => item.id === candidateId);
    const candidate = adaptLegacyTransaction({
      ...input,
      ...(priorVersion?.cashBalanceTreatment !== undefined ? { cashBalanceTreatment: priorVersion.cashBalanceTreatment } : {}),
      id: candidateId,
    });
    const relevantIds = new Set([input.accountId, ...(input.kind === "Transfer" && input.toAccountId ? [input.toAccountId] : [])]);
    const accountAdapters = accounts.map((account) => adaptLegacyAccount({
      id: account.id, name: account.name, bank: account.institution, type: account.type,
      opening: account.openingBalance, openingDate: account.openingDate, purpose: account.purpose, notes: account.notes,
    }));
    const transactionAdapters = transactions.map((transaction) => adaptLegacyTransaction(transaction));
    const adjustmentAdapters = cashAdjustments.map((adjustment) => adaptLegacyCashAdjustment(adjustment));
    const relevantAdapterIssues = [
      ...candidate.issues,
      ...accountAdapters.filter((item) => relevantIds.has(item.value.id)).flatMap((item) => item.issues),
      ...transactionAdapters.filter((item) => {
        const record = item.value;
        return Boolean(((record.accountId && relevantIds.has(record.accountId)) || (record.toAccountId && relevantIds.has(record.toAccountId)))
          && (record.effectiveDate === null || record.effectiveDate <= input.date));
      }).flatMap((item) => item.issues),
      ...adjustmentAdapters.filter((item) => relevantIds.has(item.value.accountId)
        && (item.value.effectiveDate === null || item.value.effectiveDate <= input.date)).flatMap((item) => item.issues),
    ];
    if (relevantAdapterIssues.length) {
      return { status: "review-required" as const, message: "The balance cannot be checked safely because an affected account or earlier transaction has incomplete or invalid data. Review the source record before saving." };
    }
    const assessment = assessOutgoingTransactionBalance(
      candidate.value,
      accountAdapters.map((item) => item.value),
      transactionAdapters.map((item) => item.value),
      adjustmentAdapters.map((item) => item.value),
    );
    if (assessment.status === "review-required") {
      return { status: "review-required" as const, message: assessment.issues.map((issue) => issue.message).join(" ") || "Review the affected account history before saving." };
    }
    if (assessment.status === "invalid") return { status: "invalid" as const, assessment };
    if (assessment.status === "confirmation-required") return { status: "confirmation-required" as const, assessment };
    return { status: "ready" as const, assessment };
  }

  function persistTransactionDraft(input: Omit<Transaction, "id">, editingId: string | null, allowNegativeBalance: boolean) {
    try {
      if (editingId) {
        const next = updateTransaction(editingId, input, accounts, transactions, allowNegativeBalance);
        if (!setTransactions(next)) return false;
      } else {
        const transaction = createTransaction(input, accounts, transactions, allowNegativeBalance);
        if (!setTransactions((current) => [...current, transaction])) return false;
      }
      setLastUsedPaymentMode(input.paymentMode === "Cash" ? "Cash" : "Account");
      setLastUsedSourceId(input.accountId ?? null);
      setIsDuplicatingTransaction(false);
      setPendingBalanceConfirmation(null);
      setDuplicateMatch(null); setDuplicateWarningShown(false);
      setAmount(""); setTitle(""); setCategory(""); setSplitExpense(false); setAllocationDrafts([]); setNotes("");
      setEditingTransactionId(null); setShowTransactionForm(false); setAccountAddMoneyTargetId(null); setFormError("");
      return true;
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Check the transaction details.");
      return false;
    }
  }

  function submitTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const input: Omit<Transaction, "id"> = {
        kind: transactionKind, amount: Number(amount), date, title, category, accountId: sourceId, notes: notes.trim(),
        ...(transactionKind === "Expense" && splitExpense ? { allocations: allocationDrafts.map((item) => ({ category: item.category, amount: Number(item.amount) })) as CategoryAllocation[] } : {}),
        ...(transactionKind === "Transfer" ? { toAccountId: destinationId } : {
          paymentMode: transactionKind === "Expense" || transactionKind === "Income" ? paymentMode : "Account" as const,
        }),
      };
      // Run existing structural/account/payment validation first; the assessment is the DEC-050 balance decision.
      const validated = createTransaction(input, accounts, editingTransactionId
        ? transactions.filter((item) => item.id !== editingTransactionId) : transactions, true);
      const normalizedTitle = input.title.trim().toLocaleLowerCase().replace(/\s+/g, " ");
      const possibleDuplicate = transactions.find((item) => item.id !== editingTransactionId
        && !item.systemManaged && !item.linkedRecordType
        && item.kind === input.kind && item.amount === input.amount && item.date === input.date
        && item.accountId === input.accountId && (item.toAccountId ?? null) === (input.toAccountId ?? null)
        && (item.paymentMode ?? "Account") === (input.paymentMode ?? "Account")
        && item.title.trim().toLocaleLowerCase().replace(/\s+/g, " ") === normalizedTitle);
      if (possibleDuplicate && !duplicateWarningShown) {
        setDuplicateMatch(possibleDuplicate);
        setDuplicateWarningShown(true);
        return;
      }
      setDuplicateMatch(null);
      setDuplicateWarningShown(false);
      if (transactionKind === "Expense" || transactionKind === "Investment" || transactionKind === "Transfer") {
        const result = assessDraftBalance(input, editingTransactionId ?? validated.id);
        if (result.status === "review-required") {
          setFormError(result.message);
          return;
        }
        if (result.status === "invalid") {
          setFormError(result.assessment.issues[0]?.message ?? "This transaction cannot be assessed. Review its account details.");
          return;
        }
        if (result.status === "confirmation-required") {
          setPendingBalanceConfirmation({ input, assessment: result.assessment, editingId: editingTransactionId });
          setShowTransactionForm(false);
          setFormError("");
          return;
        }
      }
      persistTransactionDraft(input, editingTransactionId, true);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Check the transaction details.");
    }
  }

  function confirmNegativeBalanceTransaction() {
    if (!pendingBalanceConfirmation) return;
    const pending = pendingBalanceConfirmation;
    const candidateId = pending.editingId ?? pending.assessment.transactionId;
    const result = assessDraftBalance(pending.input, candidateId);
    if (result.status === "review-required") {
      setPendingBalanceConfirmation(null);
      setFormError(result.message);
      setShowTransactionForm(true);
      return;
    }
    if (result.status === "invalid") {
      setPendingBalanceConfirmation(null);
      setFormError(result.assessment.issues[0]?.message ?? "This transaction can no longer be assessed safely.");
      setShowTransactionForm(true);
      return;
    }
    if (result.status === "confirmation-required" && (
      result.assessment.sourceBalanceBeforeMinor !== pending.assessment.sourceBalanceBeforeMinor
      || result.assessment.sourceBalanceAfterMinor !== pending.assessment.sourceBalanceAfterMinor
    )) {
      setPendingBalanceConfirmation({ ...pending, assessment: result.assessment });
      return;
    }
    // The D3 assessment is authoritative here; do not re-run the legacy balance guard.
    persistTransactionDraft(pending.input, pending.editingId, true);
  }

  function cancelNegativeBalanceConfirmation() {
    setPendingBalanceConfirmation(null);
    setShowTransactionForm(true);
  }

  function removeTransaction(transaction: Transaction) {
    if (transaction.systemManaged || transaction.linkedRecordType) {
      setFormError("This transaction is managed by a linked feature and cannot be deleted here.");
      return;
    }
    if (!window.confirm(`Delete “${transaction.title}”? This will update the account balance and cannot be undone.`)) return;
    try {
      setTransactions((current) => deleteTransaction(transaction.id, current));
      if (expandedTransactionId === transaction.id) setExpandedTransactionId(null);
      setFormError("");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "This transaction could not be deleted.");
    }
  }

  function toggleTransactionSelection(transactionId: string) {
    setSelectedTransactionIds((current) => current.includes(transactionId) ? current.filter((id) => id !== transactionId) : [...current, transactionId]);
  }

  function toggleAllVisibleTransactions() {
    const visibleIds = eligibleVisibleTransactions.map((transaction) => transaction.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedTransactionIds.includes(id));
    setSelectedTransactionIds((current) => allSelected ? current.filter((id) => !visibleIds.includes(id)) : Array.from(new Set([...current, ...visibleIds])));
  }

  function applyBulkCategory() {
    if (!bulkCategory || selectedEligibleTransactions.length === 0 || selectedTransactionKinds.length !== 1 || selectedTransactionKinds[0] === "Transfer" || selectedEligibleTransactions.some((transaction) => transaction.allocations?.length || !transactionCategories[transaction.kind as Exclude<TransactionKind, "Transfer">]?.includes(bulkCategory))) return;
    const ids = new Set(selectedEligibleTransactions.map((transaction) => transaction.id));
    const changed = setTransactions((current) => current.map((transaction) => ids.has(transaction.id) ? { ...transaction, category: bulkCategory } : transaction), `Bulk category update: ${bulkCategory}`);
    if (changed) { setSelectedTransactionIds([]); setBulkCategory(""); }
  }

  function deleteSelectedTransactions() {
    const ids = new Set(selectedEligibleTransactions.map((transaction) => transaction.id));
    if (ids.size === 0) return;
    if (!window.confirm(`Delete ${ids.size} selected transaction${ids.size === 1 ? "" : "s"}? Account balances will be recalculated. This cannot be undone.`)) return;
    const changed = setTransactions((current) => current.filter((transaction) => !ids.has(transaction.id)), "Bulk delete selected transactions");
    if (changed) { setSelectedTransactionIds([]); setExpandedTransactionId(null); }
  }

  function exportSelectedTransactions() {
    const rows = selectedEligibleTransactions;
    if (!rows.length) return;
    const escapeCsv = (value: unknown) => '"' + String(value ?? '').split('"').join('""') + '"';
    const header = ["Date", "Type", "Description", "Category", "Category allocations", "Amount (INR)", "Source account", "Destination account", "Payment mode", "Notes"];
    const body = rows.map((transaction) => [transaction.date, transaction.kind, transaction.title, transaction.category, (transaction.allocations ?? []).map((item) => `${item.category}: ${item.amount.toFixed(2)}`).join("; "), transaction.amount, accounts.find((item) => item.id === transaction.accountId)?.name ?? "", accounts.find((item) => item.id === transaction.toAccountId)?.name ?? "", transaction.paymentMode ?? "Account", transaction.notes ?? ""]);
    const csv = [header, ...body].map((row) => row.map(escapeCsv).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `my-money-selected-transactions-${today}.csv`; anchor.click(); URL.revokeObjectURL(url);
  }

  function rememberSearch() {
    const value = query.trim();
    if (!value) return;
    setRecentSearches((current) => [value, ...current.filter((item) => item.toLocaleLowerCase() !== value.toLocaleLowerCase())].slice(0, 5));
  }

  function adjustmentsFor(accountId: string, asOf = today) {
    return cashAdjustments.filter((item) => item.accountId === accountId && item.date <= asOf);
  }
  const currentWorkspace = getWorkspaceSnapshot();
  const currentBalanceProjection = useMemo(() => deriveWorkspaceAccountBalances({
    accounts,
    transactions,
    cashAdjustments,
    lendingLoans: currentWorkspace.lendingLoans,
    lendingPoolFunds: currentWorkspace.lendingPoolFunds,
    lendingPoolAdjustments: currentWorkspace.lendingPoolAdjustments,
    lendingPoolOpeningBalance: currentWorkspace.lendingPoolOpeningBalance,
    asOfDate: today,
  }), [workspaceRevision, accounts, transactions, cashAdjustments, currentWorkspace.lendingLoans, currentWorkspace.lendingPoolFunds, currentWorkspace.lendingPoolAdjustments, currentWorkspace.lendingPoolOpeningBalance]);

  function projectionOn(asOf = today) {
    if (asOf === today) return currentBalanceProjection;
    const workspace = getWorkspaceSnapshot();
    return deriveWorkspaceAccountBalances({
      accounts: workspace.accounts,
      transactions: workspace.transactions,
      cashAdjustments: workspace.cashAdjustments,
      lendingLoans: workspace.lendingLoans,
      lendingPoolFunds: workspace.lendingPoolFunds,
      lendingPoolAdjustments: workspace.lendingPoolAdjustments,
      lendingPoolOpeningBalance: workspace.lendingPoolOpeningBalance,
      asOfDate: asOf,
    });
  }
  function balanceOn(account: Account, asOf = today) {
    return projectionOn(asOf).balances.get(account.id) ?? 0;
  }
  function breakdownOn(account: Account, asOf = today) {
    return projectionOn(asOf).breakdowns.get(account.id);
  }
  const bankTotal = accounts.filter((account) => account.type !== "Cash").reduce((sum, account) => sum + balanceOn(account), 0);
  const cashTotal = accounts.filter((account) => account.type === "Cash").reduce((sum, account) => sum + balanceOn(account), 0);
  const visibleAccounts = useMemo(() => {
    const term = accountQuery.trim().toLocaleLowerCase();
    const withBalances = accounts.map((account) => ({ account, balance: balanceOn(account) }))
      .filter(({ account }) => [account.name, account.institution, account.type, account.purpose].join(" ").toLocaleLowerCase().includes(term));
    return withBalances.sort((a, b) => accountSort === "name-asc" ? a.account.name.localeCompare(b.account.name) : accountSort === "balance-asc" ? a.balance - b.balance || a.account.name.localeCompare(b.account.name) : b.balance - a.balance || a.account.name.localeCompare(b.account.name))
      .map(({ account }) => account);
  }, [accounts, accountQuery, accountSort, workspaceRevision]);

  // Summaries ignore list filters and use canonical records; future entries and transfers are excluded.
  const activitySummaryRange = getActivityDateRange(periodFilter, today, appliedDateFrom, appliedDateTo);
  const previousActivitySummaryRange = getPreviousActivityDateRange(periodFilter, activitySummaryRange);
  const summarizeRange = (range: DateRange | null) => transactions.reduce((totals, transaction) => {
    if (transaction.date > today || (range && (transaction.date < range.from || transaction.date > range.to))) return totals;
    if (transaction.kind === "Income") totals.income += transaction.amount;
    if (transaction.kind === "Expense") totals.expenses += transaction.amount;
    if (transaction.kind === "Investment") totals.invested += transaction.amount;
    return totals;
  }, { income: 0, expenses: 0, invested: 0 });
  const activitySummary = periodFilter === "Custom" && !activitySummaryRange ? { income: 0, expenses: 0, invested: 0 } : summarizeRange(activitySummaryRange);
  const previousActivitySummary = previousActivitySummaryRange ? summarizeRange(previousActivitySummaryRange) : null;
  const comparisonLabel = periodFilter === "Today" ? "vs yesterday" : periodFilter === "This week" ? "vs previous week" : periodFilter === "This month" ? "vs same days last month" : periodFilter === "All" ? "" : periodFilter === "Custom" ? "vs previous period" : "vs previous month";
  function toggleSummaryFilter(kind: "Income" | "Expense") { setKindFilter((current) => current === kind ? "All" : kind); setShowActivityFilters(true); }
  function saveCashAdjustment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const account = accounts.find((item) => item.id === selectedAccount);
    const value = Number(adjustmentAmount);
    if (!account) { setFormError("Choose an account before recording a balance adjustment."); return; }
    if (!Number.isFinite(value) || value <= 0 || Math.abs(value * 100 - Math.round(value * 100)) > 1e-7 || !adjustmentReason.trim() || !adjustmentDate || adjustmentDate > today || (account.openingDate && adjustmentDate < account.openingDate)) { setFormError("Enter a valid amount (up to two decimal places), date and reason. The date must be within the account active period."); return; }
    if (adjustmentDirection === "decrease" && value > balanceOn(account, adjustmentDate)) { setFormError("This decrease cannot make the account balance negative on that date."); return; }
    const saved = setCashAdjustments((items) => [...items, { id: `adj-${Date.now()}`, accountId: account.id, date: adjustmentDate, direction: adjustmentDirection, amount: value, reason: adjustmentReason.trim() }], adjustmentReason.trim());
    if (!saved) return;
    setAdjustmentAmount(""); setAdjustmentReason(""); setAdjustmentDate(today); setAdjustmentDirection("increase"); setCashAdjustmentOpen(false); setFormError("");
  }
  function saveReconciliation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const account = accounts.find((item) => item.id === selectedAccount);
    const actual = Number(actualBalance);
    if (!account || !account.openingDate || !reconciliationDate || reconciliationDate > today || reconciliationDate < account.openingDate || actualBalance.trim() === "" || !Number.isFinite(actual) || actual < 0) { setFormError("Enter a valid statement/count date and non-negative actual balance."); return; }
    const app = balanceOn(account, reconciliationDate);
    setReconciliations((items) => [...items, { id: `rec-${Date.now()}`, accountId: account.id, date: reconciliationDate, actualBalance: actual, appBalance: app, difference: actual - app }]);
    setActualBalance(""); setReconciliationDate(today); setReconciliationOpen(false); setFormError("");
  }
  const sourceAccount = accounts.find((account) => account.id === sourceId);
  const destinationAccount = accounts.find((account) => account.id === destinationId);

  return <section className="section-workspace transactions-workspace">
    <div className="section-heading"><p className="eyebrow">{mode === "accounts" ? "WHERE YOUR MONEY LIVES" : "YOUR MONEY MOVEMENT"}</p><h1>{mode === "accounts" ? "Accounts" : "Activity"}</h1><p className="welcome-copy">{mode === "accounts" ? "Manage accounts and keep your Cash Wallet separate." : "Search and review income, expenses, investments and transfers."}</p></div>
    {mode === "activity" && <section className="tw-activity-summary" aria-label="Activity summary">
      <button className={`tw-activity-summary-card ${kindFilter === "Income" ? "is-selected" : ""}`} type="button" aria-label="Filter activity by income" aria-pressed={kindFilter === "Income"} onClick={() => toggleSummaryFilter("Income")}>
        <span>INCOME</span><strong className="tw-positive">{formatMoney(activitySummary.income)}</strong><small>Recorded inflows</small>
        {previousActivitySummary && <small className="tw-summary-comparison">{formatMoney(previousActivitySummary.income)} {comparisonLabel} · {formatPeriodChange(activitySummary.income, previousActivitySummary.income)}</small>}
      </button>
      <button className={`tw-activity-summary-card ${kindFilter === "Expense" ? "is-selected" : ""}`} type="button" aria-label="Filter activity by expenses" aria-pressed={kindFilter === "Expense"} onClick={() => toggleSummaryFilter("Expense")}>
        <span>EXPENSES</span><strong>{formatMoney(activitySummary.expenses)}</strong><small>Recorded outflows</small>
        {previousActivitySummary && <small className="tw-summary-comparison">{formatMoney(previousActivitySummary.expenses)} {comparisonLabel} · {formatPeriodChange(activitySummary.expenses, previousActivitySummary.expenses)}</small>}
      </button>
      <article className="tw-activity-summary-card"><span>INVESTED</span><strong>{formatMoney(activitySummary.invested)}</strong><small>Investment contributions</small>
        {previousActivitySummary && <small className="tw-summary-comparison">{formatMoney(previousActivitySummary.invested)} {comparisonLabel} · {formatPeriodChange(activitySummary.invested, previousActivitySummary.invested)}</small>}
      </article>
    </section>}
    {mode === "accounts" && <section className="tw-account-overview" aria-label="Account balance overview">
      <article className="tw-balance-card tw-balance-total tw-account-overview-tile">
        <div className="tw-account-overview-heading"><span>Total account balance</span><span className="tw-account-overview-eyebrow">Accounts overview</span></div>
        <strong className="tw-account-overview-total">{formatMoney(bankTotal + cashTotal)}</strong>
        <div className="tw-account-overview-breakdown">
          <div><span>Bank & other accounts</span><strong>{formatMoney(bankTotal)}</strong></div>
          <div><span>Cash Wallet</span><strong>{formatMoney(cashTotal)}</strong></div>
        </div>
        <div className="tw-account-overview-stats" aria-label="Account summary">
          <div><strong>{accounts.length}</strong><span>Accounts</span></div>
          <div><strong>{new Set(accounts.map((account) => account.purpose.trim().toLocaleLowerCase()).filter(Boolean)).size}</strong><span>Purposes</span></div>
        </div>
      </article>
    </section>}
    {mode === "accounts" && <div className="tw-account-add-row"><button className="ds-button ds-button--primary" type="button" onClick={() => { setShowAccountForm((value) => !value); setFormError(""); }}>＋ Add account</button></div>}
    <div className="tw-toolbar">
      <div><h2>{mode === "accounts" ? "Your accounts" : "Transaction activity"}</h2><p>Synthetic staging workspace · saved in this browser</p></div>
      <div className="tw-actions">
        {mode === "activity" && <button className="ds-button ds-button--primary" type="button" onClick={() => { if (showTransactionForm) cancelTransactionForm(); else { const preferredSources = accounts.filter((account) => lastUsedPaymentMode === "Cash" ? account.type === "Cash" : account.type !== "Cash"); const preferredSource = preferredSources.find((account) => account.id === lastUsedSourceId) ?? preferredSources[0]; setPendingBalanceConfirmation(null); setEditingTransactionId(null); setIsDuplicatingTransaction(false); setTransactionKind("Expense"); setPaymentMode(lastUsedPaymentMode); setSourceId(preferredSource?.id ?? ""); setAmount(""); setDate(today); setTitle(""); setCategory(transactionCategories.Expense[0]); setNotes(""); setShowTransactionForm(true); setFormError(""); } }}>＋ Add transaction</button>}
      </div>
    </div>
    {storageMessage && <p className="tw-error" role="alert">Staging storage issue: {storageMessage}</p>}{formError && <p className="tw-error" role="alert">{formError}</p>}
    {mode === "accounts" && showAccountForm && <form className="tw-form" onSubmit={submitAccount}>
      <div className="tw-form-heading"><h3>New account</h3><Badge tone="info">Preview only</Badge></div>
      <section className="tw-form-section" aria-label="Account essentials">
        <h4>Account essentials</h4>
        <div className="tw-form-grid">
          <label>Account name<input className="ds-input" value={accountName} onChange={(event) => setAccountName(event.target.value)} placeholder="e.g. Salary account" /></label>
          <label>Account type<select className="ds-input" value={accountType} onChange={(event) => setAccountType(event.target.value as AccountType)}><option>Savings</option><option>Current</option><option>Cash</option><option>Investment</option></select></label>
          {accountType !== "Cash" && <label>Bank<select className="ds-input" value={institution} onChange={(event) => setInstitution(event.target.value)}>{banks.map((bank) => <option key={bank}>{bank}</option>)}</select></label>}
          {accountType !== "Cash" && institution === "Other" && <label>Custom bank name<input className="ds-input" value={customInstitution} onChange={(event) => setCustomInstitution(event.target.value)} placeholder="Enter bank name" required /></label>}
          {accountType !== "Cash" && <div className="tw-bank-preview"><BankMark institution={institution === "Other" ? "Other" : institution} /><span><strong>{institution === "Other" ? customInstitution || "Custom bank" : institution}</strong><small>Bank logo preview</small></span></div>}
        </div>
      </section>
      <section className="tw-form-section" aria-label="Opening balance">
        <h4>Opening balance</h4>
        <div className="tw-form-grid">
          <label>Opening balance (₹)<input className="ds-input" type="number" min="0" step="0.01" value={openingBalance} onChange={(event) => setOpeningBalance(event.target.value)} required /></label>
          {accountType === "Cash" && <label>Opening balance date<input className="ds-input" type="date" max={today} value={openingDate} onChange={(event) => setOpeningDate(event.target.value)} required /></label>}
        </div>
        <p className="tw-form-hint">This starting amount anchors the account balance history. Cash Wallet remains a separate payment wallet.</p>
      </section>
      <section className="tw-form-section" aria-label="Purpose and notes">
        <h4>Purpose & notes</h4>
        <div className="tw-form-grid">
          <label>Purpose<select className="ds-input" value={accountPurposeOther ? "Other" : accountPurpose} onChange={(event) => { const value = event.target.value; setAccountPurposeOther(value === "Other"); if (value !== "Other") setAccountPurpose(value); }}><option value="">Select purpose</option>{accountPurposeSuggestions.map((purpose) => <option key={purpose} value={purpose}>{purpose}</option>)}<option value="Other">Other</option></select></label>{accountPurposeOther && <label>Custom purpose<input className="ds-input" value={accountCustomPurpose} onChange={(event) => setAccountCustomPurpose(event.target.value)} placeholder="Enter a purpose" /></label>}
          <label>Notes (optional)<textarea className="ds-input" value={accountNotes} onChange={(event) => setAccountNotes(event.target.value)} rows={3} /></label>
        </div>
      </section>
      <div className="tw-form-actions"><button className="ds-button ds-button--ghost" type="button" onClick={() => setShowAccountForm(false)}>Cancel</button><button className="ds-button ds-button--primary" type="submit">Save account</button></div>
    </form>}
    {mode === "accounts" && editingAccountId && <form className="tw-form" onSubmit={submitAccountEdit}>
      <div className="tw-form-heading"><h3>Edit account details</h3><Badge tone="info">Preview only</Badge></div>
      <div className="tw-form-grid">
        <label>Account name<input className="ds-input" value={editAccountName} onChange={(event) => setEditAccountName(event.target.value)} maxLength={80} required /></label>
        <label>Purpose<select className="ds-input" value={editAccountPurposeOther ? "Other" : editAccountPurpose} onChange={(event) => { setEditAccountPurposeOther(event.target.value === "Other"); if (event.target.value !== "Other") setEditAccountPurpose(event.target.value); }}><option value="">Select purpose</option>{accountPurposeSuggestions.map((purpose) => <option key={purpose} value={purpose}>{purpose}</option>)}{!accountPurposeSuggestions.includes(editAccountPurpose) && !editAccountPurposeOther && <option value={editAccountPurpose}>{editAccountPurpose} (existing)</option>}<option value="Other">Other</option></select></label>{editAccountPurposeOther && <label>Custom purpose<input className="ds-input" value={editAccountCustomPurpose} onChange={(event) => setEditAccountCustomPurpose(event.target.value)} placeholder="Enter a purpose" required /></label>}
        <label>Notes (optional)<textarea className="ds-input" value={editAccountNotes} onChange={(event) => setEditAccountNotes(event.target.value)} rows={3} /></label>
      </div>
      <p className="tw-form-hint">Bank, account type, opening balance and opening date are kept unchanged to protect existing transaction history and balance calculations.</p>
      <div className="tw-form-actions"><button className="ds-button ds-button--ghost" type="button" onClick={() => setEditingAccountId(null)}>Cancel</button><button className="ds-button ds-button--primary" type="submit">Save details</button></div>
    </form>}
    {mode === "accounts" && <section className="tw-account-tools" aria-label="Find accounts"><label>Search accounts<input className="ds-input" type="search" value={accountQuery} onChange={(event) => setAccountQuery(event.target.value)} placeholder="Name, bank, type or purpose" /></label><label>Sort by<select className="ds-input" aria-label="Sort accounts" value={accountSort} onChange={(event) => setAccountSort(event.target.value as "balance-desc" | "balance-asc" | "name-asc")}><option value="balance-desc">Highest balance</option><option value="balance-asc">Lowest balance</option><option value="name-asc">Name A–Z</option></select></label><span className="tw-account-result-count">{visibleAccounts.length} of {accounts.length} accounts</span></section>}
    {mode === "accounts" && <div className="tw-account-list">{visibleAccounts.length ? visibleAccounts.map((account) => <article className="tw-account-card" key={account.id}>
      <div className="tw-account-icon">{<BankMark institution={account.institution} cash={account.type === "Cash"} />}</div>
      <div className="tw-account-main"><div className="tw-account-name"><strong>{account.name}</strong><Badge tone={account.type === "Cash" ? "positive" : "neutral"}>{account.type === "Cash" ? "Cash Wallet" : account.type}</Badge></div><small>{account.institution} · Opening {formatMoney(account.openingBalance)}</small></div>
      <div className="tw-account-value"><strong>{formatMoney(balanceOn(account))}</strong><div className="tw-account-actions"><button type="button" onClick={() => { setSelectedAccount(selectedAccount === account.id ? null : account.id); setShowAllAccountActivity(false); setAccountActivityQuery(""); setAccountActivityDirection("all"); setExpandedAccountActivityId(null); }} aria-expanded={selectedAccount === account.id}>Details</button><button type="button" onClick={() => startEditAccount(account)}>Edit</button><button type="button" onClick={() => removeAccount(account)}>Delete</button></div></div>
      {selectedAccount === account.id && <div className="tw-account-detail-panel">
        <div className="tw-account-detail-grid"><span>Opening date<strong>{account.openingDate ?? "Needs review"}</strong></span><span>Purpose: {account.purpose}</span><span>Notes: {account.notes || "—"}</span><span>Current balance<strong>{formatMoney(balanceOn(account))}</strong></span></div>
        {(() => { const breakdown = breakdownOn(account); return breakdown && <details className="tw-balance-breakdown-detail">
          <summary>Balance breakdown</summary>
          <div className="tw-balance-breakdown-grid">
            <span>Opening balance<strong>{formatMoney(breakdown.opening)}</strong></span>
            <span>Income<strong>+{formatMoney(breakdown.income)}</strong></span>
            <span>Outflows<strong>−{formatMoney(breakdown.outflows)}</strong></span>
            <span>Transfers in<strong>+{formatMoney(breakdown.transferIn)}</strong></span>
            <span>Transfers out<strong>−{formatMoney(breakdown.transferOut)}</strong></span>
            <span>Principal lent<strong>−{formatMoney(breakdown.lentPrincipal)}</strong></span>
            <span>Principal repaid<strong>+{formatMoney(breakdown.repaidPrincipal)}</strong></span>
            <span>Pool funding<strong>−{formatMoney(breakdown.poolFunding)}</strong></span>
            <span>Balance adjustments<strong>{breakdown.cashAdjustments < 0 ? "−" : "+"}{formatMoney(Math.abs(breakdown.cashAdjustments))}</strong></span>
            <span>Calculated balance<strong>{formatMoney(breakdown.calculated)}</strong></span>
          </div>
          {breakdown.undated > 0 && <p>{breakdown.undated} linked record(s) have no valid date and are not included.</p>}
        </details>; })()}
        {currentBalanceProjection.issues.filter((issue) => issue.accountId === account.id || (issue.source === "account" && issue.recordId === account.id)).length > 0 && <section className="tw-projection-issues" aria-label="Balance items needing review">
          <h4>Balance items needing review</h4>
          <p>Some linked records need attention. Depending on the issue, a movement may be excluded or retained using legacy-compatible balance treatment. Review the source record before relying on this figure.</p>
          <ul>{currentBalanceProjection.issues.filter((issue) => issue.accountId === account.id || (issue.source === "account" && issue.recordId === account.id)).map((issue, index) => <li key={issue.source + ":" + issue.recordId + ":" + (issue.code ?? issue.field ?? index)}><span>{issue.message}</span><small>{issue.source} · {issue.recordId}{issue.field ? " · " + issue.field : issue.code ? " · " + issue.code : ""}</small></li>)}</ul>
        </section>}
        <div className="tw-account-detail-actions">
          <button className="ds-button ds-button--primary" type="button" onClick={() => startAddMoney(account)}>＋ Add money</button>
          <button className="ds-button ds-button--secondary" type="button" onClick={() => { setCashAdjustmentOpen((open) => !open); setReconciliationOpen(false); setAdjustmentDate(today); setFormError(""); }}>Adjust balance</button>
          <button className="ds-button ds-button--secondary" type="button" onClick={() => { setReconciliationOpen((open) => !open); setCashAdjustmentOpen(false); setFormError(""); }}>Reconcile balance</button>
        </div>
        {cashAdjustmentOpen && <form className="tw-subform" onSubmit={saveCashAdjustment}><h4>Balance adjustment</h4><p>Correct the account balance for small unrecorded movements or a counted-balance difference. This does not create income, an expense or a transfer.</p><div className="tw-form-grid"><label>Adjustment<select className="ds-input" value={adjustmentDirection} onChange={(event) => setAdjustmentDirection(event.target.value as "increase" | "decrease")}><option value="increase">Increase balance</option><option value="decrease">Decrease balance</option></select></label><label>Amount (₹)<input className="ds-input" type="number" min="0.01" step="0.01" value={adjustmentAmount} onChange={(event) => setAdjustmentAmount(event.target.value)} required /></label><label className="tw-transaction-date-field">Date<input className="ds-input" type="date" min={account.openingDate ?? undefined} max={today} value={adjustmentDate} onChange={(event) => setAdjustmentDate(event.target.value)} required /></label><label>Reason (required)<input className="ds-input" maxLength={500} value={adjustmentReason} onChange={(event) => setAdjustmentReason(event.target.value)} required placeholder="e.g. Small unrecorded expenses" /></label></div><div className="tw-form-actions"><button className="ds-button ds-button--primary" type="submit">Save balance adjustment</button><button className="ds-button ds-button--ghost" type="button" onClick={() => setCashAdjustmentOpen(false)}>Cancel</button></div></form>}
        {reconciliationOpen && <form className="tw-subform" onSubmit={saveReconciliation}><h4>Account reconciliation</h4><p>Compare the app balance with your statement or physical count. Saving this comparison does not alter transactions or the account balance.</p><div className="tw-form-grid"><label>Statement / count date<input className="ds-input" type="date" min={account.openingDate ?? undefined} max={today} value={reconciliationDate} onChange={(event) => setReconciliationDate(event.target.value)} required /></label><label>Actual closing balance (₹)<input className="ds-input" type="number" min="0" step="0.01" value={actualBalance} onChange={(event) => setActualBalance(event.target.value)} required /></label></div>{actualBalance !== "" && Number.isFinite(Number(actualBalance)) && <div className="tw-reconcile-preview">
          <p>App balance: <strong>{formatMoney(balanceOn(account, reconciliationDate))}</strong> · Difference: <strong>{formatMoney(Number(actualBalance) - balanceOn(account, reconciliationDate))}</strong></p>
          {(() => { const breakdown = breakdownOn(account, reconciliationDate); return breakdown && <details><summary>View calculation breakdown for {reconciliationDate}</summary>
            <div className="tw-balance-breakdown-grid">
              <span>Opening<strong>{formatMoney(breakdown.opening)}</strong></span>
              <span>Income<strong>+{formatMoney(breakdown.income)}</strong></span>
              <span>Outflows<strong>−{formatMoney(breakdown.outflows)}</strong></span>
              <span>Transfers in / out<strong>+{formatMoney(breakdown.transferIn)} / −{formatMoney(breakdown.transferOut)}</strong></span>
              <span>Principal lent / repaid<strong>−{formatMoney(breakdown.lentPrincipal)} / +{formatMoney(breakdown.repaidPrincipal)}</strong></span>
              <span>Pool funding<strong>−{formatMoney(breakdown.poolFunding)}</strong></span>
              <span>Balance adjustments<strong>{formatMoney(breakdown.cashAdjustments)}</strong></span>
              <span>Calculated<strong>{formatMoney(breakdown.calculated)}</strong></span>
            </div>
            {breakdown.undated > 0 && <small>{breakdown.undated} linked record(s) without a valid date are excluded.</small>}
          </details>; })()}
        </div>}<div className="tw-form-actions"><button className="ds-button ds-button--primary" type="submit">Save reconciliation</button><button className="ds-button ds-button--ghost" type="button" onClick={() => setReconciliationOpen(false)}>Cancel</button></div></form>}
        <div className="tw-detail-history"><h4>Balance adjustment history</h4>{adjustmentsFor(account.id).length ? adjustmentsFor(account.id).slice().sort((a,b)=>b.date.localeCompare(a.date)).map((item) => <div key={item.id}><span>{item.date} · {item.reason}</span><strong>{item.direction === "increase" ? "+" : "−"}{formatMoney(item.amount)}</strong><button className="ds-button ds-button--ghost" type="button" aria-label={`Delete adjustment ${item.date} ${formatMoney(item.amount)}`} onClick={() => removeBalanceAdjustment(account, item)}>Delete</button></div>) : <p>No adjustments recorded.</p>}</div>
        <div className="tw-detail-history"><h4>Reconciliation history</h4>{reconciliations.filter((item) => item.accountId === account.id).slice().sort((a,b)=>b.date.localeCompare(a.date)).map((item) => <div key={item.id}><span>{item.date} · Actual {formatMoney(item.actualBalance)} · App {formatMoney(item.appBalance)}</span><strong>{item.difference > 0 ? "+" : ""}{formatMoney(item.difference)}</strong></div>)}{!reconciliations.some((item) => item.accountId === account.id) && <p>No reconciliations saved.</p>}</div>
        {(() => {
          const transactionMovements = transactions.filter((item) => item.accountId === account.id || item.toAccountId === account.id).map((item) => {
            const isDestination = item.kind === "Transfer" && item.toAccountId === account.id;
            const isIncome = item.kind === "Income";
            return { id: item.id, date: item.date, title: item.title, kind: item.kind, amount: item.amount, direction: isIncome || isDestination ? "inflow" as const : "outflow" as const, detail: [...(item.allocations?.length ? item.allocations.map((allocation) => `${allocation.category}: ${formatMoney(allocation.amount)}`) : [item.category]), `Payment mode: ${item.paymentMode ?? "Account"}`, item.notes ? `Notes: ${item.notes}` : ""].filter(Boolean).join(" · ") };
          });
          const lendingMovements = lendingActivity.filter((item) => item.accountId === account.id).map((item) => ({
            id: item.id, date: item.date, title: item.title, kind: "Lending", amount: item.amount, direction: item.direction, detail: `Lending principal · ${item.category} · Source: ${item.sourceRecordType}`,
          }));
          const recentMovements = [...transactionMovements, ...lendingMovements].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
          const normalizedActivityQuery = accountActivityQuery.trim().toLocaleLowerCase();
          const searchedMovements = normalizedActivityQuery
            ? recentMovements.filter((item) => [item.date, item.title, item.kind].join(" ").toLocaleLowerCase().includes(normalizedActivityQuery))
            : recentMovements;
          const matchingMovements = accountActivityDirection === "all"
            ? searchedMovements
            : searchedMovements.filter((item) => item.direction === accountActivityDirection);
          const displayedMovements = matchingMovements.slice(0, showAllAccountActivity ? matchingMovements.length : 5);
          const displayedMovementDays = displayedMovements.reduce<{ date: string; items: typeof displayedMovements }[]>((days, item) => {
            const day = days.find((entry) => entry.date === item.date);
            if (day) day.items.push(item);
            else days.push({ date: item.date, items: [item] });
            return days;
          }, []);
          return <div className="tw-detail-history"><h4>Recent account activity</h4><p>{normalizedActivityQuery || accountActivityDirection !== "all" ? `${matchingMovements.length} of ${recentMovements.length} linked money movements match` : `${recentMovements.length} linked money movements · latest 5 shown`}</p>{recentMovements.length > 5 && <><label className="tw-account-activity-search">Search activity<input className="ds-input" type="search" aria-label="Search account activity" placeholder="Description, date or type" value={accountActivityQuery} onChange={(event) => setAccountActivityQuery(event.target.value)} />{normalizedActivityQuery && <button className="tw-account-activity-toggle" type="button" onClick={() => setAccountActivityQuery("")}>Clear search</button>}</label><label className="tw-account-activity-direction">Show movements<select className="ds-input" aria-label="Filter account activity by direction" value={accountActivityDirection} onChange={(event) => setAccountActivityDirection(event.target.value as "all" | "inflow" | "outflow")}><option value="all">All movements</option><option value="inflow">Money in</option><option value="outflow">Money out</option></select></label></>}<div className="tw-account-activity-days">{displayedMovementDays.map((day) => <section className="tw-account-activity-day" key={day.date}><h5 className="tw-account-activity-day-heading">{new Date(day.date + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}<span>{day.items.length} {day.items.length === 1 ? "movement" : "movements"}</span></h5>{day.items.map((item) => <div className="tw-account-activity-row" key={item.id}><span>{item.date} · {item.title} · {item.kind}<button className="tw-account-movement-details" type="button" aria-expanded={expandedAccountActivityId === item.id} aria-label={`Details for ${item.title} ${item.date}`} onClick={() => setExpandedAccountActivityId(expandedAccountActivityId === item.id ? null : item.id)}>{expandedAccountActivityId === item.id ? "Hide details" : "Details"}</button>{expandedAccountActivityId === item.id && <small className="tw-account-activity-detail">{item.detail || item.kind}</small>}</span><strong className={item.direction === "inflow" ? "tw-positive" : "tw-negative"}>{item.direction === "inflow" ? "+" : "−"}{formatMoney(item.amount)}</strong></div>)}</section>)}</div>{recentMovements.length === 0 && <p>No linked activity yet.</p>}{recentMovements.length > 0 && matchingMovements.length === 0 && <p>No matching account activity.</p>}{matchingMovements.length > 5 && <button className="tw-account-activity-toggle" type="button" onClick={() => setShowAllAccountActivity((current) => !current)}>{showAllAccountActivity ? "Show latest 5" : `Show all activity (${matchingMovements.length})`}</button>}</div>;
        })()}
      </div>}
    </article>) : <div className="tw-empty"><strong>{accounts.length ? "No matching accounts" : "No accounts yet"}</strong><span>{accounts.length ? "Try another search term." : "Add an account to start tracking balances."}</span>{accountQuery && <button className="ds-button ds-button--ghost" type="button" onClick={() => setAccountQuery("")}>Clear search</button>}</div>}</div>}
    {mode === "activity" && <>
      <section className={`tw-activity-filters${showActivityFilters ? " is-expanded" : " is-collapsed"}`}>
        <div className="tw-filter-toolbar">
          <div className="tw-filter-status">
            <span className="tw-filter-count">{activityItems.length} {activityItems.length === 1 ? "item" : "items"}</span>
            {activeFilterCount > 0 && <span className="tw-active-filter-count">{activeFilterCount} active {activeFilterCount === 1 ? "filter" : "filters"}</span>}
          </div>
          <div className="tw-filter-toolbar-actions">
            {activeFilterCount > 0 && <button className="tw-filter-clear-compact" type="button" onClick={clearActivityFilters}>Clear</button>}
            <button className="tw-filter-toggle" type="button" aria-label={showActivityFilters ? "Collapse activity filters" : "Expand activity filters"} aria-expanded={showActivityFilters} onClick={() => setShowActivityFilters((current) => !current)}><span aria-hidden="true">☷</span><span className="tw-filter-chevron" aria-hidden="true">{showActivityFilters ? "⌃" : "⌄"}</span></button>
          </div>
        </div>
        <div className="tw-quick-periods" aria-label="Quick activity periods">
          {["Today", "This week", "This month", "Last month"].map((period) => <button key={period} type="button" className={periodFilter === period ? "is-active" : ""} aria-pressed={periodFilter === period} onClick={() => { setPeriodFilter(period); setFilterError(""); }}>{period}</button>)}
        </div>
        {showActivityFilters && <>
        <div className="tw-filter-grid">
          <label>Period<select className="ds-input" aria-label="Activity period" value={periodFilter} onChange={(event) => { setPeriodFilter(event.target.value); setFilterError(""); }}><option value="All">All time</option><option value="Today">Today</option><option value="This week">This week</option><option value="This month">This month</option><option value="Last month">Last month</option>{activityMonths.map((month) => <option key={month} value={month}>{new Date(month + "-01T00:00:00").toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</option>)}<option value="Custom">Custom date range</option></select></label>
          <label>Search<input className="ds-input" type="search" value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") rememberSearch(); }} placeholder="Description, notes, category, type, account or amount" /></label>
          {recentSearches.length > 0 && <div className="tw-recent-searches" aria-label="Recent searches"><span>Recent:</span>{recentSearches.map((item) => <button key={item} type="button" onClick={() => setQuery(item)}>{item}</button>)}<button type="button" className="tw-recent-clear" onClick={() => setRecentSearches([])}>Clear</button></div>}
          <label>Type<select className="ds-input" aria-label="Type filter" value={kindFilter} onChange={(event) => setKindFilter(event.target.value)}><option>All</option><option>Income</option><option>Expense</option><option>Investment</option><option>Transfer</option><option>Lending</option></select></label>
          <label>Account<select className="ds-input" aria-label="Account filter" value={accountFilter} onChange={(event) => setAccountFilter(event.target.value)}><option value="All">All accounts</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</select></label>
          <label>Payment source<select className="ds-input" aria-label="Payment source filter" value={paymentSourceFilter} onChange={(event) => setPaymentSourceFilter(event.target.value as "All" | "Account" | "Cash")}><option value="All">All sources</option><option value="Account">Bank & other accounts</option><option value="Cash">Cash Wallet</option></select></label>
          <fieldset className="tw-category-filter" aria-label="Category filter"><legend>Categories</legend><div className="tw-category-options">
            {activityCategories.map((item) => <label key={item}><input type="checkbox" checked={categoryFilters.includes(item)} onChange={(event) => setCategoryFilters((current) => event.target.checked ? [...current, item] : current.filter((value) => value !== item))} />{item}</label>)}
          </div>{categoryFilters.length > 0 && <button className="tw-category-clear" type="button" onClick={() => setCategoryFilters([])}>Clear categories ({categoryFilters.length})</button>}</fieldset>
          <label>Minimum amount (₹)<input className="ds-input" aria-label="Minimum amount" type="number" min="0" step="0.01" inputMode="decimal" value={minimumAmount} onChange={(event) => setMinimumAmount(event.target.value)} placeholder="No minimum" /></label>
          <label>Maximum amount (₹)<input className="ds-input" aria-label="Maximum amount" type="number" min="0" step="0.01" inputMode="decimal" value={maximumAmount} onChange={(event) => setMaximumAmount(event.target.value)} placeholder="No maximum" /></label>
        </div>
        {periodFilter === "Custom" && <div className="tw-date-range">
          <label>From date<input className="ds-input" aria-label="From date" type="date" max={today} value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} /></label>
          <label>To date<input className="ds-input" aria-label="To date" type="date" max={today} value={dateTo} onChange={(event) => setDateTo(event.target.value)} /></label>
          <button className="ds-button ds-button--secondary" type="button" onClick={applyActivityDateRange}>Apply range</button>
        </div>}
        {filterError && <p className="tw-error" role="alert">{filterError}</p>}
        <div className="tw-filter-summary"><button type="button" onClick={clearActivityFilters}>Clear filters</button></div>
        </>}
      </section>
    </>}
    {showTransactionForm && <form ref={transactionFormRef} className="tw-form tw-transaction-edit-form" onSubmit={submitTransaction}>
      <div className="tw-form-heading"><h3>{editingTransactionId ? "Edit transaction" : accountAddMoneyTargetId ? "Add money to account" : "New transaction"}</h3><Badge tone="info">Preview only</Badge></div>
      {duplicateMatch && <div className="tw-duplicate-warning" role="status" aria-live="polite"><strong>Possible duplicate found</strong><span>A matching {duplicateMatch.kind.toLowerCase()} already exists: {duplicateMatch.title} · {formatMoney(duplicateMatch.amount)} · {duplicateMatch.date}.</span><small>Check the existing entry. If this is intentional, choose Save anyway.</small></div>}
      <section className="tw-transaction-primary-fields" aria-label="Transaction essentials">
        <label>Type<select className="ds-input" value={transactionKind} onChange={(event) => { const nextKind = event.target.value as TransactionKind; setTransactionKind(nextKind); setCategory(nextKind === "Transfer" ? "" : transactionCategories[nextKind][0]); if (nextKind !== "Expense") { setSplitExpense(false); setAllocationDrafts([]); } if (nextKind !== "Income" && nextKind !== "Expense") setPaymentMode("Account"); if (accountAddMoneyTargetId) { const target = accounts.find((account) => account.id === accountAddMoneyTargetId); if (nextKind === "Transfer") { setSourceId(accounts.find((account) => account.id !== accountAddMoneyTargetId)?.id ?? ""); setDestinationId(accountAddMoneyTargetId); } else if (target) { setSourceId(target.id); setPaymentMode(target.type === "Cash" ? "Cash" : "Account"); } } }}>{accountAddMoneyTargetId ? <><option>Income</option><option>Transfer</option></> : <><option>Income</option><option>Expense</option><option>Investment</option><option>Transfer</option></>}</select></label>
        <label className="tw-transaction-amount-field">Amount (₹)<input className="ds-input" type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" required /></label>
        <label>Description<input className="ds-input" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What was this for?" required /></label>
        <label>Date<input className="ds-input" type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></label>
      </section>
      <section className="tw-transaction-routing-fields" aria-label="Category and account details">
        <div className="tw-transaction-section-heading"><strong>Category & account</strong><span>Where this transaction belongs</span></div>
        <div className="tw-form-grid">
          {(transactionKind === "Income" || transactionKind === "Expense") && <label>Payment mode<select className="ds-input" value={paymentMode} onChange={(event) => setPaymentMode(event.target.value as "Account" | "Cash")}><option value="Account">Account</option><option value="Cash">Cash</option></select></label>}
          {transactionKind !== "Transfer" && !splitExpense && <label>Category<select className="ds-input" value={category} onChange={(event) => setCategory(event.target.value)}>{transactionKind === "Expense" ? expenseCategoryGroups.map((group) => <optgroup key={group.label} label={group.label}>{group.categories.filter((option) => displayedCategoryOptions.includes(option)).map((option) => <option key={option} value={option}>{option}</option>)}</optgroup>) : displayedCategoryOptions.map((option) => <option key={option} value={option}>{option}{editingTransactionId && !categoryOptions.includes(option) ? " (existing)" : ""}</option>)}{transactionKind === "Expense" && displayedCategoryOptions.filter((option) => !transactionCategories.Expense.includes(option)).map((option) => <option key={option} value={option}>{option} (existing)</option>)}</select></label>}
          <label><span className="tw-picker-label">{transactionKind === "Transfer" ? "From account" : paymentMode === "Cash" ? "Cash Wallet" : "Account"} <BankMark institution={sourceAccount?.institution ?? ""} cash={sourceAccount?.type === "Cash"} /></span><select aria-label={transactionKind === "Transfer" ? "From account" : paymentMode === "Cash" ? "Cash Wallet" : "Account"} className="ds-input" value={sourceId} onChange={(event) => setSourceId(event.target.value)}><option value="">Select account</option>{sourceOptions.map((account) => <option key={account.id} value={account.id}>{account.name} · {account.institution} · {account.type}</option>)}</select>{sourceOptions.length === 0 && <small className="tw-form-hint">Add a {paymentMode === "Cash" ? "Cash Wallet" : "bank or other"} account first.</small>}</label>
          {transactionKind === "Transfer" && <label><span className="tw-picker-label">To account <BankMark institution={destinationAccount?.institution ?? ""} cash={destinationAccount?.type === "Cash"} /></span><select aria-label="To account" className="ds-input" value={destinationId} onChange={(event) => setDestinationId(event.target.value)}>{accounts.map((account) => <option key={account.id} value={account.id}>{account.name} · {account.institution} · {account.type}</option>)}</select></label>}
        </div>
      </section>
      {transactionKind === "Expense" && <section className="tw-split-expense" aria-label="Split expense across categories">
        <label className="tw-split-toggle"><input type="checkbox" checked={splitExpense} onChange={(event) => {
          const enabled = event.target.checked; setSplitExpense(enabled);
          setAllocationDrafts(enabled ? [{ category: "", amount: "" }, { category: "", amount: "" }] : []);
        }} />Split this expense across categories</label>
        {splitExpense && <>
          <p className="tw-form-hint">Keep this as one payment. Divide its total across the categories below.</p>
          {allocationDrafts.map((item, index) => <div className="tw-split-row" key={index}>
            <label>Category<select className="ds-input" aria-label={`Split category ${index + 1}`} value={item.category} onChange={(event) => setAllocationDrafts((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, category: event.target.value } : row))}>
              <option value="">Choose category</option>{expenseCategoryGroups.map((group) => <optgroup key={group.label} label={group.label}>{group.categories.map((option) => <option key={option} value={option} disabled={allocationDrafts.some((row, rowIndex) => rowIndex !== index && row.category.toLocaleLowerCase() === option.toLocaleLowerCase())}>{option}</option>)}</optgroup>)}{item.category && !transactionCategories.Expense.includes(item.category) && <option value={item.category}>{item.category} (existing)</option>}
            </select></label>
            <label>Amount (₹)<input className="ds-input" aria-label={`Split amount ${index + 1}`} type="number" min="0.01" step="0.01" inputMode="decimal" value={item.amount} onChange={(event) => setAllocationDrafts((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, amount: event.target.value } : row))} /></label>
            <button className="ds-button ds-button--ghost" type="button" aria-label={`Remove split row ${index + 1}`} disabled={allocationDrafts.length <= 2} onClick={() => setAllocationDrafts((current) => current.filter((_, rowIndex) => rowIndex !== index))}>Remove</button>
          </div>)}
          <button className="ds-button ds-button--secondary" type="button" disabled={allocationDrafts.length >= 8} onClick={() => setAllocationDrafts((current) => [...current, { category: "", amount: "" }])}>Add category</button>
          <div className="tw-split-summary" aria-live="polite"><span>Allocated <strong>{formatSplitMoney(allocatedMinor)}</strong> of {formatSplitMoney(expenseTotalMinor)}</span><span className={remainingMinor === 0 ? "is-balanced" : remainingMinor < 0 ? "is-over" : "is-remaining"}>{expenseTotalMinor <= 0 ? "Enter bill total" : remainingMinor === 0 ? "Fully allocated" : remainingMinor > 0 ? "Remaining " + formatSplitMoney(remainingMinor) : "Over by " + formatSplitMoney(Math.abs(remainingMinor))}</span></div>
          <p className="tw-form-hint">Add only categories that appear on this receipt. A single-category bill does not need splitting.</p>
        </>}
      </section>}
      <label className="tw-transaction-notes-field">Notes <span>Optional</span><input className="ds-input" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Add a note for future reference" /></label>
      <p className="tw-form-hint">{transactionKind === "Transfer" ? "Transfers move money between accounts. They do not count as income or expense." : paymentMode === "Cash" ? "Cash transactions are recorded against your Cash Wallet balance." : "Account transactions are recorded against a bank or other non-cash account."}</p>
      <div className="tw-form-actions"><button className="ds-button ds-button--ghost" type="button" onClick={cancelTransactionForm}>Cancel</button><button className="ds-button ds-button--primary" type="submit">{duplicateMatch && duplicateWarningShown ? "Save anyway" : editingTransactionId ? "Save changes" : "Save transaction"}</button></div>
    </form>}
    {pendingBalanceConfirmation && <section className="tw-balance-confirmation" role="alert" aria-live="assertive" aria-labelledby="tw-balance-warning-title">
      <div><p className="eyebrow">BALANCE WARNING</p><h3 id="tw-balance-warning-title">This transaction will make the account balance negative</h3>
        <p>Review the date-effective balance before deciding whether to record this transaction.</p></div>
      <div className="tw-balance-confirmation-grid">
        <span>Available before transaction<strong>{formatMoney((pendingBalanceConfirmation.assessment.sourceBalanceBeforeMinor ?? 0) / 100)}</strong></span>
        <span>Transaction amount<strong>{formatMoney((pendingBalanceConfirmation.assessment.candidateAmountMinor ?? 0) / 100)}</strong></span>
        <span>Projected source balance<strong className="tw-negative">{formatMoney((pendingBalanceConfirmation.assessment.sourceBalanceAfterMinor ?? 0) / 100)}</strong></span>
        {pendingBalanceConfirmation.assessment.destinationBalanceAfterMinor !== null && <span>Projected destination balance<strong>{formatMoney(pendingBalanceConfirmation.assessment.destinationBalanceAfterMinor / 100)}</strong></span>}
        <span>Effective date<strong>{pendingBalanceConfirmation.assessment.effectiveDate}</strong></span>
      </div>
      <p className="tw-form-hint">Future-dated activity recorded on or before this date is included. Same-day activity is treated as one date bucket.</p>
      <div className="tw-form-actions"><button className="ds-button ds-button--ghost" type="button" onClick={cancelNegativeBalanceConfirmation}>Go back</button><button className="ds-button ds-button--primary" type="button" onClick={confirmNegativeBalanceTransaction}>Confirm and save anyway</button></div>
    </section>}
    {mode === "activity" && <>
      {eligibleVisibleTransactions.length > 0 && <section className="tw-bulk-toolbar" aria-label="Bulk transaction actions"><div className="tw-bulk-selection"><label><input type="checkbox" aria-label="Select all visible transactions" checked={eligibleVisibleTransactions.length > 0 && eligibleVisibleTransactions.every((transaction) => selectedTransactionIds.includes(transaction.id))} onChange={toggleAllVisibleTransactions} />Select visible ({eligibleVisibleTransactions.length})</label><strong>{selectedEligibleTransactions.length} selected</strong></div>{selectedEligibleTransactions.length > 0 && <div className="tw-bulk-actions">{selectedTransactionKinds.length === 1 && selectedTransactionKinds[0] !== "Transfer" && !selectedEligibleTransactions.some((transaction) => transaction.allocations?.length) && <><label>Change category<select className="ds-input" aria-label="Bulk category" value={bulkCategory} onChange={(event) => setBulkCategory(event.target.value)}><option value="">Choose category</option>{bulkCategoryOptions.map((item) => <option key={item}>{item}</option>)}</select></label><button className="ds-button ds-button--secondary" type="button" disabled={!bulkCategory} onClick={applyBulkCategory}>Apply</button></>}{selectedTransactionKinds.length > 1 && <small>Select transactions of one type to change their category.</small>}{selectedTransactionKinds.length === 1 && selectedEligibleTransactions.some((transaction) => transaction.allocations?.length) && <small>Split expenses must be edited individually to preserve their category allocations.</small>}{selectedTransactionKinds.length === 1 && selectedTransactionKinds[0] === "Transfer" && <small>Category changes are not available for transfers.</small>}<button className="ds-button ds-button--ghost" type="button" onClick={exportSelectedTransactions}>Export CSV</button><button className="ds-button ds-button--ghost tw-bulk-delete" type="button" onClick={deleteSelectedTransactions}>Delete selected</button><button className="ds-button ds-button--ghost" type="button" onClick={() => setSelectedTransactionIds([])}>Clear selection</button></div>}</section>}
      <div className="tw-activity-days">{activityDays.length ? activityDays.map((day) => <section className="tw-activity-day" key={day.date}>
        <header className="tw-activity-day-heading"><h3><time dateTime={day.date}>{new Date(day.date + "T12:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</time></h3><span>{day.items.length} {day.items.length === 1 ? "entry" : "entries"}</span></header>
        <div className="tw-activity-list">{day.items.map((item) => {
        if (item.type === "lending") {
          const event = item.event;
          const account = accounts.find((candidate) => candidate.id === event.accountId);
          return <article className="tw-transaction-row" key={event.id}><span className="tw-kind-icon tw-kind-lending">↔</span><span className="tw-transaction-copy"><strong>{event.title}</strong><small>{event.category} · {event.date} · {account?.name ?? "Unknown account"}</small>{expandedTransactionId === event.id && <span className="tw-transaction-detail"><span>Type: Lending principal</span><span>Account: {account?.name ?? "Unknown account"}</span><span>Source record: {event.sourceRecordType}</span><span>Principal movements are not classified as Income or Expense.</span><span className="tw-form-hint">Managed by the linked Personal Lending record. Edit or delete it in Personal Lending.</span></span>}<span className="tw-transaction-actions"><button type="button" onClick={() => setExpandedTransactionId(expandedTransactionId === event.id ? null : event.id)} aria-expanded={expandedTransactionId === event.id} aria-label={`Details for ${event.title}`}>Details</button><button type="button" disabled aria-label={`Edit ${event.title}`}>Edit</button><button type="button" disabled aria-label={`Delete ${event.title}`}>Delete</button></span></span><strong className={event.direction === "inflow" ? "tw-positive" : "tw-negative"}>{event.direction === "inflow" ? "+" : "−"}{formatMoney(event.amount)}</strong></article>;
        }
        const transaction = item.transaction;
        const source = accounts.find((account) => account.id === transaction.accountId);
        const destination = accounts.find((account) => account.id === transaction.toAccountId);
        return <article className={`tw-transaction-row${selectedTransactionIds.includes(transaction.id) ? " is-selected" : ""}`} key={transaction.id}>{!transaction.systemManaged && !transaction.linkedRecordType && ["Income", "Expense", "Investment", "Transfer"].includes(transaction.kind) && <label className="tw-transaction-select"><input type="checkbox" aria-label={`Select ${transaction.title}`} checked={selectedTransactionIds.includes(transaction.id)} onChange={() => toggleTransactionSelection(transaction.id)} /></label>}<span className={`tw-kind-icon tw-kind-${transaction.kind.toLowerCase()}`}>{transaction.kind === "Income" ? "↙" : transaction.kind === "Transfer" ? "⇄" : transaction.kind === "Investment" ? "◇" : "↗"}</span><span className="tw-transaction-copy"><strong>{transaction.title}</strong><small>{transaction.allocations?.length ? "Split · " + transaction.allocations.length + " categories" : transaction.category} · {transaction.date} · {source?.name ?? "Unknown account"}{destination ? ` → ${destination.name}` : ""}</small>{expandedTransactionId === transaction.id && <span className="tw-transaction-detail"><span>Type: {transaction.kind}</span><span>Date: {transaction.date}</span><span>Amount: {formatMoney(transaction.amount)}</span>{transaction.allocations?.length ? <><strong>Category breakdown</strong>{transaction.allocations.map((item, index) => <span key={index}>{item.category} · {formatMoney(item.amount)}</span>)}</> : <span>Category: {transaction.category || "Uncategorised"}</span>}<span>Account: {source?.name ?? "Unknown account"}</span>{destination && <span>To: {destination.name}</span>}<span>Payment mode: {transaction.paymentMode ?? "Account"}</span><span>Notes: {transaction.notes || "—"}</span>{(transaction.systemManaged || transaction.linkedRecordType) && <span className="tw-form-hint">Managed by linked {transaction.linkedRecordType ?? "system"} record. Editing and deletion are disabled.</span>}</span>}<span className="tw-transaction-actions"><button type="button" onClick={() => setExpandedTransactionId(expandedTransactionId === transaction.id ? null : transaction.id)} aria-expanded={expandedTransactionId === transaction.id} aria-label={`Details for ${transaction.title}`}>Details</button><button type="button" aria-label={`Edit ${transaction.title}`} disabled={Boolean(transaction.systemManaged || transaction.linkedRecordType)} onClick={() => startEditTransaction(transaction)}>Edit</button><button type="button" aria-label={`Duplicate ${transaction.title}`} disabled={Boolean(transaction.systemManaged || transaction.linkedRecordType || !transaction.accountId || !["Income", "Expense", "Investment", "Transfer"].includes(transaction.kind))} onClick={() => duplicateTransaction(transaction)}>Duplicate</button><button type="button" aria-label={`Delete ${transaction.title}`} disabled={Boolean(transaction.systemManaged || transaction.linkedRecordType)} onClick={() => removeTransaction(transaction)}>Delete</button></span></span><strong className={transaction.kind === "Income" ? "tw-positive" : "tw-negative"}>{transaction.kind === "Income" ? "+" : transaction.kind === "Transfer" ? "↔ " : "−"}{formatMoney(transaction.amount)}</strong></article>;
      })}</div>
      </section>) : <div className="tw-empty"><strong>No matching activity</strong><span>Try changing the period, search or filters.</span></div>}</div>
    </>}
    <p className="tw-disclaimer">Synthetic sample data only. Saved locally in this browser on this staging origin; not encrypted, backed up or synced. Do not enter private financial information.</p>
  </section>;
}
