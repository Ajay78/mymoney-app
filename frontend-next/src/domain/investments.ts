import { addMinorUnits, assertMinorUnits, type MinorUnits } from "./money";

export type HoldingType = "Mutual Fund" | "Stocks" | "EPF/PPF" | "Gold" | "Other";
export type InvestmentHoldingDetails = Record<string, string>;
export interface InvestmentHolding {
  id: string;
  name: string;
  type: HoldingType;
  /** Optional category-specific identifiers and position details; never used in valuation math. */
  details?: InvestmentHoldingDetails;
  openingInvestedPaise: MinorUnits;
  openingValuePaise: MinorUnits;
  /** Null means the legacy value is intentionally undated. */
  openingValuationDate: string | null;
  openingValuationCreatedAt?: string | null;
  archived?: boolean;
}
export interface ManualValuation {
  id: string;
  holdingId: string;
  effectiveDate: string;
  createdAt: string;
  valuePaise: MinorUnits;
  note?: string;
  /** Data provider for the observation; omitted legacy values are manual. */
  source?: "manual" | "mfapi" | "amfi" | "nse" | "nse-ltp" | "nse-close" | "gold-benchmark";
}
export interface HoldingContribution {
  id: string;
  holdingId: string;
  transactionId: string;
  date: string;
  createdAt: string;
  amountPaise: MinorUnits;
}
export interface InvestedBasisAdjustment {
  id: string;
  holdingId: string;
  date: string;
  createdAt: string;
  deltaPaise: MinorUnits;
  reason: string;
}
export interface HoldingPosition {
  investedPaise: MinorUnits;
  currentValuePaise: MinorUnits;
  valuationDate: string | null;
  valuationIsUndated: boolean;
}

/** Simple gain/loss percentage against the recorded invested basis; null when no basis exists. */
export function calculateReturnPercentage(investedPaise: MinorUnits, currentValuePaise: MinorUnits): number | null {
  const invested = safeAmount(investedPaise);
  const current = safeAmount(currentValuePaise);
  return invested > 0 ? ((current - invested) / invested) * 100 : null;
}
const validDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};
const safeAmount = (value: number) => assertMinorUnits(value);
function afterValuation(date: string, createdAt: string, valuationDate: string, valuationCreatedAt: string): boolean {
  if (date !== valuationDate) return date > valuationDate;
  const contributionTime = Date.parse(createdAt);
  const valuationTime = Date.parse(valuationCreatedAt);
  if (!Number.isFinite(contributionTime) || !Number.isFinite(valuationTime)) {
    throw new Error("A same-day contribution cannot be ordered because the opening valuation timestamp is unknown. Review the holding history before continuing.");
  }
  return contributionTime > valuationTime;
}
export function upsertManualValuation(
  valuations: readonly ManualValuation[],
  next: ManualValuation,
): ManualValuation[] {
  if (!next.id || !next.holdingId || !validDate(next.effectiveDate) || !Number.isFinite(Date.parse(next.createdAt))) {
    throw new Error("A holding, valid valuation date and creation timestamp are required.");
  }
  if (safeAmount(next.valuePaise) < 0) throw new Error("Valuation cannot be negative.");
  const source = next.source ?? "manual";
  const existing = valuations.filter(item => !(item.holdingId === next.holdingId && item.effectiveDate === next.effectiveDate && (item.source ?? "manual") === source));
  return [...existing, { ...next }].sort((a,b) => a.effectiveDate.localeCompare(b.effectiveDate) || a.createdAt.localeCompare(b.createdAt));
}
export function calculateHoldingPosition(
  holding: InvestmentHolding,
  valuations: readonly ManualValuation[],
  contributions: readonly HoldingContribution[],
  adjustments: readonly InvestedBasisAdjustment[],
): HoldingPosition {
  if (!holding.id || !holding.name.trim() || safeAmount(holding.openingInvestedPaise) < 0 || safeAmount(holding.openingValuePaise) < 0) {
    throw new Error("The holding has invalid identity or opening amounts.");
  }
  if (holding.openingValuationDate !== null && !validDate(holding.openingValuationDate)) throw new Error("The opening valuation date is invalid.");
  const ownValuations = valuations.filter(v => v.holdingId === holding.id)
    .sort((a,b) => a.effectiveDate.localeCompare(b.effectiveDate) || a.createdAt.localeCompare(b.createdAt));
  const latest = ownValuations.at(-1);
  const baselineDate = latest?.effectiveDate ?? holding.openingValuationDate;
  const baselineCreatedAt = latest?.createdAt ?? holding.openingValuationCreatedAt ?? "";
  let currentValue = safeAmount(latest?.valuePaise ?? holding.openingValuePaise);
  for (const contribution of contributions) {
    if (contribution.holdingId !== holding.id) continue;
    if (!contribution.id || !contribution.transactionId || !validDate(contribution.date) || !Number.isFinite(Date.parse(contribution.createdAt))) {
      throw new Error("A linked contribution has an invalid date or timestamp.");
    }
    const shouldAdd = baselineDate === null
      ? true
      : afterValuation(contribution.date, contribution.createdAt, baselineDate, baselineCreatedAt);
    if (safeAmount(contribution.amountPaise) <= 0) throw new Error("A linked contribution must be greater than zero.");
    if (shouldAdd) currentValue = addMinorUnits(currentValue, safeAmount(contribution.amountPaise));
  }
  let invested = safeAmount(holding.openingInvestedPaise);
  for (const contribution of contributions) {
    if (contribution.holdingId === holding.id) invested = addMinorUnits(invested, safeAmount(contribution.amountPaise));
  }
  for (const adjustment of adjustments) {
    if (adjustment.holdingId === holding.id) {
      if (!adjustment.id || !validDate(adjustment.date) || !Number.isFinite(Date.parse(adjustment.createdAt)) || !adjustment.reason.trim()) throw new Error("An invested-basis adjustment has invalid details.");
      invested = addMinorUnits(invested, safeAmount(adjustment.deltaPaise));
    }
  }
  if (invested < 0) throw new Error("Invested basis cannot be negative.");
  return {
    investedPaise: invested,
    currentValuePaise: currentValue,
    valuationDate: latest?.effectiveDate ?? holding.openingValuationDate,
    valuationIsUndated: !latest && holding.openingValuationDate === null,
  };
}
/** An independent basis correction. It must never be converted into an Activity transaction. */
export function createBasisAdjustment(
  holdingId: string,
  currentBasisPaise: MinorUnits,
  targetBasisPaise: MinorUnits,
  reason: string,
  id: string,
  date: string,
  createdAt: string,
): InvestedBasisAdjustment {
  if (!holdingId || !id || !reason.trim() || !validDate(date) || !Number.isFinite(Date.parse(createdAt))) {
    throw new Error("A holding, date, timestamp and correction reason are required.");
  }
  const delta = safeAmount(targetBasisPaise) - safeAmount(currentBasisPaise);
  const deltaPaise = assertMinorUnits(delta);
  if (targetBasisPaise < 0) throw new Error("Invested basis cannot be negative.");
  return { id, holdingId, date, createdAt, deltaPaise, reason: reason.trim() };
}
export interface WealthAccountBalance { id: string; type: "Savings" | "Current" | "Cash" | "Investment"; balancePaise: MinorUnits; }
export interface WealthTotals {
  bankAndCashPaise: MinorUnits;
  holdingsPaise: MinorUnits;
  assetsPaise: MinorUnits;
  liabilitiesPaise: MinorUnits;
  netWorthPaise: MinorUnits;
  partial: boolean;
}
/** Wealth follows the legacy source model: bank/Cash balances plus recorded holdings. Investment-type account balances are excluded to avoid counting a portfolio twice. */
export function calculateWealthTotals(
  accounts: readonly WealthAccountBalance[],
  holdingValuesPaise: readonly MinorUnits[],
  lendingReceivablesPaise: MinorUnits,
  manualAssetsPaise: readonly MinorUnits[],
  liabilitiesPaise: readonly MinorUnits[],
): WealthTotals {
  const bankAndCash = accounts.filter(a => a.type !== "Investment")
    .reduce((sum,a)=>addMinorUnits(sum,safeAmount(a.balancePaise)),assertMinorUnits(0));
  const holdings = holdingValuesPaise.reduce((sum,v)=>addMinorUnits(sum,safeAmount(v)),assertMinorUnits(0));
  const manual = manualAssetsPaise.reduce((sum,v)=>addMinorUnits(sum,safeAmount(v)),assertMinorUnits(0));
  const lending = safeAmount(lendingReceivablesPaise);
  const assets = [bankAndCash,holdings,manual,lending].reduce(addMinorUnits,assertMinorUnits(0));
  const liabilities = liabilitiesPaise.reduce((sum,v)=>addMinorUnits(sum,safeAmount(v)),assertMinorUnits(0));
  return { bankAndCashPaise:bankAndCash, holdingsPaise:holdings, assetsPaise:assets, liabilitiesPaise:liabilities, netWorthPaise:assertMinorUnits(assets-liabilities), partial:false };
}
