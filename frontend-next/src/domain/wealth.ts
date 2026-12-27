import { calculateHoldingPosition, calculateWealthTotals } from "./investments";
import { generateRecurringOccurrences } from "./planning";
import { getLendingInterestPosition, type LendingLoanRecord } from "./lending-interest";
import { assertMinorUnits, rupeesToMinorUnits, type MinorUnits } from "./money";
import { selectDashboardModel } from "../dashboard/selectors";
import type { WorkspaceSnapshot } from "../transactions/store";

export type ManualAsset = {
  id: string;
  name: string;
  category: "Property" | "Other";
  valuePaise: MinorUnits;
  valuationDate: string | null;
  note?: string;
};
export type WealthModel = {
  asOfDate: string;
  totals: ReturnType<typeof calculateWealthTotals>;
  bankCashPaise: MinorUnits;
  holdingsPaise: MinorUnits;
  manualAssetsPaise: MinorUnits;
  lendingReceivablesPaise: MinorUnits;
  liabilitiesPaise: MinorUnits;
  holdings: { id: string; name: string; type: string; valuePaise: MinorUnits; investedPaise: MinorUnits; valuationDate: string | null }[];
  manualAssets: ManualAsset[];
  liabilities: { id: string; name: string; type: string; outstandingPaise: MinorUnits }[];
  issues: string[];
};

const zero = () => assertMinorUnits(0);

/** Read-only Wealth projection. Lending Pool and planned commitments are deliberately excluded. */
export function selectWealthModel(workspace: WorkspaceSnapshot, asOfDate: string): WealthModel {
  const dashboard = selectDashboardModel(workspace, "Overall", asOfDate as never);
  const issues: string[] = [];
  if (dashboard.projectionIssueCount > 0) issues.push(`${dashboard.projectionIssueCount} account or ledger projection issue(s) need review.`);

  const holdings = workspace.investmentHoldings.filter(item => !item.archived).map(item => {
    const position = calculateHoldingPosition(item, workspace.investmentValuations, workspace.investmentContributions, workspace.investmentBasisAdjustments);
    return { id: item.id, name: item.name, type: item.type, valuePaise: position.currentValuePaise, investedPaise: position.investedPaise, valuationDate: position.valuationDate };
  });
  const manualAssets = workspace.manualAssets.filter(item => item.valuePaise >= 0);
  const lendingReceivablesRupees = workspace.lendingLoans.reduce((sum, loan) => {
    const asOfLoan = { ...loan, repayments: Array.isArray(loan.repayments) ? loan.repayments.filter(row => typeof row.date !== "string" || row.date <= asOfDate) : [] };
    return sum + getLendingInterestPosition(asOfLoan as unknown as LendingLoanRecord, asOfDate).principalOutstanding;
  }, 0);
  const lendingReceivablesPaise = rupeesToMinorUnits(lendingReceivablesRupees);
  const liabilities = workspace.liabilities.map(item => ({ id: item.id, name: item.name, type: item.type, outstandingPaise: item.outstandingPaise }));
  const accountRows = dashboard.accounts.map(account => ({ id: account.id, type: account.type as "Savings" | "Current" | "Cash" | "Investment", balancePaise: account.balanceMinor }));
  const calculatedTotals = calculateWealthTotals(
    accountRows,
    holdings.map(item => item.valuePaise),
    lendingReceivablesPaise,
    manualAssets.map(item => item.valuePaise),
    liabilities.map(item => item.outstandingPaise),
  );
  // Account/ledger projection problems affect completeness. Never present a clean
  // headline over an unhealthy canonical source.
  const totals = {
    ...calculatedTotals,
    partial: calculatedTotals.partial || dashboard.projectionIssueCount > 0,
  };
  const bankCashPaise = totals.bankAndCashPaise;
  const holdingsPaise = totals.holdingsPaise;
  const manualAssetsPaise = manualAssets.reduce((sum, item) => assertMinorUnits(sum + item.valuePaise), zero());
  const liabilitiesPaise = totals.liabilitiesPaise;
  return {
    asOfDate, totals, bankCashPaise, holdingsPaise, manualAssetsPaise,
    lendingReceivablesPaise, liabilitiesPaise, holdings, manualAssets, liabilities,
    issues,
  };
}


export type UpcomingCommitment = {
  id: string;
  name: string;
  dueDate: string;
  amount: number;
  remainingAmount: number;
  category: string;
  source: "one-time" | "recurring";
};

/** Next-calendar-month cash-flow plan. These items are deliberately not net-worth liabilities. */
export function selectUpcomingCommitments(workspace: WorkspaceSnapshot, asOfDate: string): UpcomingCommitment[] {
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(asOfDate)) return [];
  const [year, month] = asOfDate.split("-").map(Number);
  const firstOfNextMonth = new Date(Date.UTC(year, month, 1));
  const start = firstOfNextMonth.toISOString().slice(0, 10);
  const end = new Date(Date.UTC(firstOfNextMonth.getUTCFullYear(), firstOfNextMonth.getUTCMonth() + 1, 0)).toISOString().slice(0, 10);
  const items: UpcomingCommitment[] = [];

  for (const record of workspace.paymentCommitments) {
    const dueDate = String(record.dueDate ?? "");
    const amount = Number(record.amount ?? 0);
    const paid = Number(record.paidAmount ?? 0);
    if (dueDate >= start && dueDate <= end && amount > 0 && paid < amount && record.status !== "paid") {
      items.push({
        id: String(record.id), name: String(record.name ?? "One-time payment"), dueDate,
        amount, remainingAmount: Math.max(0, amount - paid),
        category: String(record.category ?? "One-time payment"), source: "one-time",
      });
    }
  }

  const existing = new Map(workspace.recurringOccurrences.map(item => [String(item.id), item]));
  for (const template of workspace.recurringTemplates) {
    if (template.kind !== "Expense" || template.active === false) continue;
    try {
      const generated = generateRecurringOccurrences({
        id: String(template.id), amount: Number(template.amount), nextDueDate: String(template.nextDueDate ?? template.nextDue ?? ""),
        startDate: String(template.startDate ?? template.nextDueDate ?? template.nextDue ?? ""),
        frequency: String(template.frequency ?? "monthly") as "weekly" | "monthly" | "quarterly" | "yearly",
        active: template.active !== false, endMode: template.endMode as "forever" | "duration" | "date" | undefined,
        durationMonths: Number(template.durationMonths ?? 0) || undefined,
        durationQuarters: Number(template.durationQuarters ?? 0) || undefined,
        durationWeeks: Number(template.durationWeeks ?? 0) || undefined,
        durationYears: Number(template.durationYears ?? 0) || undefined,
        endDate: typeof template.endDate === "string" ? template.endDate : undefined,
      }, end);
      for (const occurrence of generated) {
        if (occurrence.dueDate < start || occurrence.dueDate > end) continue;
        const saved = existing.get(occurrence.id);
        if (saved?.status === "paid" || saved?.status === "missed") continue;
        const paid = Number(saved?.paidAmount ?? 0);
        const remainingAmount = Math.max(0, occurrence.amount - paid);
        if (remainingAmount <= 0) continue;
        items.push({
          id: occurrence.id, name: String(template.name ?? template.title ?? "Recurring expense"),
          dueDate: occurrence.dueDate, amount: occurrence.amount, remainingAmount,
          category: String(template.category ?? "Recurring expense"), source: "recurring",
        });
      }
    } catch {
      // A malformed legacy reminder is not allowed to break the Wealth screen.
    }
  }
  return items.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.name.localeCompare(b.name));
}
