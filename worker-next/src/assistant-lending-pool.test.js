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
      { id: "cash-fund", amount: 200, date: "2026-11-10", sourceMode: "Cash", accountId: null }
    ],
    lendingPoolAdjustments: [
      { id: "increase", amount: 50, date: "2026-12-02", direction: "increase" },
      { id: "decrease", amount: 25, date: "2026-12-03", direction: "decrease" }
    ],
    lendingPoolReconciliations: []
  },
  diagnostics: { structuralIssueCount: 0, financialIssueCount: 0 }
});
const AS_OF = new Date("2026-12-31T12:00:00.000Z");

describe("Lending Pool deterministic balance executor", () => {
  it("uses only Pool funding, Pool-funded loans, Pool repayments and Pool adjustments", () => {
    const data = fixture();
    const result = lendingPoolDetail("What is my Lending Pool balance?", data.collections, data.settings, "2026-12-31");
    assert.equal(result.intent, "lending_pool_balance");
    assert.match(result.reply, /Lending Pool cash as of 2026-12-31: ₹1,145\.00/);
    assert.match(result.reply, /funding added ₹700\.00/);
    assert.match(result.reply, /Pool-funded loan disbursements ₹700\.00/);
    assert.match(result.reply, /Pool repayments received ₹120\.00/);
    assert.match(result.reply, /adjustments increased ₹50\.00 and decreased ₹25\.00/);
    assert.doesNotMatch(result.reply, /₹900\.00/);
  });

  it("uses the opening-balance funding row when no separate opening setting exists", () => {
    const data = fixture();
    delete data.settings.lendingPoolOpeningBalance;
    const result = lendingPoolDetail("What is my Lending Pool balance?", data.collections, data.settings, "2026-12-31");
    assert.match(result.reply, /Lending Pool cash as of 2026-12-31: ₹1,145\.00/);
  });

  it("marks malformed Pool events as partial instead of silently treating them as zero", () => {
    const data = fixture();
    data.collections.lendingPoolAdjustments.push({ id: "bad", amount: "bad", date: "2026-12-10", direction: "increase" });
    const result = lendingPoolDetail("What is my Lending Pool balance?", data.collections, data.settings, "2026-12-31");
    assert.ok(result.warnings.length);
    assert.match(result.reply, /may be partial/i);
  });

  it("does not claim reconciliation status without a recorded reconciliation result", () => {
    const data = fixture();
    const result = lendingPoolDetail("Reconcile the Lending Pool balance.", data.collections, data.settings, "2026-12-31");
    assert.match(result.reply, /can't confirm reconciliation status or variance/i);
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
    assert.match(response.reply, /₹1,145\.00/);
    assert.equal(response.model, "deterministic-workspace-calculation");
  });
});
