import { calculateHoldingPosition, calculateWealthTotals } from "./investments";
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
  brokerCashPaise: MinorUnits;
  holdingsPaise: MinorUnits;
  manualAssetsPaise: MinorUnits;
  lendingReceivablesPaise: MinorUnits;
  liabilitiesPaise: MinorUnits;
  holdings: { id: string; name: string; type: string; valuePaise: MinorUnits; investedPaise: MinorUnits; valuationDate: string | null }[];
  manualAssets: ManualAsset[];
  liabilities: { id: string; name: string; type: string; outstandingPaise: MinorUnits }[];
  brokerAccounts: { id: string; name: string; balancePaise: MinorUnits; classified: boolean }[];
  issues: string[];
};

const zero = () => assertMinorUnits(0);

/** Read-only Wealth projection. Lending Pool and planned commitments are deliberately excluded. */
export function selectWealthModel(workspace: WorkspaceSnapshot, asOfDate: string): WealthModel {
  const dashboard = selectDashboardModel(workspace, "Overall", asOfDate as never);
  const issues: string[] = [];
  if (dashboard.projectionIssueCount > 0) issues.push(`${dashboard.projectionIssueCount} account or ledger projection issue(s) need review.`);

  const brokerAccounts = workspace.accounts.filter(account => account.type === "Investment").map(account => {
    const balance = dashboard.accounts.find(item => item.id === account.id)?.balanceMinor ?? zero();
    return { id: account.id, name: account.name, balancePaise: balance, classified: workspace.brokerCashAccountIds.includes(account.id) };
  });
  const unclearIds = brokerAccounts.filter(account => !account.classified && account.balancePaise !== 0).map(account => account.id);
  if (unclearIds.length) issues.push("Investment account balances are excluded until each is confirmed as broker cash. Securities are counted only through holdings.");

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
    unclearIds,
  );
  // Account/ledger projection problems affect completeness even when every broker
  // account is classified. Never present a clean headline over an unhealthy source.
  const totals = {
    ...calculatedTotals,
    partial: calculatedTotals.partial || dashboard.projectionIssueCount > 0,
  };
  const bankCashPaise = totals.bankAndCashPaise;
  const brokerCashPaise = totals.brokerCashPaise;
  const holdingsPaise = totals.holdingsPaise;
  const manualAssetsPaise = manualAssets.reduce((sum, item) => assertMinorUnits(sum + item.valuePaise), zero());
  const liabilitiesPaise = totals.liabilitiesPaise;
  return {
    asOfDate, totals, bankCashPaise, brokerCashPaise, holdingsPaise, manualAssetsPaise,
    lendingReceivablesPaise, liabilitiesPaise, holdings, manualAssets, liabilities, brokerAccounts,
    issues,
  };
}
