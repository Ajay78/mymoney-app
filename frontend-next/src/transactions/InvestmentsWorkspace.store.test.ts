import { afterEach, describe, expect, it } from "vitest";
import { rupeesToMinorUnits } from "../domain/money";
import { getWorkspaceSnapshot, linkInvestmentContribution, recordInvestmentContribution, resetTransactionWorkspaceStore, setSharedInvestmentRecords, setSharedTransactions } from "./store";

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

  it("records a new contribution as one account transaction and one holding link", () => {
    resetTransactionWorkspaceStore();
    const holding = {
      id: "holding-new-contribution", name: "Index Fund", type: "Mutual Fund" as const,
      openingInvestedPaise: rupeesToMinorUnits(1000), openingValuePaise: rupeesToMinorUnits(1000),
      openingValuationDate: null,
    };
    setSharedInvestmentRecords({ investmentHoldings: [holding] });
    const before = getWorkspaceSnapshot();
    const transaction = recordInvestmentContribution(holding.id, {
      amount: 250, date: "2026-12-30", accountId: "acc-bank-1",
    }, "contribution-new");
    const after = getWorkspaceSnapshot();
    expect(after.transactions).toHaveLength(before.transactions.length + 1);
    expect(after.transactions.filter(item => item.id === transaction.id)).toMatchObject([{
      kind: "Investment", amount: 250, accountId: "acc-bank-1", title: "Contribution · Index Fund",
    }]);
    expect(after.investmentContributions).toHaveLength(1);
    expect(after.investmentContributions[0]).toMatchObject({
      id: "contribution-new", holdingId: holding.id, transactionId: transaction.id,
      amountPaise: rupeesToMinorUnits(250),
    });
  });

  it("rejects a contribution that exceeds available account balance without changing either collection", () => {
    resetTransactionWorkspaceStore();
    const holding = {
      id: "holding-insufficient", name: "Index Fund", type: "Mutual Fund" as const,
      openingInvestedPaise: rupeesToMinorUnits(1000), openingValuePaise: rupeesToMinorUnits(1000),
      openingValuationDate: null,
    };
    setSharedInvestmentRecords({ investmentHoldings: [holding] });
    const before = getWorkspaceSnapshot();
    expect(() => recordInvestmentContribution(holding.id, {
      amount: 99999999, date: "2026-12-30", accountId: "acc-bank-1",
    }, "contribution-insufficient")).toThrow(/Insufficient balance/);
    const after = getWorkspaceSnapshot();
    expect(after.transactions).toHaveLength(before.transactions.length);
    expect(after.investmentContributions).toHaveLength(0);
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
