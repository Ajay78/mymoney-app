import type { Account, Transaction } from "./ledger";
import type { LendingSourceRecord, WorkspaceSnapshot } from "./store";

export type DataHealthTarget =
  | { type: "transaction"; id: string }
  | { type: "loan"; id: string }
  | { type: "repayment"; loanId: string; repaymentId: string }
  | { type: "section"; section: "activity" | "accounts" | "lending" | "budgets" | "goals" | "recurring" | "investments" | "wealth" | "datahealth" };
export type DataHealthFinding = {
  group: "Transactions" | "Personal Lending" | "Accounts" | "Planning" | "Payments & Recurring" | "Investments & Wealth" | "Audit History";
  severity: "check" | "review" | "reminder";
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
  // Cross-module integrity checks. These are deliberately read-only: findings
  // navigate to the owning workspace and never repair or rewrite source records.
  const extended = snapshot as WorkspaceSnapshot;
  const sectionTarget = (section: Extract<DataHealthTarget, { type: "section" }>["section"]): DataHealthTarget => ({ type: "section", section });
  const rows = (value: unknown): Record<string, unknown>[] => Array.isArray(value) ? value.filter((row): row is Record<string, unknown> => !!row && typeof row === "object" && !Array.isArray(row)) : [];
  const uniqueIds = (items: Record<string, unknown>[], group: DataHealthFinding["group"], label: string, section: Extract<DataHealthTarget, { type: "section" }>["section"]) => {
    const seen = new Set<string>();
    items.forEach((item, index) => {
      const id = String(item.id ?? "");
      if (!id || seen.has(id)) add(group, "check", "Missing or duplicate " + label + " ID", label + " · Record " + (index + 1) + " needs a unique reference.", sectionTarget(section));
      else seen.add(id);
    });
  };
  const exists = (items: Record<string, unknown>[], id: unknown) => !!id && items.some(item => item.id === id);
  const nonNegative = (value: unknown) => value !== null && value !== "" && Number.isSafeInteger(Number(value)) && Number(value) >= 0;

  const accountRows = accounts as unknown as Record<string, unknown>[];
  uniqueIds(accountRows, "Accounts", "Account", "accounts");
  uniqueIds(transactions as unknown as Record<string, unknown>[], "Transactions", "Transaction", "activity");
  uniqueIds(loans, "Personal Lending", "Loan", "lending");

  const budgets = rows(extended.budgets), goals = rows(extended.goals), goalEntries = rows(extended.goalEntries);
  const recurringTemplates = rows(extended.recurringTemplates), recurringOccurrences = rows(extended.recurringOccurrences);
  const commitments = rows(extended.paymentCommitments);
  const holdings = rows(extended.investmentHoldings), valuations = rows(extended.investmentValuations);
  const contributions = rows(extended.investmentContributions), basisAdjustments = rows(extended.investmentBasisAdjustments);
  const liabilities = rows(extended.liabilities), assets = rows(extended.manualAssets);
  uniqueIds(budgets, "Planning", "Budget", "budgets");
  budgets.forEach((item, index) => {
    if (item.month !== undefined && !/^\\d{4}-(0[1-9]|1[0-2])$/.test(String(item.month))) add("Planning", "check", "Invalid budget month", "Budget " + (index + 1) + " · Use a valid calendar month.", sectionTarget("budgets"));
    if (item.amount !== undefined && (!Number.isFinite(Number(item.amount)) || Number(item.amount) < 0)) add("Planning", "check", "Invalid budget limit", "Budget " + (index + 1) + " · The limit must be a non-negative amount.", sectionTarget("budgets"));
  });
  uniqueIds(goals, "Planning", "Savings goal", "goals");
  const goalIds = new Set(goals.map(item => String(item.id)));
  goalEntries.forEach((entry, index) => {
    if (!entry.id) add("Planning", "check", "Missing goal activity ID", "Goal activity " + (index + 1) + " · The entry has no unique reference.", sectionTarget("goals"));
    if (!goalIds.has(String(entry.goalId ?? ""))) add("Planning", "check", "Goal activity has no matching goal", "Goal activity " + (index + 1) + " · Its linked savings goal is unavailable.", sectionTarget("goals"));
    if (entry.date !== undefined && !validDate(entry.date)) add("Planning", "check", "Invalid goal activity date", "Goal activity " + (index + 1) + " · Review its recorded date.", sectionTarget("goals"));
    if (entry.transactionId && !transactions.some(t => t.id === entry.transactionId)) add("Planning", "review", "Goal activity transaction link needs review", "Goal activity " + (index + 1) + " · Its linked Activity transaction is unavailable.", sectionTarget("activity"));
  });

  uniqueIds(recurringTemplates, "Payments & Recurring", "Recurring template", "recurring");
  uniqueIds(recurringOccurrences, "Payments & Recurring", "Payment occurrence", "recurring");
  recurringOccurrences.forEach((occurrence, index) => {
    if (!exists(recurringTemplates, occurrence.templateId)) add("Payments & Recurring", "check", "Payment occurrence has no matching template", "Occurrence " + (index + 1) + " · Its recurring template is unavailable.", sectionTarget("recurring"));
    if (occurrence.transactionId && !transactions.some(t => t.id === occurrence.transactionId)) add("Payments & Recurring", "review", "Payment occurrence transaction link needs review", "Occurrence " + (index + 1) + " · Its linked Activity transaction is unavailable.", sectionTarget("recurring"));
  });
  uniqueIds(commitments, "Payments & Recurring", "Payment commitment", "recurring");
  commitments.forEach((item, index) => {
    const name = String(item.name ?? "Payment");
    if (!validAmount(item.amount)) add("Payments & Recurring", "check", "Invalid one-time payment amount", name + " · Enter a positive amount.", sectionTarget("recurring"));
    if (!validDate(item.dueDate)) add("Payments & Recurring", "check", "Missing or invalid payment due date", name + " · Check the due date.", sectionTarget("recurring"));
    if (!accountIds.has(String(item.accountId ?? ""))) add("Payments & Recurring", "check", "Payment account not found", name + " · The linked account is unavailable.", sectionTarget("recurring"));
    if (item.status === "paid") {
      const linked = transactions.find(t => t.id === item.transactionId);
      if (!linked) add("Payments & Recurring", "check", "Paid payment has no linked transaction", name + " · Check its Activity entry.", sectionTarget("recurring"));
      else if (linked.kind !== "Expense" || Math.abs(Number(linked.amount) - Number(item.amount)) > 0.009 || linked.accountId !== item.accountId) add("Payments & Recurring", "check", "Paid payment details do not match", name + " · Its linked Expense should match the reminder amount and payment account.", sectionTarget("recurring"));
    } else if (validDate(item.dueDate) && validDate(today) && String(item.dueDate) < today) {
      add("Payments & Recurring", "reminder", "Overdue one-time payment", name + " · Due " + String(item.dueDate) + ".", sectionTarget("recurring"));
    }
  });
  recurringTemplates.forEach((item, index) => {
    const name = String(item.name ?? "Recurring item");
    if (!validAmount(item.amount)) add("Payments & Recurring", "check", "Invalid recurring amount", name + " · Enter a positive amount.", sectionTarget("recurring"));
    if (!validDate(item.nextDue)) add("Payments & Recurring", "check", "Missing or invalid next due date", name + " · Check when this reminder is next due.", sectionTarget("recurring"));
    if (!item.frequency) add("Payments & Recurring", "check", "Recurring frequency missing", name + " · Choose a repeat frequency.", sectionTarget("recurring"));
    if (!accountIds.has(String(item.accountId ?? ""))) add("Payments & Recurring", "check", "Recurring account not found", name + " · The linked account is unavailable.", sectionTarget("recurring"));
    if (item.active === false) add("Payments & Recurring", "reminder", "Paused recurring reminder", name + " · This reminder is currently paused.", sectionTarget("recurring"));
    else if (validDate(item.nextDue) && validDate(today) && String(item.nextDue) < today) add("Payments & Recurring", "reminder", "Recurring reminder is past due", name + " · Next due " + String(item.nextDue) + ". No transaction is created automatically.", sectionTarget("recurring"));
  });
  uniqueIds(holdings, "Investments & Wealth", "Investment holding", "investments");
  const holdingIds = new Set(holdings.map(item => String(item.id)));
  valuations.forEach((item, index) => {
    if (!holdingIds.has(String(item.holdingId ?? ""))) add("Investments & Wealth", "check", "Valuation has no matching holding", "Valuation " + (index + 1) + " · Its investment holding is unavailable.", sectionTarget("investments"));
    if (!validDate(item.effectiveDate)) add("Investments & Wealth", "check", "Invalid valuation date", "Valuation " + (index + 1) + " · Review its effective date.", sectionTarget("investments"));
    if (item.valuePaise !== undefined && !nonNegative(item.valuePaise)) add("Investments & Wealth", "check", "Invalid holding valuation", "Valuation " + (index + 1) + " · Value must be a non-negative whole number of paise.", sectionTarget("investments"));
  });
  uniqueIds(contributions, "Investments & Wealth", "Investment contribution", "investments");
  contributions.forEach((item, index) => {
    if (!holdingIds.has(String(item.holdingId ?? ""))) add("Investments & Wealth", "check", "Contribution has no matching holding", "Contribution " + (index + 1) + " · Its investment holding is unavailable.", sectionTarget("investments"));
    if (!transactions.some(t => t.id === item.transactionId)) add("Investments & Wealth", "check", "Contribution transaction link needs review", "Contribution " + (index + 1) + " · Its linked Activity transaction is unavailable.", sectionTarget("investments"));
    if (!validDate(item.date)) add("Investments & Wealth", "check", "Invalid investment contribution date", "Contribution " + (index + 1) + " · Review its recorded date.", sectionTarget("investments"));
  });
  basisAdjustments.forEach((item, index) => {
    if (!holdingIds.has(String(item.holdingId ?? ""))) add("Investments & Wealth", "check", "Basis adjustment has no matching holding", "Adjustment " + (index + 1) + " · Its investment holding is unavailable.", sectionTarget("investments"));
    if (!validDate(item.date) || !nonNegative(Math.abs(Number(item.deltaPaise)))) add("Investments & Wealth", "check", "Invalid invested-basis adjustment", "Adjustment " + (index + 1) + " · Review its date and amount.", sectionTarget("investments"));
  });
  uniqueIds(liabilities, "Investments & Wealth", "Liability", "wealth");
  uniqueIds(assets, "Investments & Wealth", "Manual asset", "wealth");
  liabilities.forEach((item, index) => {
    if (!nonNegative(item.outstandingPaise)) add("Investments & Wealth", "check", "Invalid liability balance", "Liability " + (index + 1) + " · Outstanding balance must be non-negative paise.", sectionTarget("wealth"));
    if (item.recurringTemplateId && !exists(recurringTemplates, item.recurringTemplateId)) add("Investments & Wealth", "review", "Liability payment link needs review", "Liability " + (index + 1) + " · Its linked recurring payment is unavailable.", sectionTarget("wealth"));
    rows(item.balanceHistory).forEach((observation, observationIndex) => {
      if (!validDate(observation.date) || !nonNegative(observation.amountPaise)) add("Investments & Wealth", "check", "Invalid liability balance history", "Liability " + (index + 1) + " · Balance observation " + (observationIndex + 1) + " needs review.", sectionTarget("wealth"));
    });
  });
  assets.forEach((item, index) => {
    if (!item.id || !String(item.name ?? "").trim()) add("Investments & Wealth", "check", "Manual asset identity needs review", "Manual asset " + (index + 1) + " · A name and record ID are required.", sectionTarget("wealth"));
    if (!nonNegative(item.valuePaise)) add("Investments & Wealth", "check", "Invalid manual asset value", "Manual asset " + (index + 1) + " · Value must be non-negative paise.", sectionTarget("wealth"));
    if (item.valuationDate && !validDate(item.valuationDate)) add("Investments & Wealth", "check", "Invalid manual asset valuation date", "Manual asset " + (index + 1) + " · Review its valuation date.", sectionTarget("wealth"));
  });

  const audit = rows(extended.auditLog);
  const auditIds = new Set<string>();
  audit.forEach((event, index) => {
    const id = String(event.id ?? "");
    if (!id || auditIds.has(id)) add("Audit History", "check", "Audit event ID is missing or duplicated", "Audit event " + (index + 1) + " · Event references must be unique.", sectionTarget("datahealth"));
    else auditIds.add(id);
    if (!Number.isFinite(Date.parse(String(event.timestamp ?? "")))) add("Audit History", "check", "Audit event timestamp is invalid", "Audit event " + (index + 1) + " · Review the event history entry.", sectionTarget("datahealth"));
    if (!event.entityType || !event.entityId || !["create", "update", "delete"].includes(String(event.action))) add("Audit History", "check", "Audit event details are incomplete", "Audit event " + (index + 1) + " · The event is missing its action or record reference.", sectionTarget("datahealth"));
  });

  return { findings, duplicates: buildTransactionDuplicateCandidates(transactions, snapshot.duplicateReviews) };
}
