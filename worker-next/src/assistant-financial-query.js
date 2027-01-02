import { transactionSearchDetail } from "./assistant-transaction-search.js";
import { accountMovementDetail } from "./assistant-account-movement.js";
import { readAuthorizedFinancialWorkspace } from "./assistant-financial-read.js";
import { lendingPoolDetail } from "./assistant-lending-pool.js";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const isDate = value => {
  if (typeof value !== "string" || !DATE_RE.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};
const rows = (collections, name) => Array.isArray(collections?.[name]) ? collections[name] : [];
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const numeric = value => typeof value === "number" || (typeof value === "string" && value.trim() !== "") ? Number(value) : NaN;

function toPaise(value, unit = "rupees") {
  const amount = numeric(value);
  if (!Number.isFinite(amount)) return null;
  const scaled = unit === "paise" ? amount : amount * 100;
  const rounded = Math.round(scaled);
  return Number.isSafeInteger(rounded) && Math.abs(scaled - rounded) < 1e-6 ? rounded : null;
}
function add(total, amount) {
  const result = total + amount;
  if (!Number.isSafeInteger(result)) throw new Error("Financial total exceeds the supported safe range.");
  return result;
}
function formatINR(amountPaise) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amountPaise / 100);
}
function indiaDate(now) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
function dateAgeDays(from, to) {
  return Math.floor((Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / 86400000);
}
function resolvePeriod(message, asOfDate) {
  const explicit = message.match(/\b(20\d{2})-(0[1-9]|1[0-2])\b/);
  if (explicit) {
    const period = explicit[1] + "-" + explicit[2];
    const [year, month] = period.split("-").map(Number);
    const end = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
    return { period, cutoff: end < asOfDate ? end : asOfDate };
  }
  if (/\b(last|previous|prior) month\b/i.test(message)) {
    const [year, month] = asOfDate.split("-").map(Number);
    const first = new Date(Date.UTC(year, month - 2, 1));
    const period = first.toISOString().slice(0, 7);
    const end = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).toISOString().slice(0, 10);
    return { period, cutoff: end };
  }
  return { period: asOfDate.slice(0, 7), cutoff: asOfDate };
}

function transactionTotals(collections, period, cutoff) {
  let expenses = 0, income = 0, invalid = 0;
  const categories = new Map();
  for (const tx of rows(collections, "transactions")) {
    if (!isRecord(tx) || tx.balanceAffecting === false) continue;
    if (!isDate(tx.date)) {
      if (tx.kind === "Expense" || tx.kind === "Income") invalid++;
      continue;
    }
    if (tx.date > cutoff || tx.date.slice(0, 7) !== period) continue;
    if (tx.kind !== "Expense" && tx.kind !== "Income") continue;
    const amount = toPaise(tx.amount);
    if (amount === null || amount <= 0) { invalid++; continue; }
    if (tx.kind === "Expense") {
      expenses = add(expenses, amount);
      if (Array.isArray(tx.allocations) && tx.allocations.length > 0) {
        let allocated = 0;
        for (const allocation of tx.allocations) {
          const allocationAmount = toPaise(allocation?.amount);
          if (!isRecord(allocation) || typeof allocation.category !== "string" || !allocation.category.trim()
            || allocationAmount === null || allocationAmount <= 0) { invalid++; continue; }
          allocated = add(allocated, allocationAmount);
          categories.set(allocation.category.trim(), add(categories.get(allocation.category.trim()) ?? 0, allocationAmount));
        }
        if (allocated !== amount) invalid++;
      } else {
        const category = typeof tx.category === "string" && tx.category.trim() ? tx.category.trim() : "Uncategorised";
        categories.set(category, add(categories.get(category) ?? 0, amount));
      }
    } else income = add(income, amount);
  }
  return { expenses, income, invalid, categories };
}

function accountBalances(collections, asOfDate) {
  const accounts = rows(collections, "accounts");
  const accountById = new Map(accounts.filter(item => isRecord(item) && typeof item.id === "string").map(item => [item.id, item]));
  const balances = new Map();
  let incomplete = false;
  for (const account of accounts) {
    if (!isRecord(account) || typeof account.id !== "string") { incomplete = true; continue; }
    if (account.type === "Cash" && account.openingDate != null && !isDate(account.openingDate)) incomplete = true;
    const opening = toPaise(account.openingBalance);
    if (opening === null) { incomplete = true; continue; }
    const active = account.type !== "Cash" || !isDate(account.openingDate) || account.openingDate <= asOfDate;
    if (active) balances.set(account.id, opening);
  }
  const canPost = (accountId, date, cashTreatment) => {
    const account = accountById.get(accountId);
    if (!account || !balances.has(accountId)) return false;
    if (account.type === "Cash" && isDate(account.openingDate) && date < account.openingDate && cashTreatment !== "include") return false;
    return true;
  };
  for (const tx of rows(collections, "transactions")) {
    if (!isRecord(tx) || tx.balanceAffecting === false) continue;
    if (tx.balanceAffecting !== undefined && typeof tx.balanceAffecting !== "boolean") { incomplete = true; continue; }
    if (!isDate(tx.date)) { if (tx.accountId || tx.toAccountId) incomplete = true; continue; }
    if (tx.date > asOfDate) continue;
    if (tx.cashBalanceTreatment === "exclude") continue;
    if (tx.cashBalanceTreatment !== undefined && tx.cashBalanceTreatment !== "include") incomplete = true;
    const amount = toPaise(tx.amount);
    if (amount === null || amount <= 0) { if (tx.accountId || tx.toAccountId) incomplete = true; continue; }
    if (tx.kind === "Transfer") {
      const source = accountById.get(tx.accountId), destination = accountById.get(tx.toAccountId);
      if (!source || !destination || source.id === destination.id) { incomplete = true; continue; }
      const touchesUnopenedCash = [source, destination].some(account =>
        account.type === "Cash" && isDate(account.openingDate) && tx.date < account.openingDate);
      if (touchesUnopenedCash && tx.cashBalanceTreatment !== "include") continue;
      if (canPost(tx.accountId, tx.date, tx.cashBalanceTreatment)) balances.set(tx.accountId, add(balances.get(tx.accountId), -amount));
      if (canPost(tx.toAccountId, tx.date, tx.cashBalanceTreatment)) balances.set(tx.toAccountId, add(balances.get(tx.toAccountId), amount));
    } else if (tx.accountId && canPost(tx.accountId, tx.date, tx.cashBalanceTreatment)) {
      balances.set(tx.accountId, add(balances.get(tx.accountId), tx.kind === "Income" ? amount : -amount));
    }
  }
  for (const adjustment of rows(collections, "cashAdjustments")) {
    if (!isRecord(adjustment)) { incomplete = true; continue; }
    if (!isDate(adjustment.date)) { incomplete = true; continue; }
    if (adjustment.date > asOfDate || !canPost(adjustment.accountId, adjustment.date, "exclude")) continue;
    const adjustmentAccount = accountById.get(adjustment.accountId);
    if (isDate(adjustmentAccount?.openingDate) && adjustment.date < adjustmentAccount.openingDate) continue;
    const amount = toPaise(adjustment.amount);
    if (amount === null || amount <= 0) { incomplete = true; continue; }
    if (adjustment.direction === "increase") balances.set(adjustment.accountId, add(balances.get(adjustment.accountId), amount));
    else if (adjustment.direction === "decrease") balances.set(adjustment.accountId, add(balances.get(adjustment.accountId), -amount));
    else incomplete = true;
  }
  for (const loan of rows(collections, "lendingLoans")) {
    if (!isRecord(loan) || loan.balanceAffecting === false) continue;
    if (loan.balanceAffecting !== undefined && typeof loan.balanceAffecting !== "boolean") { incomplete = true; continue; }
    if (!isDate(loan.date)) { incomplete = true; continue; }
    if (loan.date > asOfDate || (loan.paymentMode !== "Account" && loan.paymentMode !== "Cash")) continue;
    if (!loan.accountId || !canPost(loan.accountId, loan.date, "exclude")) { incomplete = true; continue; }
    const amount = toPaise(loan.principal);
    if (amount === null || amount <= 0) { incomplete = true; continue; }
    balances.set(loan.accountId, add(balances.get(loan.accountId), -amount));
    for (const repayment of Array.isArray(loan.repayments) ? loan.repayments : []) {
      if (!isRecord(repayment) || repayment.balanceAffecting === false) continue;
      if (repayment.balanceAffecting !== undefined && typeof repayment.balanceAffecting !== "boolean") { incomplete = true; continue; }
      if (!isDate(repayment.date)) { incomplete = true; continue; }
      if (repayment.date > asOfDate) continue;
      if (isDate(loan.date) && repayment.date < loan.date) { incomplete = true; continue; }
      const mode = repayment.paymentMode ?? loan.paymentMode;
      if (mode !== "Account" && mode !== "Cash") continue;
      const accountId = repayment.accountId;
      if (!accountId) { incomplete = true; continue; }
      if (repayment.cashBalanceTreatment === "exclude") continue;
      if (repayment.cashBalanceTreatment !== undefined && repayment.cashBalanceTreatment !== "include") { incomplete = true; continue; }
      if (!canPost(accountId, repayment.date, repayment.cashBalanceTreatment)) { incomplete = true; continue; }
      const principal = toPaise(repayment.principal ?? 0);
      if (principal === null || principal < 0) { incomplete = true; continue; }
      balances.set(accountId, add(balances.get(accountId), principal));
    }
  }
  for (const fund of rows(collections, "lendingPoolFunds")) {
    if (!isRecord(fund) || fund.balanceAffecting === false) continue;
    if (fund.balanceAffecting !== undefined && typeof fund.balanceAffecting !== "boolean") { incomplete = true; continue; }
    if (!isDate(fund.date)) { incomplete = true; continue; }
    if (fund.date > asOfDate || (fund.sourceMode !== "Account" && !(fund.sourceMode === "Cash" && fund.accountId))) continue;
    if (!fund.accountId || !canPost(fund.accountId, fund.date, "exclude")) { incomplete = true; continue; }
    const amount = toPaise(fund.amount);
    if (amount === null || amount <= 0) { incomplete = true; continue; }
    balances.set(fund.accountId, add(balances.get(fund.accountId), -amount));
  }
  const total = [...balances.values()].reduce(add, 0);
  const bankCashTotal = accounts.filter(item => isRecord(item) && ["Savings", "Current", "Cash"].includes(item.type))
    .reduce((sum, item) => add(sum, balances.get(item.id) ?? 0), 0);
  return { accounts, balances, total, bankCashTotal, incomplete };
}

function investmentTotals(collections, asOfDate) {
  let current = 0, invested = 0, incomplete = false, stale = 0;
  const items = [];
  const holdings = rows(collections, "investmentHoldings").filter(item => isRecord(item) && item.archived !== true);
  for (const holding of holdings) {
    let basis = toPaise(holding.openingInvestedPaise, "paise");
    let value = toPaise(holding.openingValuePaise, "paise");
    if (basis === null || value === null) { incomplete = true; continue; }
    const holdingValuations = rows(collections, "investmentValuations").filter(item => item?.holdingId === holding.id);
    if (holdingValuations.some(item => !isDate(item.effectiveDate))) incomplete = true;
    const valuations = holdingValuations
      .filter(item => isDate(item.effectiveDate) && item.effectiveDate <= asOfDate)
      .sort((a, b) => a.effectiveDate.localeCompare(b.effectiveDate) || String(a.createdAt ?? "").localeCompare(String(b.createdAt ?? "")));
    const latest = valuations.at(-1);
    if (latest) {
      const latestValue = toPaise(latest.valuePaise, "paise");
      if (latestValue === null || latestValue < 0) incomplete = true; else value = latestValue;
    }
    const baselineDate = latest?.effectiveDate ?? holding.openingValuationDate;
    if (!isDate(baselineDate)) incomplete = true;
    else if (dateAgeDays(baselineDate, asOfDate) > 90) stale++;
    for (const contribution of rows(collections, "investmentContributions")) {
      if (contribution?.holdingId !== holding.id) continue;
      if (!isDate(contribution.date)) { incomplete = true; continue; }
      if (contribution.date > asOfDate) continue;
      const amount = toPaise(contribution.amountPaise, "paise");
      if (amount === null || amount <= 0) { incomplete = true; continue; }
      basis = add(basis, amount);
      if (!isDate(baselineDate) || contribution.date > baselineDate) value = add(value, amount);
      else if (contribution.date === baselineDate) incomplete = true;
    }
    for (const adjustment of rows(collections, "investmentBasisAdjustments")) {
      if (adjustment?.holdingId !== holding.id) continue;
      if (!isDate(adjustment.date)) { incomplete = true; continue; }
      if (adjustment.date > asOfDate) continue;
      const delta = toPaise(adjustment.deltaPaise, "paise");
      if (delta === null) incomplete = true; else basis = add(basis, delta);
    }
    if (basis < 0 || value < 0) incomplete = true;
    else {
      invested = add(invested, basis); current = add(current, value);
      items.push({ id: holding.id, name: String(holding.name ?? holding.schemeName ?? holding.fundName ?? "Investment holding"), category: String(holding.category ?? holding.fundCategory ?? holding.assetClass ?? ""), invested: basis, current: value, gain: value - basis, valuationDate: baselineDate, stale: isDate(baselineDate) && dateAgeDays(baselineDate, asOfDate) > 90 });
    }
  }
  return { current, invested, gain: current - invested, count: holdings.length, incomplete, stale, items };
}

function anniversaryDate(startDate, months) {
  const [year, month, day] = startDate.split("-").map(Number);
  const index = year * 12 + month - 1 + months;
  const targetYear = Math.floor(index / 12), targetMonth = index % 12;
  const last = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  return [String(targetYear).padStart(4, "0"), String(targetMonth + 1).padStart(2, "0"), String(Math.min(day, last)).padStart(2, "0")].join("-");
}
function lendingMonthCount(startDate, endDate) {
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
  return difference;
}
function lendingTotals(collections, asOfDate) {
  let principal = 0, storedInterestDue = 0, interestReceived = 0, writtenOff = 0, accruedInterest = 0, incomplete = false;
  for (const loan of rows(collections, "lendingLoans")) {
    if (!isRecord(loan)) { incomplete = true; continue; }
    const loanDateValid = isDate(loan.date);
    if (!loanDateValid) incomplete = true;
    if (loanDateValid && loan.date > asOfDate) continue;
    const original = toPaise(loan.principal);
    if (original === null || original < 0) { incomplete = true; continue; }
    if (loan.repayments !== undefined && !Array.isArray(loan.repayments)) { incomplete = true; continue; }
    let returned = 0, interestStart = loanDateValid ? loan.date : null;
    for (const repayment of Array.isArray(loan.repayments) ? loan.repayments : []) {
      if (!isRecord(repayment)) { incomplete = true; continue; }
      if (!isDate(repayment.date)) { incomplete = true; continue; }
      if (repayment.date > asOfDate) continue;
      if (loanDateValid && repayment.date < loan.date) { incomplete = true; continue; }
      for (const [field, kind] of [["principal", "principal"], ["interestDue", "due"], ["interest", "received"], ["interestWrittenOff", "writtenOff"]]) {
        const amount = toPaise(repayment[field] ?? 0);
        if (amount === null || amount < 0) { incomplete = true; continue; }
        if (kind === "principal") {
          returned = add(returned, amount);
          if (amount > 0 && (!interestStart || repayment.date > interestStart)) interestStart = repayment.date;
        } else if (kind === "due") storedInterestDue = add(storedInterestDue, amount);
        else if (kind === "received") interestReceived = add(interestReceived, amount);
        else writtenOff = add(writtenOff, amount);
      }
    }
    const outstanding = Math.max(0, original - returned);
    principal = add(principal, outstanding);
    const hasRate = loan.monthlyInterestRate !== undefined && loan.monthlyInterestRate !== null && loan.monthlyInterestRate !== "";
    const rate = hasRate ? numeric(loan.monthlyInterestRate) : null;
    if (hasRate && (rate === null || !Number.isFinite(rate) || rate < 0)) incomplete = true;
    if (outstanding > 0 && rate !== null && Number.isFinite(rate) && rate > 0) {
      if (!interestStart) incomplete = true;
      else {
        const months = lendingMonthCount(interestStart, asOfDate);
        if (months === null) incomplete = true;
        else {
          const accruedRupees = Math.round((outstanding / 100 * rate * months / 100 + Number.EPSILON) * 100) / 100;
          const accruedPaise = toPaise(accruedRupees);
          if (accruedPaise === null) incomplete = true; else accruedInterest = add(accruedInterest, accruedPaise);
        }
      }
    }
  }
  const interestDue = add(storedInterestDue, accruedInterest);
  return { principal, interestDue, storedInterestDue, accruedInterest, interestReceived, writtenOff,
    interestPending: Math.max(0, interestDue - interestReceived - writtenOff), incomplete };
}

function liabilitiesTotals(collections, asOfDate) {
  let total = 0, emi = 0, incomplete = false, stale = 0;
  const liabilities = rows(collections, "liabilities");
  for (const item of liabilities) {
    if (!isRecord(item)) { incomplete = true; continue; }
    const balance = toPaise(item.outstandingPaise, "paise");
    if (balance === null || balance < 0) { incomplete = true; continue; }
    total = add(total, balance);
    const monthly = toPaise(item.emiPaise ?? 0, "paise");
    if (monthly === null || monthly < 0) incomplete = true; else emi = add(emi, monthly);
    const history = Array.isArray(item.balanceHistory) ? item.balanceHistory.filter(row => isDate(row?.date)).sort((a, b) => a.date.localeCompare(b.date)) : [];
    const snapshotDate = history.at(-1)?.date ?? item.baseline?.date;
    if (isDate(snapshotDate) && dateAgeDays(snapshotDate, asOfDate) > 90) stale++;
  }
  return { total, emi, count: liabilities.length, incomplete, stale };
}

function goalsTotals(collections, asOfDate) {
  let saved = 0, target = 0, incomplete = false;
  const goals = rows(collections, "goals");
  for (const goal of goals) {
    if (!isRecord(goal)) { incomplete = true; continue; }
    const goalTarget = toPaise(goal.target);
    if (goalTarget === null || goalTarget < 0) incomplete = true; else target = add(target, goalTarget);
    let balance = toPaise(goal.ledgerOpeningBalance ?? goal.saved ?? 0);
    if (balance === null || balance < 0) { incomplete = true; continue; }
    const ledgerStart = isDate(goal.ledgerStartDate) ? goal.ledgerStartDate : null;
    const goalEntries = rows(collections, "goalEntries").filter(entry => entry?.goalId === goal.id);
    if (!ledgerStart && goalEntries.length) incomplete = true;
    const orderedEntries = goalEntries.filter(entry => isDate(entry?.date) && entry.date <= asOfDate && ledgerStart && entry.date >= ledgerStart)
      .sort((a, b) => a.date.localeCompare(b.date) || String(a.id ?? "").localeCompare(String(b.id ?? "")));
    if (goalEntries.some(entry => !isDate(entry?.date))) incomplete = true;
    for (const entry of orderedEntries) {
      const amount = toPaise(entry.amount);
      if (amount === null || amount <= 0) { incomplete = true; continue; }
      if (entry.kind === "contribution" || entry.kind === "adjustment-increase") balance = add(balance, amount);
      else if (entry.kind === "withdrawal" || entry.kind === "adjustment-decrease") balance = add(balance, -amount);
      else incomplete = true;
      if (balance < 0) incomplete = true;
    }
    if (balance < 0) incomplete = true; else saved = add(saved, balance);
  }
  return { saved, target, remaining: Math.max(0, target - saved), count: goals.length, incomplete };
}

function budgetTotals(collections, period, transactionData) {
  const budgets = rows(collections, "budgets").filter(item => isRecord(item) && String(item.month ?? "") === period);
  let planned = 0, actual = 0, incomplete = false;
  const categories = new Set();
  for (const budget of budgets) {
    const amount = toPaise(budget.amount);
    if (amount === null || amount < 0) { incomplete = true; continue; }
    planned = add(planned, amount);
    const category = String(budget.category ?? "Uncategorised").toLowerCase();
    if (categories.has(category)) continue;
    categories.add(category);
    const categorySpend = [...transactionData.categories.entries()]
      .filter(([name]) => name.toLowerCase() === category)
      .reduce((sum, [, value]) => add(sum, value), 0);
    actual = add(actual, categorySpend);
  }
  return { planned, actual, remaining: planned - actual, count: budgets.length, incomplete };
}

function paymentTotals(collections, asOfDate, throughDate = null) {
  let due = 0, incomplete = false, next = null, count = 0;
  const upcoming = [];
  for (const item of rows(collections, "paymentCommitments")) {
    if (!isRecord(item)) { incomplete = true; continue; }
    if (["paid", "cancelled"].includes(item.status)) continue;
    if (!isDate(item.dueDate)) { incomplete = true; continue; }
    if (item.dueDate < asOfDate || (throughDate && item.dueDate > throughDate)) continue;
    const amount = toPaise(item.amount), paid = toPaise(item.paidAmount ?? 0);
    if (amount === null || paid === null || amount < 0 || paid < 0) { incomplete = true; continue; }
    const remaining = Math.max(0, amount - paid);
    if (!remaining) continue;
    due = add(due, remaining); count++;
    const payment = { date: item.dueDate, amount: remaining, name: String(item.name ?? "Payment") };
    upcoming.push(payment);
    if (!next || item.dueDate < next.date) next = payment;
  }
  const occurrenceKeys = new Set();
  for (const occurrence of rows(collections, "recurringOccurrences")) {
    if (!isRecord(occurrence)) { incomplete = true; continue; }
    if (["paid", "missed"].includes(occurrence.status)) continue;
    if (!isDate(occurrence.dueDate)) { incomplete = true; continue; }
    if (occurrence.dueDate < asOfDate || (throughDate && occurrence.dueDate > throughDate)) continue;
    const amount = toPaise(occurrence.amount), paid = toPaise(occurrence.paidAmount ?? 0);
    if (amount === null || paid === null || amount < 0 || paid < 0) { incomplete = true; continue; }
    const remaining = Math.max(0, amount - paid);
    if (!remaining) continue;
    due = add(due, remaining); count++;
    const payment = { date: occurrence.dueDate, amount: remaining, name: String(occurrence.name ?? "Recurring payment") };
    upcoming.push(payment);
    const templateId = String(occurrence.templateId ?? "");
    occurrenceKeys.add(templateId + "|" + occurrence.dueDate);
    if (!next || occurrence.dueDate < next.date) next = payment;
  }
  for (const template of rows(collections, "recurringTemplates")) {
    if (!isRecord(template)) { incomplete = true; continue; }
    if (template.active === false || template.kind !== "Expense") continue;
    const date = template.nextDueDate ?? template.nextDue;
    if (!isDate(date)) { incomplete = true; continue; }
    if (date < asOfDate || (throughDate && date > throughDate) || occurrenceKeys.has(String(template.id) + "|" + date)) continue;
    const amount = toPaise(template.amount);
    if (amount === null || amount < 0) { incomplete = true; continue; }
    due = add(due, amount); count++;
    const payment = { date, amount, name: String(template.name ?? template.title ?? "Recurring payment") };
    upcoming.push(payment);
    if (!next || date < next.date) next = payment;
  }
  upcoming.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
  return { due, count, next, upcoming, incomplete };
}


function advanceRecurringDate(date, frequency) {
  if (frequency === "weekly") return new Date(Date.parse(date + "T00:00:00Z") + 7 * 86400000).toISOString().slice(0, 10);
  const [year, month, day] = date.split("-").map(Number);
  const increment = frequency === "quarterly" ? 3 : frequency === "yearly" ? 12 : 1;
  const target = new Date(Date.UTC(year, month - 1 + increment, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  return [String(target.getUTCFullYear()).padStart(4, "0"), String(target.getUTCMonth() + 1).padStart(2, "0"), String(Math.min(day, lastDay)).padStart(2, "0")].join("-");
}
function nextCalendarMonthEnd(asOfDate) {
  const [year, month] = asOfDate.split("-").map(Number);
  return new Date(Date.UTC(year, month + 1, 0)).toISOString().slice(0, 10);
}
function forecastTotals(collections, asOfDate, horizonOverride = null) {
  const horizonDate = horizonOverride ?? new Date(Date.parse(asOfDate + "T00:00:00Z") + 30 * 86400000).toISOString().slice(0, 10);
  let income = 0, outflows = 0, count = 0, incomplete = false;
  const scheduledKeys = new Set();
  for (const tx of rows(collections, "transactions")) {
    if (!isRecord(tx) || tx.balanceAffecting === false || !isDate(tx.date) || tx.date <= asOfDate || tx.date > horizonDate) continue;
    if (!["Income", "Expense", "Investment"].includes(tx.kind)) continue;
    const amount = toPaise(tx.amount);
    if (amount === null || amount <= 0) { incomplete = true; continue; }
    const key = String(tx.recurringTemplateId ?? "") + "|" + String(tx.recurringDueDate ?? tx.date);
    if (tx.recurringTemplateId) scheduledKeys.add(key);
    if (tx.kind === "Income") income = add(income, amount); else outflows = add(outflows, amount);
    count++;
  }
  for (const item of rows(collections, "paymentCommitments")) {
    if (!isRecord(item) || ["paid", "cancelled"].includes(item.status)) continue;
    if (!isDate(item.dueDate)) { incomplete = true; continue; }
    if (item.dueDate <= asOfDate || item.dueDate > horizonDate) continue;
    const amount = toPaise(item.amount), paid = toPaise(item.paidAmount ?? 0);
    if (amount === null || paid === null || amount < 0 || paid < 0) { incomplete = true; continue; }
    const remaining = Math.max(0, amount - paid);
    if (remaining) { outflows = add(outflows, remaining); count++; }
  }
  const occurrenceByKey = new Map();
  for (const occurrence of rows(collections, "recurringOccurrences")) {
    if (!isRecord(occurrence) || !isDate(occurrence.dueDate)) { incomplete = true; continue; }
    occurrenceByKey.set(String(occurrence.templateId ?? "") + "|" + occurrence.dueDate, occurrence);
  }
  for (const template of rows(collections, "recurringTemplates")) {
    if (!isRecord(template)) { incomplete = true; continue; }
    if (template.active === false) continue;
    if (template.kind !== "Income" && template.kind !== "Expense") { incomplete = true; continue; }
    const firstDate = template.nextDueDate ?? template.nextDue;
    if (!isDate(firstDate)) { incomplete = true; continue; }
    const amount = toPaise(template.amount);
    if (amount === null || amount <= 0) { incomplete = true; continue; }
    const frequency = template.frequency;
    if (!["weekly", "monthly", "quarterly", "yearly"].includes(frequency)) {
      if (firstDate > asOfDate && firstDate <= horizonDate) {
        const key = String(template.id) + "|" + firstDate;
        const occurrence = occurrenceByKey.get(key);
        if (occurrence && ["paid", "missed"].includes(occurrence.status)) continue;
        if (!scheduledKeys.has(key)) {
          const scheduledAmount = occurrence ? toPaise(occurrence.amount ?? template.amount) : amount;
          const paid = occurrence ? toPaise(occurrence.paidAmount ?? 0) : 0;
          if (scheduledAmount === null || paid === null) incomplete = true;
          else if (scheduledAmount > paid) {
            const remaining = scheduledAmount - paid;
            if (template.kind === "Income") income = add(income, remaining); else outflows = add(outflows, remaining);
            count++;
          }
        }
      }
      incomplete = true;
      continue;
    }
    let dueDate = firstDate, index = 0;
    const durationCount = template.endMode === "duration"
      ? frequency === "weekly" ? template.durationWeeks
        : frequency === "quarterly" ? template.durationQuarters
          : frequency === "yearly" ? template.durationYears : template.durationMonths
      : null;
    if (template.endMode === "duration" && (!Number.isInteger(durationCount) || durationCount < 1)) { incomplete = true; continue; }
    while (dueDate <= horizonDate && index < 600) {
      if (template.endMode === "date" && (!isDate(template.endDate) || dueDate > template.endDate)) break;
      if (template.endMode === "duration" && index >= durationCount) break;
      if (dueDate > asOfDate) {
        const key = String(template.id) + "|" + dueDate;
        const occurrence = occurrenceByKey.get(key);
        if (occurrence && ["paid", "missed"].includes(occurrence.status)) {
          scheduledKeys.add(key);
        } else if (!scheduledKeys.has(key)) {
          const scheduledAmount = occurrence ? toPaise(occurrence.amount ?? template.amount) : amount;
          const paid = occurrence ? toPaise(occurrence.paidAmount ?? 0) : 0;
          if (scheduledAmount === null || paid === null || scheduledAmount < 0 || paid < 0) incomplete = true;
          else if (scheduledAmount > paid) {
            const remaining = scheduledAmount - paid;
            if (template.kind === "Income") income = add(income, remaining); else outflows = add(outflows, remaining);
            count++;
          }
          scheduledKeys.add(key);
        }
      }
      dueDate = advanceRecurringDate(dueDate, frequency);
      index++;
    }
  }
  return { income, outflows, net: income - outflows, count, horizonDate, incomplete };
}

const LIST_INTENTS = Object.freeze({
  borrowers: { collection: "lendingLoans", fields: ["borrowerName", "borrower", "name"], label: "Borrowers" },
  accounts: { collection: "accounts", fields: ["name"], label: "Accounts" },
  investments: { collection: "investmentHoldings", fields: ["name", "schemeName", "fundName"], label: "Investment holdings" },
  liabilities: { collection: "liabilities", fields: ["name", "lender", "provider"], label: "Liabilities" },
  goals: { collection: "goals", fields: ["name", "title"], label: "Savings goals" },
  budgets: { collection: "budgets", fields: ["category", "name"], label: "Budget categories" },
  payments: { collection: "paymentCommitments", fields: ["name", "title"], label: "Upcoming payment commitments" },
  recurring: { collection: "recurringTemplates", fields: ["name", "title"], label: "Recurring items" },
  assets: { collection: "manualAssets", fields: ["name", "title"], label: "Manual assets" }
});

function chooseListIntent(query) {
  if (/\b(?:balances?|amount|total|value|progress|due|spend|spent|interest|outstanding|how much|forecast|income|expense|emi)\b/i.test(query)) return null;
  if (!/\b(?:list|show|name|names|which|all my)\b/i.test(query)) return null;
  if (/\b(?:borrower|borrowers|people i lent|who owes me)\b/i.test(query)) return "list_borrowers";
  if (/\b(?:accounts?|banks?)\b/i.test(query)) return "list_accounts";
  if (/\b(?:investments?|holdings?|funds?|portfolio items?)\b/i.test(query)) return "list_investments";
  if (/\b(?:liabilities|loans|debts|lenders?)\b/i.test(query)) return "list_liabilities";
  if (/\b(?:goals?|savings goals?)\b/i.test(query)) return "list_goals";
  if (/\b(?:budgets?|budget categories)\b/i.test(query)) return "list_budgets";
  if (/\b(?:upcoming payments?|payment commitments?|bills?)\b/i.test(query)) return "list_payments";
  if (/\b(?:recurring|subscriptions?)\b/i.test(query)) return "list_recurring";
  if (/\b(?:manual assets?|other assets?|property)\b/i.test(query)) return "list_assets";
  return null;
}

function requestedEntityName(query) {
  const patterns = [
    /\bfor\s+["']?([a-z0-9][a-z0-9 .&'-]*?)["']?\s+(?:borrower|loan)\b/i,
    /\b(?:borrower|loan)\s+["']?([a-z0-9][a-z0-9 .&'-]*?)["']?\s+(?:outstanding|pending|remaining|owed|due)\b/i,
    /\b(?:for|named|name)\s+["']?([^?.,]+?)["']?\s*\??$/i
  ];
  for (const pattern of patterns) {
    const match = query.match(pattern);
    if (match?.[1]) return match[1].trim().replace(/\s+(?:borrower|loan)$/i, "");
  }
  return null;
}
function lendingBorrowerName(loan) {
  for (const field of ["borrowerName", "borrower", "name", "personName"]) {
    if (typeof loan?.[field] === "string" && loan[field].trim()) return loan[field].trim();
  }
  return null;
}
function borrowerOutstandingDetail(query, collections, asOfDate, selectedIndex = null) {
  if (!/\b(?:outstanding|pending|remaining|owed|owe|due)\b/i.test(query)) return null;
  const loans = rows(collections, "lendingLoans");
  const normalizedQuery = query.toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const namedLoans = loans.filter(loan => {
    const name = lendingBorrowerName(loan);
    if (!name) return false;
    const normalizedName = name.toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    return normalizedName.length >= 3 && (" " + normalizedQuery + " ").includes(" " + normalizedName + " ");
  });
  const matchedNames = [...new Set(namedLoans.map(lendingBorrowerName))];
  const name = matchedNames.length === 1 ? matchedNames[0] : requestedEntityName(query);
  if (!name) return null;
  const matches = loans.filter(loan => lendingBorrowerName(loan)?.toLocaleLowerCase() === name.toLocaleLowerCase());
  if (!matches.length) return { answer: "I couldn't find a borrower named " + name + " in your lending records.", intent: "borrower_outstanding" };
  if (matches.length > 1 && (!Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex >= matches.length)) {
    const choices = matches.map((loan, index) => {
      const date = isDate(loan.date) ? loan.date : "date unavailable";
      const principal = toPaise(loan.principal);
      const purpose = typeof loan.purpose === "string" && loan.purpose.trim() ? loan.purpose.trim() : "";
      return {
        label: "Loan " + (index + 1),
        date,
        principal: principal === null ? null : formatINR(principal),
        purpose,
        value: ["The first one", "The second one", "The third one", "The fourth one"][index] ?? ("Loan " + (index + 1))
      };
    });
    const summary = choices.map((item, index) => (index + 1) + ". " + item.date + ", principal " + (item.principal ?? "unavailable") + (item.purpose ? " — " + item.purpose : ""));
    return {
      answer: "I found multiple lending records for " + name + ". Which one do you mean? " + summary.join("; ") + ".",
      intent: "borrower_outstanding",
      interaction: { type: "loan_choice", title: "Choose the loan", options: choices }
    };
  }
  const loan = matches.length > 1 ? matches[selectedIndex] : matches[0];
  if (!isDate(loan.date) || loan.date > asOfDate) return { answer: "I couldn't calculate an outstanding balance for " + name + " from the available dated record.", intent: "borrower_outstanding" };
  const original = toPaise(loan.principal);
  if (original === null || original < 0) return { answer: "The principal record for " + name + " is incomplete, so I can't provide a reliable outstanding amount.", intent: "borrower_outstanding" };
  if (loan.repayments !== undefined && !Array.isArray(loan.repayments)) return { answer: "The repayment history for " + name + " is incomplete, so I can't provide a reliable outstanding amount.", intent: "borrower_outstanding" };
  let repaid = 0;
  for (const repayment of Array.isArray(loan.repayments) ? loan.repayments : []) {
    if (!isRecord(repayment) || !isDate(repayment.date)) return { answer: "A repayment record for " + name + " has an invalid date or structure, so I can't provide a reliable outstanding amount.", intent: "borrower_outstanding" };
    if (repayment.date > asOfDate) continue;
    if (repayment.date < loan.date) return { answer: "A repayment record for " + name + " predates the lending record, so I can't provide a reliable outstanding amount.", intent: "borrower_outstanding" };
    const amount = toPaise(repayment.principal ?? 0);
    if (amount === null || amount < 0) return { answer: "A repayment record for " + name + " is incomplete, so I can't provide a reliable outstanding amount.", intent: "borrower_outstanding" };
    repaid = add(repaid, amount);
  }
  return { answer: "Borrower: " + lendingBorrowerName(loan) + ". Principal outstanding: " + formatINR(Math.max(0, original - repaid)) + ".", intent: "borrower_outstanding" };
}


function lendingPeriod(query, asOfDate) {
  const explicit=query.match(/\b(20\d{2})-(0[1-9]|1[0-2])\b/);
  if(explicit)return explicit[1]+"-"+explicit[2];
  const months=["january","february","march","april","may","june","july","august","september","october","november","december"];
  const m=query.toLowerCase().match(/\b(january|february|march|april|may|june|july|august|september|october|november|december)(?:\s+(20\d{2}))?\b/);
  return m?(m[2]||asOfDate.slice(0,4))+"-"+String(months.indexOf(m[1])+1).padStart(2,"0"):null;
}
function lendingNaturalLanguageDetail(query, collections, asOfDate) {
  if (/\b(?:borrowers|people)\b/i.test(query) && /\b(?:outstanding|owe|owing|unpaid|still owe)\b/i.test(query)) {
    const totals=new Map(); let incomplete=false;
    for(const loan of rows(collections,"lendingLoans")){
      const name=lendingBorrowerName(loan);
      if(!name||!isDate(loan.date)){incomplete=true;continue;}
      if(loan.date>asOfDate)continue;
      const principal=toPaise(loan.principal);
      if(principal===null||principal<0|| (loan.repayments!==undefined&&!Array.isArray(loan.repayments))){incomplete=true;continue;}
      let repaid=0;
      for(const repayment of Array.isArray(loan.repayments)?loan.repayments:[]){
        if(!isRecord(repayment)||!isDate(repayment.date)){incomplete=true;continue;}
        if(repayment.date>asOfDate)continue;
        if(repayment.date<loan.date){incomplete=true;continue;}
        const amount=toPaise(repayment.principal??0);
        if(amount===null||amount<0){incomplete=true;continue;}
        repaid=add(repaid,amount);
      }
      totals.set(name,add(totals.get(name)??0,Math.max(0,principal-repaid)));
    }
    const entries=[...totals.entries()].filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);
    return {answer:(entries.length?"Borrowers with outstanding principal: "+entries.map(([n,v])=>n+" — "+formatINR(v)).join("; ")+".":"No borrowers with outstanding principal were found.")+(incomplete?" Some incomplete lending records may be omitted.":""),intent:"borrowers_with_outstanding"};
  }
  if (/\b(?:who|which borrower|person)\b/i.test(query) && /\b(?:repaid|paid back|repayment)\b/i.test(query) && /\b(?:most|highest|maximum|largest)\b/i.test(query)) {
    const totals=new Map(); let incomplete=false;
    for(const loan of rows(collections,"lendingLoans")){
      const name=lendingBorrowerName(loan);
      if(!name||!isDate(loan.date)){incomplete=true;continue;}
      if(loan.date>asOfDate)continue;
      if(loan.repayments!==undefined&&!Array.isArray(loan.repayments)){incomplete=true;continue;}
      for(const repayment of Array.isArray(loan.repayments)?loan.repayments:[]){
        if(!isRecord(repayment)||!isDate(repayment.date)){incomplete=true;continue;}
        if(repayment.date>asOfDate)continue;
        if(repayment.date<loan.date){incomplete=true;continue;}
        const p=toPaise(repayment.principal??0),i=toPaise(repayment.interest??0);
        if(p===null||p<0||i===null||i<0){incomplete=true;continue;}
        totals.set(name,add(totals.get(name)??0,add(p,i)));
      }
    }
    const ranked=[...totals.entries()].sort((a,b)=>b[1]-a[1]);
    const leaders=ranked.length&&ranked[0][1]>0?ranked.filter(([,v])=>v===ranked[0][1]):[];
    return {answer:(leaders.length?"Highest recorded repayments: "+leaders.map(([n,v])=>n+" — "+formatINR(v)).join("; ")+". Totals include principal and interest.":"No repayments are recorded.")+(incomplete?" Some incomplete records may affect this ranking.":""),intent:"borrower_repayment_ranking"};
  }
  if (/\binterest\b/i.test(query) && /\b(?:received|collected|came in|earned)\b/i.test(query) && !/\b(?:from|by)\s+[a-z]/i.test(query)) {
    const period=lendingPeriod(query,asOfDate); if(!period)return null;
    let total=0,entries=0,incomplete=false;
    for(const loan of rows(collections,"lendingLoans")){
      if(!isDate(loan.date)){incomplete=true;continue;}
      if(loan.date>asOfDate)continue;
      if(loan.repayments!==undefined&&!Array.isArray(loan.repayments)){incomplete=true;continue;}
      for(const repayment of Array.isArray(loan.repayments)?loan.repayments:[]){
        if(!isRecord(repayment)||!isDate(repayment.date)){incomplete=true;continue;}
        if(repayment.date>asOfDate||repayment.date.slice(0,7)!==period)continue;
        const amount=toPaise(repayment.interest??0);
        if(amount===null||amount<0){incomplete=true;continue;}
        total=add(total,amount);if(amount>0)entries++;
      }
    }
    return {answer:"Recorded interest received in "+period+" was "+formatINR(total)+" across "+entries+" interest payment(s)."+(incomplete?" Some incomplete records were excluded.":""),intent:"interest_received_by_period"};
  }
  return null;
}

function borrowerLendingSummaryDetail(query, collections, asOfDate) {
  if (!/\b(?:lending|lent|loan|borrower)\b/i.test(query) || !/\b(?:summary|overview|lent|loan|repay(?:ment|ments|ed)?|paid back|received)\b/i.test(query)) return null;
  const loans = rows(collections, "lendingLoans");
  const normalizedQuery = query.toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const namedLoans = loans.filter(loan => {
    const name = lendingBorrowerName(loan);
    if (!name) return false;
    const normalizedName = name.toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    return normalizedName.length >= 3 && (" " + normalizedQuery + " ").includes(" " + normalizedName + " ");
  });
  const names = [...new Set(namedLoans.map(lendingBorrowerName))];
  if (names.length > 1) return { answer: "I found more than one borrower name in that question. Please specify one borrower.", intent: "borrower_lending_summary" };
  if (!names.length) return null;
  const name = names[0];
  const matches = loans.filter(loan => lendingBorrowerName(loan)?.toLocaleLowerCase() === name.toLocaleLowerCase());
  let lent = 0, received = 0, incomplete = false;
  for (const loan of matches) {
    if (!isDate(loan.date)) { incomplete = true; continue; }
    if (loan.date > asOfDate) continue;
    const original = toPaise(loan.principal);
    if (original === null || original < 0) { incomplete = true; continue; }
    lent = add(lent, original);
    if (loan.repayments !== undefined && !Array.isArray(loan.repayments)) { incomplete = true; continue; }
    for (const repayment of Array.isArray(loan.repayments) ? loan.repayments : []) {
      if (!isRecord(repayment) || !isDate(repayment.date) || repayment.date < loan.date) { incomplete = true; continue; }
      if (repayment.date > asOfDate) continue;
      const principal = toPaise(repayment.principal ?? 0);
      const interest = toPaise(repayment.interest ?? 0);
      if (principal === null || principal < 0 || interest === null || interest < 0) { incomplete = true; continue; }
      received = add(received, add(principal, interest));
    }
  }
  if (incomplete) return { answer: "The lending or repayment history for " + name + " contains incomplete records, so I can't provide reliable borrower totals.", intent: "borrower_lending_summary" };
  return {
    answer: name + " — total principal lent: " + formatINR(lent) + "; total repayments received: " + formatINR(received) + " (principal and interest).",
    intent: "borrower_lending_summary"
  };
}

function borrowerInterestReceivedDetail(query, collections, asOfDate) {
  if (!/\binterest\b/i.test(query) || !/\b(?:paid|received|from|by)\b/i.test(query)) return null;
  const loans = rows(collections, "lendingLoans");
  const normalizedQuery = query.toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const namedLoans = loans.filter(loan => {
    const name = lendingBorrowerName(loan);
    if (!name) return false;
    const normalizedName = name.toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    return normalizedName.length >= 3 && (" " + normalizedQuery + " ").includes(" " + normalizedName + " ");
  });
  let name = [...new Set(namedLoans.map(lendingBorrowerName))][0] ?? null;
  if (!name) {
    const match = query.match(/\b(?:by|from)\s+([^?.,]+?)\s*\??$/i);
    if (match?.[1]) name = match[1].trim();
  }
  if (!name) return null;
  const matches = loans.filter(loan => lendingBorrowerName(loan)?.toLocaleLowerCase() === name.toLocaleLowerCase());
  if (!matches.length) return { answer: "I couldn't find a lending record for " + name + ".", intent: "borrower_interest_received" };
  let received = 0, incomplete = false, entries = 0;
  for (const loan of matches) {
    if (loan.repayments !== undefined && !Array.isArray(loan.repayments)) { incomplete = true; continue; }
    for (const repayment of Array.isArray(loan.repayments) ? loan.repayments : []) {
      if (!isRecord(repayment) || !isDate(repayment.date)) { incomplete = true; continue; }
      if (repayment.date > asOfDate) continue;
      const amount = toPaise(repayment.interest ?? 0);
      if (amount === null || amount < 0) { incomplete = true; continue; }
      received = add(received, amount);
      if (amount > 0) entries++;
    }
  }
  if (incomplete) return { answer: "The interest repayment history for " + name + " contains incomplete records, so I can't provide a reliable total.", intent: "borrower_interest_received" };
  return {
    answer: "Recorded interest received from " + name + " is " + formatINR(received) + " across " + matches.length + " lending record(s)" + (entries ? " (" + entries + " interest payment(s))." : "; no interest payments are recorded yet."),
    intent: "borrower_interest_received"
  };
}

function investmentCollectionDetail(query, collections, asOfDate) {
  const normalized = query.toLocaleLowerCase();
  const asksCollection = /\b(?:each|every|highest|largest|oldest|top|together|across|grouped|category|compare)\b/i.test(query) || /\bhow much\b/i.test(query) && /\bportfolio\b/i.test(query);
  if (!asksCollection || !/\b(?:investment|investments|holding|holdings|fund|funds|portfolio)\b/i.test(query)) return null;
  const calculated = investmentTotals(collections, asOfDate);
  let items = [...calculated.items];
  const categoryMatch = normalized.match(/\b(small[ -]?cap|mid[ -]?cap|large[ -]?cap|equity|debt|hybrid)\b/);
  if (categoryMatch) {
    const key = categoryMatch[1].replace(/[ -]/g, "");
    items = items.filter(item => (item.category + " " + item.name).toLocaleLowerCase().replace(/[ -]/g, "").includes(key));
  }
  const money = value => formatINR(value);
  const incompleteNote = calculated.incomplete ? " Some investment records were incomplete, so this result may be partial." : "";
  const staleNote = calculated.stale ? " " + calculated.stale + " valuation(s) are more than 90 days old." : "";
  if (/\b(?:grouped|category)\b/i.test(query)) {
    const categorized = items.filter(item => item.category.trim());
    if (!categorized.length) return { reply: "Fund-category labels are not recorded for these holdings, so I can’t reliably group them by category. I can still list or compare the recorded holdings.", intent: "investment_collection_detail" };
    const groups = new Map();
    for (const item of categorized) {
      const category = item.category.trim();
      const current = groups.get(category) ?? { count: 0, invested: 0, value: 0 };
      current.count++; current.invested += item.invested; current.value += item.current;
      groups.set(category, current);
    }
    const detail = [...groups.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([name,g]) => name + ": " + g.count + " holding(s), invested " + money(g.invested) + ", recorded value " + money(g.value)).join("; ");
    return { reply: "Investment holdings grouped by their recorded fund category: " + detail + "." + incompleteNote + staleNote + " Values use stored valuations, not live market prices.", intent: "investment_collection_detail" };
  }
  if (!items.length) return { reply: "I couldn’t find active investment holdings matching that scope in the saved records.", intent: "investment_collection_detail" };
  const ranked = [...items];
  if (/\b(?:highest|largest|top|two largest)\b/i.test(query)) {
    const metric = /\b(?:gain|profit|loss|return)\b/i.test(query) ? "gain" : "current";
    ranked.sort((a,b)=>b[metric]-a[metric] || a.name.localeCompare(b.name));
    const count = /\btwo largest\b/i.test(query) ? 2 : 1;
    const selected = ranked.slice(0,count);
    const label = metric === "gain" ? "recorded gain/loss" : "current recorded value";
    return { reply: (count === 1 ? "Highest holding by " : "Top holdings by ") + label + ": " + selected.map((item,index)=>(count > 1 ? (index+1)+". " : "")+item.name+" — "+money(item[metric])+" (invested "+money(item.invested)+", recorded value "+money(item.current)+")").join("; ") + "." + incompleteNote + staleNote + " Values use stored valuations, not live market prices.", intent: "investment_collection_detail" };
  }
  if (/\boldest\b/i.test(query)) {
    const oldest = [...ranked].filter(item => isDate(item.valuationDate)).sort((a,b)=>a.valuationDate.localeCompare(b.valuationDate))[0];
    return oldest ? { reply: "Oldest recorded valuation: " + oldest.name + " on " + oldest.valuationDate + ". Current value shown in My Money is " + money(oldest.current) + "." + (oldest.stale ? " This valuation is more than 90 days old." : "") + " Values use stored valuations, not live market prices.", intent: "investment_collection_detail" } : { reply: "No valid investment valuation dates are available in the saved holdings.", intent: "investment_collection_detail" };
  }
  const totalInvested = items.reduce((sum,item)=>add(sum,item.invested),0);
  const totalCurrent = items.reduce((sum,item)=>add(sum,item.current),0);
  const detail = items.map(item=>item.name+" — invested "+money(item.invested)+", recorded value "+money(item.current)+", gain/loss "+money(item.gain)+", valuation "+(item.valuationDate ?? "unavailable")).join("; ");
  return { reply: "Active investment holdings ("+items.length+"): "+detail+". Total invested: "+money(totalInvested)+", total recorded value: "+money(totalCurrent)+"."+incompleteNote+staleNote+" Values use stored valuations, not live market prices.", intent: "investment_collection_detail" };
}

function investmentHoldingDetail(query, collections, asOfDate) {
  const holdings = investmentTotals(collections, asOfDate).items;
  const normalize = value => value.toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const ignored = new Set(["how","much","have","has","been","what","is","the","my","in","for","of","show","tell","me","value","total","current","latest","recorded","worth","valuation","invested","investment","investments","holding","holdings","fund","funds","portfolio","mutual","please","get","give","find","check" ,"direct","plan","growth","option"]);
  const queryTokens = [...new Set(normalize(query).split(" ").filter(token => token.length >= 2 && !ignored.has(token)))];
  const hasValuationIntent = /\b(?:value|worth|valuation|invested|investment|holding|fund|portfolio)\b/i.test(query);
  const hasNamedScope = /\b(?:in|for|of)\s+[a-z0-9]/i.test(query);
  if (!queryTokens.length) return null;

  const ranked = holdings.map(item => {
    const nameTokens = [...new Set(normalize(item.name).split(" ").filter(token => token.length >= 2 && !ignored.has(token)))];
    const overlap = queryTokens.filter(token => nameTokens.includes(token)).length;
    return { item, overlap, coverage: overlap / queryTokens.length };
  }).filter(candidate => candidate.overlap > 0)
    .sort((a, b) => b.coverage - a.coverage || b.overlap - a.overlap);

  const best = ranked[0];
  const tied = best ? ranked.filter(candidate => candidate.coverage === best.coverage && candidate.overlap === best.overlap) : [];
  if (best && tied.length > 1) {
    return { reply: "I found more than one investment holding matching “" + query.trim() + "”. Please specify more of the fund name.", intent: "investment_holding_detail" };
  }
  if (best && best.coverage === 1) {
    const item = best.item;
    return { reply: item.name + " — invested basis: " + formatINR(item.invested) + "; current recorded value as of " + asOfDate + ": " + formatINR(item.current) + "; recorded gain/loss: " + formatINR(item.gain) + ". Last valuation date: " + (item.valuationDate ?? "unavailable") + "." + (item.stale ? " This valuation is more than 90 days old." : "") + " Values use stored valuations, not live market prices.", intent: "investment_holding_detail" };
  }
  if (hasValuationIntent && hasNamedScope) {
    return { reply: "I couldn’t find an investment holding matching that name. I haven’t substituted your overall portfolio total.", intent: "investment_holding_detail" };
  }
  return null;
}
function accountBalanceDetail(query, collections, asOfDate) {
  if (!/\b(?:balance|balances)\b/i.test(query) || !/\b(?:account|bank|cash)\b/i.test(query)) return null;
  const calculated = accountBalances(collections, asOfDate);
  const ignored = new Set(["my", "the", "what", "is", "are", "show", "tell", "me", "please", "account", "accounts", "bank", "banks", "cash", "balance", "balances", "current", "available", "amount", "projected", "projection", "forecast", "expected", "future", "next", "month", "months", "estimate", "estimated", "for"]);
  const normalizedQuery = query.toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const queryTokens = new Set(normalizedQuery.split(/\s+/).filter(token => token.length >= 3 && !ignored.has(token)));
  const bankAliases = new Map([["sbi", ["state bank of india"]]]);
  const aliasNames = [...bankAliases.entries()]
    .filter(([alias]) => queryTokens.has(alias) || normalizedQuery.split(/\s+/).includes(alias))
    .flatMap(([, names]) => names);
  const matches = calculated.accounts.filter(account => {
    const name = String(account.name ?? account.accountName ?? "").toLocaleLowerCase();
    const normalizedName = name.replace(/[^a-z0-9]+/g, " ").trim();
    if (!normalizedName) return false;
    if ((" " + normalizedQuery + " ").includes(" " + normalizedName + " ")) return true;
    if (aliasNames.some(alias => normalizedName === alias || normalizedName.includes(alias))) return true;
    return normalizedName.split(" ").some(token => token.length >= 3 && queryTokens.has(token));
  }).filter(account => calculated.balances.has(account.id));
  if (matches.length > 1) return { reply: "I found more than one matching account. Please specify the full account name.", intent: "account_balance_detail" };
  if (matches.length === 1) {
    const account = matches[0];
    return { reply: "Reconstructed balance for " + String(account.name ?? account.accountName ?? "Account") + " as of " + asOfDate + ": " + formatINR(calculated.balances.get(account.id)) + "." + (calculated.incomplete ? " Some account records were incomplete, so verify the source records." : ""), intent: "account_balance_detail", warnings: calculated.incomplete ? ["Some account balances could not be fully reconstructed from opening balances and account movements."] : [] };
  }
  if (queryTokens.size) return { reply: "I couldn't find a matching account for that bank or account name in your recorded workspace.", intent: "account_balance_detail" };
  return null;
}

function requestedUpcomingPaymentCount(query) {
  const match = query.match(/\b(?:upcoming|next)\s+(\d{1,2})\s+(?:payments?|bills?|expenses?)\b/i);
  if (!match) return null;
  const count = Number(match[1]);
  return Number.isInteger(count) && count >= 1 ? Math.min(count, 10) : null;
}

function answerListIntent(intent, collections) {
  const key = intent.slice(5);
  const config = LIST_INTENTS[key];
  if (!config) return null;
  const values = [];
  const seen = new Set();
  for (const item of rows(collections, config.collection)) {
    if (!isRecord(item) || item.archived === true || item.active === false) continue;
    let value = "";
    for (const field of config.fields) {
      if (typeof item[field] === "string" && item[field].trim()) { value = item[field].trim(); break; }
    }
    if (!value || seen.has(value.toLocaleLowerCase())) continue;
    seen.add(value.toLocaleLowerCase());
    values.push(value);
  }
  return values.length
    ? "Your " + config.label.toLowerCase() + ": " + values.join(", ") + "."
    : "I couldn't find any " + config.label.toLowerCase() + " in the recorded workspace data.";
}

function paymentThroughDate(message, asOfDate) {
  if (/\bthis month\b|\bcurrent month\b/i.test(message)) {
    const [year, month] = asOfDate.split("-").map(Number);
    return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
  }
  if (/\bnext month\b/i.test(message)) return nextCalendarMonthEnd(asOfDate);
  const named = message.match(/\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+(20\d{2})\b/i);
  if (named) {
    const month = ["january","february","march","april","may","june","july","august","september","october","november","december"].indexOf(named[1].toLowerCase()) + 1;
    return new Date(Date.UTC(Number(named[2]), month, 0)).toISOString().slice(0, 10);
  }
  const explicit = message.match(/\b(20\d{2})-(0[1-9]|1[0-2])\b/);
  if (explicit) return new Date(Date.UTC(Number(explicit[1]), Number(explicit[2]), 0)).toISOString().slice(0, 10);
  return null;
}

function chooseIntent(message) {
  const query = message.toLowerCase();
  const listIntent = chooseListIntent(query);
  if (listIntent) return listIntent;
  if (/\b(?:outstanding|pending|remaining|owed|due)\b/i.test(query)
    && /\b(?:borrower|borrowers|lent|lending|loan)\b/i.test(query)
    && requestedEntityName(message)) return "borrower_outstanding";
  if (/overall financial picture|financial summary|all my finances|complete financial picture/.test(query)) return "overview";
  if (/net worth|total wealth|wealth breakdown|assets and liabilities/.test(query)) return "net_worth";
  if (/projected.*(?:account|bank|cash).*balance|(?:account|bank|cash).*balance.*(?:next month|next 30 days|projected|forecast)/.test(query)) return "projected_balance";
  if (/investment|portfolio|mutual fund|funds?|small\s+cap|mid\s+cap|large\s+cap|stock holding|invested|investment return/.test(query)) return "investments";
  if (/money lent|\blent\b|lent out|borrower|lending|receivable|principal outstanding/.test(query)) return "lending";
  if (/liabilit|home loan|personal loan|vehicle loan|credit card balance|emi total|outstanding loan|how much.*owe|debt/.test(query)) return "liabilities";
  if (/budget|planned vs actual|budget remaining/.test(query)) return "budgets";
  if (/saving goal|savings goal|goal progress|goal contribution|how much.*saved/.test(query)) return "goals";
  if (/forecast|projected cash flow|next 30 days|next month cash flow/.test(query)) return "forecast";
  if (/recurring|payments?|bills?|upcoming payment|upcoming bill|payment due|commitment|emi due|calendar/.test(query)) return "payments";
  if (/account balance|bank balance|cash balance|how much.*accounts|how much.*(bank|cash|account)|balance by account/.test(query)) return "accounts";
  if (/income|salary|cash flow|report|trend|month over month/.test(query)) return "income";
  if (/spend|expense|monthly expense|monthly spending|category spend/.test(query)) return "spending";
  return null;
}
function calculateAnswer(intent, collections, asOfDate, period, periodCutoff, paymentEndDate = null) {
  const transactionData = transactionTotals(collections, period, periodCutoff);
  const accounts = accountBalances(collections, asOfDate);
  const investments = investmentTotals(collections, asOfDate);
  const lending = lendingTotals(collections, asOfDate);
  const liabilities = liabilitiesTotals(collections, asOfDate);
  const goals = goalsTotals(collections, asOfDate);
  const budgets = budgetTotals(collections, period, transactionData);
  const payments = paymentTotals(collections, asOfDate, paymentEndDate);
  const forecast = forecastTotals(collections, asOfDate, intent === "projected_balance" ? nextCalendarMonthEnd(asOfDate) : null);
  const warnings = [];
  if (transactionData.invalid) warnings.push(transactionData.invalid + " transaction record(s) had invalid dates or amounts.");
  if (accounts.incomplete) warnings.push("Some account balances could not be fully reconstructed from opening balances and account movements.");
  if (investments.incomplete) warnings.push("Some investment records were incomplete or had invalid amounts.");
  if (investments.stale) warnings.push(investments.stale + " investment valuation(s) are more than 90 days old.");
  if (lending.incomplete) warnings.push("Some lending records were incomplete or had invalid amounts.");
  if (liabilities.incomplete) warnings.push("Some liability balances or EMI amounts were invalid.");
  if (liabilities.stale) warnings.push(liabilities.stale + " liability balance snapshot(s) are more than 90 days old.");
  if (goals.incomplete) warnings.push("Some savings-goal entries were incomplete or invalid.");
  if (budgets.incomplete) warnings.push("Some budget amounts were invalid.");
  if (payments.incomplete) warnings.push("Some payment records were incomplete.");
  if ((intent === "forecast" || intent === "overview" || intent === "projected_balance") && forecast.incomplete) warnings.push("Some scheduled transaction or recurring records were incomplete; the forecast may be partial.");
  const diagnosticCount = (collections.__diagnostics?.structuralIssueCount ?? 0) + (collections.__diagnostics?.financialIssueCount ?? 0);
  if (diagnosticCount) warnings.push("Workspace validation reported " + diagnosticCount + " issue(s); verify the source records before relying on totals.");

  let answer = "";
  if (intent === "spending") {
    const categories = [...transactionData.categories.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    answer = "Your recorded expenses for " + period + " total " + formatINR(transactionData.expenses) + ".";
    if (categories.length) answer += " Top categories: " + categories.map(([name, amount]) => name + " " + formatINR(amount)).join("; ") + ".";
  } else if (intent === "income") {
    answer = "For " + period + ", recorded income is " + formatINR(transactionData.income) + " and expenses are " + formatINR(transactionData.expenses) + ", giving net recorded cash flow of " + formatINR(transactionData.income - transactionData.expenses) + ". Transfers are excluded.";
  } else if (intent === "accounts") {
    const list = accounts.accounts.filter(item => accounts.balances.has(item.id))
      .map(item => String(item.name ?? item.accountName ?? "Account") + ": " + formatINR(accounts.balances.get(item.id)));
    answer = "Reconstructed bank and Cash Wallet balances as of " + asOfDate + " total " + formatINR(accounts.total) + ". " + (list.length ? list.join("; ") + "." : "No account balances are available.");
  } else if (intent === "budgets") {
    answer = budgets.count
      ? "For " + period + ", planned budgets total " + formatINR(budgets.planned) + " and matching-category recorded expenses total " + formatINR(budgets.actual) + ". " + (budgets.remaining >= 0 ? formatINR(budgets.remaining) + " remains." : formatINR(-budgets.remaining) + " over plan.")
      : "I couldn't find budget records for " + period + ".";
  } else if (intent === "goals") {
    answer = "Across " + goals.count + " savings goal(s), recorded progress is " + formatINR(goals.saved) + " against targets of " + formatINR(goals.target) + "; the remaining target gap is " + formatINR(goals.remaining) + ".";
  } else if (intent === "payments") {
    const windowLabel = paymentEndDate ? " between " + asOfDate + " and " + paymentEndDate : " from " + asOfDate + " onward";
    answer = payments.count
      ? payments.count + " known payment(s) are due" + windowLabel + ", totalling " + formatINR(payments.due) + ". " + (payments.next ? "Next: " + payments.next.name + " on " + payments.next.date + " (" + formatINR(payments.next.amount) + ")." : "")
      : "No upcoming payment commitments or active recurring expenses were found" + windowLabel + ".";
  } else if (intent === "projected_balance") {
    const projected = accounts.bankCashTotal + forecast.net;
    answer = "Your estimated combined bank and Cash Wallet balance by " + forecast.horizonDate + " is " + formatINR(projected) + " (recorded balance " + formatINR(accounts.bankCashTotal) + ", plus scheduled net cash flow " + formatINR(forecast.net) + "). This is an aggregate schedule-based estimate, not an account-specific or live bank balance.";
  } else if (intent === "forecast") {
    answer = "For the next 30 days (through " + forecast.horizonDate + "), recorded future transactions and scheduled recurring items indicate expected income of " + formatINR(forecast.income) + " and expected outflows of " + formatINR(forecast.outflows) + ", for estimated net cash flow of " + formatINR(forecast.net) + ". This is a schedule-based estimate, not a guaranteed balance or a live bank forecast.";
  } else if (intent === "lending") {
    answer = "Recorded principal still owed to you is " + formatINR(lending.principal) + ". Recorded and accrued interest due is " + formatINR(lending.interestDue) + " (including estimated current accrual of " + formatINR(lending.accruedInterest) + "), interest received " + formatINR(lending.interestReceived) + ", written off " + formatINR(lending.writtenOff) + ", leaving estimated unpaid interest of " + formatINR(lending.interestPending) + ".";
  } else if (intent === "liabilities") {
    answer = "Recorded liabilities total " + formatINR(liabilities.total) + " outstanding across " + liabilities.count + " item(s), with recorded monthly EMIs totalling " + formatINR(liabilities.emi) + ".";
  } else if (intent === "investments") {
    answer = "Across " + investments.count + " active investment holding(s), current recorded value is " + formatINR(investments.current) + " against invested basis of " + formatINR(investments.invested) + ", a recorded gain/loss of " + formatINR(investments.gain) + ". Values use stored valuations and are not live market prices.";
  } else if (intent === "overview") {
    let manualAssets = 0;
    for (const item of rows(collections, "manualAssets")) {
      const value = toPaise(item?.valuePaise, "paise");
      if (value === null || value < 0) { warnings.push("Some manual asset values were invalid and excluded."); continue; }
      manualAssets = add(manualAssets, value);
    }
    const assets = add(add(add(accounts.bankCashTotal, investments.current), lending.principal), manualAssets);
    answer = "Your recorded financial overview as of " + asOfDate + ": estimated net worth " + formatINR(assets - liabilities.total) + " (bank/Cash " + formatINR(accounts.bankCashTotal) + ", investments " + formatINR(investments.current) + ", principal lent " + formatINR(lending.principal) + ", manual assets " + formatINR(manualAssets) + " less liabilities " + formatINR(liabilities.total) + "). " +
      period + " income " + formatINR(transactionData.income) + ", expenses " + formatINR(transactionData.expenses) + ", net cash flow " + formatINR(transactionData.income - transactionData.expenses) + ". " +
      "Budgets: " + formatINR(budgets.planned) + " planned, " + formatINR(budgets.actual) + " spent. Savings goals: " + formatINR(goals.saved) + " saved against " + formatINR(goals.target) + ". " +
      "Upcoming known commitments: " + formatINR(payments.due) + ". Next 30-day forecast: income " + formatINR(forecast.income) + ", outflows " + formatINR(forecast.outflows) + ", net " + formatINR(forecast.net) + ". Recorded unpaid lending interest: " + formatINR(lending.interestPending) + ".";
  } else if (intent === "net_worth") {
    let manualAssets = 0, invalidManualAssets = 0;
    for (const item of rows(collections, "manualAssets")) {
      const value = toPaise(item?.valuePaise, "paise");
      if (value === null || value < 0) { invalidManualAssets++; continue; }
      manualAssets = add(manualAssets, value);
    }
    if (invalidManualAssets) warnings.push(invalidManualAssets + " manual asset record(s) had invalid values and were excluded.");
    const assets = add(add(add(accounts.bankCashTotal, investments.current), lending.principal), manualAssets);
    answer = "Based on recorded data as of " + asOfDate + ", assets total " + formatINR(assets) + " (bank/Cash " + formatINR(accounts.total) + ", investments " + formatINR(investments.current) + ", principal lent " + formatINR(lending.principal) + ", manual assets " + formatINR(manualAssets) + ") less liabilities of " + formatINR(liabilities.total) + " gives estimated net worth of " + formatINR(assets - liabilities.total) + ". Lending Pool cash is not counted as a separate asset.";
  }
  if (warnings.length) answer += " Data-quality note: " + warnings.join(" ");
  return { answer, warnings };
}

function resolveOutstandingFollowUp(message, history, collections, asOfDate) {
  if (!Array.isArray(history) || history.length < 2) return null;
  const selection = message.trim().match(/^(?:the\s+)?(?:(first|second|third|fourth|last|1st|2nd|3rd|4th|1|2|3|4)(?:\s+(?:one|loan))?|loan\s+(1|2|3|4))[.!]?$/i);
  if (!selection) return null;
  const previousUser = history[history.length - 2];
  const previousAssistant = history[history.length - 1];
  if (previousUser?.role !== "user" || previousAssistant?.role !== "assistant" ||
      !/\b(?:outstanding|pending|remaining|owed|owe|due)\b/i.test(previousUser.content) ||
      !/I found multiple lending records for/i.test(previousAssistant.content)) return null;
  const nameMatch = previousAssistant.content.match(/I found multiple lending records for\s+(.+?)\.\s+Which one/i);
  if (!nameMatch) return null;
  const ordinal = (selection[1] ?? selection[2]).toLowerCase();
  const index = ({ first: 0, "1st": 0, "1": 0, second: 1, "2nd": 1, "2": 1, third: 2, "3rd": 2, "3": 2, fourth: 3, "4th": 3, "4": 3 })[ordinal];
  const matches = rows(collections, "lendingLoans").filter(loan =>
    lendingBorrowerName(loan)?.toLocaleLowerCase() === nameMatch[1].trim().toLocaleLowerCase()
  );
  const selectedIndex = ordinal === "last" ? matches.length - 1 : index;
  if (!Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex >= matches.length) {
    return { answer: "That choice doesn't match the loan options I listed. Please choose one of the numbered loans.", intent: "borrower_outstanding" };
  }
  return borrowerOutstandingDetail(previousUser.content, collections, asOfDate, selectedIndex);
}

/** One consent-gated read-only permission. Raw workspace records never leave this Worker. */
export async function answerFinancialQuestion({ db, principal, message, conversationHistory = [], now = new Date(), readWorkspace = readAuthorizedFinancialWorkspace }) {
  const intent = chooseIntent(message);
  const mayBeNamedOutstanding = /\b(?:outstanding|pending|remaining|owed|owe|due)\b/i.test(message);
  const mayBePoolQuery = /\b(?:funded the pool|added to the pool|transferred into the pool|pool funding|pool(?:'s)? reconciliation|unreconciled pool|lending\s+pool.{0,40}\breconcil\w*)\b/i.test(message);
  const mayBeNamedInterest = /\binterest\b/i.test(message) && /\b(?:paid|received|from|by)\b/i.test(message);
  const mayBeLendingRanking = /\b(?:who|which borrower|person)\b/i.test(message) && /\b(?:repaid|paid back|repayment)\b/i.test(message) && /\b(?:most|highest|maximum|largest)\b/i.test(message);
  const mayBeOutstandingBorrowerList = /\b(?:borrowers|people)\b/i.test(message) && /\b(?:outstanding|owe|owing|unpaid|still owe)\b/i.test(message);
  const mayBePeriodInterest = /\binterest\b/i.test(message) && /\b(?:received|collected|came in|earned)\b/i.test(message);
  const mayBeAccountBalance = /\b(?:account|bank|cash)\b.*\bbalance\b|\bbalance\b.*\b(?:account|bank|cash)\b/i.test(message);
  const hasAccountMovementScope = /\b(?:account|bank)\b/i.test(message) || /\bbalance\b.*\bchange(?:d)?\b/i.test(message);
  const mayBeAccountMovement = (hasAccountMovementScope || /\b(?:transfer(?:s)?\s+(?:in|out)|credits?|debits?|withdrawals?|deposits?)\b/i.test(message)) && /\b(?:movement|moving|credits?|debits?|withdrawals?|deposits?|transfers?|inflow|outflow|money in|money out|income and expenses|balance change|balance changed)\b/i.test(message);
  const hasTransactionTarget = /\btransactions?\b/i.test(message) || /\bcash\s+expenses?\b/i.test(message) || /\b(?:merchant|notes?|tagged|cash wallet|upi|category|categories)\b/i.test(message) || /\bcategory[- ]wise\b/i.test(message) || /\bcompare\b.+\b(?:vs\.?|versus)\b/i.test(message) || /\b(?:from|in)\s+(?:my\s+)?[a-z0-9 &.-]+\s+account\b/i.test(message) || /\b(?:payment|payments|purchase|purchases|transaction|transactions)\s+(?:made\s+)?to\s+[a-z0-9 &.-]+/i.test(message) || /\b(?:paid|pay)\s+to\s+[a-z0-9 &.-]+/i.test(message) || /\b(?:how\s+often|how\s+many\s+times)\s+(?:did\s+i\s+)?pay\s+[a-z0-9 &.-]+/i.test(message);
  const mayBeTransactionSearch = hasTransactionTarget && /\b(?:find|search|show|list|which|how many|count|largest|highest|total|how much|compare)\b/i.test(message) && !/\b(?:upcoming|due|commitment|recurring|budget|investments?|mutual fund|fund categories|lending\s+pool|pool\s+funding|funding\s+source|funded\s+the\s+pool)\b/i.test(message);
  const priorAssistant = Array.isArray(conversationHistory) ? conversationHistory.at(-1) : null;
  const mayBeOutstandingFollowUp = /^(?:the\s+)?(?:(?:first|second|third|fourth|last|1st|2nd|3rd|4th|1|2|3|4)(?:\s+(?:one|loan))?|loan\s+(?:1|2|3|4))[.!]?$/i.test(message.trim()) &&
    priorAssistant?.role === "assistant" && /I found multiple lending records for/i.test(priorAssistant.content);
  if (!intent && !mayBeTransactionSearch && !mayBeNamedOutstanding && !mayBeNamedInterest && !mayBeOutstandingFollowUp && !mayBeLendingRanking && !mayBeOutstandingBorrowerList && !mayBePeriodInterest && !mayBeAccountBalance && !mayBeAccountMovement && !mayBePoolQuery) return null;
  const snapshot = await readWorkspace({ db, principal, now });
  const asOfDate = indiaDate(now);
  const transactionDetail = transactionSearchDetail(message, snapshot.collections, asOfDate);
  if (transactionDetail) return Object.freeze({ reply: transactionDetail.reply, model: "deterministic-workspace-calculation", financialDataUsed: true, financialIntent: transactionDetail.intent, period: transactionDetail.period ?? null, asOfDate, warnings: Object.freeze(transactionDetail.warnings ?? []) });
  const followUp = resolveOutstandingFollowUp(message, conversationHistory, snapshot.collections, asOfDate);
  if (followUp) return Object.freeze({ reply: followUp.answer, model: "deterministic-workspace-calculation", financialDataUsed: true, financialIntent: followUp.intent, asOfDate, warnings: Object.freeze([]) });
  const poolDetail = lendingPoolDetail(message, snapshot.collections, snapshot.settings, asOfDate);
  if (poolDetail) return Object.freeze({ reply: poolDetail.reply, model: "deterministic-workspace-calculation", financialDataUsed: true, financialIntent: poolDetail.intent, asOfDate, warnings: Object.freeze(poolDetail.warnings ?? []) });
  const naturalLendingDetail = lendingNaturalLanguageDetail(message, snapshot.collections, asOfDate);
  if (naturalLendingDetail) return Object.freeze({ reply: naturalLendingDetail.answer, model: "deterministic-workspace-calculation", financialDataUsed: true, financialIntent: naturalLendingDetail.intent, asOfDate, warnings: Object.freeze([]) });
  const borrowerSummary = borrowerLendingSummaryDetail(message, snapshot.collections, asOfDate);
  if (borrowerSummary) return Object.freeze({ reply: borrowerSummary.answer, model: "deterministic-workspace-calculation", financialDataUsed: true, financialIntent: borrowerSummary.intent, asOfDate, warnings: Object.freeze([]) });
  const interestDetail = borrowerInterestReceivedDetail(message, snapshot.collections, asOfDate);
  if (interestDetail) return Object.freeze({ reply: interestDetail.answer, model: "deterministic-workspace-calculation", financialDataUsed: true, financialIntent: interestDetail.intent, asOfDate, warnings: Object.freeze([]) });
  const targeted = borrowerOutstandingDetail(message, snapshot.collections, asOfDate);
  const investmentCollection = !targeted ? investmentCollectionDetail(message, snapshot.collections, asOfDate) : null;
  if (investmentCollection) return Object.freeze({ reply: investmentCollection.reply, model: "deterministic-workspace-calculation", financialDataUsed: true, financialIntent: investmentCollection.intent, asOfDate, warnings: Object.freeze([]) });
  const investmentDetail = !targeted ? investmentHoldingDetail(message, snapshot.collections, asOfDate) : null;
  if (investmentDetail) return Object.freeze({ reply: investmentDetail.reply, model: "deterministic-workspace-calculation", financialDataUsed: true, financialIntent: investmentDetail.intent, asOfDate, warnings: Object.freeze([]) });
  const movementDetail = !targeted ? accountMovementDetail(message, snapshot.collections, asOfDate) : null;
  if (movementDetail) return Object.freeze({ reply: movementDetail.reply, model: "deterministic-workspace-calculation", financialDataUsed: true, financialIntent: movementDetail.intent, asOfDate, warnings: Object.freeze(movementDetail.warnings ?? []) });
  const accountDetail = !targeted ? accountBalanceDetail(message, snapshot.collections, asOfDate) : null;
  if (accountDetail) return Object.freeze({ reply: accountDetail.reply, model: "deterministic-workspace-calculation", financialDataUsed: true, financialIntent: accountDetail.intent, asOfDate, warnings: Object.freeze(accountDetail.warnings ?? []) });
  const upcomingCount = requestedUpcomingPaymentCount(message);
  if (upcomingCount !== null) {
    const paymentData = paymentTotals(snapshot.collections, asOfDate);
    const selected = paymentData.upcoming.slice(0, upcomingCount);
    const reply = selected.length
      ? "Your next " + selected.length + " upcoming payment(s): " + selected.map((item, index) => (index + 1) + ". " + item.name + " — " + item.date + " (" + formatINR(item.amount) + ")").join("; ") + "."
      : "No upcoming payments were found from " + asOfDate + " onward.";
    return Object.freeze({ reply, model: "deterministic-workspace-calculation", financialDataUsed: true, financialIntent: "upcoming_payment_list", asOfDate, warnings: Object.freeze(paymentData.incomplete ? ["Some payment records were incomplete."] : []) });
  }
  if (!targeted && intent?.startsWith("list_")) {
    const list = answerListIntent(intent, snapshot.collections);
    return Object.freeze({ reply: list, model: "deterministic-workspace-calculation", financialDataUsed: true, financialIntent: intent, asOfDate, warnings: Object.freeze([]) });
  }
  if (targeted) return Object.freeze({ reply: targeted.answer, ...(targeted.interaction ? { interaction: targeted.interaction } : {}), model: "deterministic-workspace-calculation", financialDataUsed: true, financialIntent: targeted.intent, asOfDate, warnings: Object.freeze([]) });
  if (!intent) return null;
  const { period, cutoff } = resolvePeriod(message, asOfDate);
  const collections = { ...snapshot.collections, __diagnostics: snapshot.diagnostics };
  const endDate = intent === "payments" ? paymentThroughDate(message, asOfDate) : null;
  const result = calculateAnswer(intent, collections, asOfDate, period, cutoff, endDate);
  return Object.freeze({
    reply: result.answer,
    model: "deterministic-workspace-calculation",
    financialDataUsed: true,
    financialIntent: intent,
    asOfDate,
    warnings: Object.freeze(result.warnings)
  });
}
