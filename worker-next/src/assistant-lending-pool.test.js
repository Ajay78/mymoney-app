import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { lendingPoolDetail } from "./assistant-lending-pool.js";
import { answerFinancialQuestion } from "./assistant-financial-query.js";

const fixture = () => ({
  workspaceRevision: 1,
  settings: { lendingPoolOpeningBalance: { id: "opening", amount: 1000, date: "2026-10-01" } },
  collections: {
    accounts: [{ id: "bank", name: "Bank", type: "Savings", openingBalance: 5000 }],
    transactions: [],
    cashAdjustments: [],
    lendingLoans: [
      {
        id: "pool-loan", date: "2026-11-15", principal: 700, paymentMode: "Lending Pool", accountId: null,
        repayments: [{ id: "pool-repayment", date: "2026-12-01", principal: 100, interest: 20, paymentMode: "Lending Pool", accountId: null }]
      },
      { id: "bank-loan", date: "2026-11-20", principal: 900, paymentMode: "Account", accountId: "bank", repayments: [] }
    ],
    lendingPoolFunds: [
      { id: "opening-fund", amount: 1000, date: "2026-10-01", sourceMode: "Opening balance", accountId: null },
      { id: "bank-fund", amount: 500, date: "2026-11-01", sourceMode: "Account", accountId: "bank" },
      { id: "cash-fund", amount: 200, date: "2026-11-10", sourceMode: "Cash", accountId: null },
      { id: "dec-fund", amount: 80, date: "2026-12-10", sourceMode: "Account", accountId: "bank" }
    ],
    lendingPoolAdjustments: [
      { id: "increase", amount: 50, date: "2026-12-02", direction: "increase" },
      { id: "decrease", amount: 25, date: "2026-12-03", direction: "decrease" }
    ],
    lendingPoolReconciliations: [{ id: "snapshot", date: "2026-12-03", countedBalance: 1140, calculatedBalance: 1145, difference: -5, createdAt: "2026-12-03T18:00:00.000Z" }]
  },
  diagnostics: { structuralIssueCount: 0, financialIssueCount: 0 }
});
const AS_OF = new Date("2026-12-31T12:00:00.000Z");

describe("Lending Pool deterministic balance executor", () => {
  it("uses only Pool funding, Pool-funded loans, Pool repayments and Pool adjustments", () => {
    const data = fixture();
    const result = lendingPoolDetail("What is my Lending Pool balance?", data.collections, data.settings, "2026-12-31");
    assert.equal(result.intent, "lending_pool_balance");
    assert.match(result.reply, /Lending Pool cash as of 2026-12-31: ₹1,225\.00/);
    assert.match(result.reply, /funding added ₹780\.00/);
    assert.match(result.reply, /Pool-funded loan disbursements ₹700\.00/);
    assert.match(result.reply, /Pool repayments received ₹120\.00/);
    assert.match(result.reply, /adjustments increased ₹50\.00 and decreased ₹25\.00/);
    assert.doesNotMatch(result.reply, /₹900\.00/);
  });

  it("uses the opening-balance funding row when no separate opening setting exists", () => {
    const data = fixture();
    delete data.settings.lendingPoolOpeningBalance;
    const result = lendingPoolDetail("What is my Lending Pool balance?", data.collections, data.settings, "2026-12-31");
    assert.match(result.reply, /Lending Pool cash as of 2026-12-31: ₹1,225\.00/);
    assert.match(result.reply, /Opening balance ₹1,000\.00; funding added ₹780\.00/);
  });

  it("marks malformed Pool events as partial instead of silently treating them as zero", () => {
    const data = fixture();
    data.collections.lendingPoolAdjustments.push({ id: "bad", amount: "bad", date: "2026-12-10", direction: "increase" });
    const result = lendingPoolDetail("What is my Lending Pool balance?", data.collections, data.settings, "2026-12-31");
    assert.ok(result.warnings.length);
    assert.match(result.reply, /may be partial/i);
  });

  it("reports the latest recorded reconciliation snapshot and checks current source reconstruction", () => {
    const data = fixture();
    const result = lendingPoolDetail("Does the Lending Pool reconcile with its recorded funding and adjustments?", data.collections, data.settings, "2026-12-31");
    assert.equal(result.intent, "lending_pool_reconciliation");
    assert.match(result.reply, /Latest recorded Lending Pool reconciliation on 2026-12-03: Shortfall counted/);
    assert.match(result.reply, /recorded variance −₹5\\.00/);
    assert.match(result.reply, /Current stored Pool records still reconstruct the snapshot's calculated amount/);
    assert.match(result.reply, /cannot create or modify reconciliations/);
  });

  it("does not invent a reconciliation when no snapshot exists", () => {
    const data = fixture();
    data.collections.lendingPoolReconciliations = [];
    const result = lendingPoolDetail("Reconcile the Lending Pool balance.", data.collections, data.settings, "2026-12-31");
    assert.match(result.reply, /No recorded Lending Pool reconciliation snapshot was found/);
    assert.match(result.reply, /cannot create or change one/);
  });

  it("marks malformed reconciliation snapshots as incomplete", () => {
    const data = fixture();
    data.collections.lendingPoolReconciliations.push({ id: "bad", date: "2026-12-04", countedBalance: 10, calculatedBalance: 5, difference: 99 });
    const result = lendingPoolDetail("Show any unreconciled Lending Pool difference.", data.collections, data.settings, "2026-12-31");
    assert.ok(result.warnings.length);
    assert.match(result.reply, /Shortfall counted/);
    assert.match(result.reply, /invalid and may be excluded/);
  });


  it("reports funding by source and by each linked bank account without counting opening balance", () => {
    const data = fixture();
    const result = lendingPoolDetail("How much has been added to the pool from my bank accounts?", data.collections, data.settings, "2026-12-31");
    assert.match(result.reply, /Recorded Lending Pool funding: ₹780\.00/);
    assert.match(result.reply, /Account funding ₹580\.00/);
    assert.match(result.reply, /Cash Wallet funding ₹200\.00/);
    assert.match(result.reply, /Bank-account sources: Bank ₹580\.00/);
    assert.doesNotMatch(result.reply, /₹1,000\.00/);
  });

  it("lists funding entries for a named month and keeps source attribution", () => {
    const data = fixture();
    const result = lendingPoolDetail("List all pool funding entries for December.", data.collections, data.settings, "2026-12-31");
    assert.match(result.reply, /2026-12-10: Funding ₹80\.00 \(Account: Bank\)/);
    assert.doesNotMatch(result.reply, /2026-11-01/);
  });

  it("lists current-month adjustments in date order with increase/decrease direction", () => {
    const data = fixture();
    const result = lendingPoolDetail("List Lending Pool adjustments this month.", data.collections, data.settings, "2026-12-31");
    assert.match(result.reply, /2026-12-03: Adjustment ₹25\.00/);
    assert.match(result.reply, /2026-12-02: Adjustment ₹50\.00/);
    assert.doesNotMatch(result.reply, /2026-11/);
  });

  it("separates pool withdrawals and reports monthly net movement", () => {
    const data = fixture();
    const withdrawals = lendingPoolDetail("How much have I withdrawn from the Lending Pool?", data.collections, data.settings, "2026-12-31");
    assert.match(withdrawals.reply, /₹725\.00/);
    assert.match(withdrawals.reply, /Pool-funded borrower disbursements ₹700\.00/);
    const movement = lendingPoolDetail("What is the net movement in the Lending Pool this month?", data.collections, data.settings, "2026-12-31");
    assert.match(movement.reply, /₹225\.00/);
    assert.match(movement.reply, /Additions ₹250\.00; reductions ₹25\.00/);
  });

  it("shows opening and current balances without double-counting opening funding", () => {
    const data = fixture();
    const result = lendingPoolDetail("Show the Lending Pool opening balance and current balance separately.", data.collections, data.settings, "2026-12-31");
    assert.match(result.reply, /opening balance: ₹1,000\.00/);
    assert.match(result.reply, /Current recorded cash balance: ₹1,225\.00/);
  });

  it("routes a funding-source query through the read-only Worker path", async () => {
    const data = fixture();
    const response = await answerFinancialQuestion({
      db: {},
      principal: { id: "synthetic-owner" },
      message: "How much has been added to the Lending Pool from Cash Wallet?",
      now: AS_OF,
      readWorkspace: async () => data
    });
    assert.equal(response.financialIntent, "lending_pool_funding_sources");
    assert.match(response.reply, /Cash Wallet funding ₹200\.00/);
    assert.equal(response.model, "deterministic-workspace-calculation");
  });

  it("routes natural-language Lending Pool questions through the real read-only Worker path", async () => {
    const data = fixture();
    const response = await answerFinancialQuestion({
      db: {},
      principal: { id: "synthetic-owner" },
      message: "What is my Lending Pool balance?",
      now: AS_OF,
      readWorkspace: async () => data
    });
    assert.equal(response.financialIntent, "lending_pool_balance");
    assert.match(response.reply, /₹1,225\.00/);
    assert.equal(response.model, "deterministic-workspace-calculation");
  });
});
