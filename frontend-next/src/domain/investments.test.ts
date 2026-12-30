import { describe, expect, it } from "vitest";
import { assertMinorUnits } from "./money";
import { calculateHoldingPosition, calculateReturnPercentage, calculateWealthTotals, createBasisAdjustment, upsertManualValuation, type InvestmentHolding } from "./investments";

const holding: InvestmentHolding = {
  id:"mf-1", name:"Index Fund", type:"Mutual Fund",
  openingInvestedPaise:assertMinorUnits(1000000), openingValuePaise:assertMinorUnits(1100000),
  openingValuationDate:null,
};
describe("FM-01H investment position rules", () => {
  it("calculates gain/loss percentage against invested basis and handles zero basis", () => {
    expect(calculateReturnPercentage(assertMinorUnits(10000), assertMinorUnits(12500))).toBe(25);
    expect(calculateReturnPercentage(assertMinorUnits(10000), assertMinorUnits(8000))).toBe(-20);
    expect(calculateReturnPercentage(assertMinorUnits(0), assertMinorUnits(8000))).toBeNull();
  });
  it("preserves an undated opening value and adds explicitly linked contributions", () => {
    const position = calculateHoldingPosition(holding, [], [
      { id:"c1", holdingId:"mf-1", transactionId:"tx1", date:"2026-01-10", createdAt:"2026-01-10T10:00:00Z", amountPaise:assertMinorUnits(50000) },
    ], []);
    expect(position.currentValuePaise).toBe(1150000);
    expect(position.investedPaise).toBe(1050000);
    expect(position.valuationIsUndated).toBe(true);
  });
  it("adds only contributions after the latest valuation, including later same-day events", () => {
    const valuations = upsertManualValuation([], { id:"v1", holdingId:"mf-1", effectiveDate:"2026-02-01", createdAt:"2026-02-01T09:00:00Z", valuePaise:assertMinorUnits(1200000) });
    const position = calculateHoldingPosition(holding, valuations, [
      { id:"before", holdingId:"mf-1", transactionId:"tx1", date:"2026-02-01", createdAt:"2026-02-01T08:00:00Z", amountPaise:assertMinorUnits(10000) },
      { id:"after", holdingId:"mf-1", transactionId:"tx2", date:"2026-02-01", createdAt:"2026-02-01T10:00:00Z", amountPaise:assertMinorUnits(20000) },
    ], []);
    expect(position.currentValuePaise).toBe(1220000);
    expect(position.investedPaise).toBe(1030000);
  });
  it("rejects impossible calendar dates", () => {
    expect(() => upsertManualValuation([], { id:"bad", holdingId:"mf-1", effectiveDate:"2026-02-30", createdAt:"2026-03-01T09:00:00Z", valuePaise:assertMinorUnits(100) })).toThrow(/valid valuation date/);
  });
  it("requires an auditable timestamp to order same-day contributions against an opening valuation", () => {
    const datedOpening = { ...holding, openingValuationDate:"2026-02-01", openingValuationCreatedAt:null };
    expect(() => calculateHoldingPosition(datedOpening, [], [
      { id:"c-same-day", holdingId:"mf-1", transactionId:"tx1", date:"2026-02-01", createdAt:"2026-02-01T10:00:00Z", amountPaise:assertMinorUnits(100) },
    ], [])).toThrow(/timestamp is unknown/);
  });
  it("rejects zero or negative linked contributions", () => {
    expect(() => calculateHoldingPosition(holding, [], [
      { id:"c-negative", holdingId:"mf-1", transactionId:"tx1", date:"2026-01-10", createdAt:"2026-01-10T10:00:00Z", amountPaise:assertMinorUnits(-100) },
    ], [])).toThrow(/greater than zero/);
  });
  it("replaces a same-day valuation rather than retaining ambiguous duplicates", () => {
    const first = { id:"v1", holdingId:"mf-1", effectiveDate:"2026-02-01", createdAt:"2026-02-01T09:00:00Z", valuePaise:assertMinorUnits(1200000) };
    const second = { ...first, id:"v2", createdAt:"2026-02-01T11:00:00Z", valuePaise:assertMinorUnits(1250000) };
    expect(upsertManualValuation([first],second)).toEqual([second]);
  });
  it("keeps manual and automatic observations distinct on the same NAV date", () => {
    const manual = { id:"manual", holdingId:"mf-1", effectiveDate:"2026-02-01", createdAt:"2026-02-01T08:00:00Z", valuePaise:assertMinorUnits(1200000) };
    const automatic = { id:"auto", holdingId:"mf-1", effectiveDate:"2026-02-01", createdAt:"2026-02-01T09:00:00Z", valuePaise:assertMinorUnits(1250000), source:"mfapi" as const };
    const values = upsertManualValuation([manual], automatic);
    expect(values).toHaveLength(2);
    expect(calculateHoldingPosition(holding, values, [], []).currentValuePaise).toBe(1250000);
    const revised = { ...automatic, id:"auto-2", createdAt:"2026-02-01T10:00:00Z", valuePaise:assertMinorUnits(1270000) };
    expect(upsertManualValuation(values, revised)).toHaveLength(2);
    expect(calculateHoldingPosition(holding, upsertManualValuation(values, revised), [], []).currentValuePaise).toBe(1270000);
  });
  it("creates a non-cash invested-basis correction", () => {
    const adjustment = createBasisAdjustment("mf-1",assertMinorUnits(1000000),assertMinorUnits(950000),"Corrected statement basis","a1","2026-03-01","2026-03-01T10:00:00Z");
    expect(adjustment.deltaPaise).toBe(-50000);
    expect(adjustment.reason).toBe("Corrected statement basis");
  });
});
describe("FM-01H Wealth anti-double-counting", () => {
  it("uses holdings as the investment source and ignores Investment account balances", () => {
    const result = calculateWealthTotals([
      {id:"bank",type:"Savings",balancePaise:assertMinorUnits(500000)},
      {id:"investment-account",type:"Investment",balancePaise:assertMinorUnits(200000)},
      {id:"second-investment-account",type:"Investment",balancePaise:assertMinorUnits(900000)},
    ],[assertMinorUnits(1200000)],assertMinorUnits(100000),[assertMinorUnits(300000)],[assertMinorUnits(400000)]);
    expect(result.assetsPaise).toBe(2100000);
    expect(result.netWorthPaise).toBe(1700000);
    expect(result.partial).toBe(false);
  });
});
