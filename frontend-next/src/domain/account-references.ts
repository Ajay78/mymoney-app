export type AccountReferenceRecord = Readonly<{
  id?: unknown; accountId?: unknown; toAccountId?: unknown; sourceMode?: unknown;
  repayments?: unknown; walletId?: unknown;
}>;
export type AccountReferenceCollections = Readonly<{
  transactions?: readonly AccountReferenceRecord[];
  cashAdjustments?: readonly AccountReferenceRecord[];
  reconciliations?: readonly AccountReferenceRecord[];
  lendingLoans?: readonly AccountReferenceRecord[];
  lendingPoolFunds?: readonly AccountReferenceRecord[];
  recurringTemplates?: readonly AccountReferenceRecord[];
  recurringOccurrences?: readonly AccountReferenceRecord[];
  paymentCommitments?: readonly AccountReferenceRecord[];
  cashLegacyReviews?: readonly AccountReferenceRecord[];
}>;
export type AccountReference = Readonly<{
  collection: keyof AccountReferenceCollections;
  recordId: string;
  field: string;
  description: string;
}>;

function idOf(record: AccountReferenceRecord, fallback: string): string {
  return typeof record.id === "string" && record.id.trim() ? record.id : fallback;
}

/**
 * Enumerate every known source-record relationship to an account. This is a
 * pure discovery function: it never mutates records or decides whether a
 * caller should block, reassign or archive the account.
 */
export function findAccountReferences(
  accountId: string,
  collections: AccountReferenceCollections,
): AccountReference[] {
  if (!accountId) return [];
  const references: AccountReference[] = [];
  const add = (collection: keyof AccountReferenceCollections, record: AccountReferenceRecord, field: string, description: string, fallback: string) => {
    references.push({ collection, recordId: idOf(record, fallback), field, description });
  };

  (collections.transactions ?? []).forEach((record, index) => {
    const id = idOf(record, `transaction #${index + 1}`);
    if (record.accountId === accountId) add("transactions", record, "accountId", "Transaction source/receiving account", id);
    if (record.toAccountId === accountId) add("transactions", record, "toAccountId", "Transfer destination account", id);
  });
  (collections.cashAdjustments ?? []).forEach((record, index) => {
    if (record.accountId === accountId) add("cashAdjustments", record, "accountId", "Physical Cash adjustment", `Cash adjustment #${index + 1}`);
  });
  (collections.reconciliations ?? []).forEach((record, index) => {
    if (record.accountId === accountId) add("reconciliations", record, "accountId", "Account reconciliation snapshot", `Reconciliation #${index + 1}`);
  });
  (collections.lendingLoans ?? []).forEach((record, index) => {
    const loanId = idOf(record, `loan #${index + 1}`);
    if (record.accountId === accountId) add("lendingLoans", record, "accountId", "Lending loan funding account", loanId);
    if (Array.isArray(record.repayments)) {
      record.repayments.forEach((repayment, repaymentIndex) => {
        if (typeof repayment === "object" && repayment !== null && !Array.isArray(repayment)) {
          const item = repayment as AccountReferenceRecord;
          if (item.accountId === accountId) {
            references.push({
              collection: "lendingLoans",
              recordId: `${loanId} / ${idOf(item, `repayment #${repaymentIndex + 1}`)}`,
              field: "repayments[].accountId",
              description: "Lending repayment destination account",
            });
          }
        }
      });
    }
  });
  (collections.lendingPoolFunds ?? []).forEach((record, index) => {
    if (record.sourceMode === "Account" && record.accountId === accountId) {
      add("lendingPoolFunds", record, "accountId", "Lending Pool account funding source", `Pool funding #${index + 1}`);
    }
  });
  (collections.recurringTemplates ?? []).forEach((record, index) => {
    if (record.accountId === accountId) add("recurringTemplates", record, "accountId", "Recurring template account", `Recurring template #${index + 1}`);
  });
  (collections.recurringOccurrences ?? []).forEach((record, index) => {\n    if (record.accountId === accountId) add("recurringOccurrences", record, "accountId", "Recurring occurrence account", `Recurring occurrence #${index + 1}`);\n  });\n  (collections.paymentCommitments ?? []).forEach((record, index) => {
    if (record.accountId === accountId) add("paymentCommitments", record, "accountId", "Payment commitment account", `Payment commitment #${index + 1}`);
  });
  (collections.cashLegacyReviews ?? []).forEach((record, index) => {
    if (record.walletId === accountId) add("cashLegacyReviews", record, "walletId", "Historical Cash review wallet", `Cash review #${index + 1}`);
  });

  return references;
}
