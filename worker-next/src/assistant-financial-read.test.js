import test from "node:test";
import assert from "node:assert/strict";
import { readMonthlySpendingAggregate } from "./assistant-financial-read.js";
const principal = Object.freeze({ id: "owner-1", issuer: "mymoney-next-verified-session" });
function fakeDb(records, memberships = [{ workspace_id: "workspace-1", role: "owner" }]) {
  const calls = [];
  return { calls, prepare(sql) { return { bind(...values) { return { async all() { calls.push({ sql, values }); if (sql.includes("workspace_memberships")) return { success: true, results: memberships }; if (sql.includes("workspace_records")) return { success: true, results: records }; throw new Error("Unexpected query"); } }; } }; } };
}
const stored = (id, payload) => ({ record_id: id, payload_json: JSON.stringify({ id, ...payload }) });
test("reads only owner transactions and returns current India-month expenses", async () => {
 const db = fakeDb([stored("e1",{kind:"Expense",amount:"125.50",date:"2026-12-02"}),stored("e2",{kind:"Expense",amount:50,date:"2026-12-30"}),stored("i1",{kind:"Income",amount:900,date:"2026-12-03"}),stored("t1",{kind:"Transfer",amount:300,date:"2026-12-04"}),stored("f1",{kind:"Expense",amount:700,date:"2026-11-30"}),stored("future",{kind:"Expense",amount:100,date:"2026-12-31"}),stored("inactive",{kind:"Expense",amount:80,date:"2026-12-10",balanceAffecting:false})]);
 const aggregate=await readMonthlySpendingAggregate({db,principal,now:new Date("2026-12-30T18:29:00.000Z")});
 assert.equal(aggregate.amountMinor,25550); assert.equal(aggregate.period,"2026-12"); assert.equal(aggregate.asOfDate,"2026-12-30"); assert.equal(aggregate.complete,true); assert.equal(db.calls.length,2); assert.match(db.calls[1].sql,/collection = 'transactions'/);
});
test("rejects missing, ambiguous, or non-owner workspace access", async () => {
 for(const memberships of [[],[{workspace_id:"a",role:"owner"},{workspace_id:"b",role:"owner"}],[{workspace_id:"a",role:"viewer"}]]) await assert.rejects(readMonthlySpendingAggregate({db:fakeDb([],memberships),principal,now:new Date("2026-12-30T00:00:00Z")}),/owner workspace/);
});
test("invalid expense records mark aggregate incomplete without exposing rows", async () => {
 const db=fakeDb([stored("bad-date",{kind:"Expense",amount:20,date:"not-a-date"}),stored("bad-amount",{kind:"Expense",amount:20.123,date:"2026-12-02"})]);
 const aggregate=await readMonthlySpendingAggregate({db,principal,now:new Date("2026-12-30T00:00:00Z")});
 assert.equal(aggregate.amountMinor,0); assert.equal(aggregate.complete,false); assert.equal(aggregate.limitations.length,1); assert.equal(Object.hasOwn(aggregate,"transactions"),false);
});
