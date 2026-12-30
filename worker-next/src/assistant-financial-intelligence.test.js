import test from "node:test";
import assert from "node:assert/strict";
import {
  FINANCIAL_INTELLIGENCE_INTENTS,
  formatFinancialAggregateForModel,
  isFinancialIntelligenceEnabled,
  sanitizeFinancialAggregate,
} from "./assistant-financial-intelligence.js";

const fixture = () => ({
  intent: "monthly_spending",
  label: "Recorded expenses",
  amountMinor: 125050,
  currency: "INR",
  period: "2026-12",
  asOfDate: "2026-12-30",
  complete: true,
  limitations: [],
  calculationVersion: "v1",
});

test("financial intelligence requires an explicit environment flag", () => {
  assert.equal(isFinancialIntelligenceEnabled({}), false);
  assert.equal(isFinancialIntelligenceEnabled({ ENVIRONMENT: "production", ASSISTANT_FINANCIAL_INTELLIGENCE_ENABLED: "true" }), true);
  assert.equal(isFinancialIntelligenceEnabled({ ENVIRONMENT: "staging" }), false);
  assert.equal(isFinancialIntelligenceEnabled({ ENVIRONMENT: "staging", ASSISTANT_FINANCIAL_INTELLIGENCE_ENABLED: "true" }), true);
  assert.equal(isFinancialIntelligenceEnabled({ ENVIRONMENT: "production" }), false);
  assert.equal(isFinancialIntelligenceEnabled({ ENVIRONMENT: "development", ASSISTANT_FINANCIAL_INTELLIGENCE_ENABLED: "true" }), false);
});

test("intent registry is limited to approved read-only question families", () => {
  assert.deepEqual(Object.keys(FINANCIAL_INTELLIGENCE_INTENTS), [
    "monthly_spending", "income_summary", "account_balances", "budget_status",
    "goal_progress", "upcoming_commitments", "cash_flow_forecast", "lending_position", "liability_balances",
    "investment_position", "net_worth", "financial_overview"
  ]);
  for (const intent of Object.values(FINANCIAL_INTELLIGENCE_INTENTS)) {
    assert.equal(intent.calculationOwner.length > 0, true);
    assert.equal(intent.sourceCollections.length > 0, true);
  }
});

test("sanitizer returns only aggregate fields and freezes the result", () => {
  const safe = sanitizeFinancialAggregate(fixture());
  assert.deepEqual(Object.keys(safe).sort(), [
    "amountMinor", "asOfDate", "calculationVersion", "complete", "currency",
    "intent", "label", "limitations", "period"
  ]);
  assert.equal(Object.isFrozen(safe), true);
  assert.equal(Object.isFrozen(safe.limitations), true);
});

test("sanitizer rejects row-level or arbitrary data", () => {
  assert.throws(() => sanitizeFinancialAggregate({ ...fixture(), transactions: [{ id: "secret" }] }), /outside the approved aggregate schema/);
  assert.throws(() => sanitizeFinancialAggregate({ ...fixture(), accountName: "Salary" }), /outside the approved aggregate schema/);
});

test("sanitizer rejects unsafe, unbounded or incomplete aggregates", () => {
  assert.throws(() => sanitizeFinancialAggregate({ ...fixture(), amountMinor: 1.5 }), /safe integer/);
  assert.throws(() => sanitizeFinancialAggregate({ ...fixture(), currency: "USD" }), /Only INR/);
  assert.throws(() => sanitizeFinancialAggregate({ ...fixture(), period: "December" }), /period is invalid/);
  assert.throws(() => sanitizeFinancialAggregate({ ...fixture(), complete: undefined }), /completeness must be explicit/);
  assert.throws(() => sanitizeFinancialAggregate({ ...fixture(), intent: "write_transaction" }), /not supported/);
});

test("monthly spending requires a period and model formatter receives no record rows", () => {
  const { period, ...withoutPeriod } = fixture();
  assert.throws(() => sanitizeFinancialAggregate(withoutPeriod), /requires an explicit reporting period/);
  const prompt = formatFinancialAggregateForModel(fixture());
  assert.match(prompt, /INR 1250.50/);
  assert.match(prompt, /2026-12/);
  assert.doesNotMatch(prompt, /transactions|accountName|secret/i);
});
