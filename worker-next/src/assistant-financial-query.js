import { readAuthorizedFinancialWorkspace } from "./assistant-financial-read.js";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const isDate = value => { if (typeof value !== "string" || !DATE_RE.test(value)) return false; const d = new Date(value + "T00:00:00.000Z"); return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value; };
const rows = (collections, name) => Array.isArray(collections?.[name]) ? collections[name] : [];
const record = value => value && typeof value === "object" && !Array.isArray(value);
const number = value => typeof value === "number" || (typeof value === "string" && value.trim() !== "") ? Number(value) : NaN;
function paise(value, unit = "rupees") {
  const n = number(value);
  if (!Number.isFinite(n)) return null;
  const scaled = unit === "paise" ? n : n * 100;
  const rounded = Math.round(scaled);
  return Number.isSafeInteger(rounded) && Math.abs(scaled - rounded) < 1e-6 ? rounded : null;
}
function add(total, value) {
  const result = total + value;
  if (!Number.isSafeInteger(result)) throw new Error("Financial total exceeds the supported safe range.");
  return result;
}
function inr(value) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value / 100);
}
function indiaDate(now) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
function validRecordMoney(row, field, unit = "rupees") {
  return paise(row?.[field], unit);
}
function txRows(c, asOf) {
  return rows(c, "transactions").filter(tx => record(tx) && tx.balanceAffecting !== false && isDate(tx.date) && tx.date <= asOf);
}
function transactionTotals(c, period, asOf) {
  let expenses = 0, income = 0, invalid = 0;
  const byCategory = new Map();
  for (const tx of rows(c, "transactions")) {
    if (!record(tx) || tx.balanceAffecting === false) continue;\n    if (!isDate(tx.date)) { if (tx.kind === "Expense" || tx.kind === "Income") invalid++; continue; }\n    if (tx.date > asOf || (period && tx.date.slice(0, 7) !== period)) continue;
    if (tx.kind !== "Expense" && tx.kind !== "Income") continue;
    const amount = paise(tx.amount);
    if (amount === null || amount <= 0) { invalid++; continue; }
    if (tx.kind === "Expense") {
      expenses = add(expenses, amount);
      const category = typeof tx.category === "string" && tx.category.trim() ? tx.category.trim() : "Uncategorised";
      byCategory.set(category, add(byCategory.get(category) ?? 0, amount));
    } else income = add(income, amount);
  }
  return { expenses, income, invalid, byCategory };
}
function accountBalances(c, asOf) {
  const accounts = rows(c, "accounts");
  const balances = new Map();
  let incomplete = false;
  for (const account of accounts) {
    if (!record(account) || typeof account.id !== "string") { incomplete = true; continue; }
    const opening = paise(account.openingBalance ?? account.balance ?? 0);
    if (opening === null) { incomplete = true; continue; }
    balances.set(account.id, opening);
  }
  for (const tx of txRows(c, asOf)) {
    const amount = paise(tx.amount);
    if (amount === null || amount < 0) { if (tx.kind === "Expense" || tx.kind === "Income" || tx.kind === "Transfer") incomplete = true; continue; }
    if (tx.kind === "Expense" || tx.kind === "Investment") {
      if (balances.has(tx.accountId)) balances.set(tx.accountId, add(balances.get(tx.accountId), -amount));
    } else if (tx.kind === "Income") {
      if (balances.has(tx.accountId)) balances.set(tx.accountId, add(balances.get(tx.accountId), amount));
    } else if (tx.kind === "Transfer") {
      if (balances.has(tx.accountId)) balances.set(tx.accountId, add(balances.get(tx.accountId), -amount));
      if (balances.has(tx.toAccountId)) balances.set(tx.toAccountId, add(balances.get(tx.toAccountId), amount));
    }
  }
  for (const adjustment of rows(c, "cashAdjustments")) {
    if (!record(adjustment) || !isDate(adjustment.date) || adjustment.date > asOf || !balances.has(adjustment.accountId)) continue;
    const amount = paise(adjustment.amount);
    if (amount === null || amount < 0) { incomplete = true; continue; }
    const direction = adjustment.direction ?? adjustment.kind;
    if (direction === "increase" || direction === "add" || direction === "Income") balances.set(adjustment.accountId, add(balances.get(adjustment.accountId), amount));
    else if (direction === "decrease" || direction === "remove" || direction === "Expense") balances.set(adjustment.accountId, add(balances.get(adjustment.accountId), -amount));
    else incomplete = true;
  }
  const total = [...balances.values()].reduce(add, 0);
  return { accounts, balances, total, incomplete };
}
function investmentTotals(c, asOf) {
  let current = 0, invested = 0, incomplete = false, stale = 0;
  const holdings = rows(c, "investmentHoldings").filter(h => record(h) && h.archived !== true);
  for (const holding of holdings) {
    let basis = paise(holding.openingInvestedPaise, "paise");
    let value = paise(holding.openingValuePaise, "paise");
    if (basis === null || value === null) { incomplete = true; continue; }
    const valuations = rows(c, "investmentValuations").filter(v => v?.holdingId === holding.id && isDate(v.effectiveDate) && v.effectiveDate <= asOf).sort((a,b) => a.effectiveDate.localeCompare(b.effectiveDate) || String(a.createdAt ?? "").localeCompare(String(b.createdAt ?? "")));
    if (valuations.length) {
      const latest = valuations.at(-1);
      const latestValue = paise(latest.valuePaise, "paise");
      if (latestValue === null) incomplete = true; else value = latestValue;
    }
    for (const contribution of rows(c, "investmentContributions")) {
      if (contribution?.holdingId !== holding.id || !isDate(contribution.date) || contribution.date > asOf) continue;
      const amount = paise(contribution.amountPaise, "paise");
      if (amount === null || amount <= 0) incomplete = true;
      else { basis = add(basis, amount); if (!valuations.length || contribution.date > valuations.at(-1).effectiveDate) value = add(value, amount); }
    }
    for (const adjustment of rows(c, "investmentBasisAdjustments")) {
      if (adjustment?.holdingId !== holding.id || !isDate(adjustment.date) || adjustment.date > asOf) continue;
      const delta = paise(adjustment.deltaPaise, "paise");
      if (delta === null) incomplete = true; else basis = add(basis, delta);
    }
    if (basis < 0 || value < 0) incomplete = true;
    else { invested = add(invested, basis); current = add(current, value); }
  }
  return { current, invested, gain: current - invested, count: holdings.length, incomplete, stale };
}
function anniversaryDate(startDate, months) {
  if (!isDate(startDate) || !Number.isInteger(months) || months < 0) return null;
  const [year, month, day] = startDate.split("-").map(Number);
  const index = year * 12 + month - 1 + months;
  const targetYear = Math.floor(index / 12), targetMonth = index % 12;
  const last = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  return [String(targetYear).padStart(4, "0"), String(targetMonth + 1).padStart(2, "0"), String(Math.min(day, last)).padStart(2, "0")].join("-");
}
function lendingMonths(startDate, endDate) {
  if (!isDate(startDate) || !isDate(endDate) || endDate < startDate) return null;
  if (endDate === startDate) return 0;
  const [sy, sm] = startDate.split("-").map(Number), [ey, em] = endDate.split("-").map(Number);
  const difference = (ey - sy) * 12 + em - sm;
  for (let count = 1; count <= difference + 1; count++) {
    const anniversary = anniversaryDate(startDate, count);
    const [year, month, day] = anniversary.split("-").map(Number);
    const stamp = Date.UTC(year, month - 1, day);
    const from = day === 1 ? new Date(Date.UTC(year, month - 2, 25)).toISOString().slice(0, 10) : new Date(stamp - 5 * 86400000).toISOString().slice(0, 10);
    const to = day === 1 ? [String(year).padStart(4, "0"), String(month).padStart(2, "0"), "05"].join("-") : new Date(stamp + 5 * 86400000).toISOString().slice(0, 10);
    if (endDate >= from && endDate <= to) return count;
  }
  return (ey - sy) * 12 + em - sm;
}
function lendingTotals(c, asOf) {
  let principal = 0, interestDue = 0, interestReceived = 0, writtenOff = 0, accruedInterest = 0, incomplete = false;
  for (const loan of rows(c, "lendingLoans")) {
    if (!record(loan) || loan.balanceAffecting === false || !isDate(loan.date) || loan.date > asOf) continue;
    const original = paise(loan.principal);
    if (original === null || original < 0) { incomplete = true; continue; }
    let returned = 0;
    for (const repayment of Array.isArray(loan.repayments) ? loan.repayments : []) {
      if (!record(repayment) || repayment.balanceAffecting === false) continue;\n      if (!isDate(repayment.date)) { incomplete = true; continue; }\n      if (repayment.date > asOf) continue;
      for (const [field, target] of [["principal", "returned"], ["interestDue", "due"], ["interest", "received"], ["interestWrittenOff", "written"]]) {
        const amount = paise(repayment[field] ?? 0);
        if (amount === null || amount < 0) { incomplete = true; continue; }
        if (target === "returned") { returned = add(returned, amount); if (amount > 0) lastPrincipalDate = repayment.date; }
        else if (target === "due") interestDue = add(interestDue, amount);
        else if (target === "received") interestReceived = add(interestReceived, amount);
        else writtenOff = add(writtenOff, amount);
      }
    }
    principal = add(principal, Math.max(0, original - returned));
  }
  return { principal, interestDue, interestReceived, writtenOff, interestPending: Math.max(0, interestDue - interestReceived - writtenOff), incomplete };
}
function liabilitiesTotal(c, asOf) {
  let total = 0, emi = 0, incomplete = false, stale = 0;
  const liabilities = rows(c, "liabilities");
  for (const item of liabilities) {
    if (!record(item)) { incomplete = true; continue; }
    const balance = paise(item.outstandingPaise, "paise");
    if (balance === null || balance < 0) { incomplete = true; continue; }
    total = add(total, balance);
    const monthly = paise(item.emiPaise ?? 0, "paise");
    if (monthly === null) incomplete = true; else emi = add(emi, monthly);
  }
  return { total, emi, count: liabilities.length, incomplete, stale };
}
function goalsTotals(c, asOf) {
  let saved = 0, target = 0, incomplete = false;
  const goals = rows(c, "goals");
  for (const goal of goals) {
    if (!record(goal)) { incomplete = true; continue; }
    const targetAmount = paise(goal.target);
    if (targetAmount === null || targetAmount < 0) incomplete = true; else target = add(target, targetAmount);
    let balance = paise(goal.ledgerOpeningBalance ?? goal.saved ?? 0);
    if (balance === null || balance < 0) { incomplete = true; continue; }
    for (const entry of rows(c, "goalEntries")) {
      if (entry?.goalId !== goal.id || !isDate(entry.date) || entry.date > asOf) continue;
      const amount = paise(entry.amount);
      if (amount === null || amount <= 0) { incomplete = true; continue; }
      const kind = entry.kind;
      if (kind === "contribution" || kind === "adjustment-increase") balance = add(balance, amount);
      else if (kind === "withdrawal" || kind === "adjustment-decrease") balance = add(balance, -amount);
      else incomplete = true;
    }
    if (balance < 0) incomplete = true; else saved = add(saved, balance);
  }
  return { saved, target, remaining: Math.max(0, target - saved), count: goals.length, incomplete };
}
function budgetTotals(c, period, totals) {
  const budgets = rows(c, "budgets").filter(b => record(b) && String(b.month ?? "") === period);
  let planned = 0, actual = 0, incomplete = false;
  const categories = new Set();
  for (const budget of budgets) {
    const amount = paise(budget.amount);
    if (amount === null || amount < 0) { incomplete = true; continue; }
    planned = add(planned, amount);
    const category = String(budget.category ?? "Uncategorised");
    const key = category.toLowerCase();
    if (!categories.has(key)) {
      categories.add(key);
      const matched = [...totals.byCategory.entries()].filter(([name]) => name.toLowerCase() === key).reduce((sum, [,value]) => add(sum,value), 0);
      actual = add(actual, matched);
    }
  }
  return { planned, actual, remaining: planned - actual, count: budgets.length, incomplete };
}
function paymentTotals(c, asOf) {
  let due = 0, overdue = 0, next = null, incomplete = false;
  const commitments = [];
  for (const item of rows(c, "paymentCommitments")) {
    if (!record(item) || item.status === "paid" || item.status === "cancelled" || !isDate(item.dueDate) || item.dueDate < asOf) continue;
    const amount = paise(item.amount), paid = paise(item.paidAmount ?? 0);
    if (amount === null || paid === null || amount < 0 || paid < 0) { incomplete = true; continue; }
    const remaining = Math.max(0, amount - paid);
    if (!remaining) continue;
    due = add(due, remaining);
    if (item.dueDate === asOf) overdue = add(overdue, remaining);
    if (!next || item.dueDate < next.date) next = { date: item.dueDate, amount: remaining, name: String(item.name ?? "Payment") };
    commitments.push({ date: item.dueDate, amount: remaining });
  }
  const paidRecurring = rows(c, "recurringOccurrences").filter(o => record(o) && o.status === "paid").map(o => String(o.templateId) + "|" + String(o.dueDate));\n  const upcoming = rows(c, "recurringTemplates").filter(t => record(t) && t.active !== false && t.kind === "Expense");
  for (const template of upcoming) {
    const date = template.nextDueDate ?? template.nextDue;
    if (!isDate(date) || date < asOf) continue;
    const amount = paise(template.amount);
    if (amount === null || amount < 0) { incomplete = true; continue; }
    due = add(due, amount);
    if (!next || date < next.date) next = { date, amount, name: String(template.name ?? template.title ?? "Recurring payment") };
  }
  return { due, overdue, next, count: commitments.length + upcoming.length, incomplete };
}
function chooseIntent(message) {
  const q = message.toLowerCase();
  if (/net worth|total wealth|wealth breakdown|assets and liabilities/.test(q)) return "net_worth";
  if (/investment|portfolio|mutual fund|stock holding|invested amount|investment return/.test(q)) return "investments";
  if (/money lent|lent out|borrower|lending|receivable|principal outstanding/.test(q)) return "lending";
  if (/liabilit|home loan|personal loan|vehicle loan|credit card balance|emi total|outstanding loan/.test(q)) return "liabilities";
  if (/budget|planned vs actual|budget remaining/.test(q)) return "budgets";
  if (/saving goal|savings goal|goal progress|goal contribution/.test(q)) return "goals";
  if (/recurring|upcoming payment|upcoming bill|payment due|commitment|emi due/.test(q)) return "payments";
  if (/account balance|bank balance|cash balance|how much.*accounts|balance by account/.test(q)) return "accounts";
  if (/income|salary|cash flow|report|trend|month over month/.test(q)) return "income";
  if (/spend|expense|monthly expense|monthly spending|category spend/.test(q)) return "spending";
  return null;
}
function formatAnswer(intent, c, asOf, period) {
  const tx = transactionTotals(c, intent === "spending" || intent === "income" || intent === "budgets" ? period : null, asOf);
  const account = accountBalances(c, asOf);
  const investments = investmentTotals(c, asOf);
  const lending = lendingTotals(c, asOf);
  const liabilities = liabilitiesTotal(c, asOf);
  const goals = goalsTotals(c, asOf);
  const budgets = budgetTotals(c, period, tx);
  const payments = paymentTotals(c, asOf);
  const warnings = [];
  if (tx.invalid) warnings.push(tx.invalid + " transaction record(s) had invalid amounts.");
  if (account.incomplete) warnings.push("Some account balances could not be fully reconstructed from the stored opening balances and movements.");
  if (investments.incomplete) warnings.push("Some investment records were incomplete or had invalid amounts.");\n  if (investments.stale) warnings.push(investments.stale + " investment holding valuation(s) are more than 90 days old.");
  if (lending.incomplete) warnings.push("Some lending records were incomplete or had invalid amounts.");
  if (liabilities.incomplete) warnings.push("Some liability balances or EMI amounts were invalid.");\n  if (liabilities.stale) warnings.push(liabilities.stale + " liability balance snapshot(s) are more than 90 days old.");
  if (goals.incomplete) warnings.push("Some savings-goal entries were incomplete or invalid.");
  if (budgets.incomplete) warnings.push("Some budget amounts were invalid.");
  if (payments.incomplete) warnings.push("Some payment records were incomplete.");
  const diagnosticCount = (c.__diagnostics?.structuralIssueCount ?? 0) + (c.__diagnostics?.financialIssueCount ?? 0);
  if (diagnosticCount) warnings.push("Workspace validation reported " + diagnosticCount + " issue(s); verify the source records before relying on totals.");
  let answer = "";
  if (intent === "spending") {
    const categories = [...tx.byCategory.entries()].sort((a,b)=>b[1]-a[1]).slice(0,5);
    answer = "Your recorded expenses for " + period + " total " + inr(tx.expenses) + ".";
    if (categories.length) answer += " Top categories: " + categories.map(([name,value])=>name + " " + inr(value)).join("; ") + ".";
  } else if (intent === "income") answer = "For " + period + ", recorded income is " + inr(tx.income) + " and expenses are " + inr(tx.expenses) + ", giving net recorded cash flow of " + inr(tx.income - tx.expenses) + ". Transfers are excluded.";
  else if (intent === "accounts") {
    const list = account.accounts.filter(a => account.balances.has(a.id)).map(a => String(a.name ?? a.accountName ?? "Account") + ": " + inr(account.balances.get(a.id)));
    answer = "Reconstructed account and Cash Wallet balances as of " + asOf + ": " + inr(account.total) + " total. " + (list.length ? list.join("; ") + "." : "No account balances are available.");
  } else if (intent === "budgets") answer = budgets.count ? "For " + period + ", planned budgets total " + inr(budgets.planned) + " and matching-category recorded expenses total " + inr(budgets.actual) + ". " + (budgets.remaining >= 0 ? inr(budgets.remaining) + " remains." : inr(-budgets.remaining) + " over plan.") : "I couldn't find budget records for " + period + ".";
  else if (intent === "goals") answer = "Across " + goals.count + " savings goal(s), recorded progress is " + inr(goals.saved) + " against targets of " + inr(goals.target) + "; remaining target gap is " + inr(goals.remaining) + ".";
  else if (intent === "payments") answer = payments.count ? "Known upcoming one-time commitments and next scheduled recurring expenses total " + inr(payments.due) + " from " + asOf + " onward (recurring items use each template’s next due date). Next: " + payments.next.name + " on " + payments.next.date + " (" + inr(payments.next.amount) + ")." : "No upcoming payment commitments or active recurring expenses were found from " + asOf + " onward.";
  else if (intent === "lending") answer = "Recorded principal still owed to you is " + inr(lending.principal) + ". Recorded and accrued interest due is " + inr(lending.interestDue) + " (including estimated current accrual of " + inr(lending.accruedInterest) + "), interest received " + inr(lending.interestReceived) + ", written off " + inr(lending.writtenOff) + ", leaving recorded unpaid interest of " + inr(lending.interestPending) + ". This is based on stored repayment entries; it does not invent unrecorded accrued interest.";
  else if (intent === "liabilities") answer = "Recorded liabilities total " + inr(liabilities.total) + " outstanding across " + liabilities.count + " item(s), with recorded monthly EMIs totalling " + inr(liabilities.emi) + ".";
  else if (intent === "investments") answer = "Across " + investments.count + " active investment holding(s), current recorded value is " + inr(investments.current) + " against invested basis of " + inr(investments.invested) + ", a recorded gain/loss of " + inr(investments.gain) + ". Values use the latest stored valuations and are not live market prices.";
  else if (intent === "net_worth") {
    const manual = rows(c, "manualAssets").reduce((sum,item)=>{const value=paise(item?.valuePaise,"paise");return value===null?sum:add(sum,Math.max(0,value));},0);
    const assets = add(add(add(account.total, investments.current), lending.principal), manual);
    const net = assets - liabilities.total;
    answer = "Based on recorded data as of " + asOf + ", assets total " + inr(assets) + " (bank/Cash " + inr(account.total) + ", investments " + inr(investments.current) + ", principal lent " + inr(lending.principal) + ", manual assets " + inr(manual) + ") less liabilities of " + inr(liabilities.total) + " gives estimated net worth of " + inr(net) + ". Lending Pool cash is not counted as a separate asset.";
  }
  if (warnings.length) answer += " Data-quality note: " + warnings.join(" ");
  return { answer, warnings, intent };
}

/** Single consent-gated read-only permission. Raw workspace records never leave this Worker. */
export async function answerFinancialQuestion({ db, principal, message, now = new Date(), readWorkspace = readAuthorizedFinancialWorkspace }) {
  const intent = chooseIntent(message);
  if (!intent) return null;
  const snapshot = await readWorkspace({ db, principal, now });
  const asOf = indiaDate(now);
  const period = asOf.slice(0, 7);
  const collections = { ...snapshot.collections, __diagnostics: snapshot.diagnostics };
  const result = formatAnswer(intent, collections, asOf, period);
  return Object.freeze({
    reply: result.answer,
    model: "deterministic-workspace-calculation",
    financialDataUsed: true,
    financialIntent: result.intent,
    asOfDate: asOf,
    warnings: Object.freeze(result.warnings)
  });
}
