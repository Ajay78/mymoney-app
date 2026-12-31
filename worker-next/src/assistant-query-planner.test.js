import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { planFinancialQuestion } from "./assistant-query-planner.js";

const lendingIntent = {
  module: "lending",
  entity: { type: "borrower", name: "Golu Rude" },
  metric: "interest_received",
  period: "2026-12",
  operation: "read",
  query: "interest received from Golu Rude in December 2026"
};

describe("Gemma financial query planner", () => {
  it("returns a structured intent while preserving exact scope and period", async () => {
    const calls = [];
    const plan = await planFinancialQuestion({
      AI: { run: async (model, input) => {
        calls.push({ model, input });
        return { choices: [{ message: { content: JSON.stringify({ intent: lendingIntent, clarification: null }) } }] };
      } },
      model: "@cf/google/gemma-4-26b-a4b-it",
      message: "How much interest came in from Golu Rude during December 2026?"
    });
    assert.equal(plan.query, lendingIntent.query);
    assert.deepEqual(plan.intent, {
      module: "lending",
      entity: { type: "borrower", name: "Golu Rude" },
      metric: "interest_received",
      period: "2026-12",
      operation: "read"
    });
    assert.equal(plan.clarification, null);
    assert.equal(calls.length, 1);
    assert.match(calls[0].input.messages[0].content, /Allowed entity types/);
    assert.match(calls[0].input.messages[0].content, /Worker remains the authority/);
    assert.doesNotMatch(JSON.stringify(calls[0].input), /lendingLoans|repayments|balance records/);
  });

  it("passes only the preceding user question as follow-up context", async () => {
    let sent = "";
    await planFinancialQuestion({
      AI: { run: async (_model, input) => {
        sent = input.messages[1].content;
        return { choices: [{ message: { content: JSON.stringify({
          intent: { ...lendingIntent, query: "Golu Rude lending summary", metric: "lending_summary" },
          clarification: null
        }) } }] };
      } },
      model: "test-model",
      message: "Show his summary",
      history: [
        { role: "user", content: "Golu Rude lending summary" },
        { role: "assistant", content: "Portfolio principal is ₹99,999." }
      ]
    });
    assert.match(sent, /Golu Rude lending summary/);
    assert.doesNotMatch(sent, /₹99,999/);
  });

  it("returns a bounded clarification without requiring an executable query", async () => {
    const plan = await planFinancialQuestion({
      AI: { run: async () => ({ choices: [{ message: { content: JSON.stringify({
        intent: { module: "lending", entity: null, metric: "lending_summary", period: null, operation: "read", query: "" },
        clarification: "Which borrower do you mean?"
      }) } }] }) },
      model: "test-model",
      message: "Who owes me?"
    });
    assert.equal(plan.clarification, "Which borrower do you mean?");
    assert.equal(plan.query, "");
  });

  it("fails closed on invalid model output", async () => {
    const plan = await planFinancialQuestion({
      AI: { run: async () => ({ choices: [{ message: { content: "not json" } }] }) },
      model: "test-model",
      message: "Show lending summary"
    });
    assert.equal(plan, null);
  });

  it("rejects blank entity names in otherwise valid typed intents", async () => {
    const plan = await planFinancialQuestion({
      AI: { run: async () => ({ choices: [{ message: { content: JSON.stringify({
        intent: { ...lendingIntent, entity: { type: "borrower", name: "   " } }, clarification: null
      }) } }] }) },
      model: "test-model",
      message: "Show lending summary"
    });
    assert.equal(plan, null);
  });

  it("rejects unsupported modules, write operations and malformed entity data", async () => {
    for (const intent of [
      { ...lendingIntent, module: "external_banking" },
      { ...lendingIntent, operation: "write" },
      { ...lendingIntent, entity: { type: "borrower", name: { unsafe: true } } }
    ]) {
      const plan = await planFinancialQuestion({
        AI: { run: async () => ({ choices: [{ message: { content: JSON.stringify({ intent, clarification: null }) } }] }) },
        model: "test-model",
        message: "Show lending summary"
      });
      assert.equal(plan, null);
    }
  });
});
