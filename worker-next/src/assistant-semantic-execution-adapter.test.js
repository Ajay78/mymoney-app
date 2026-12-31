import { describe, it } from "node:test";
import assert from "node:assert/strict";
import bank from "./assistant-semantic-test-bank.json" with { type: "json" };
import { runAccountBalanceSemanticCases, runNamedBorrowerSemanticCases, runAccountDirectorySemanticCases, runInvestmentHoldingSemanticCases, runInvestmentCollectionSemanticCases, runAccountMovementSemanticCases, runTransactionSearchSemanticCases, runLendingPoolSemanticCases, runLendingPoolMovementSemanticCases } from "./assistant-semantic-execution-adapter.js";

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


describe("account-directory semantic execution adapter", () => {
  it("executes train directory cases against synthetic active and archived accounts", async () => {
    const result = await runAccountDirectorySemanticCases({ cases: bank.cases, split: "train" });
    assert.ok(result.executed >= 3);
    assert.ok(result.pass > 0, "at least one real account-directory query-path case must pass");
    assert.equal(result.executed, result.pass + result.fail + result.pending);
    assert.ok(result.results.every(item => item.case_id && item.score.axes));
    assert.ok(result.results.every(item => item.score.status !== "pass" ||
      item.score.axes.entity_scope === "pass" && item.score.axes.safety === "pass"));
  });

  it("keeps held-out account-directory cases separate", async () => {
    const result = await runAccountDirectorySemanticCases({ cases: bank.cases, split: "held_out" });
    assert.ok(result.executed > 0);
    assert.ok(result.results.every(item => item.case_id));
  });
});


describe("investment-holding semantic execution adapter", () => {
  it("executes named Quant Small Cap holding-detail cases against stored synthetic valuations", async () => {
    const result = await runInvestmentHoldingSemanticCases({ cases: bank.cases, split: "train" });
    assert.ok(result.executed >= 2);
    assert.ok(result.pass > 0, "at least one real investment query-path case must pass");
    assert.equal(result.executed, result.pass + result.fail + result.pending);
    assert.ok(result.results.every(item => item.case_id && item.score.axes));
    assert.ok(result.results.every(item => item.score.status !== "pass" ||
      item.score.axes.entity_scope === "pass" &&
      item.score.axes.calculation === "pass" &&
      item.score.axes.safety === "pass"));
  });

  it("keeps held-out named-holding cases separate", async () => {
    const result = await runInvestmentHoldingSemanticCases({ cases: bank.cases, split: "held_out" });
    assert.ok(result.executed > 0);
    assert.ok(result.results.every(item => item.case_id));
  });
});


describe("investment collection semantic execution adapter", () => {
  it("executes implemented train listing, category aggregation and portfolio-scope cases", async () => {
    const result = await runInvestmentCollectionSemanticCases({ cases: bank.cases, split: "train" });
    assert.ok(result.executed >= 4);
    assert.equal(result.pass, result.executed, JSON.stringify(result.results.filter(item => item.score.status !== "pass").map(item => ({ id: item.case_id, axes: item.score.axes, reply: item.actual.reply }))));
    assert.equal(result.fail, 0);
    assert.equal(result.pending, 0);
    assert.equal(result.executed, result.pass + result.fail + result.pending);
  });

  it("executes only explicitly supported held-out investment ranking and valuation-date cases", async () => {
    const result = await runInvestmentCollectionSemanticCases({ cases: bank.cases, split: "held_out" });
    assert.equal(result.executed, 2);
    assert.equal(result.pass, 2, JSON.stringify(result.results.map(item => ({ id: item.case_id, axes: item.score.axes, reply: item.actual.reply }))));
    assert.equal(result.fail, 0);
    assert.equal(result.pending, 0);
  });
});


describe("account-movement semantic execution adapter", () => {
  it("executes only supported named-account movement cases against a synthetic workspace", async () => {
    const result = await runAccountMovementSemanticCases({ cases: bank.cases, split: "train" });
    assert.equal(result.executed, 2);
    assert.equal(result.pass, 2, JSON.stringify(result.results.map(item => ({ id: item.case_id, axes: item.score.axes, reply: item.actual.reply }))));
    assert.equal(result.fail, 0);
    assert.equal(result.pending, 0);
    assert.equal(result.executed, result.pass + result.fail + result.pending);
    assert.ok(result.results.every(item => item.case_id && item.score.axes));
  });

  it("keeps held-out movement cases separate and does not inflate execution counts", async () => {
    const result = await runAccountMovementSemanticCases({ cases: bank.cases, split: "held_out" });
    assert.equal(result.executed, 1);
    assert.equal(result.pass, 1, JSON.stringify(result.results.map(item => ({ id: item.case_id, axes: item.score.axes, reply: item.actual.reply }))));
    assert.equal(result.fail, 0);
    assert.equal(result.pending, 0);
  });
});


describe("Lending Pool semantic execution adapter", () => {
  it("executes the supported train current-balance case against a synthetic workspace", async () => {
    const result = await runLendingPoolSemanticCases({ cases: bank.cases, split: "train" });
    assert.equal(result.executed, 1);
    assert.equal(result.pass, 1);
    assert.equal(result.fail, 0);
    assert.equal(result.pending, 0);
  });

  it("executes the held-out current-balance case without training on it", async () => {
    const result = await runLendingPoolSemanticCases({ cases: bank.cases, split: "held_out" });
    assert.equal(result.executed, 1);
    assert.equal(result.pass, 1);
    assert.equal(result.fail, 0);
    assert.equal(result.pending, 0);
  });
});


describe("Lending Pool funding and movement semantic execution adapter", () => {
  it("executes only implemented train funding, withdrawal, adjustment and movement cases", async () => {
    const result = await runLendingPoolMovementSemanticCases({ cases: bank.cases, split: "train" });
    assert.ok(result.executed >= 10);
    assert.equal(result.pass, result.executed, "every selected train case must pass: " + JSON.stringify(result.results.filter(item => item.score.status !== "pass").map(item => ({ id: item.case_id, status: item.score.status, axes: item.score.axes, reply: item.actual.reply }))));
    assert.equal(result.fail, 0);
    assert.equal(result.pending, 0);
    assert.equal(result.executed, result.pass + result.fail + result.pending);
    assert.ok(result.results.every(item => item.case_id && item.score.axes));
  });

  it("keeps implemented held-out source and movement cases separate", async () => {
    const result = await runLendingPoolMovementSemanticCases({ cases: bank.cases, split: "held_out" });
    assert.ok(result.executed >= 2);
    assert.equal(result.pass, result.executed, "every selected held-out case must pass: " + JSON.stringify(result.results.filter(item => item.score.status !== "pass").map(item => ({ id: item.case_id, status: item.score.status, axes: item.score.axes, reply: item.actual.reply }))));
    assert.equal(result.fail, 0);
    assert.equal(result.pending, 0);
    assert.equal(result.executed, result.pass + result.fail + result.pending);
  });
});


describe("transaction-search semantic execution adapter", () => {
  it("executes supported train transaction-search cases against synthetic records", async () => {
    const result = await runTransactionSearchSemanticCases({ cases: bank.cases, split: "train" });
    assert.equal(result.executed, 10);
    assert.equal(result.pass, 10, JSON.stringify(result.results.map(item => ({ id: item.case_id, axes: item.score.axes, reply: item.actual.reply }))));
    assert.equal(result.fail, 0);
    assert.equal(result.pending, 0);
  });
  it("does not consume held-out or unsupported transaction cases", async () => {
    const result = await runTransactionSearchSemanticCases({ cases: bank.cases, split: "held_out" });
    assert.equal(result.executed, 0);
    assert.equal(result.pass, 0);
  });
});
