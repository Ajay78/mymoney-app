import { addMinorUnits, assertMinorUnits, type MinorUnits, rupeesToMinorUnits } from "./money";
import { compareDateOnly, isDateOnly, type DateOnly } from "./dates";
import { deriveAccountPostings, type AccountPostingProjection } from "./account-postings";
import type { AccountRecord, CashAdjustmentRecord, TransactionRecord } from "./records";

type Raw = Record<string, unknown>;
export type LendingAdapterIssue = Readonly<{ recordType: string; recordId: string; field: string; code: "missing" | "invalid" | "unsupported"; message: string }>;
export type AdaptedLending<T> = Readonly<{ value: T; issues: readonly LendingAdapterIssue[] }>;
const isObject = (v: unknown): v is Raw => typeof v === "object" && v !== null && !Array.isArray(v);
const rawCopy = (v: Raw): Raw => JSON.parse(JSON.stringify(v)) as Raw;
const str = (v: unknown): string | null => typeof v === "string" ? v : null;
function money(v: unknown, field: string, type: string, id: string, issues: LendingAdapterIssue[]): MinorUnits | null {
  try {
    if (typeof v !== "number" && typeof v !== "string") throw new TypeError();
    return rupeesToMinorUnits(v);
  } catch {
    issues.push({ recordType: type, recordId: id, field, code: v === undefined ? "missing" : "invalid", message: `${field} is not an exactly representable rupee amount.` });
    return null;
  }
}
function day(v: unknown, field: string, type: string, id: string, issues: LendingAdapterIssue[]): DateOnly | null {
  if (isDateOnly(v)) return v;
  issues.push({ recordType: type, recordId: id, field, code: v === undefined ? "missing" : "invalid", message: `${field} is not a valid YYYY-MM-DD date.` });
  return null;
}
function flag(v: unknown, field: string, type: string, id: string, issues: LendingAdapterIssue[]): boolean | undefined {
  if (v === undefined) return undefined;
  if (typeof v === "boolean") return v;
  issues.push({ recordType: type, recordId: id, field, code: "invalid", message: `${field} must be boolean when present.` });
  return undefined;
}

export type LendingRepaymentRecord = Readonly<{
  id: string; principalMinor: MinorUnits | null; interestMinor: MinorUnits | null;
  interestDueMinor: MinorUnits | null; effectiveDate: DateOnly | null;
  accountId?: string | null; paymentMode?: string; balanceAffecting?: boolean;
  cashBalanceTreatment?: string; raw: Raw;
}>;
export type LendingLoanRecord = Readonly<{
  id: string; principalMinor: MinorUnits | null; effectiveDate: DateOnly | null;
  accountId?: string | null; paymentMode?: string; balanceAffecting?: boolean;
  monthlyInterestRate?: unknown; repayments: readonly LendingRepaymentRecord[]; raw: Raw;
}>;
export type LendingPoolFundRecord = Readonly<{
  id: string; amountMinor: MinorUnits | null; effectiveDate: DateOnly | null;
  sourceMode: string; accountId?: string | null; balanceAffecting?: boolean; raw: Raw;
}>;
export type LendingPoolAdjustmentRecord = Readonly<{
  id: string; amountMinor: MinorUnits | null; effectiveDate: DateOnly | null;
  direction: string; raw: Raw;
}>;
export type LendingPoolOpeningRecord = Readonly<{
  amountMinor: MinorUnits | null; effectiveDate: DateOnly | null; raw: Raw;
}>;
export type LendingPoolReconciliationRecord = Readonly<{
  id: string; effectiveDate: DateOnly | null; countedMinor: MinorUnits | null;
  calculatedMinor: MinorUnits | null; differenceMinor: MinorUnits | null; raw: Raw;
}>;

export function adaptLegacyLendingLoan(input: unknown): AdaptedLending<LendingLoanRecord> {
  if (!isObject(input)) throw new TypeError("Lending loan must be an object.");
  const raw = rawCopy(input), id = str(raw.id) ?? "", issues: LendingAdapterIssue[] = [];
  if (!str(raw.id)) issues.push({ recordType: "loan", recordId: id, field: "id", code: "missing", message: "Loan id must be a string." });
  const repayments: LendingRepaymentRecord[] = [];
  if (raw.repayments !== undefined && !Array.isArray(raw.repayments)) {
    issues.push({ recordType: "loan", recordId: id, field: "repayments", code: "invalid", message: "Repayments must be an array; the raw value is retained and no repayments are projected." });
  }
  for (const item of Array.isArray(raw.repayments) ? raw.repayments : []) {
    if (!isObject(item)) {
      issues.push({ recordType: "repayment", recordId: id, field: "repayments", code: "invalid", message: "A malformed nested repayment was retained in the loan raw record and is not projected." });
      continue;
    }
    const rid = str(item.id) ?? "";
    if (!str(item.id)) issues.push({ recordType: "repayment", recordId: rid, field: "id", code: "missing", message: "Repayment id must be a string." });
    const accountId = str(item.accountId);
    if (item.accountId !== undefined && item.accountId !== null && accountId === null) issues.push({ recordType: "repayment", recordId: rid, field: "accountId", code: "invalid", message: "accountId must be a string or null." });
    const paymentMode = str(item.paymentMode);
    const cash = str(item.cashBalanceTreatment);
    repayments.push({
      id: rid, principalMinor: money(item.principal, "principal", "repayment", rid, issues),
      interestMinor: item.interest === undefined ? assertMinorUnits(0) : money(item.interest, "interest", "repayment", rid, issues),
      interestDueMinor: item.interestDue === undefined ? assertMinorUnits(0) : money(item.interestDue, "interestDue", "repayment", rid, issues),
      effectiveDate: day(item.date, "date", "repayment", rid, issues),
      ...(item.accountId === null ? { accountId: null } : accountId !== null ? { accountId } : {}),
      ...(paymentMode !== null ? { paymentMode } : {}),
      ...(flag(item.balanceAffecting, "balanceAffecting", "repayment", rid, issues) !== undefined ? { balanceAffecting: item.balanceAffecting as boolean } : {}),
      ...(cash !== null ? { cashBalanceTreatment: cash } : {}), raw: rawCopy(item),
    });
  }
  const accountId = str(raw.accountId);
  if (raw.accountId !== undefined && raw.accountId !== null && accountId === null) issues.push({ recordType: "loan", recordId: id, field: "accountId", code: "invalid", message: "accountId must be a string or null." });
  const paymentMode = str(raw.paymentMode);
  return { value: {
    id, principalMinor: money(raw.principal, "principal", "loan", id, issues),
    effectiveDate: day(raw.date, "date", "loan", id, issues),
    ...(raw.accountId === null ? { accountId: null } : accountId !== null ? { accountId } : {}),
    ...(paymentMode !== null ? { paymentMode } : {}),
    ...(flag(raw.balanceAffecting, "balanceAffecting", "loan", id, issues) !== undefined ? { balanceAffecting: raw.balanceAffecting as boolean } : {}),
    ...(raw.monthlyInterestRate !== undefined ? { monthlyInterestRate: raw.monthlyInterestRate } : {}),
    repayments, raw,
  }, issues };
}

export function adaptLegacyLendingPoolFund(input: unknown): AdaptedLending<LendingPoolFundRecord> {
  if (!isObject(input)) throw new TypeError("Lending Pool fund must be an object.");
  const raw = rawCopy(input), id = str(raw.id) ?? "", issues: LendingAdapterIssue[] = [];
  if (!str(raw.id)) issues.push({ recordType: "pool-fund", recordId: id, field: "id", code: "missing", message: "Pool fund id must be a string." });
  const sourceMode = str(raw.sourceMode);
  if (sourceMode === null) issues.push({ recordType: "pool-fund", recordId: id, field: "sourceMode", code: raw.sourceMode === undefined ? "missing" : "invalid", message: "Pool fund sourceMode must be a string." });
  const accountId = str(raw.accountId);
  if (raw.accountId !== undefined && raw.accountId !== null && accountId === null) issues.push({ recordType: "pool-fund", recordId: id, field: "accountId", code: "invalid", message: "accountId must be a string or null." });
  return { value: { id, amountMinor: money(raw.amount, "amount", "pool-fund", id, issues), effectiveDate: day(raw.date, "date", "pool-fund", id, issues),
    sourceMode: sourceMode ?? "", ...(raw.accountId === null ? { accountId: null } : accountId !== null ? { accountId } : {}),
    ...(flag(raw.balanceAffecting, "balanceAffecting", "pool-fund", id, issues) !== undefined ? { balanceAffecting: raw.balanceAffecting as boolean } : {}), raw }, issues };
}

export function adaptLegacyLendingPoolAdjustment(input: unknown): AdaptedLending<LendingPoolAdjustmentRecord> {
  if (!isObject(input)) throw new TypeError("Lending Pool adjustment must be an object.");
  const raw = rawCopy(input), id = str(raw.id) ?? "", issues: LendingAdapterIssue[] = [];
  if (!str(raw.id)) issues.push({ recordType: "pool-adjustment", recordId: id, field: "id", code: "missing", message: "Pool adjustment id must be a string." });
  const direction = str(raw.direction);
  if (direction === null) issues.push({ recordType: "pool-adjustment", recordId: id, field: "direction", code: raw.direction === undefined ? "missing" : "invalid", message: "Pool adjustment direction must be a string." });
  return { value: { id, amountMinor: money(raw.amount, "amount", "pool-adjustment", id, issues), effectiveDate: day(raw.date, "date", "pool-adjustment", id, issues), direction: direction ?? "", raw }, issues };
}

export function adaptLegacyLendingPoolOpening(input: unknown): AdaptedLending<LendingPoolOpeningRecord> {
  if (!isObject(input)) throw new TypeError("Lending Pool opening balance must be an object.");
  const raw = rawCopy(input), issues: LendingAdapterIssue[] = [];
  return { value: { amountMinor: money(raw.amount, "amount", "pool-opening", "opening", issues), effectiveDate: day(raw.date, "date", "pool-opening", "opening", issues), raw }, issues };
}

export type LendingAccountPosting = Readonly<{
  accountId: string; sourceRecordType: "loan" | "repayment" | "pool-fund";
  sourceRecordId: string; component: "loan-principal" | "repayment-principal" | "pool-funding";
  effectiveDate: DateOnly; amountMinor: MinorUnits;
}>;
export type LendingPoolPosting = Readonly<{
  sourceRecordType: "pool-fund" | "loan" | "repayment" | "pool-adjustment";
  sourceRecordId: string; component: "fund" | "principal-lent" | "principal-repaid" | "interest-received" | "adjustment-increase" | "adjustment-decrease";
  effectiveDate: DateOnly; amountMinor: MinorUnits;
}>;
export type LendingProjectionIssue = Readonly<{
  code: "invalid-source" | "missing-account" | "unlinked-repayment" | "unknown-payment-mode" | "unknown-pool-source"
    | "unknown-adjustment-direction" | "duplicate-loan-id" | "duplicate-repayment-id" | "duplicate-linked-interest"
    | "missing-linked-interest" | "invalid-linked-interest" | "undated-source" | "invalid-source-amount" | "pool-negative-balance" | "repayment-before-loan" | "unknown-cash-treatment";
  sourceRecordType: string; sourceRecordId: string; accountId?: string; message: string;
}>;
export type LendingPoolProjection = Readonly<{
  asOfDate: DateOnly; accountProjection: AccountPostingProjection;
  accountPostings: readonly LendingAccountPosting[]; poolPostings: readonly LendingPoolPosting[];
  poolBalanceMinor: MinorUnits | null; issues: readonly LendingProjectionIssue[];
}>;

const zero = () => assertMinorUnits(0);
function sum(values: readonly MinorUnits[]): MinorUnits { return values.reduce((s, v) => addMinorUnits(s, v), zero()); }
function inRange(date: DateOnly | null, asOf: DateOnly, from?: DateOnly | null): boolean {
  return date !== null && compareDateOnly(date, asOf) <= 0 && (!from || compareDateOnly(date, from) >= 0);
}

/**
 * Pure, non-mutating extension of the D3 account projection for Lending and Pool.
 * Linked interest Income is admitted to the account projection only once and
 * only for an account/Cash repayment with a matching linked repayment record.
 */
export function deriveLendingPoolProjection(args: {
  accounts: readonly AccountRecord[]; transactions: readonly TransactionRecord[];
  cashAdjustments: readonly CashAdjustmentRecord[]; loans: readonly LendingLoanRecord[];
  poolFunds: readonly LendingPoolFundRecord[]; poolAdjustments: readonly LendingPoolAdjustmentRecord[];
  poolOpening?: LendingPoolOpeningRecord | null; asOfDate: DateOnly;
  adapterIssues?: readonly LendingAdapterIssue[];
}): LendingPoolProjection {
  const issues: LendingProjectionIssue[] = (args.adapterIssues ?? []).map(x => ({
    code: "invalid-source", sourceRecordType: x.recordType, sourceRecordId: x.recordId,
    message: `${x.field}: ${x.message}`,
  }));
  const loanIds = new Set<string>(), repaymentIds = new Set<string>();
  const duplicateLoanIds = new Set<string>(), duplicateRepaymentIds = new Set<string>();
  for (const loan of args.loans) {
    if (loanIds.has(loan.id)) {
      duplicateLoanIds.add(loan.id);
      issues.push({ code: "duplicate-loan-id", sourceRecordType: "loan", sourceRecordId: loan.id, message: "Duplicate loan IDs make linked repayment ownership ambiguous." });
    }
    loanIds.add(loan.id);
    for (const repayment of loan.repayments) {
      if (repaymentIds.has(repayment.id)) {
        duplicateRepaymentIds.add(repayment.id);
        issues.push({ code: "duplicate-repayment-id", sourceRecordType: "repayment", sourceRecordId: repayment.id, message: "Duplicate repayment IDs make linked interest matching ambiguous." });
      }
      repaymentIds.add(repayment.id);
    }
  }
  const repaymentByLink = new Map<string, { loan: LendingLoanRecord; repayment: LendingRepaymentRecord }>();
  for (const loan of args.loans) {
    if (duplicateLoanIds.has(loan.id)) continue;
    for (const repayment of loan.repayments) {
      if (!duplicateRepaymentIds.has(repayment.id)) repaymentByLink.set(`${loan.id}:${repayment.id}`, { loan, repayment });
    }
  }
  const linkedTransactions = new Map<string, TransactionRecord[]>();
  for (const tx of args.transactions) {
    if (!tx.lendingRepaymentId && !tx.lendingLoanId) continue;
    const key = `${tx.lendingLoanId ?? ""}:${tx.lendingRepaymentId ?? ""}`;
    linkedTransactions.set(key, [...(linkedTransactions.get(key) ?? []), tx]);
  }
  const excludedLinkedIds = new Set<string>();
  for (const [key, txs] of linkedTransactions) {
    const match = repaymentByLink.get(key);
    if (!match || txs.length !== 1) {
      txs.forEach(tx => excludedLinkedIds.add(tx.id));
      issues.push({ code: txs.length > 1 ? "duplicate-linked-interest" : "invalid-linked-interest", sourceRecordType: "transaction", sourceRecordId: txs.map(x => x.id).join(","), message: match ? "Multiple Income records reference one repayment; all are suppressed rather than double-counted." : "Linked Income has no matching repayment identity and is suppressed pending review." });
      continue;
    }
    const { loan, repayment } = match, tx = txs[0];
    const repaymentMode = repayment.paymentMode ?? loan.paymentMode;
    const poolReceipt = repaymentMode === "Lending Pool";
    if (poolReceipt && tx.kind === "Income" && !tx.accountId && repayment.interestMinor !== null
      && tx.amountMinor === repayment.interestMinor && tx.effectiveDate !== null
      && repayment.effectiveDate !== null && tx.effectiveDate === repayment.effectiveDate) continue;
    const validAccountReceipt = repayment.balanceAffecting !== false && !poolReceipt
      && repayment.interestMinor !== null && repayment.interestMinor > 0
      && !!repayment.accountId && tx.accountId === repayment.accountId
      && tx.kind === "Income" && tx.amountMinor === repayment.interestMinor
      && tx.effectiveDate !== null && repayment.effectiveDate !== null
      && tx.effectiveDate === repayment.effectiveDate;
    if (!validAccountReceipt) {
      excludedLinkedIds.add(tx.id);
      if (repayment.balanceAffecting !== false || poolReceipt) {
        issues.push({ code: "invalid-linked-interest", sourceRecordType: "transaction", sourceRecordId: tx.id, message: "Linked interest does not belong in an account projection for this repayment; it is suppressed." });
      }
    }
  }
  for (const loan of args.loans) for (const repayment of loan.repayments) {
    const key = `${loan.id}:${repayment.id}`;
    if (repayment.balanceAffecting !== false && repayment.interestMinor !== null && repayment.interestMinor > 0
      && (repayment.paymentMode ?? loan.paymentMode) !== "Lending Pool"
      && !linkedTransactions.has(key)) {
      issues.push({ code: "missing-linked-interest", sourceRecordType: "repayment", sourceRecordId: repayment.id, message: "A balance-affecting account repayment has interest received but no linked Income record; no interest posting was guessed." });
    }
  }
  const ordinaryTransactions = args.transactions.filter(tx => !excludedLinkedIds.has(tx.id));
  const base = deriveAccountPostings(args.accounts, ordinaryTransactions, args.cashAdjustments, args.asOfDate);
  const accountPostings: LendingAccountPosting[] = [], poolPostings: LendingPoolPosting[] = [];
  const accountIds = new Set(args.accounts.map(a => a.id));
  for (const loan of args.loans) {
    if (loan.balanceAffecting === false) continue;
    if (loan.paymentMode === "Lending Pool") {
      if (!inRange(loan.effectiveDate, args.asOfDate)) {
        if (loan.effectiveDate === null) issues.push({ code: "undated-source", sourceRecordType: "loan", sourceRecordId: loan.id, message: "Pool-funded loan has no valid date; no Pool posting was created." });
        continue;
      }
      if (loan.principalMinor === null || loan.principalMinor <= 0) { issues.push({ code: "invalid-source-amount", sourceRecordType: "loan", sourceRecordId: loan.id, message: "Loan principal is invalid; no Pool posting was created." }); continue; }
      poolPostings.push({ sourceRecordType: "loan", sourceRecordId: loan.id, component: "principal-lent", effectiveDate: loan.effectiveDate!, amountMinor: assertMinorUnits(-loan.principalMinor) });
    } else if (loan.paymentMode === "Account" || loan.paymentMode === "Cash") {
      if (!loan.accountId || !accountIds.has(loan.accountId)) { issues.push({ code: "missing-account", sourceRecordType: "loan", sourceRecordId: loan.id, accountId: loan.accountId ?? undefined, message: "Account/Cash-funded loan has no valid linked account; no account posting was guessed." }); continue; }
      if (!inRange(loan.effectiveDate, args.asOfDate)) { if (loan.effectiveDate === null) issues.push({ code: "undated-source", sourceRecordType: "loan", sourceRecordId: loan.id, accountId: loan.accountId, message: "Loan has no valid date; no account posting was created." }); continue; }
      const account = args.accounts.find(a => a.id === loan.accountId)!;
      if (account.accountType === "Cash" && account.openingDate && compareDateOnly(loan.effectiveDate!, account.openingDate) < 0) continue;
      if (loan.principalMinor === null || loan.principalMinor <= 0) { issues.push({ code: "invalid-source-amount", sourceRecordType: "loan", sourceRecordId: loan.id, accountId: loan.accountId, message: "Loan principal is invalid; no account posting was created." }); continue; }
      accountPostings.push({ accountId: loan.accountId, sourceRecordType: "loan", sourceRecordId: loan.id, component: "loan-principal", effectiveDate: loan.effectiveDate!, amountMinor: assertMinorUnits(-loan.principalMinor) });
    } else {
      issues.push({ code: "unknown-payment-mode", sourceRecordType: "loan", sourceRecordId: loan.id, message: "Unknown loan payment mode; no destination was inferred." });
    }
  }
  for (const loan of args.loans) for (const repayment of loan.repayments) {
    if (repayment.balanceAffecting === false) continue;
    const repaymentMode = repayment.paymentMode ?? loan.paymentMode;
    const poolReceipt = repaymentMode === "Lending Pool";
    if (poolReceipt) {
      if (!inRange(repayment.effectiveDate, args.asOfDate, args.poolOpening?.effectiveDate)) { if (repayment.effectiveDate === null) issues.push({ code: "undated-source", sourceRecordType: "repayment", sourceRecordId: repayment.id, message: "Pool repayment has no valid date; no Pool posting was created." }); continue; }
      if (repayment.principalMinor === null || repayment.interestMinor === null || repayment.principalMinor < 0 || repayment.interestMinor < 0) { issues.push({ code: "invalid-source-amount", sourceRecordType: "repayment", sourceRecordId: repayment.id, message: "Pool repayment principal or interest is invalid; no Pool posting was created." }); continue; }
      if (repayment.principalMinor > 0) poolPostings.push({ sourceRecordType: "repayment", sourceRecordId: repayment.id, component: "principal-repaid", effectiveDate: repayment.effectiveDate!, amountMinor: repayment.principalMinor });
      if (repayment.interestMinor > 0) poolPostings.push({ sourceRecordType: "repayment", sourceRecordId: repayment.id, component: "interest-received", effectiveDate: repayment.effectiveDate!, amountMinor: repayment.interestMinor });
      continue;
    }
    if (repaymentMode !== "Account" && repaymentMode !== "Cash") {
      issues.push({ code: "unknown-payment-mode", sourceRecordType: "repayment", sourceRecordId: repayment.id, message: "Unknown repayment payment mode; no destination was inferred." }); continue;
    }
    if (!repayment.accountId || !accountIds.has(repayment.accountId)) { issues.push({ code: "missing-account", sourceRecordType: "repayment", sourceRecordId: repayment.id, accountId: repayment.accountId ?? undefined, message: "Account/Cash repayment has no valid receiving account; no account posting was guessed." }); continue; }
    if (repayment.cashBalanceTreatment === "exclude") continue;\n    if (repayment.cashBalanceTreatment !== undefined && repayment.cashBalanceTreatment !== "include") {\n      issues.push({ code: "unknown-cash-treatment", sourceRecordType: "repayment", sourceRecordId: repayment.id, accountId: repayment.accountId, message: "Unknown historical Cash treatment; repayment was suppressed rather than assigned a guessed balance effect." });\n      continue;\n    }
    if (!inRange(repayment.effectiveDate, args.asOfDate)) { if (repayment.effectiveDate === null) issues.push({ code: "undated-source", sourceRecordType: "repayment", sourceRecordId: repayment.id, accountId: repayment.accountId, message: "Repayment has no valid date; no account posting was created." }); continue; }
    const account = args.accounts.find(a => a.id === repayment.accountId)!;
    if (account.accountType === "Cash" && account.openingDate) {
      if (compareDateOnly(args.asOfDate, account.openingDate) < 0) continue;
      if (compareDateOnly(repayment.effectiveDate!, account.openingDate) < 0 && repayment.cashBalanceTreatment !== "include") continue;
    }
    if (repayment.principalMinor === null || repayment.principalMinor < 0) { issues.push({ code: "invalid-source-amount", sourceRecordType: "repayment", sourceRecordId: repayment.id, accountId: repayment.accountId, message: "Repayment principal is invalid; no account posting was created." }); continue; }
    if (repayment.principalMinor > 0) accountPostings.push({ accountId: repayment.accountId, sourceRecordType: "repayment", sourceRecordId: repayment.id, component: "repayment-principal", effectiveDate: repayment.effectiveDate!, amountMinor: repayment.principalMinor });
  }
  for (const fund of args.poolFunds) {
    if (fund.balanceAffecting === false) continue;
    if (!inRange(fund.effectiveDate, args.asOfDate, args.poolOpening?.effectiveDate)) {
      if (fund.effectiveDate === null) issues.push({ code: "undated-source", sourceRecordType: "pool-fund", sourceRecordId: fund.id, message: "Pool fund has no valid date; no posting was created." });
      continue;
    }
    if (fund.sourceMode === "Opening balance" && args.poolOpening) continue;
    if (fund.sourceMode === "Opening balance" && args.poolOpening) continue;
    if (fund.amountMinor === null || fund.amountMinor <= 0) { issues.push({ code: "invalid-source-amount", sourceRecordType: "pool-fund", sourceRecordId: fund.id, message: "Pool fund amount is invalid; no posting was created." }); continue; }
    let sourceAccount: AccountRecord | undefined;
    if (fund.sourceMode === "Account") {
      sourceAccount = fund.accountId ? args.accounts.find(a => a.id === fund.accountId) : undefined;
      if (!sourceAccount) { issues.push({ code: "missing-account", sourceRecordType: "pool-fund", sourceRecordId: fund.id, accountId: fund.accountId ?? undefined, message: "Account-funded Pool movement has no valid source account; neither leg was posted." }); continue; }
      if (sourceAccount.accountType === "Cash" && sourceAccount.openingDate && compareDateOnly(args.asOfDate, sourceAccount.openingDate) < 0) continue;
      if (sourceAccount.accountType === "Cash" && sourceAccount.openingDate && compareDateOnly(fund.effectiveDate!, sourceAccount.openingDate) < 0) continue;
    } else if (fund.sourceMode !== "Cash" && fund.sourceMode !== "Opening balance") {
      issues.push({ code: "unknown-pool-source", sourceRecordType: "pool-fund", sourceRecordId: fund.id, message: "Unknown Pool funding source; no Pool or account posting was guessed." }); continue;
    }
    poolPostings.push({ sourceRecordType: "pool-fund", sourceRecordId: fund.id, component: "fund", effectiveDate: fund.effectiveDate!, amountMinor: fund.amountMinor });
    if (sourceAccount && fund.accountId) {
      accountPostings.push({ accountId: fund.accountId, sourceRecordType: "pool-fund", sourceRecordId: fund.id, component: "pool-funding", effectiveDate: fund.effectiveDate!, amountMinor: assertMinorUnits(-fund.amountMinor) });
    }
  }
  for (const adjustment of args.poolAdjustments) {
    if (!inRange(adjustment.effectiveDate, args.asOfDate, args.poolOpening?.effectiveDate)) {
      if (adjustment.effectiveDate === null) issues.push({ code: "undated-source", sourceRecordType: "pool-adjustment", sourceRecordId: adjustment.id, message: "Pool adjustment has no valid date; no posting was created." });
      continue;
    }
    if (adjustment.amountMinor === null || adjustment.amountMinor <= 0) { issues.push({ code: "invalid-source-amount", sourceRecordType: "pool-adjustment", sourceRecordId: adjustment.id, message: "Pool adjustment amount is invalid; no posting was created." }); continue; }
    if (adjustment.direction !== "increase" && adjustment.direction !== "decrease") { issues.push({ code: "unknown-adjustment-direction", sourceRecordType: "pool-adjustment", sourceRecordId: adjustment.id, message: "Unknown Pool adjustment direction; no sign was inferred." }); continue; }
    const increase = adjustment.direction === "increase";
    poolPostings.push({ sourceRecordType: "pool-adjustment", sourceRecordId: adjustment.id, component: increase ? "adjustment-increase" : "adjustment-decrease", effectiveDate: adjustment.effectiveDate!, amountMinor: increase ? adjustment.amountMinor : assertMinorUnits(-adjustment.amountMinor) });
  }
  const openingActive = !!args.poolOpening && args.poolOpening.effectiveDate !== null && compareDateOnly(args.asOfDate, args.poolOpening.effectiveDate) >= 0;
  if (args.poolOpening && (args.poolOpening.effectiveDate === null || args.poolOpening.amountMinor === null)) {
    issues.push({ code: "invalid-source", sourceRecordType: "pool-opening", sourceRecordId: "opening", message: "Dedicated Pool opening balance is malformed; the Pool balance is unavailable rather than guessed." });
  }
  const poolBalanceMinor = args.poolOpening
    ? openingActive && args.poolOpening.amountMinor !== null
      ? addMinorUnits(args.poolOpening.amountMinor, sum(poolPostings.map(p => p.amountMinor)))
      : args.poolOpening.effectiveDate !== null && compareDateOnly(args.asOfDate, args.poolOpening.effectiveDate) < 0 ? zero() : null
    : sum(poolPostings.map(p => p.amountMinor));
  const extraByAccount = new Map<string, MinorUnits>();
  for (const p of accountPostings) extraByAccount.set(p.accountId, addMinorUnits(extraByAccount.get(p.accountId) ?? zero(), p.amountMinor));
  const accountProjection: AccountPostingProjection = {
    ...base,
    accounts: base.accounts.map(a => {
      const extra = extraByAccount.get(a.accountId) ?? zero();
      return { ...a, breakdown: { ...a.breakdown, calculatedMinor: addMinorUnits(a.breakdown.calculatedMinor, extra) } };
    }),
    issues: base.issues,
  };
  return { asOfDate: args.asOfDate, accountProjection, accountPostings, poolPostings, poolBalanceMinor, issues };
}

/** Return the retained original source object; no schema rewrite is performed. */
export function restoreLegacyLendingLoan(record: LendingLoanRecord): Raw { return rawCopy(record.raw); }
export function restoreLegacyLendingPoolFund(record: LendingPoolFundRecord): Raw { return rawCopy(record.raw); }
export function restoreLegacyLendingPoolAdjustment(record: LendingPoolAdjustmentRecord): Raw { return rawCopy(record.raw); }
export function restoreLegacyLendingPoolOpening(record: LendingPoolOpeningRecord): Raw { return rawCopy(record.raw); }

/** Reconciliation is typed for display/audit only and is never accepted as a posting input. */
export function adaptLegacyLendingPoolReconciliation(input: unknown): AdaptedLending<LendingPoolReconciliationRecord> {
  if (!isObject(input)) throw new TypeError("Lending Pool reconciliation must be an object.");
  const raw = rawCopy(input), id = str(raw.id) ?? "", issues: LendingAdapterIssue[] = [];
  if (!str(raw.id)) issues.push({ recordType: "pool-reconciliation", recordId: id, field: "id", code: "missing", message: "Reconciliation id must be a string." });
  return { value: {
    id, effectiveDate: day(raw.date, "date", "pool-reconciliation", id, issues),
    countedMinor: money(raw.countedBalance, "countedBalance", "pool-reconciliation", id, issues),
    calculatedMinor: money(raw.calculatedBalance, "calculatedBalance", "pool-reconciliation", id, issues),
    differenceMinor: money(raw.difference, "difference", "pool-reconciliation", id, issues), raw,
  }, issues };
}
export function restoreLegacyLendingPoolReconciliation(record: LendingPoolReconciliationRecord): Raw { return rawCopy(record.raw); }
