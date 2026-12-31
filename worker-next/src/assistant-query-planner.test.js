import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { planFinancialQuestion } from "./assistant-query-planner.js";

describe("Gemma financial query planner", () => {
  it("rewrites a natural-language question while preserving scope and period", async () => {
    const calls = [];
    const plan = await planFinancialQuestion({
      AI: { run: async (model, input) => {
        calls.push({ model, input });
        return { choices: [{ message: { content: JSON.stringify({
          query: "interest received in December 2026",
          clarification: null
        }) } }] };
      } },
      model: "@cf/google/gemma-4-26b-a4b-it",
      message: "How much interest came in during December 2026?"
    });
    assert.equal(plan.query, "interest received in December 2026");
    assert.equal(plan.clarification, null);
    assert.equal(calls.length, 1);
    assert.match(calls[0].input.messages[0].content, /Do not answer the financial question/);
    assert.match(calls[0].input.messages[0].content, /exact account name or short account code/);
    assert.doesNotMatch(JSON.stringify(calls[0].input), /lendingLoans|repayments|balance records/);
  });

  it("passes only the preceding user question as follow-up context", async () => {
    let sent = "";
    await planFinancialQuestion({
      AI: { run: async (_model, input) => {
        sent = input.messages[1].content;
        return { choices: [{ message: { content: '{"query":"Golu Rude lending summary","clarification":null}' } }] };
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

  it("returns a bounded clarification without interpreting malformed model output", async () => {
    const plan = await planFinancialQuestion({
      AI: { run: async () => ({ choices: [{ message: { content: '{"query":"","clarification":"Which borrower do you mean?"}' } }] }) },
      model: "test-model",
      message: "Who owes me?"
    });
    assert.equal(plan.clarification, "Which borrower do you mean?");
  });

  it("fails closed on invalid model output", async () => {
    const plan = await planFinancialQuestion({
      AI: { run: async () => ({ choices: [{ message: { content: "not json" } }] }) },
      model: "test-model",
      message: "Show lending summary"
    });
    assert.equal(plan, null);
  });
});
