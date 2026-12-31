const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const rows = (collections, key) => Array.isArray(collections?.[key]) ? collections[key] : [];
const validDate = value => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};
const paise = value => {
  const n = typeof value === "number" || (typeof value === "string" && value.trim()) ? Number(value) : NaN;
  const scaled = n * 100, rounded = Math.round(scaled);
  return Number.isFinite(n) && Number.isSafeInteger(rounded) && Math.abs(scaled - rounded) < 1e-6 ? rounded : null;
};
const add = (a, b) => {
  const result = a + b;
  if (!Number.isSafeInteger(result)) throw new Error("Lending Pool total exceeds the supported safe range.");
  return result;
};
const money = value => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2
}).format(value / 100);

const MONTHS = Object.freeze(["january","february","march","april","may","june","july","august","september","october","november","december"]);
function monthWindow(query, asOfDate) {
  const currentYear = Number(asOfDate.slice(0, 4));
  const currentMonth = Number(asOfDate.slice(5, 7));
  if (/\b(?:this month|current month|current calendar month)\b/i.test(query)) {
    return { start: asOfDate.slice(0, 7) + "-01", end: asOfDate };
  }
  if (/\b(?:last month|previous month|previous calendar month)\b/i.test(query)) {
    const d = new Date(Date.UTC(currentYear, currentMonth - 2, 1));
    const start = d.toISOString().slice(0, 10);
    const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).toISOString().slice(0, 10);
    return { start, end };
  }
  const words = query.toLowerCase().split(/\W+/); const match = MONTHS.findIndex(month => words.includes(month));
  if (match >= 0) {
    const year = match + 1 > currentMonth ? currentYear - 1 : currentYear;
    const start = new Date(Date.UTC(year, match, 1)).toISOString().slice(0, 10);
    const end = new Date(Date.UTC(year, match + 1, 0)).toISOString().slice(0, 10);
    return { start, end: end > asOfDate ? asOfDate : end };
  }
  return null;
}
function poolEvents(collections, asOfDate) {
  const accounts = new Map(rows(collections, "accounts").filter(isRecord).map(item => [item.id, item]));
  const events = [];
  let incomplete = false;
  const push = event => {
    if (!validDate(event.date)) { incomplete = true; return; }
    if (event.date > asOfDate) return;
    const amount = paise(event.amount);
    if (amount === null || amount <= 0) { incomplete = true; return; }
    events.push({ ...event, amount });
  };
  for (const fund of rows(collections, "lendingPoolFunds")) {
    if (!isRecord(fund)) { incomplete = true; continue; }
    if (fund.balanceAffecting === false) continue;
    if (fund.balanceAffecting !== undefined && typeof fund.balanceAffecting !== "boolean") { incomplete = true; continue; }
    if (fund.sourceMode === "Opening balance") continue;
    if (fund.sourceMode !== "Account" && fund.sourceMode !== "Cash") { incomplete = true; continue; }
    const account = fund.accountId ? accounts.get(fund.accountId) : null;
    if (fund.sourceMode === "Account" && (!account || (account.accountType ?? account.type) === "Cash")) { incomplete = true; continue; }
    if (fund.sourceMode === "Cash" && fund.accountId && (!account || (account.accountType ?? account.type) !== "Cash")) { incomplete = true; continue; }
    push({ id: fund.id, date: fund.date, amount: fund.amount, type: "Funding", direction: "in", source: fund.sourceMode, accountName: account?.name ?? (fund.sourceMode === "Cash" ? "Cash Wallet" : "Bank account") });
  }
  for (const loan of rows(collections, "lendingLoans")) {
    if (!isRecord(loan)) { incomplete = true; continue; }
    if (loan.balanceAffecting === false) continue;
    if (loan.balanceAffecting !== undefined && typeof loan.balanceAffecting !== "boolean") { incomplete = true; continue; }
    if (loan.paymentMode === "Lending Pool") {
      if (loan.accountId) incomplete = true;
      else push({ id: loan.id, date: loan.date, amount: loan.principal, type: "Loan disbursement", direction: "out", source: "Lending Pool" });
    }
    if (loan.repayments !== undefined && !Array.isArray(loan.repayments)) { incomplete = true; continue; }
    for (const repayment of Array.isArray(loan.repayments) ? loan.repayments : []) {
      if (!isRecord(repayment)) { incomplete = true; continue; }
      if (repayment.balanceAffecting === false) continue;
      if (repayment.balanceAffecting !== undefined && typeof repayment.balanceAffecting !== "boolean") { incomplete = true; continue; }
      if ((repayment.paymentMode ?? loan.paymentMode) !== "Lending Pool") continue;
      if (repayment.accountId) { incomplete = true; continue; }
      const principal = paise(repayment.principal), interest = paise(repayment.interest ?? 0);
      if (principal === null || interest === null || principal < 0 || interest < 0 || principal + interest <= 0) { incomplete = true; continue; }
      push({ id: repayment.id, date: repayment.date, amount: (principal + interest) / 100, type: "Loan repayment", direction: "in", source: "Lending Pool" });
    }
  }
  for (const adjustment of rows(collections, "lendingPoolAdjustments")) {
    if (!isRecord(adjustment)) { incomplete = true; continue; }
    if (!["increase","decrease"].includes(adjustment.direction)) { incomplete = true; continue; }
    push({ id: adjustment.id, date: adjustment.date, amount: adjustment.amount, type: "Adjustment", direction: adjustment.direction === "increase" ? "in" : "out", source: "Adjustment", description: adjustment.description ?? "" });
  }
  events.sort((a,b)=>b.date.localeCompare(a.date) || String(b.id ?? "").localeCompare(String(a.id ?? "")));
  return { events, incomplete };
}

function lendingPoolReconciliationSummary(collections, settings, events, asOfDate) {
  const records = rows(collections, "lendingPoolReconciliations");
  let incomplete = false;
  const snapshots = [];
  for (const record of records) {
    if (!isRecord(record) || typeof record.id !== "string" || !record.id.trim() || !validDate(record.date)) {
      incomplete = true; continue;
    }
    if (record.date > asOfDate) continue;
    const counted = paise(record.countedBalance);
    const calculated = paise(record.calculatedBalance);
    const difference = paise(record.difference);
    if (counted === null || calculated === null || difference === null || counted < 0 || calculated < 0 ||
        difference !== counted - calculated) {
      incomplete = true; continue;
    }
    snapshots.push({ ...record, counted, calculated, difference });
  }
  snapshots.sort((a,b)=>b.date.localeCompare(a.date) || String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? "")));
  if (!snapshots.length) {
    return {
      intent: "lending_pool_reconciliation",
      reply: "No recorded Lending Pool reconciliation snapshot was found. The assistant can read existing snapshots but cannot create or change one; use the Lending Pool Reconcile action in the app after counting the Pool cash.",
      warnings: incomplete ? ["Some reconciliation records were invalid and excluded."] : []
    };
  }
  const latest = snapshots[0];
  let reconstructed = 0, openingIncomplete = false;
  const opening = settings?.lendingPoolOpeningBalance ?? collections?.lendingPoolOpeningBalance ?? null;
  if (opening !== null) {
    if (!isRecord(opening) || !validDate(opening.date)) openingIncomplete = true;
    else if (opening.date <= latest.date) {
      const amount = paise(opening.amount);
      if (amount === null || amount < 0) openingIncomplete = true;
      else reconstructed = amount;
    }
  } else {
    for (const fund of rows(collections, "lendingPoolFunds")) {
      if (!isRecord(fund) || fund.sourceMode !== "Opening balance" || fund.balanceAffecting === false) continue;
      if (!validDate(fund.date)) { openingIncomplete = true; continue; }
      if (fund.date > latest.date) continue;
      const amount = paise(fund.amount);
      if (amount === null || amount < 0) { openingIncomplete = true; continue; }
      reconstructed = add(reconstructed, amount);
    }
  }
  for (const event of events) {
    if (event.date > latest.date) continue;
    reconstructed = add(reconstructed, event.direction === "in" ? event.amount : -event.amount);
  }
  const varianceLabel = latest.difference === 0 ? "Matched" : latest.difference > 0 ? "Surplus counted" : "Shortfall counted";
  const recordedVariance = latest.difference === 0 ? money(0) :
    (latest.difference > 0 ? "+" : "−") + money(Math.abs(latest.difference));
  const currentRecordDrift = reconstructed - latest.calculated;
  const driftText = currentRecordDrift === 0
    ? "Current stored Pool records still reconstruct the snapshot's calculated amount."
    : "Current stored Pool records now reconstruct " + money(reconstructed) + " for that date, a " +
      (currentRecordDrift > 0 ? "+" : "−") + money(Math.abs(currentRecordDrift)) +
      " difference from the snapshot's historical calculated amount. The snapshot itself is unchanged.";
  const reply = "Latest recorded Lending Pool reconciliation on " + latest.date + ": " + varianceLabel +
    ". Counted " + money(latest.counted) + "; calculated at the time " + money(latest.calculated) +
    "; recorded variance " + recordedVariance + ". " + driftText +
    " This is a read-only historical snapshot; the assistant cannot create or modify reconciliations." +
    (incomplete || openingIncomplete ? " Some reconciliation/opening records were invalid and may be excluded." : "");
  return {
    intent: "lending_pool_reconciliation",
    reply,
    warnings: incomplete || openingIncomplete ? ["Some reconciliation or opening-balance records were invalid and may be excluded."] : []
  };
}

function listEventLines(events) {
  return events.map(event => "- " + event.date + ": " + event.type + " " + money(event.amount) +
    (event.source === "Account" || event.source === "Cash" ? " (" + event.source + ": " + event.accountName + ")" : "") +
    (event.type === "Adjustment" ? " (" + (event.direction === "in" ? "increase" : "decrease") + ")" : "") +
    (event.description ? " — " + event.description : "")).join("\n");
}

/**
 * Calculate only Lending Pool cash. Bank/Cash account balances and borrower
 * principal outstanding are separate ledgers and are never added here.
 */
export function lendingPoolDetail(query, collections, settings, asOfDate) {
  if (!/\b(?:lending pool|pool cash|pool balance|pool funding|pool adjustments|pool movements|pool(?:'s)? reconciliation|unreconciled pool|funded the pool|added to the pool|transferred into the pool)\b/i.test(query)) return null;
  const asksForReconciliation = /\b(?:reconcil|variance|unreconciled|reconcile)\b/i.test(query);

  let incomplete = false;
  const eventResult = poolEvents(collections, asOfDate);
  let opening = 0, funding = 0, disbursed = 0, repaidPrincipal = 0, repaidInterest = 0;
  let adjustmentsIn = 0, adjustmentsOut = 0;
  const openingRecord = settings?.lendingPoolOpeningBalance ?? collections?.lendingPoolOpeningBalance ?? null;
  if (openingRecord !== null) {
    if (!isRecord(openingRecord) || !validDate(openingRecord.date)) incomplete = true;
    else if (openingRecord.date <= asOfDate) {
      const amount = paise(openingRecord.amount);
      if (amount === null || amount < 0) incomplete = true;
      else opening = amount;
    }
  } else {
    for (const fund of rows(collections, "lendingPoolFunds")) {
      if (!isRecord(fund) || fund.sourceMode !== "Opening balance") continue;
      if (fund.balanceAffecting === false) continue;
      if (!validDate(fund.date)) { incomplete = true; continue; }
      if (fund.date > asOfDate) continue;
      const amount = paise(fund.amount);
      if (amount === null || amount < 0) { incomplete = true; continue; }
      opening = add(opening, amount);
    }
  }

  for (const fund of rows(collections, "lendingPoolFunds")) {
    if (!isRecord(fund)) { incomplete = true; continue; }
    if (fund.balanceAffecting === false) continue;
    if (fund.balanceAffecting !== undefined && typeof fund.balanceAffecting !== "boolean") { incomplete = true; continue; }
    if (!validDate(fund.date)) { incomplete = true; continue; }
    if (fund.date > asOfDate) continue;
    if (fund.sourceMode === "Opening balance") continue;
    if (!["Account", "Cash", "Opening balance"].includes(fund.sourceMode)) { incomplete = true; continue; }
    const amount = paise(fund.amount);
    if (amount === null || amount <= 0) { incomplete = true; continue; }
    funding = add(funding, amount);
  }

  for (const loan of rows(collections, "lendingLoans")) {
    if (!isRecord(loan)) { incomplete = true; continue; }
    if (loan.balanceAffecting === false) continue;
    if (loan.balanceAffecting !== undefined && typeof loan.balanceAffecting !== "boolean") { incomplete = true; continue; }

    if (loan.paymentMode === "Lending Pool") {
      if (!validDate(loan.date)) incomplete = true;
      else if (loan.date <= asOfDate) {
        if (loan.accountId) incomplete = true;
        else {
          const principal = paise(loan.principal);
          if (principal === null || principal <= 0) incomplete = true;
          else disbursed = add(disbursed, principal);
        }
      }
    }

    if (loan.repayments !== undefined && !Array.isArray(loan.repayments)) { incomplete = true; continue; }
    for (const repayment of Array.isArray(loan.repayments) ? loan.repayments : []) {
      if (!isRecord(repayment)) { incomplete = true; continue; }
      if (repayment.balanceAffecting === false) continue;
      if (repayment.balanceAffecting !== undefined && typeof repayment.balanceAffecting !== "boolean") { incomplete = true; continue; }
      if ((repayment.paymentMode ?? loan.paymentMode) !== "Lending Pool") continue;
      if (!validDate(loan.date) || !validDate(repayment.date)) { incomplete = true; continue; }
      if (loan.date > asOfDate || repayment.date > asOfDate) continue;
      if (repayment.date < loan.date || repayment.accountId) { incomplete = true; continue; }
      const principalPaid = paise(repayment.principal);
      const interestPaid = paise(repayment.interest ?? 0);
      if (principalPaid === null || interestPaid === null || principalPaid < 0 || interestPaid < 0 || principalPaid + interestPaid <= 0) {
        incomplete = true; continue;
      }
      repaidPrincipal = add(repaidPrincipal, principalPaid);
      repaidInterest = add(repaidInterest, interestPaid);
    }
  }

  for (const adjustment of rows(collections, "lendingPoolAdjustments")) {
    if (!isRecord(adjustment)) { incomplete = true; continue; }
    if (!validDate(adjustment.date)) { incomplete = true; continue; }
    if (adjustment.date > asOfDate) continue;
    const amount = paise(adjustment.amount);
    if (amount === null || amount <= 0 || !["increase", "decrease"].includes(adjustment.direction)) {
      incomplete = true; continue;
    }
    if (adjustment.direction === "increase") adjustmentsIn = add(adjustmentsIn, amount);
    else adjustmentsOut = add(adjustmentsOut, amount);
  }


  const events = eventResult.events;
  const incompleteSources = incomplete || eventResult.incomplete;
  if (asksForReconciliation) {
    const reconciliation = lendingPoolReconciliationSummary(collections, settings, events, asOfDate);
    return { ...reconciliation, warnings: reconciliation.warnings };
  }
  const window = monthWindow(query, asOfDate);
  const inWindow = window ? events.filter(event => event.date >= window.start && event.date <= window.end) : events;
  const asksFunding = /\b(?:funding|funds added|money funded|funded the pool|added to the pool|transferred into the pool|own money)\b/i.test(query);
  const asksAdjustmentList = /\badjustments?\b/i.test(query) && /\b(?:list|show|entries|recorded)\b/i.test(query);
  const asksFundingList = /\b(?:list|show)\b/i.test(query) && /\b(?:funding entries|pool funding entries)\b/i.test(query);
  const asksRecent = /\b(?:most recent|latest|last)\s+(?:five|5)\b/i.test(query);
  const asksWithdrawal = /\b(?:withdrawn|withdrawals|withdraw|money out|taken out)\b/i.test(query);
  const asksNetMovement = /\bnet movement\b/i.test(query);
  const asksOpening = /\bopening balance\b/i.test(query);
  const asksSourceBreakdown = /\b(?:grouped by|each of my bank accounts|from each|from my bank accounts|from my bank account|my own bank accounts|my own bank account|from cash wallet|cash wallet rather than|payment mode)\b/i.test(query);
  if (asksFundingList || asksAdjustmentList || asksRecent) {
    const chosen = (asksFundingList ? events.filter(event => event.type === "Funding") :
      asksAdjustmentList && asksWithdrawal ? events.filter(event => event.type === "Adjustment" || event.type === "Loan disbursement") :
      asksAdjustmentList ? events.filter(event => event.type === "Adjustment") : events).filter(event => !window || (event.date >= window.start && event.date <= window.end));
    const limited = asksRecent ? chosen.slice(0,5) : chosen.slice(0,50);
    const title = asksFundingList ? "Lending Pool funding entries" : asksAdjustmentList && asksWithdrawal ? "Lending Pool withdrawals and adjustments" : asksAdjustmentList ? "Lending Pool adjustments" : "Most recent Lending Pool movements";
    const reply = title + (window ? " from " + window.start + " to " + window.end : "") + ": " +
      (limited.length ? "\n" + listEventLines(limited) : " no matching recorded entries.") +
      (chosen.length > limited.length ? "\nShowing " + limited.length + " of " + chosen.length + " matching entries." : "") +
      (incompleteSources ? "\nSome source records were incomplete and may be missing." : "");
    return { intent: "lending_pool_movement_list", reply, warnings: incompleteSources ? ["Some Lending Pool source records were invalid or incomplete and may be excluded."] : [] };
  }
  if (asksFunding || asksSourceBreakdown) {
    const funds = events.filter(event => event.type === "Funding");
    const selectedFunds = window ? funds.filter(event => event.date >= window.start && event.date <= window.end) : funds;
    const accountFunds = selectedFunds.filter(event => event.source === "Account");
    const cashFunds = selectedFunds.filter(event => event.source === "Cash");
    const accountTotal = accountFunds.reduce((sum,event)=>add(sum,event.amount),0);
    const cashTotal = cashFunds.reduce((sum,event)=>add(sum,event.amount),0);
    const byAccount = new Map();
    for (const event of accountFunds) byAccount.set(event.accountName,add(byAccount.get(event.accountName) ?? 0,event.amount));
    let detail = "Account funding " + money(accountTotal) + "; Cash Wallet funding " + money(cashTotal) + ".";
    if (/\b(?:from my bank accounts|from my bank account|my own bank accounts|my own bank account|each of my bank accounts|from each)\b/i.test(query)) {
      detail += " Bank-account sources: " + (byAccount.size ? [...byAccount.entries()].map(([name,value])=>name + " " + money(value)).join("; ") : "none recorded") + ".";
    }
    if (/\b(?:cash wallet|payment mode|grouped by)\b/i.test(query)) {
      detail += " Funding by source: Account " + money(accountTotal) + "; Cash " + money(cashTotal) + ".";
    }
    const ownTotal = add(accountTotal,cashTotal);
    const reply = "Recorded Lending Pool funding" + (window ? " from " + window.start + " to " + window.end : "") +
      ": " + money(ownTotal) + ". " + detail +
      (incompleteSources ? " Some source records were incomplete, so these totals may be partial." : "");
    return { intent: "lending_pool_funding_sources", reply, warnings: incompleteSources ? ["Some Lending Pool funding records were invalid or incomplete and may be excluded."] : [] };
  }
  if (asksWithdrawal || asksNetMovement) {
    const additions = inWindow.filter(event => event.direction === "in").reduce((sum,event)=>add(sum,event.amount),0);
    const reductions = inWindow.filter(event => event.direction === "out").reduce((sum,event)=>add(sum,event.amount),0);
    const poolWithdrawals = inWindow.filter(event => event.type === "Loan disbursement" || (event.type === "Adjustment" && event.direction === "out")).reduce((sum,event)=>add(sum,event.amount),0);
    const reply = (asksNetMovement ? "Lending Pool net movement" : "Recorded Lending Pool withdrawals") +
      (window ? " from " + window.start + " to " + window.end : "") + ": " +
      (asksNetMovement ? money(add(additions,-reductions)) + ". Additions " + money(additions) + "; reductions " + money(reductions) :
        money(poolWithdrawals) + ". Pool-funded borrower disbursements " + money(inWindow.filter(event=>event.type==="Loan disbursement").reduce((sum,event)=>add(sum,event.amount),0)) +
        "; Pool adjustments decreasing cash " + money(inWindow.filter(event=>event.type==="Adjustment" && event.direction==="out").reduce((sum,event)=>add(sum,event.amount),0))) +
      (incompleteSources ? " Some source records were incomplete, so this result may be partial." : "");
    return { intent: "lending_pool_movement", reply, warnings: incompleteSources ? ["Some Lending Pool movement records were invalid or incomplete and may be excluded."] : [] };
  }
  const repayments = add(repaidPrincipal, repaidInterest);
  const additions = add(add(funding, repayments), adjustmentsIn);
  const reductions = add(disbursed, adjustmentsOut);
  const balance = add(add(opening, additions), -reductions);
  if (asksOpening) {
    const reply = "Lending Pool opening balance: " + money(opening) + ". Current recorded cash balance: " + money(balance) + ". Opening balance is not added again as a funding entry.";
    return { intent: "lending_pool_balance", reply, warnings: incompleteSources ? ["Some Lending Pool records were invalid or incomplete and may be excluded."] : [] };
  }
  const warnings = incompleteSources ? ["Some Lending Pool records were invalid or incomplete and may be excluded."] : [];
  const reply = "Lending Pool cash as of " + asOfDate + ": " + money(balance) +
    ". Opening balance " + money(opening) + "; funding added " + money(funding) +
    "; Pool-funded loan disbursements " + money(disbursed) +
    "; Pool repayments received " + money(repayments) +
    " (principal " + money(repaidPrincipal) + ", interest " + money(repaidInterest) + ")" +
    "; adjustments increased " + money(adjustmentsIn) + " and decreased " + money(adjustmentsOut) + "." +
    " Borrower outstanding principal and bank/Cash account balances are separate and are not included." +
    (incompleteSources ? " This result may be partial because some Pool records were incomplete." : "");
  return { intent: "lending_pool_balance", reply, warnings };
}
