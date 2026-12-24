import { addMinorUnits, assertMinorUnits, type MinorUnits } from "./money";
import { compareDateOnly, type DateOnly } from "./dates";
import type { AccountRecord, CashAdjustmentRecord, TransactionRecord } from "./records";

export type AccountPostingComponent =
  | "opening"
  | "income"
  | "outflow"
  | "transfer-in"
  | "transfer-out"
  | "cash-adjustment-increase"
  | "cash-adjustment-decrease";

export type AccountPosting = Readonly<{
  accountId: string;
  sourceRecordType: "account" | "transaction" | "cash-adjustment";
  sourceRecordId: string;
  leg: "opening" | "single" | "source" | "destination";
  component: AccountPostingComponent;
  effectiveDate: DateOnly | null;
  amountMinor: MinorUnits;
}>;

export type AccountProjectionIssue = Readonly<{
  code: "invalid-opening-amount" | "invalid-transaction-amount" | "invalid-cash-adjustment" | "invalid-cash-adjustment-direction"
    | "undated-transaction" | "undated-cash-adjustment" | "unknown-transaction-kind"
    | "unknown-cash-treatment" | "cash-adjustment-on-non-cash-account"
    | "missing-account-reference" | "unlinked-transaction" | "invalid-transfer-links";
  sourceRecordType: "account" | "transaction" | "cash-adjustment";
  sourceRecordId: string;
  accountId?: string;
  message: string;
}>;

export type AccountBalanceBreakdown = Readonly<{
  openingMinor: MinorUnits;
  incomeMinor: MinorUnits;
  outflowsMinor: MinorUnits;
  transferInMinor: MinorUnits;
  transferOutMinor: MinorUnits;
  cashAdjustmentsMinor: MinorUnits;
  calculatedMinor: MinorUnits;
  undatedCount: number;
}>;

export type AccountProjection = Readonly<{
  accountId: string;
  asOfDate: DateOnly;
  postings: readonly AccountPosting[];
  breakdown: AccountBalanceBreakdown;
}>;

export type AccountPostingProjection = Readonly<{
  asOfDate: DateOnly;
  accounts: readonly AccountProjection[];
  issues: readonly AccountProjectionIssue[];
}>;

const zero = () => assertMinorUnits(0);

function sum(postings: readonly AccountPosting[], component: AccountPostingComponent): MinorUnits {
  return postings.filter((posting) => posting.component === component)
    .reduce((total, posting) => addMinorUnits(total, posting.amountMinor), zero());
}

/**
 * Derive account cash effects from canonical Account, Transaction and Cash
 * Adjustment records. This is a pure read model: it never mutates or persists
 * source records and does not create a second authoritative ledger.
 *
 * Scope intentionally excludes Lending, Lending Pool and Recurring records.
 * Reconciliation snapshots and audit events are not postings.
 */
export function deriveAccountPostings(
  accounts: readonly AccountRecord[],
  transactions: readonly TransactionRecord[],
  cashAdjustments: readonly CashAdjustmentRecord[],
  asOfDate: DateOnly,
): AccountPostingProjection {
  const projections: AccountProjection[] = [];
  const issues: AccountProjectionIssue[] = [];
  const accountIds = new Set(accounts.map((account) => account.id));
  const accountById = new Map(accounts.map((account) => [account.id, account]));

  for (const account of accounts) {
    const postings: AccountPosting[] = [];
    let undatedCount = 0;
    const isCash = account.accountType === "Cash";
    const cashOpeningDate = isCash ? account.openingDate : null;
    const cashIsActive = cashOpeningDate === null || compareDateOnly(asOfDate, cashOpeningDate) >= 0;

    if (account.openingBalanceMinor === null) {
      issues.push({
        code: "invalid-opening-amount", sourceRecordType: "account",
        sourceRecordId: account.id, accountId: account.id,
        message: "The opening balance is missing or malformed; it was not converted to zero.",
      });
    } else if (cashIsActive) {
      postings.push({
        accountId: account.id, sourceRecordType: "account", sourceRecordId: account.id,
        leg: "opening", component: "opening", effectiveDate: cashOpeningDate,
        amountMinor: account.openingBalanceMinor,
      });
    }

    if (cashIsActive) {
      for (const transaction of transactions) {
        const isSource = transaction.accountId === account.id;
        const isDestination = transaction.toAccountId === account.id;
        if (!isSource && !isDestination) continue;
        if (transaction.cashBalanceTreatment === "exclude") continue;
        if (transaction.cashBalanceTreatment !== undefined
          && transaction.cashBalanceTreatment !== "include") {
          issues.push({
            code: "unknown-cash-treatment", sourceRecordType: "transaction",
            sourceRecordId: transaction.id, accountId: account.id,
            message: "Unrecognised historical Cash treatment; legacy-compatible projection does not infer a new flag.",
          });
        }
        if (transaction.effectiveDate === null) {
          undatedCount += 1;
          issues.push({
            code: "undated-transaction", sourceRecordType: "transaction",
            sourceRecordId: transaction.id, accountId: account.id,
            message: "The transaction references this account but has no valid effective date; no amount was posted.",
          });
          continue;
        }
        if (compareDateOnly(transaction.effectiveDate, asOfDate) > 0) continue;
        if (transaction.kind === "Transfer") {
          const source = transaction.accountId ? accountById.get(transaction.accountId) : undefined;
          const destination = transaction.toAccountId ? accountById.get(transaction.toAccountId) : undefined;
          if (!source || !destination || source.id === destination.id) continue;
          const sourceCashNotYetOpen = source.accountType === "Cash" && source.openingDate !== null
            && compareDateOnly(asOfDate, source.openingDate) < 0;
          const destinationCashNotYetOpen = destination.accountType === "Cash" && destination.openingDate !== null
            && compareDateOnly(asOfDate, destination.openingDate) < 0;
          if (sourceCashNotYetOpen || destinationCashNotYetOpen) continue;
          const sourceBeforeCashOpening = source.accountType === "Cash" && source.openingDate !== null
            && compareDateOnly(transaction.effectiveDate, source.openingDate) < 0;
          const destinationBeforeCashOpening = destination.accountType === "Cash" && destination.openingDate !== null
            && compareDateOnly(transaction.effectiveDate, destination.openingDate) < 0;
          if ((sourceBeforeCashOpening || destinationBeforeCashOpening)
            && transaction.cashBalanceTreatment !== "include") continue;
        } else if (cashOpeningDate !== null
          && compareDateOnly(transaction.effectiveDate, cashOpeningDate) < 0
          && transaction.cashBalanceTreatment !== "include") continue;

        if (transaction.amountMinor === null || transaction.amountMinor <= 0) {
          issues.push({
            code: "invalid-transaction-amount", sourceRecordType: "transaction",
            sourceRecordId: transaction.id, accountId: account.id,
            message: "The transaction amount is missing, malformed or non-positive; no amount was posted.",
          });
          continue;
        }

        if (transaction.kind === "Transfer") {
          if (isSource) postings.push({
            accountId: account.id, sourceRecordType: "transaction", sourceRecordId: transaction.id,
            leg: "source", component: "transfer-out", effectiveDate: transaction.effectiveDate,
            amountMinor: assertMinorUnits(-transaction.amountMinor),
          });
          if (isDestination) postings.push({
            accountId: account.id, sourceRecordType: "transaction", sourceRecordId: transaction.id,
            leg: "destination", component: "transfer-in", effectiveDate: transaction.effectiveDate,
            amountMinor: transaction.amountMinor,
          });
        } else if (isSource) {
          if (transaction.kind !== "Income"
            && transaction.kind !== "Expense"
            && transaction.kind !== "Investment") {
            issues.push({
              code: "unknown-transaction-kind", sourceRecordType: "transaction",
              sourceRecordId: transaction.id, accountId: account.id,
              message: "This legacy transaction kind is retained and projected using the legacy non-Income outflow rule; review its classification.",
            });
          }
          const income = transaction.kind === "Income";
          postings.push({
            accountId: account.id, sourceRecordType: "transaction", sourceRecordId: transaction.id,
            leg: "single", component: income ? "income" : "outflow",
            effectiveDate: transaction.effectiveDate,
            amountMinor: income ? transaction.amountMinor : assertMinorUnits(-transaction.amountMinor),
          });
        }
      }

      for (const adjustment of cashAdjustments) {
        if (adjustment.accountId !== account.id) continue;
        if (!isCash) {
          issues.push({
            code: "cash-adjustment-on-non-cash-account", sourceRecordType: "cash-adjustment",
            sourceRecordId: adjustment.id, accountId: account.id,
            message: "Cash adjustments are valid only for the Cash Wallet; no posting was created.",
          });
          continue;
        }
        if (adjustment.effectiveDate === null) {
          undatedCount += 1;
          issues.push({
            code: "undated-cash-adjustment", sourceRecordType: "cash-adjustment",
            sourceRecordId: adjustment.id, accountId: account.id,
            message: "The Cash adjustment has no valid date; no amount was posted.",
          });
          continue;
        }
        if (compareDateOnly(adjustment.effectiveDate, asOfDate) > 0) continue;
        if (cashOpeningDate !== null
          && compareDateOnly(adjustment.effectiveDate, cashOpeningDate) < 0) continue;
        if (adjustment.amountMinor === null || adjustment.amountMinor <= 0) {
          issues.push({
            code: "invalid-cash-adjustment", sourceRecordType: "cash-adjustment",
            sourceRecordId: adjustment.id, accountId: account.id,
            message: "The Cash adjustment amount is missing, malformed or non-positive; no amount was posted.",
          });
          continue;
        }
        if (adjustment.direction !== "increase" && adjustment.direction !== "decrease") {
          issues.push({
            code: "invalid-cash-adjustment-direction", sourceRecordType: "cash-adjustment",
            sourceRecordId: adjustment.id, accountId: account.id,
            message: "The Cash adjustment direction is unsupported; no sign was guessed and no amount was posted.",
          });
          continue;
        }
        const increase = adjustment.direction === "increase";
        postings.push({
          accountId: account.id, sourceRecordType: "cash-adjustment", sourceRecordId: adjustment.id,
          leg: "single",
          component: increase ? "cash-adjustment-increase" : "cash-adjustment-decrease",
          effectiveDate: adjustment.effectiveDate,
          amountMinor: increase ? adjustment.amountMinor : assertMinorUnits(-adjustment.amountMinor),
        });
      }
    }

    const openingMinor = sum(postings, "opening");
    const incomeMinor = sum(postings, "income");
    const outflowsMinor = assertMinorUnits(-sum(postings, "outflow"));
    const transferInMinor = sum(postings, "transfer-in");
    const transferOutMinor = assertMinorUnits(-sum(postings, "transfer-out"));
    const cashAdjustmentsMinor = addMinorUnits(
      sum(postings, "cash-adjustment-increase"),
      sum(postings, "cash-adjustment-decrease"),
    );
    const calculatedMinor = postings.reduce(
      (total, posting) => addMinorUnits(total, posting.amountMinor), zero(),
    );

    projections.push({
      accountId: account.id,
      asOfDate,
      postings,
      breakdown: {
        openingMinor, incomeMinor, outflowsMinor, transferInMinor, transferOutMinor,
        cashAdjustmentsMinor, calculatedMinor, undatedCount,
      },
    });
  }

  for (const transaction of transactions) {
    if (transaction.kind === "Transfer") {
      const source = transaction.accountId ? accountById.get(transaction.accountId) : undefined;
      const destination = transaction.toAccountId ? accountById.get(transaction.toAccountId) : undefined;
      if (!source || !destination || source.id === destination.id) issues.push({
        code: "invalid-transfer-links", sourceRecordType: "transaction",
        sourceRecordId: transaction.id,
        message: "A transfer needs two distinct accounts present in the projection; neither leg was posted.",
      });
    }
    if (!transaction.accountId) issues.push({
      code: "unlinked-transaction", sourceRecordType: "transaction",
      sourceRecordId: transaction.id,
      message: "This transaction has no source account link; it is preserved for review and no account is inferred.",
    });
    for (const reference of [transaction.accountId, transaction.toAccountId]) {
      if (reference && !accountIds.has(reference)) issues.push({
        code: "missing-account-reference", sourceRecordType: "transaction",
        sourceRecordId: transaction.id, accountId: reference,
        message: "The transaction references an account that is not present in the supplied account set.",
      });
    }
  }
  for (const adjustment of cashAdjustments) {
    if (!accountIds.has(adjustment.accountId)) issues.push({
      code: "missing-account-reference", sourceRecordType: "cash-adjustment",
      sourceRecordId: adjustment.id, accountId: adjustment.accountId,
      message: "The Cash adjustment references an account that is not present in the supplied account set.",
    });
  }

  return { asOfDate, accounts: projections, issues };
}
