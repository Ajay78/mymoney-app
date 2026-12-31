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

/**
 * Calculate only Lending Pool cash. Bank/Cash account balances and borrower
 * principal outstanding are separate ledgers and are never added here.
 */
export function lendingPoolDetail(query, collections, settings, asOfDate) {
  if (!/\b(?:lending pool|pool cash|pool balance)\b/i.test(query)) return null;
  const asksForReconciliation = /\b(?:reconcil|variance|unreconciled|reconcile)\b/i.test(query);
  if (asksForReconciliation) {
    return {
      intent: "lending_pool_balance",
      reply: "I can calculate the Lending Pool cash balance from recorded funding, Pool-funded loans, Pool repayments and adjustments, but I can't confirm reconciliation status or variance without a recorded reconciliation result.",
      warnings: []
    };
  }

  let incomplete = false;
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
  }

  for (const fund of rows(collections, "lendingPoolFunds")) {
    if (!isRecord(fund)) { incomplete = true; continue; }
    if (fund.balanceAffecting === false) continue;
    if (fund.balanceAffecting !== undefined && typeof fund.balanceAffecting !== "boolean") { incomplete = true; continue; }
    if (!validDate(fund.date)) { incomplete = true; continue; }
    if (fund.date > asOfDate) continue;
    if (fund.sourceMode === "Opening balance" && openingRecord !== null) continue;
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

  const repayments = add(repaidPrincipal, repaidInterest);
  const additions = add(add(funding, repayments), adjustmentsIn);
  const reductions = add(disbursed, adjustmentsOut);
  const balance = add(add(opening, additions), -reductions);
  const warnings = incomplete ? ["Some Lending Pool records were invalid or incomplete and may be excluded."] : [];
  const reply = "Lending Pool cash as of " + asOfDate + ": " + money(balance) +
    ". Opening balance " + money(opening) + "; funding added " + money(funding) +
    "; Pool-funded loan disbursements " + money(disbursed) +
    "; Pool repayments received " + money(repayments) +
    " (principal " + money(repaidPrincipal) + ", interest " + money(repaidInterest) + ")" +
    "; adjustments increased " + money(adjustmentsIn) + " and decreased " + money(adjustmentsOut) + "." +
    " Borrower outstanding principal and bank/Cash account balances are separate and are not included." +
    (incomplete ? " This result may be partial because some Pool records were incomplete." : "");
  return { intent: "lending_pool_balance", reply, warnings };
}
