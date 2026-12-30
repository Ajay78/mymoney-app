import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { VERIFIED_PRINCIPAL_ISSUER } from "./workspace-access.js";
import { readCurrentMonthSpending, readAuthorizedFinancialWorkspace, isMonthlySpendingQuestion } from "./assistant-financial-read.js";
import { WORKSPACE_COLLECTIONS } from "./workspace-read.js";

const principal = { issuer: VERIFIED_PRINCIPAL_ISSUER, id: "owner-1" };
function setup() {
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE workspaces(id TEXT PRIMARY KEY, created_at TEXT);
    CREATE TABLE workspace_memberships(workspace_id TEXT, principal_id TEXT, role TEXT);
    CREATE TABLE workspace_records(workspace_id TEXT, collection TEXT, record_id TEXT, payload_json TEXT, revision INTEGER);
    INSERT INTO workspaces VALUES ('ws-1','2026-01-01');
    INSERT INTO workspace_memberships VALUES ('ws-1','owner-1','owner');
    INSERT INTO workspace_records VALUES ('ws-1','accounts','secret-account','{"id":"secret-account","name":"Private account"}',1);
    INSERT INTO workspace_records VALUES ('ws-1','transactions','a', '{"id":"a","kind":"Expense","amount":125.50,"date":"2026-12-01"}',1);
    INSERT INTO workspace_records VALUES ('ws-1','transactions','b', '{"id":"b","kind":"Income","amount":9000,"date":"2026-12-02"}',1);
    INSERT INTO workspace_records VALUES ('ws-1','transactions','c', '{"id":"c","kind":"Transfer","amount":500,"date":"2026-12-03"}',1);
    INSERT INTO workspace_records VALUES ('ws-1','transactions','d', '{"id":"d","kind":"Expense","amount":20,"date":"2026-12-31"}',1);
    INSERT INTO workspace_records VALUES ('ws-1','transactions','e', '{"id":"e","kind":"Expense","amount":10,"date":"2026-11-30"}',1);
  `);
  const db1 = {
    prepare(sql) { return { bind(...values) { return { all() { return { success: true, results: db.prepare(sql).all(...values) }; } }; } }; }
  };
  return { db, db1 };
}
describe("owner-scoped monthly spending read", () => {
  it("reads only the owner's transaction collection and matches the India report month", async () => {
    const { db, db1 } = setup();
    try {
      const result = await readCurrentMonthSpending({ db: db1, principal, now: new Date("2026-12-30T12:00:00.000Z") });
      assert.equal(result.amountMinor, 12550);
      assert.equal(result.period, "2026-12");
      assert.equal(result.complete, true);
      assert.equal(Object.hasOwn(result, "rows"), false);
    } finally { db.close(); }
  });
  it("rejects non-members and never trusts a caller-supplied workspace", async () => {
    const { db, db1 } = setup();
    try {
      await assert.rejects(readCurrentMonthSpending({ db: db1, principal: { ...principal, id: "other" } }), e => e.code === "financial_workspace_unavailable");
    } finally { db.close(); }
  });
  it("fails closed for viewer workspaces", async () => {
    const { db, db1 } = setup();
    try {
      db.exec("UPDATE workspace_memberships SET role='viewer'");
      await assert.rejects(readCurrentMonthSpending({ db: db1, principal }), e => e.code === "financial_workspace_forbidden");
    } finally { db.close(); }
  });
  it("marks totals incomplete when a current-month expense has an invalid amount", async () => {
    const { db, db1 } = setup();
    try {
      db.exec(`INSERT INTO workspace_records VALUES ('ws-1','transactions','bad','{"id":"bad","kind":"Expense","amount":1.001,"date":"2026-12-10"}',1)`);
      const result = await readCurrentMonthSpending({ db: db1, principal, now: new Date("2026-12-30T12:00:00.000Z") });
      assert.equal(result.amountMinor, 12550);
      assert.equal(result.complete, false);
      assert.equal(result.limitations.length, 1);
    } finally { db.close(); }
  });
});
describe("monthly spending intent detection", () => {
  it("recognises common current-month spending questions", () => {
    assert.equal(isMonthlySpendingQuestion("How much did I spend this month?"), true);
    assert.equal(isMonthlySpendingQuestion("Show my monthly spending"), true);
    assert.equal(isMonthlySpendingQuestion("How do I export a backup?"), false);
  });
});

describe("broad owner-only financial workspace permission", () => {
  function snapshotDb(role = "owner") {
    const calls = [];
    const db = {
      prepare(sql) {
        return {
          bind(...values) {
            return {
              sql, values,
              async all() {
                calls.push({ sql, values });
                if (sql.includes("FROM workspace_memberships")) return { success: true, results: [{ workspace_id: "ws-1", principal_id: "owner-1", role }] };
                throw new Error("Snapshot reads must execute through the D1 batch.");
              }
            };
          }
        };
      },
      async batch(statements) {
        return Promise.all(statements.map(async statement => {
          calls.push({ sql: statement.sql, values: statement.values });
          if (statement.sql.includes("FROM workspace_memberships")) return { success: true, results: [{ workspace_id: "ws-1", principal_id: "owner-1", role }] };
          if (statement.sql.includes("FROM workspace_records")) return { success: true, results: [
            { collection: "accounts", record_id: "acct-1", payload_json: JSON.stringify({ id: "acct-1", name: "Private savings" }), revision: 1 },
            { collection: "transactions", record_id: "tx-1", payload_json: JSON.stringify({ id: "tx-1", kind: "Expense", amount: 25, date: "2026-12-01" }), revision: 1 }
          ] };
          if (statement.sql.includes("FROM workspace_settings")) return { success: true, results: [] };
          if (statement.sql.includes("FROM workspaces")) return { success: true, results: [{ revision: 7 }] };
          throw new Error("Unexpected snapshot query.");
        }));
      }
    };
    return { db, calls };
  }
  it("authorises one verified owner and makes every workspace collection available inside the Worker", async () => {
    const { db, calls } = snapshotDb();
    const result = await readAuthorizedFinancialWorkspace({ db, principal });
    assert.equal(result.workspaceRevision, 7);
    assert.deepEqual(Object.keys(result.collections), [...WORKSPACE_COLLECTIONS]);
    assert.deepEqual(result.collections.accounts, [{ id: "acct-1", name: "Private savings" }]);
    assert.deepEqual(result.collections.transactions, [{ id: "tx-1", kind: "Expense", amount: 25, date: "2026-12-01" }]);
    assert.equal(calls.some(call => /workspace_records/.test(call.sql)), true);
    assert.equal(calls.every(call => !/UPDATE|INSERT|DELETE/i.test(call.sql)), true);
  });
  it("rejects a non-owner before reading workspace records", async () => {
    const { db, calls } = snapshotDb("editor");
    await assert.rejects(readAuthorizedFinancialWorkspace({ db, principal }), error => error.code === "financial_workspace_forbidden");
    assert.equal(calls.some(call => /workspace_records/.test(call.sql)), false);
  });
});
