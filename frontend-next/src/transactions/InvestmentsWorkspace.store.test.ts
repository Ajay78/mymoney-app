import { afterEach, describe, expect, it } from "vitest";
import { rupeesToMinorUnits } from "../domain/money";
import { getWorkspaceSnapshot, linkInvestmentContribution, resetTransactionWorkspaceStore, setSharedInvestmentRecords, setSharedTransactions } from "./store";

describe("FM-01H investment workspace persistence and explicit links", () => {
  afterEach(() => resetTransactionWorkspaceStore());

  it("persists holding and valuation records with auditable history", () => {
    resetTransactionWorkspaceStore();
    const holding = {
      id: "holding-persist", name: "Test Fund", type: "Mutual Fund" as const,
      openingInvestedPaise: rupeesToMinorUnits(1000), openingValuePaise: rupeesToMinorUnits(1100),
      openingValuationDate: null,
    };
    setSharedInvestmentRecords({ investmentHoldings: [holding] }, "create test holding");
    setSharedInvestmentRecords({ investmentValuations: [{
      id: "valuation-persist", holdingId: holding.id, effectiveDate: "2026-12-20",
      createdAt: "2026-12-20T10:00:00.000Z", valuePaise: rupeesToMinorUnits(1200),
    }] }, "record test valuation");
    const saved = JSON.parse(localStorage.getItem("mymoney-next:fm01e:workspace:v1") ?? "null");
    expect(saved.data.investmentHoldings).toHaveLength(1);
    expect(saved.data.investmentValuations).toHaveLength(1);
    expect(getWorkspaceSnapshot().auditLog.map(item => item.entityType)).toEqual(["investment-holding", "investment-valuation"]);
  });

  it("links only an existing Investment transaction once without creating a second posting", () => {
    resetTransactionWorkspaceStore();
    const holding = {
      id: "holding-link", name: "Test Fund", type: "Mutual Fund" as const,
      openingInvestedPaise: rupeesToMinorUnits(1000), openingValuePaise: rupeesToMinorUnits(1000),
      openingValuationDate: null,
    };
    setSharedInvestmentRecords({ investmentHoldings: [holding] });
    const transaction = {
      id: "investment-link-tx", kind: "Investment" as const, amount: 250,
      date: "2026-12-01", title: "Existing SIP", category: "Mutual Funds / SIP", accountId: "acc-bank-1",
    };
    const before = getWorkspaceSnapshot().transactions.length;
    setSharedTransactions([...getWorkspaceSnapshot().transactions, transaction]);
    const afterAdding = getWorkspaceSnapshot().transactions.length;
    linkInvestmentContribution(holding.id, transaction.id, "contribution-link");
    expect(getWorkspaceSnapshot().transactions).toHaveLength(afterAdding);
    expect(getWorkspaceSnapshot().transactions.length).toBe(before + 1);
    expect(getWorkspaceSnapshot().investmentContributions[0]).toMatchObject({
      holdingId: holding.id, transactionId: transaction.id, amountPaise: rupeesToMinorUnits(250),
    });
    expect(() => linkInvestmentContribution(holding.id, transaction.id, "duplicate-link")).toThrow(/already linked/);
    expect(getWorkspaceSnapshot().auditLog.at(-1)?.entityType).toBe("investment-contribution");
  });
});
