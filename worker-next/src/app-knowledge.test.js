import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MY_MONEY_APP_KNOWLEDGE, buildAssistantSystemPrompt } from "./app-knowledge.js";

describe("central My Money assistant knowledge", () => {
  it("documents the verified route to recurring reminders", () => {
    assert.match(MY_MONEY_APP_KNOWLEDGE, /More, choose Payments & Recurring, then select the Recurring reminders tab/);
    assert.match(MY_MONEY_APP_KNOWLEDGE, /One-time payments and Recurring reminders/);
  });

  it("explicitly blocks the invented Transactions tab and Subscriptions filter", () => {
    assert.match(MY_MONEY_APP_KNOWLEDGE, /There is no primary tab named Transactions/);
    assert.match(MY_MONEY_APP_KNOWLEDGE, /never say there is a Transactions tab or a Subscriptions filter/);
  });

  it("includes grounded module coverage and a no-guess fallback in the live system prompt", () => {
    const prompt = buildAssistantSystemPrompt();
    for (const label of ["Personal Lending", "Investments", "Reports", "Budgets", "Savings Goals", "Calendar", "Wealth", "Data Health", "Settings"]) {
      assert.ok(prompt.includes(label), `Missing module knowledge: ${label}`);
    }
    assert.match(prompt, /say you are not sure rather than guessing/);
    assert.match(prompt, /cannot access financial records/);
  });
});
