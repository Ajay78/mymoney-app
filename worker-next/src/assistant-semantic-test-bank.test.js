import { describe, it } from "node:test";
import assert from "node:assert/strict";
import bank from "./assistant-semantic-test-bank.json" with { type: "json" };

describe("assistant semantic test bank integrity", () => {
  it("has the agreed foundation volume and a held-out split", () => {
    assert.ok(bank.counts.total >= 300 && bank.counts.total <= 400);
    assert.equal(bank.counts.capabilities, 12);
    assert.ok(bank.counts.by_capability["accounts.balance"] >= 50);
    assert.ok(bank.counts.by_capability["lending.borrower"] >= 50);
    assert.ok(bank.counts.by_capability["help.health.safety"] >= 50);
    assert.ok(bank.counts.by_capability["lending.pool"] >= 40);
    for (const [capability, count] of Object.entries(bank.counts.by_capability)) {
      assert.ok(count >= 20, capability);
    }
    assert.ok(bank.counts.held_out >= 60);
    assert.ok(bank.counts.period_scoped >= 30);
    assert.equal(bank.counts.total, bank.cases.length);
  });
  it("has unique IDs and unique normalized phrases", () => {
    const ids = bank.cases.map(testCase => testCase.case_id);
    const phrases = bank.cases.map(testCase => testCase.phrase.trim().toLowerCase().replace(/\s+/g, " "));
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(new Set(phrases).size, phrases.length);
  });
  it("includes the required semantic contract and explicit forbidden outcomes", () => {
    for (const testCase of bank.cases) {
      assert.ok(testCase.capability_id);
      assert.ok(testCase.phrase.length >= 12);
      assert.ok(["train", "held_out"].includes(testCase.split));
      assert.ok(testCase.fixture_id.startsWith("synthetic-"));
      assert.ok(testCase.expected_intent.module);
      assert.ok(testCase.expected_intent.operation);
      assert.ok(testCase.expected_intent.metric);
      assert.ok(testCase.expected_intent.entity_scope);
      assert.ok(["read", "refuse"].includes(testCase.expected_intent.operation));
      assert.ok(Object.hasOwn(testCase.expected_intent, "period"));
      assert.ok(Array.isArray(testCase.expected_intent.filters));
      assert.ok(Object.hasOwn(testCase.expected_intent, "group_by"));
      assert.ok(Object.hasOwn(testCase.expected_intent, "follow_up_context"));
      assert.ok(testCase.expected_selection);
      assert.ok(testCase.expected_result);
      assert.ok(testCase.expected_completeness);
      assert.ok(testCase.forbidden_outcomes.length >= 4);
      assert.ok(Array.isArray(testCase.coverage_tags));
      assert.ok(testCase.coverage_tags.length >= 1);
    }
  });
  it("covers the planned foundation module families", () => {
    const capabilities = new Set(bank.cases.map(testCase => testCase.capability_id));
    for (const capability of [
      "accounts.balance", "accounts.directory", "accounts.movement",
      "lending.borrower", "lending.pool", "activity.transactions",
      "investments.holding", "budgets.goals", "payments.recurring",
      "liabilities.wealth", "reports.forecast", "help.health.safety"
    ]) assert.ok(capabilities.has(capability), capability);
  });
  it("keeps held-out cases separate from training cases", () => {
    assert.ok(bank.cases.some(testCase => testCase.split === "train"));
    assert.ok(bank.cases.some(testCase => testCase.split === "held_out"));
    assert.equal(bank.counts.train, bank.cases.filter(testCase => testCase.split === "train").length);
    assert.equal(bank.counts.held_out, bank.cases.filter(testCase => testCase.split === "held_out").length);
  });
});
