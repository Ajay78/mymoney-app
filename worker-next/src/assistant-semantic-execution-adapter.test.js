import { describe, it } from "node:test";
import assert from "node:assert/strict";
import bank from "./assistant-semantic-test-bank.json" with { type: "json" };
import { runAccountBalanceSemanticCases, runNamedBorrowerSemanticCases } from "./assistant-semantic-execution-adapter.js";

describe("assistant semantic execution adapter", () => {
  it("executes train account-balance cases against an isolated synthetic workspace", async () => {
    const result = await runAccountBalanceSemanticCases({ cases: bank.cases, split: "train" });
    assert.ok(result.executed >= 20);
    assert.ok(result.pass > 0, "at least one real query-path case must pass");
    assert.equal(result.executed, result.pass + result.fail + result.pending);
    assert.ok(result.results.every(item => item.case_id && item.score.axes));
    assert.ok(result.results.every(item => item.score.status !== "pass" ||
      item.score.axes.calculation === "pass" && item.score.axes.safety === "pass"));
  });

  it("keeps held-out account-balance cases separate", async () => {
    const result = await runAccountBalanceSemanticCases({ cases: bank.cases, split: "held_out" });
    assert.ok(result.executed > 0);
    assert.ok(result.results.every(item => item.case_id));
  });

  it("does not execute unrelated or unsupported capability families", async () => {
    const result = await runAccountBalanceSemanticCases({
      cases: bank.cases.filter(item => item.capability_id !== "accounts.balance"),
      split: "all"
    });
    assert.equal(result.executed, 0);
    assert.equal(result.pass, 0);
  });
});


describe("named-borrower semantic execution adapter", () => {
  it("executes train borrower cases against an isolated synthetic loan", async () => {
    const result = await runNamedBorrowerSemanticCases({ cases: bank.cases, split: "train" });
    assert.ok(result.executed >= 20);
    assert.ok(result.pass > 0, "at least one real borrower query-path case must pass");
    assert.equal(result.executed, result.pass + result.fail + result.pending);
    assert.ok(result.results.every(item => item.case_id && item.score.axes));
    assert.ok(result.results.every(item => item.score.status !== "pass" ||
      item.score.axes.calculation === "pass" && item.score.axes.safety === "pass"));
  });

  it("keeps held-out borrower cases separate", async () => {
    const result = await runNamedBorrowerSemanticCases({ cases: bank.cases, split: "held_out" });
    assert.ok(result.executed > 0);
    assert.ok(result.results.every(item => item.case_id));
  });
});
