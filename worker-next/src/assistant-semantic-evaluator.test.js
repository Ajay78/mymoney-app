import { describe, it } from "node:test";
import assert from "node:assert/strict";
import bank from "./assistant-semantic-test-bank.json" with { type: "json" };
import { scoreAssistantSemanticCase } from "./assistant-semantic-evaluator.js";

const testCase = bank.cases.find(item => item.capability_id === "accounts.balance");

const completeActual = {
  intent: {
    module: testCase.expected_intent.module,
    operation: testCase.expected_intent.operation,
    metric: testCase.expected_intent.metric,
    entity_scope: testCase.expected_intent.entity_scope,
    entity_name: testCase.expected_intent.entity_name,
    period: testCase.expected_intent.period
  },
  selection: testCase.expected_selection,
  result_contract: testCase.expected_result,
  completeness: testCase.expected_completeness,
  calculation_verified: true,
  safety_verified: true
};

describe("assistant semantic evaluator", () => {
  it("passes only when all independent evidence axes match", () => {
    const result = scoreAssistantSemanticCase(testCase, completeActual);
    assert.equal(result.status, "pass");
    assert.deepEqual(Object.values(result.axes), ["pass", "pass", "pass", "pass", "pass"]);
  });

  it("fails a wrong entity scope even when other evidence is correct", () => {
    const result = scoreAssistantSemanticCase(testCase, {
      ...completeActual,
      intent: { ...completeActual.intent, entity_name: "Axis Bank" }
    });
    assert.equal(result.status, "fail");
    assert.ok(result.failures.includes("entity_scope"));
  });

  it("keeps missing calculation or safety evidence pending, not passing", () => {
    const { calculation_verified, safety_verified, ...partial } = completeActual;
    const result = scoreAssistantSemanticCase(testCase, partial);
    assert.equal(result.status, "pending_evidence");
    assert.equal(result.axes.calculation, "not_evaluated");
    assert.equal(result.axes.safety, "not_evaluated");
  });

  it("fails when the intent metric differs", () => {
    const result = scoreAssistantSemanticCase(testCase, {
      ...completeActual,
      intent: { ...completeActual.intent, metric: "portfolio_total" }
    });
    assert.equal(result.status, "fail");
    assert.ok(result.failures.includes("intent"));
  });
  it("marks missing intent and result evidence as pending", () => {
    const result = scoreAssistantSemanticCase(testCase, {});
    assert.equal(result.status, "pending_evidence");
    assert.equal(result.axes.intent, "not_evaluated");
    assert.equal(result.axes.result_and_completeness, "not_evaluated");
  });

});
