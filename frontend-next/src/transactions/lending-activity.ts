import { adaptLegacyAccount, adaptLegacyCashAdjustment, adaptLegacyTransaction } from "../domain/records";
import { adaptLegacyLendingLoan, adaptLegacyLendingPoolFund, adaptLegacyLendingPoolAdjustment, adaptLegacyLendingPoolOpening, deriveLendingPoolProjection } from "../domain/lending-pool-postings";
import type { WorkspaceSnapshot } from "./store";

export type LendingActivityEvent = Readonly<{
  id: string;
  date: string;
  accountId: string;
  title: string;
  category: "Lending · Principal";
  kind: "Lending";
  direction: "inflow" | "outflow";
  amount: number;
  sourceRecordType: "loan" | "repayment" | "pool-fund";
  sourceRecordId: string;
}>;

/**
 * Activity-facing view of canonical Lending principal postings.
 * The shared projection remains the authority for account, Cash, date and
 * balance-affecting rules. Linked interest stays in ordinary Income records.
 */
export function deriveLendingActivityEvents(snapshot: WorkspaceSnapshot, asOfDate: string): LendingActivityEvent[] {
  const accounts = snapshot.accounts.map(a => adaptLegacyAccount({
    id: a.id, name: a.name, bank: a.institution, type: a.type, opening: a.openingBalance,
    openingDate: a.openingDate, purpose: a.purpose, notes: a.notes,
  }));
  const transactions = snapshot.transactions.map(t => adaptLegacyTransaction(t));
  const adjustments = snapshot.cashAdjustments.map(a => adaptLegacyCashAdjustment({
    id: a.id, accountId: a.accountId, date: a.date, direction: a.direction,
    amount: a.amount, reason: a.reason,
  }));
  const loans = snapshot.lendingLoans.map(l => adaptLegacyLendingLoan(l));
  const funds = snapshot.lendingPoolFunds.map(x => adaptLegacyLendingPoolFund(x));
  const poolAdjustments = snapshot.lendingPoolAdjustments.map(x => adaptLegacyLendingPoolAdjustment(x));
  const opening = snapshot.lendingPoolOpeningBalance
    ? adaptLegacyLendingPoolOpening(snapshot.lendingPoolOpeningBalance) : null;
  const projection = deriveLendingPoolProjection({
    accounts: accounts.map(x => x.value), transactions: transactions.map(x => x.value),
    cashAdjustments: adjustments.map(x => x.value), loans: loans.map(x => x.value),
    poolFunds: funds.map(x => x.value), poolAdjustments: poolAdjustments.map(x => x.value),
    poolOpening: opening?.value ?? null, asOfDate: asOfDate as never,
    adapterIssues: [...accounts, ...transactions, ...adjustments, ...loans, ...funds, ...poolAdjustments, ...(opening ? [opening] : [])]
      .flatMap(x => x.issues).map(x => ({ recordType: "workspace", recordId: "source", field: x.field, code: x.code, message: x.message })),
  });
  const loanById = new Map(snapshot.lendingLoans.map(loan => [loan.id, loan]));
  const events: LendingActivityEvent[] = [];
  for (const posting of projection.accountPostings) {
    const loan = posting.sourceRecordType === "loan" ? loanById.get(posting.sourceRecordId) : undefined;
    const repaymentOwner = posting.sourceRecordType === "repayment"
      ? snapshot.lendingLoans.find(candidate => Array.isArray(candidate.repayments) && (candidate.repayments as Array<{id:string}>).some(r => r.id === posting.sourceRecordId))
      : undefined;
    const borrower = String((loan ?? repaymentOwner)?.borrower ?? "borrower");
    const outgoing = posting.amountMinor < 0;
    const poolFunding = posting.sourceRecordType === "pool-fund";
    events.push({
      id: `lending:${posting.sourceRecordType}:${posting.sourceRecordId}`,
      date: posting.effectiveDate,
      accountId: posting.accountId,
      title: poolFunding ? "Funds added to Lending Pool" : outgoing ? `Principal lent to ${borrower}` : `Principal repaid by ${borrower}`,
      category: poolFunding ? "Lending · Pool funding" : "Lending · Principal",
      kind: "Lending",
      direction: outgoing ? "outflow" : "inflow",
      amount: Math.abs(posting.amountMinor) / 100,
      sourceRecordType: posting.sourceRecordType,
      sourceRecordId: posting.sourceRecordId,
    });
  }
  return events.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}
