import { isDateOnly } from "../domain/dates";
import { rupeesToMinorUnits, type MinorUnits, assertMinorUnits } from "../domain/money";
import type { WorkspaceSnapshot } from "../transactions/store";

export type CashFlowEvent = Readonly<{ date: string; name: string; kind: "income" | "outflow"; amountMinor: MinorUnits; source: "commitment" | "recurring" | "transaction" }>;
export type MonthlyCashFlowForecast = Readonly<{
  month: string; monthEnd: string; currentBalanceMinor: MinorUnits;
  paidIncomeMinor: MinorUnits; paidOutflowMinor: MinorUnits;
  expectedIncomeMinor: MinorUnits; pendingOutflowMinor: MinorUnits;
  totalOutflowMinor: MinorUnits; projectedClosingBalanceMinor: MinorUnits;
  events: readonly CashFlowEvent[];
}>;

const zero = () => assertMinorUnits(0);
const safeMinor = (value: unknown): MinorUnits | null => {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
  try { return rupeesToMinorUnits(value); } catch { return null; }
};
const monthEndFor = (month: string) => {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(Date.UTC(year, monthNumber, 0)).toISOString().slice(0, 10);
};
const add = (a: MinorUnits, b: MinorUnits) => assertMinorUnits(a + b);

/** This-month cash-flow view. Actual account transactions are counted once; unpaid plan balances remain forecasts. */
export function selectMonthlyCashFlowForecast(workspace: WorkspaceSnapshot, today: string, currentBalanceMinor: MinorUnits): MonthlyCashFlowForecast {
  if (!isDateOnly(today)) throw new Error("A valid forecast date is required.");
  const month = today.slice(0, 7), monthStart = month + "-01", monthEnd = monthEndFor(month);
  let paidIncomeMinor = zero(), paidOutflowMinor = zero();
  const events: CashFlowEvent[] = [];
  for (const transaction of workspace.transactions) {
    if (!isDateOnly(transaction.date) || transaction.date.slice(0, 7) !== month) continue;
    const amount = safeMinor(transaction.amount);
    if (amount === null || amount === 0) continue;
    if (transaction.date <= today) {
      if (transaction.kind === "Income") paidIncomeMinor = add(paidIncomeMinor, amount);
      else if (transaction.kind === "Expense" || transaction.kind === "Investment") paidOutflowMinor = add(paidOutflowMinor, amount);
    } else if (transaction.date <= monthEnd) {
      if (transaction.kind === "Income") events.push({ date: transaction.date, name: transaction.title || "Expected income", kind: "income", amountMinor: amount, source: "transaction" });
      else if (transaction.kind === "Expense" || transaction.kind === "Investment") events.push({ date: transaction.date, name: transaction.title || "Scheduled outflow", kind: "outflow", amountMinor: amount, source: "transaction" });
    }
  }
  // External bill payments have no account transaction, so include only those in paid outflow.
  for (const record of [...workspace.paymentCommitments, ...workspace.recurringOccurrences]) {
    const payments = Array.isArray(record.payments) ? record.payments as Record<string, unknown>[] : [];
    for (const payment of payments) {
      if (payment.source !== "external" || !isDateOnly(payment.date) || payment.date.slice(0, 7) !== month || payment.date > today) continue;
      const amount = safeMinor(payment.amount);
      if (amount !== null) paidOutflowMinor = add(paidOutflowMinor, amount);
    }
  }
  let expectedIncomeMinor = zero(), pendingOutflowMinor = zero();
  const addPlanned = (record: Record<string, unknown>, source: "commitment" | "recurring") => {
    const dueDate = record.dueDate;
    if (!isDateOnly(dueDate) || dueDate < monthStart || dueDate > monthEnd || record.status === "missed" || record.status === "paid") return;
    const total = safeMinor(record.amount), paid = safeMinor(record.paidAmount ?? 0) ?? zero();
    if (total === null || total <= paid) return;
    const remaining = assertMinorUnits(total - paid);
    const kind = record.kind === "Income" ? "income" : record.kind === "Investment" || record.kind === "Expense" ? "outflow" : null;
    if (!kind) return;
    if (dueDate >= today) {
      events.push({ date: dueDate, name: String(record.name ?? (source === "commitment" ? "Planned payment" : "Recurring payment")), kind, amountMinor: remaining, source });
    } else {
      events.push({ date: today, name: String(record.name ?? "Overdue payment"), kind, amountMinor: remaining, source });
    }
    if (kind === "income") expectedIncomeMinor = add(expectedIncomeMinor, remaining);
    else pendingOutflowMinor = add(pendingOutflowMinor, remaining);
  };
  workspace.paymentCommitments.forEach(record => addPlanned(record, "commitment"));
  workspace.recurringOccurrences.forEach(record => addPlanned(record, "recurring"));

  // Include a template's next due date only when no materialized occurrence represents it.
  const representedTemplateIds = new Set(workspace.recurringOccurrences.map(item => String(item.templateId ?? "")));
  for (const template of workspace.recurringTemplates) {
    if (template.active === false || representedTemplateIds.has(template.id) || !isDateOnly(template.nextDueDate)) continue;
    if (template.nextDueDate < monthStart || template.nextDueDate > monthEnd) continue;
    const amount = safeMinor(template.amount);
    if (amount === null || amount === 0) continue;
    const kind = template.kind === "Income" ? "income" : template.kind === "Expense" || template.kind === "Investment" ? "outflow" : null;
    if (!kind) continue;
    events.push({ date: template.nextDueDate < today ? today : template.nextDueDate, name: String(template.name ?? "Recurring payment"), kind, amountMinor: amount, source: "recurring" });
    if (kind === "income") expectedIncomeMinor = add(expectedIncomeMinor, amount);
    else pendingOutflowMinor = add(pendingOutflowMinor, amount);
  }
  // Future-dated ledger entries are already committed. Their planned-payment links are excluded from
  // neither side: the linked plan's paidAmount has reduced its remaining balance, so count the posting here.
  const futureUnplanned = workspace.transactions.filter(item => isDateOnly(item.date) && item.date > today && item.date.slice(0, 7) === month && !item.plannedPaymentId);
  for (const transaction of futureUnplanned) {
    const amount = safeMinor(transaction.amount);
    if (amount === null || amount === 0) continue;
    if (transaction.kind === "Income") expectedIncomeMinor = add(expectedIncomeMinor, amount);
    else if (transaction.kind === "Expense" || transaction.kind === "Investment") pendingOutflowMinor = add(pendingOutflowMinor, amount);
  }
  events.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
  const totalOutflowMinor = add(paidOutflowMinor, pendingOutflowMinor);
  return {
    month, monthEnd, currentBalanceMinor, paidIncomeMinor, paidOutflowMinor,
    expectedIncomeMinor, pendingOutflowMinor, totalOutflowMinor,
    projectedClosingBalanceMinor: assertMinorUnits(currentBalanceMinor + expectedIncomeMinor - pendingOutflowMinor),
    events,
  };
}
