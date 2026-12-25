import type { Account, Transaction } from "./ledger";
import type { LendingSourceRecord, WorkspaceSnapshot } from "./store";

export type DataHealthTarget =
  | { type: "transaction"; id: string }
  | { type: "loan"; id: string }
  | { type: "repayment"; loanId: string; repaymentId: string };
export type DataHealthFinding = {
  group: "Transactions" | "Personal Lending";
  severity: "check" | "review";
  title: string;
  detail: string;
  target: DataHealthTarget | null;
  key: string;
};
export type DuplicateCandidate = {
  a: Transaction;
  b: Transaction;
  score: number;
  key: string;
  reasons: string[];
};
export type DataHealthResult = { findings: DataHealthFinding[]; duplicates: DuplicateCandidate[] };

const validDate = (value: unknown): boolean => {
  const v = String(value ?? "");
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!match) return false;
  const y = Number(match[1]), m = Number(match[2]), d = Number(match[3]);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
};
const validAmount = (value: unknown): boolean =>
  value !== null && value !== "" && Number.isFinite(Number(value)) && Number(value) > 0;
const findingKey = (finding: Omit<DataHealthFinding, "key">): string => {
  const target = finding.target ?? {};
  return JSON.stringify([finding.group, finding.title, "type" in target ? target.type : "",
    "id" in target ? target.id : "", "loanId" in target ? target.loanId : "",
    "repaymentId" in target ? target.repaymentId : ""]);
};
const norm = (value: unknown) => String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
const dayNumber = (value: unknown): number => {
  const v = String(value ?? "");
  if (!validDate(v)) return Number.NaN;
  const [year, month, day] = v.split("-").map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
};
export function duplicatePairReviewKey(a: Transaction, b: Transaction): string {
  const signature = (t: Transaction) => [String(t.id ?? ""), String(t.kind ?? ""), Number(t.amount) || 0,
    String(t.date ?? ""), String(t.accountId ?? ""), String(t.toAccountId ?? ""),
    String(t.paymentMode ?? ""), norm(t.title), norm(t.category)].join("~");
  return "dup:" + [a, b].sort((x, y) => String(x.id).localeCompare(String(y.id))).map(signature).join("||");
}
export function buildTransactionDuplicateCandidates(
  transactions: readonly Transaction[], reviews: readonly { pairKey: string; status: string }[] = [],
): DuplicateCandidate[] {
  const dismissed = new Set(reviews.filter(x => x?.status === "intentional").map(x => x.pairKey));
  const candidates: DuplicateCandidate[] = [];
  for (let i = 0; i < transactions.length; i++) for (let j = i + 1; j < transactions.length; j++) {
    const a = transactions[i], b = transactions[j];
    if (!a?.id || !b?.id || a.id === b.id || a.lendingLoanId || b.lendingLoanId || a.lendingRepaymentId || b.lendingRepaymentId) continue;
    if (a.kind !== b.kind) continue;
    const aa = Number(a.amount), ba = Number(b.amount);
    if (!Number.isFinite(aa) || !Number.isFinite(ba) || aa <= 0 || ba <= 0) continue;
    const amountDiff = Math.abs(aa - ba), tolerance = Math.max(1, Math.max(aa, ba) * 0.01);
    if (amountDiff > tolerance) continue;
    if (String(a.accountId ?? "") !== String(b.accountId ?? "") || String(a.paymentMode ?? "Account") !== String(b.paymentMode ?? "Account")) continue;
    if (a.kind === "Transfer" && String(a.toAccountId ?? "") !== String(b.toAccountId ?? "")) continue;
    const ad = dayNumber(a.date), bd = dayNumber(b.date);
    if (!Number.isFinite(ad) || !Number.isFinite(bd)) continue;
    const dateGap = Math.abs(ad - bd);
    if (dateGap > 3) continue;
    let score = 10 + (amountDiff < 0.01 ? 30 : 22) + 25 + (dateGap === 0 ? 25 : dateGap === 1 ? 20 : dateGap === 2 ? 14 : 8);
    const at = norm(a.title), bt = norm(b.title);
    let titleSimilarity = false;
    if (at && bt && at === bt) { score += 10; titleSimilarity = true; }
    else if (at && bt) {
      const A = new Set(at.split(" ").filter(Boolean)), B = new Set(bt.split(" ").filter(Boolean));
      const intersection = [...A].filter(x => B.has(x)).length, union = new Set([...A, ...B]).size;
      if (union && intersection / union >= 0.5) { score += 7; titleSimilarity = true; }
    }
    if (norm(a.category) && norm(a.category) === norm(b.category)) score += 3;
    score = Math.min(100, score);
    const key = duplicatePairReviewKey(a, b);
    if (score < 65 || dismissed.has(key)) continue;
    const reasons = [a.kind + " type matches", amountDiff < 0.01 ? "Exact amount match" : "Amounts are within 1%",
      "Same account and payment mode", dateGap === 0 ? "Same date" : dateGap + " day date difference"];
    if (titleSimilarity) reasons.push(at === bt ? "Same description" : "Similar descriptions");
    candidates.push({ a, b, score, key, reasons });
  }
  return candidates.sort((x, y) => y.score - x.score || String(y.a.date).localeCompare(String(x.a.date))).slice(0, 100);
}

export function deriveDataHealth(snapshot: Pick<WorkspaceSnapshot, "accounts" | "transactions" | "lendingLoans" | "duplicateReviews">, today: string): DataHealthResult {
  void today;
  const findings: DataHealthFinding[] = [];
  const accounts: Account[] = snapshot.accounts;
  const transactions: Transaction[] = snapshot.transactions;
  const loans: LendingSourceRecord[] = snapshot.lendingLoans;
  const accountIds = new Set(accounts.map(a => a.id));
  const repaymentById = new Map<string, { loan: LendingSourceRecord; repayment: Record<string, unknown> }>();
  loans.forEach(loan => (Array.isArray(loan.repayments) ? loan.repayments as Record<string, unknown>[] : [])
    .forEach(repayment => { if (repayment.id) repaymentById.set(String(repayment.id), { loan, repayment }); }));
  const add = (group: DataHealthFinding["group"], severity: DataHealthFinding["severity"], title: string,
    detail: string, target: DataHealthTarget | null) => {
    const finding = { group, severity, title, detail, target };
    findings.push({ ...finding, key: findingKey(finding) });
  };
  transactions.forEach((t, index) => {
    const label = String(t.title || t.kind || "Transaction");
    if (!validAmount(t.amount)) add("Transactions", "check", "Invalid transaction amount", label + " · Entry " + (index + 1), { type: "transaction", id: t.id });
    if (!validDate(t.date)) add("Transactions", "check", "Missing or invalid transaction date", label + " · Entry " + (index + 1), { type: "transaction", id: t.id });
    const linked = t.lendingRepaymentId ? repaymentById.get(String(t.lendingRepaymentId)) : undefined;
    const repayment = linked?.repayment;
    const expectedUnlinkedInterest = !!(repayment && !repayment.accountId &&
      (repayment.paymentMode === "Lending Pool" || repayment.balanceAffecting === false || repayment.paymentMode === "Cash"));
    if (t.accountId ? !accountIds.has(t.accountId) : !expectedUnlinkedInterest) {
      add("Transactions", "check", "Transaction account not found", label + " · The linked account may have been renamed or removed.", { type: "transaction", id: t.id });
    }
    if (t.kind === "Transfer" && !accountIds.has(String(t.toAccountId ?? ""))) {
      add("Transactions", "check", "Transfer destination not found", label + " · Choose a valid destination account when reviewing this entry.", { type: "transaction", id: t.id });
    }
  });
  const repaymentIds = new Set<string>();
  loans.forEach(loan => {
    const principal = Number(loan.principal), repayments = Array.isArray(loan.repayments) ? loan.repayments as Record<string, unknown>[] : [];
    const repaid = repayments.reduce((sum, repayment) => sum + (Number(repayment.principal) || 0), 0);
    const name = String(loan.borrower || "Borrower");
    if (!validAmount(loan.principal)) add("Personal Lending", "check", "Invalid loan principal", name + " · Review the original lending amount.", { type: "loan", id: loan.id });
    if (!validDate(loan.date)) add("Personal Lending", "check", "Missing or invalid lending date", name + " · Check the date the money was lent.", { type: "loan", id: loan.id });
    if (loan.dueDate && !validDate(loan.dueDate)) add("Personal Lending", "check", "Invalid loan due date", name + " · Check the optional repayment due date.", { type: "loan", id: loan.id });
    if (["Account", "Cash"].includes(String(loan.paymentMode)) && loan.accountId && !accountIds.has(String(loan.accountId))) {
      add("Personal Lending", "check", "Loan account not found", name + " · The account used when lending may be unavailable.", { type: "loan", id: loan.id });
    }
    if (repaid > principal + 0.009) add("Personal Lending", "check", "Principal repayments exceed loan amount", name + " · Repaid ₹" + repaid + " against ₹" + principal + ".", { type: "loan", id: loan.id });
    repayments.forEach((repayment, index) => {
      const id = String(repayment.id ?? ""), p = Number(repayment.principal), interest = Number(repayment.interest);
      const linked = transactions.filter(t => t.lendingRepaymentId === repayment.id);
      const label = name + " · Repayment " + (index + 1);
      if (!id || repaymentIds.has(id)) add("Personal Lending", "check", "Missing or duplicate repayment ID", label + " · Each repayment should have its own unique reference.", { type: "repayment", loanId: loan.id, repaymentId: id });
      else repaymentIds.add(id);
      if (repayment.principal === null || repayment.principal === "" || !Number.isFinite(p) || p < 0 ||
        repayment.interest === null || repayment.interest === "" || !Number.isFinite(interest) || interest < 0 || p + interest <= 0) {
        add("Personal Lending", "check", "Invalid repayment amounts", label + " · Principal and interest must be valid non-negative amounts, with a positive total.", { type: "repayment", loanId: loan.id, repaymentId: id });
      }
      if (!validDate(repayment.date)) add("Personal Lending", "check", "Missing or invalid repayment date", label + " · Check when the repayment was received.", { type: "repayment", loanId: loan.id, repaymentId: id });
      if (validDate(loan.date) && validDate(repayment.date) && String(repayment.date) < String(loan.date)) {
        add("Personal Lending", "check", "Repayment predates the loan", label + " · The repayment date is earlier than the lending date.", { type: "repayment", loanId: loan.id, repaymentId: id });
      }
      if (["Account", "Cash"].includes(String(repayment.paymentMode)) && repayment.accountId && !accountIds.has(String(repayment.accountId))) {
        add("Personal Lending", "check", "Repayment account not found", label + " · This repayment uses an unavailable account.", { type: "repayment", loanId: loan.id, repaymentId: id });
      }
      const expectedAccount = repayment.accountId && (repayment.cashBalanceTreatment ||
        (repayment.balanceAffecting !== false && ["Account", "Cash"].includes(String(repayment.paymentMode)))) ? repayment.accountId : null;
      if (interest > 0 && (linked.length !== 1 || linked[0].kind !== "Income" ||
        Math.abs(Number(linked[0].amount) - interest) > 0.009 || linked[0].accountId !== expectedAccount || linked[0].date !== repayment.date)) {
        add("Personal Lending", "check", "Interest-income link needs review", label + " · Expected one matching Interest Received income entry for ₹" + interest + ".", { type: "repayment", loanId: loan.id, repaymentId: id });
      }
      if (linked.length > 1) add("Personal Lending", "check", "Duplicate linked interest transactions", label + " · More than one income transaction is linked to this repayment. Review the duplicates; none have been removed automatically.", { type: "repayment", loanId: loan.id, repaymentId: id });
      if (interest === 0 && linked.length) add("Personal Lending", "review", "Unexpected linked interest entry", label + " · A linked income entry exists although recorded interest is zero.", { type: "repayment", loanId: loan.id, repaymentId: id });
    });
  });
  return { findings, duplicates: buildTransactionDuplicateCandidates(transactions, snapshot.duplicateReviews) };
}
