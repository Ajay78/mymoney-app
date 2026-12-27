const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const hasText = value => typeof value === "string" && value.trim().length > 0;
const amountMinor = value => {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
  const scaled = value * 100;
  if (!Number.isSafeInteger(Math.round(scaled)) || Math.abs(scaled - Math.round(scaled)) > 1e-7) return null;
  return Math.round(scaled);
};
const dateOf = value => {
  if (typeof value !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? value : null;
};
const active = row => row?.balanceAffecting !== false;
const accountType = account => account?.accountType ?? account?.type ?? null;

/**
 * Validate the canonical source records that create cash/account/Lending Pool
 * effects. This is a pure diagnostic: it never creates, mutates, or posts data.
 *
 * Amounts in account, transaction, lending and pool records are rupees.
 * Investment contribution amountPaise is already stored in minor units.
 */
export function validateFinancialEffects(collections, options = {}) {
  if (!isRecord(collections)) throw new TypeError("Workspace collections must be an object.");
  const names = ["accounts", "transactions", "cashAdjustments", "lendingLoans", "lendingPoolFunds",
    "lendingPoolAdjustments", "investmentHoldings", "investmentContributions", "recurringOccurrences",
    "paymentCommitments", "reconciliations", "lendingPoolReconciliations"];
  for (const name of names) {
    if (collections[name] !== undefined && !Array.isArray(collections[name])) {
      throw new TypeError(`Workspace collection ${name} must be an array.`);
    }
  }
  const rows = name => collections[name] ?? [];
  const issues = [];
  const add = (code, collection, recordId, field, message, relatedRecordId = null) =>
    issues.push({ code, collection, recordId: recordId ?? "(missing id)", field, relatedRecordId, message });
  const accounts = new Map();
  for (const account of rows("accounts")) if (isRecord(account) && hasText(account.id)) {
    if (accounts.has(account.id)) add("duplicate_account_identity", "accounts", account.id, "id", "Account identity is duplicated.");
    else accounts.set(account.id, account);
  }
  const transactions = new Map();
  for (const tx of rows("transactions")) if (isRecord(tx) && hasText(tx.id)) {
    if (transactions.has(tx.id)) add("duplicate_transaction_identity", "transactions", tx.id, "id", "Transaction identity is duplicated.");
    else transactions.set(tx.id, tx);
  }
  const repaymentByKey = new Map();
  const repaymentIds = new Map();
  const loanIds = new Set();
  for (const loan of rows("lendingLoans")) {
    if (!isRecord(loan)) continue;
    if (!hasText(loan.id)) { add("missing_loan_identity", "lendingLoans", null, "id", "Loan requires a stable id."); continue; }
    if (loanIds.has(loan.id)) add("duplicate_loan_identity", "lendingLoans", loan.id, "id", "Loan identity is duplicated.");
    loanIds.add(loan.id);
    if (!Array.isArray(loan.repayments ?? [])) {
      add("invalid_repayments", "lendingLoans", loan.id, "repayments", "Loan repayments must be an array.");
      continue;
    }
    const mode = loan.paymentMode;
    if (active(loan)) {
      const principal = amountMinor(loan.principal);
      if (principal === null || principal <= 0) add("invalid_loan_principal", "lendingLoans", loan.id, "principal", "A balance-affecting loan requires a positive amount with at most two decimal places.");
      if (mode === "Account" || mode === "Cash") {
        const account = accounts.get(loan.accountId);
        if (!account) add("missing_loan_account", "lendingLoans", loan.id, "accountId", "Account/Cash-funded loan must reference an existing account.");
        else if (mode === "Cash" && accountType(account) !== "Cash") add("loan_cash_account_mismatch", "lendingLoans", loan.id, "accountId", "Cash-funded loan must use the Cash Wallet account.");
        else if (mode === "Account" && accountType(account) === "Cash") add("loan_account_mode_mismatch", "lendingLoans", loan.id, "paymentMode", "Account-funded loan cannot use the Cash Wallet; select Cash mode.");
      } else if (mode === "Lending Pool" && loan.accountId) add("pool_loan_account_overlap", "lendingLoans", loan.id, "accountId", "A Lending Pool-funded loan must not also debit a bank/Cash account.");
      else if (mode !== "Lending Pool") add("unknown_loan_payment_mode", "lendingLoans", loan.id, "paymentMode", "Loan payment mode is unsupported; no source is inferred.");
      if (!dateOf(loan.date)) add("invalid_loan_date", "lendingLoans", loan.id, "date", "Balance-affecting loan requires a valid YYYY-MM-DD date.");
    }
    for (const repayment of loan.repayments ?? []) {
      if (!isRecord(repayment) || !hasText(repayment.id)) {
        add("missing_repayment_identity", "lendingLoans", loan.id, "repayments", "Each repayment requires a stable id.");
        continue;
      }
      if (repaymentIds.has(repayment.id)) add("duplicate_repayment_identity", "lendingLoans", loan.id, "repayments.id", "Repayment ID is reused across loans.", repaymentIds.get(repayment.id));
      else repaymentIds.set(repayment.id, loan.id);
      repaymentByKey.set(`${loan.id}\u0000${repayment.id}`, { loan, repayment });
      if (!active(repayment)) continue;
      const principal = amountMinor(repayment.principal);
      const interest = amountMinor(repayment.interest ?? 0);
      if (principal === null || interest === null || (principal === 0 && interest === 0)) {
        add("invalid_repayment_amount", "lendingLoans", repayment.id, "principal/interest", "A balance-affecting repayment requires non-negative amounts and a non-zero combined receipt.");
      }
      const repaymentMode = repayment.paymentMode ?? mode;
      if (repaymentMode === "Account" || repaymentMode === "Cash") {
        const account = accounts.get(repayment.accountId);
        if (!account) add("missing_repayment_account", "lendingLoans", repayment.id, "accountId", "Account/Cash repayment must reference an existing receiving account.");
        else if (repaymentMode === "Cash" && accountType(account) !== "Cash") add("repayment_cash_account_mismatch", "lendingLoans", repayment.id, "accountId", "Cash repayment must use the Cash Wallet account.");
        else if (repaymentMode === "Account" && accountType(account) === "Cash") add("repayment_account_mode_mismatch", "lendingLoans", repayment.id, "paymentMode", "Account repayment cannot use the Cash Wallet; select Cash mode.");
      } else if (repaymentMode === "Lending Pool" && repayment.accountId) add("pool_repayment_account_overlap", "lendingLoans", repayment.id, "accountId", "A Lending Pool repayment must not also credit a bank/Cash account.");
      else if (repaymentMode !== "Lending Pool") add("unknown_repayment_payment_mode", "lendingLoans", repayment.id, "paymentMode", "Repayment payment mode is unsupported; no destination is inferred.");
      if (repayment.cashBalanceTreatment !== undefined && repayment.cashBalanceTreatment !== "include" && repayment.cashBalanceTreatment !== "exclude") add("unknown_cash_treatment", "lendingLoans", repayment.id, "cashBalanceTreatment", "Historical Cash treatment must be include or exclude; no balance effect is inferred.");
      const repaymentDate = dateOf(repayment.date);
      if (!repaymentDate) add("invalid_repayment_date", "lendingLoans", repayment.id, "date", "Balance-affecting repayment requires a valid YYYY-MM-DD date.");
      else if (dateOf(loan.date) && repaymentDate < loan.date) add("repayment_before_loan", "lendingLoans", repayment.id, "date", "Repayment cannot precede its loan date.");
    }
  }

  const linked = new Map();
  for (const tx of rows("transactions")) {
    if (!isRecord(tx)) continue;
    const hasLoan = tx.lendingLoanId !== undefined && tx.lendingLoanId !== null && tx.lendingLoanId !== "";
    const hasRepayment = tx.lendingRepaymentId !== undefined && tx.lendingRepaymentId !== null && tx.lendingRepaymentId !== "";
    if (hasLoan || hasRepayment || tx.linkedRecordType === "lending") {
      if (!hasLoan || !hasRepayment) {
        add("incomplete_lending_transaction_link", "transactions", tx.id, "lendingLoanId/lendingRepaymentId", "A lending-linked transaction must identify both its loan and repayment.");
        continue;
      }
      const key = `${tx.lendingLoanId}\u0000${tx.lendingRepaymentId}`;
      linked.set(key, [...(linked.get(key) ?? []), tx]);
    }
    if (tx.cashBalanceTreatment !== undefined && tx.cashBalanceTreatment !== "include" && tx.cashBalanceTreatment !== "exclude") add("unknown_cash_treatment", "transactions", tx.id, "cashBalanceTreatment", "Historical Cash treatment must be include or exclude; no balance effect is inferred.");
    if (tx.kind === "Transfer") {
      if (!dateOf(tx.date)) add("invalid_transfer_date", "transactions", tx.id, "date", "Transfer requires a valid YYYY-MM-DD date.");
      const source = accounts.get(tx.accountId), destination = accounts.get(tx.toAccountId);
      if (!source || !destination || tx.accountId === tx.toAccountId) {
        add("invalid_transfer_pair", "transactions", tx.id, "accountId/toAccountId", "Transfer must move value between two distinct existing accounts.");
      }
      if (amountMinor(tx.amount) === null || amountMinor(tx.amount) <= 0) add("invalid_transfer_amount", "transactions", tx.id, "amount", "Transfer amount must be positive and have at most two decimal places.");
      if (hasLoan || hasRepayment || tx.linkedRecordType === "lending") add("transfer_lending_overlap", "transactions", tx.id, "linkedRecordType", "A transfer cannot also represent a lending repayment.");
    }
    if (tx.kind !== "Transfer" && tx.accountId && !dateOf(tx.date)) add("invalid_transaction_date", "transactions", tx.id, "date", "Account-linked transaction requires a valid YYYY-MM-DD date.");
    if (tx.kind !== "Transfer" && tx.accountId && !accounts.has(tx.accountId)) {
      add("missing_transaction_account", "transactions", tx.id, "accountId", "Transaction references an account that does not exist.");
    }
    if (tx.kind !== "Transfer" && tx.amount !== undefined && (amountMinor(tx.amount) === null || amountMinor(tx.amount) <= 0)) {
      add("invalid_transaction_amount", "transactions", tx.id, "amount", "A posted transaction amount must be positive and have at most two decimal places.");
    }
  }

  for (const [key, txs] of linked) {
    const match = repaymentByKey.get(key);
    if (!match) {
      for (const tx of txs) add("orphan_lending_transaction", "transactions", tx.id, "lendingLoanId/lendingRepaymentId", "Linked transaction does not resolve to a repayment under the specified loan.");
      continue;
    }
    if (txs.length !== 1) {
      for (const tx of txs) add("duplicate_lending_interest_transaction", "transactions", tx.id, "lendingRepaymentId", "More than one transaction claims the same repayment.", match.repayment.id);
      continue;
    }
    const { loan, repayment } = match;
    const tx = txs[0];
    const repaymentMode = repayment.paymentMode ?? loan.paymentMode;
    const expectedInterest = amountMinor(repayment.interest ?? 0);
    const actualInterest = amountMinor(tx.amount);
    const shapeMatches = tx.kind === "Income" && expectedInterest !== null && actualInterest === expectedInterest
      && tx.date === repayment.date && (tx.cashBalanceTreatment ?? null) === (repayment.cashBalanceTreatment ?? null);
    if (!shapeMatches) add("lending_interest_shape_mismatch", "transactions", tx.id, "kind/amount/date/cashBalanceTreatment", "Linked interest transaction must match the repayment's Income kind, exact amount, date and historical Cash treatment.", repayment.id);
    if (repaymentMode === "Lending Pool") {
      if (tx.accountId !== null && tx.accountId !== undefined && tx.accountId !== "") add("pool_interest_double_posting", "transactions", tx.id, "accountId", "Lending Pool interest is posted to the Pool, not also to a bank/Cash account.", repayment.id);
    } else if (active(repayment) && expectedInterest > 0 && tx.accountId !== repayment.accountId) {
      add("lending_interest_destination_mismatch", "transactions", tx.id, "accountId", "Linked interest Income must use the repayment's receiving account.", repayment.id);
    }
  }

  for (const [key, { loan, repayment }] of repaymentByKey) {
    const repaymentMode = repayment.paymentMode ?? loan.paymentMode;
    if (active(repayment) && active(loan) && repaymentMode !== "Lending Pool" && amountMinor(repayment.interest ?? 0) > 0 && !linked.has(key)) {
      add("missing_lending_interest_transaction", "lendingLoans", repayment.id, "interest", "An account/Cash repayment with interest requires exactly one matching linked Income transaction.");
    }
  }

  for (const fund of rows("lendingPoolFunds")) {
    if (!isRecord(fund) || !active(fund)) continue;
    if (amountMinor(fund.amount) === null || amountMinor(fund.amount) <= 0) add("invalid_pool_fund_amount", "lendingPoolFunds", fund.id, "amount", "Balance-affecting Pool funding requires a positive amount with at most two decimal places.");
    if (!dateOf(fund.date)) add("invalid_pool_fund_date", "lendingPoolFunds", fund.id, "date", "Balance-affecting Pool funding requires a valid date.");
    if (fund.sourceMode === "Account") {
      const account = accounts.get(fund.accountId);
      if (!account || accountType(account) === "Cash") add("invalid_pool_account_source", "lendingPoolFunds", fund.id, "accountId", "Account-sourced Pool funding must reference an existing non-Cash account.");
    } else if (fund.sourceMode === "Cash") {
      if (fund.accountId) {
        const account = accounts.get(fund.accountId);
        if (!account || accountType(account) !== "Cash") add("invalid_pool_cash_source", "lendingPoolFunds", fund.id, "accountId", "Cash-sourced Pool funding must reference the Cash Wallet when an account is linked.");
      }
    } else if (fund.sourceMode !== "Opening balance") add("unknown_pool_source", "lendingPoolFunds", fund.id, "sourceMode", "Pool funding source is unsupported; no account or Pool leg is inferred.");
  }

  for (const adjustment of rows("lendingPoolAdjustments")) {
    if (!isRecord(adjustment)) continue;
    if (amountMinor(adjustment.amount) === null || amountMinor(adjustment.amount) <= 0) add("invalid_pool_adjustment_amount", "lendingPoolAdjustments", adjustment.id, "amount", "Pool adjustment amount must be positive and have at most two decimal places.");
    if (adjustment.direction !== "increase" && adjustment.direction !== "decrease") add("invalid_pool_adjustment_direction", "lendingPoolAdjustments", adjustment.id, "direction", "Pool adjustment direction must be increase or decrease.");
    if (!dateOf(adjustment.date)) add("invalid_pool_adjustment_date", "lendingPoolAdjustments", adjustment.id, "date", "Pool adjustment requires a valid date.");
  }

  const contributionTx = new Map();
  for (const contribution of rows("investmentContributions")) {
    if (!isRecord(contribution)) continue;
    if (!hasText(contribution.holdingId) || !rows("investmentHoldings").some(holding => isRecord(holding) && holding.id === contribution.holdingId)) {
      add("missing_investment_holding", "investmentContributions", contribution.id, "holdingId", "Investment contribution must reference an existing holding.");
    }
    const tx = transactions.get(contribution.transactionId);
    if (!tx) {
      add("missing_investment_transaction", "investmentContributions", contribution.id, "transactionId", "Investment contribution must reference its source Investment transaction.");
      continue;
    }
    contributionTx.set(contribution.transactionId, [...(contributionTx.get(contribution.transactionId) ?? []), contribution]);
    const contributionMinor = Number.isSafeInteger(contribution.amountPaise) && contribution.amountPaise > 0 ? contribution.amountPaise : null;
    if (tx.kind !== "Investment" || contributionMinor === null || amountMinor(tx.amount) !== contributionMinor || tx.date !== contribution.date) {
      add("investment_contribution_mismatch", "investmentContributions", contribution.id, "transactionId/amountPaise/date", "Contribution must match exactly one Investment transaction by amount and date.", tx.id);
    }
  }
  for (const [transactionId, contributions] of contributionTx) {
    if (contributions.length > 1) add("duplicate_investment_contribution_link", "investmentContributions", contributions[0].id, "transactionId", "One Investment transaction cannot fund multiple contribution records.", transactionId);
  }

  const opening = options.poolOpening ?? collections.lendingPoolOpeningBalance ?? null;
  let poolMinor = opening === null ? 0 : amountMinor(opening.amount);
  if (opening !== null && (poolMinor === null || !dateOf(opening.date))) {
    add("invalid_pool_opening", "workspaceSettings", opening.id ?? "lendingPoolOpeningBalance", "amount/date", "Lending Pool opening balance requires a valid non-negative amount and date.");
    poolMinor = null;
  }
  if (poolMinor !== null) {
    for (const fund of rows("lendingPoolFunds")) if (isRecord(fund) && active(fund) && dateOf(fund.date) && amountMinor(fund.amount) !== null) {
      if (fund.sourceMode !== "Opening balance" || opening === null) poolMinor += amountMinor(fund.amount);
    }
    for (const loan of rows("lendingLoans")) if (isRecord(loan) && active(loan) && loan.paymentMode === "Lending Pool" && amountMinor(loan.principal) !== null) poolMinor -= amountMinor(loan.principal);
    for (const loan of rows("lendingLoans")) if (isRecord(loan) && Array.isArray(loan.repayments)) for (const repayment of loan.repayments) {
      if (!isRecord(repayment) || !active(repayment) || (repayment.paymentMode ?? loan.paymentMode) !== "Lending Pool") continue;
      const principal = amountMinor(repayment.principal), interest = amountMinor(repayment.interest ?? 0);
      if (principal !== null && interest !== null) poolMinor += principal + interest;
    }
    for (const adjustment of rows("lendingPoolAdjustments")) if (isRecord(adjustment) && dateOf(adjustment.date) && amountMinor(adjustment.amount) !== null) {
      poolMinor += adjustment.direction === "increase" ? amountMinor(adjustment.amount) : adjustment.direction === "decrease" ? -amountMinor(adjustment.amount) : 0;
    }
    if (poolMinor < 0) add("negative_lending_pool_balance", "lendingPool", "calculated", "balance", "The combined Lending Pool sources produce a negative balance; new reductions must be blocked.");
  }
  return issues;
}
