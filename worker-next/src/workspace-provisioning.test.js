import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { VERIFIED_PRINCIPAL_ISSUER } from "./workspace-access.js";
import { ensureOwnerWorkspace } from "./workspace-provisioning.js";
const principal = Object.freeze({ issuer: VERIFIED_PRINCIPAL_ISSUER, id: "owner-1" });
function fakeDb({ memberships = [], ownerId = "owner-1" } = {}) {
  let current = [...memberships]; const batches = [];
  return { batches, prepare(sql) { return {
    async first() { return sql.includes("FROM auth_owner") ? { owner_id: ownerId } : null; },
    bind() { return { async all() { return { success: true, results: current }; } }; }
  }; }, async batch(statements) {
    batches.push(statements);
    if (!current.length) current = [{ workspace_id: "ws_1234567890abcdef", revision: 1, role: "owner" }];
    return statements.map(() => ({ success: true }));
  }};
}
describe("owner workspace provisioning", () => {
  it("refuses a session that is not the provisioned owner", async () => {
    const db = fakeDb({ ownerId: "different-owner" });
    await assert.rejects(() => ensureOwnerWorkspace({ db, principal, now: "2026-12-28T00:00:00.000Z" }), error => error.code === "workspace_forbidden");
    assert.equal(db.batches.length, 0);
  });
  it("returns the existing owner workspace without writing", async () => {
    const db = fakeDb({ memberships: [{ workspace_id: "ws_existing123456", revision: 3, role: "owner" }] });
    const result = await ensureOwnerWorkspace({ db, principal, now: "2026-12-28T00:00:00.000Z" });
    assert.deepEqual(result, { workspace_id: "ws_existing123456", revision: 3, role: "owner" });
    assert.equal(db.batches.length, 0);
  });
  it("creates one workspace and owner membership in a single guarded D1 batch", async () => {
    const db = fakeDb();
    const result = await ensureOwnerWorkspace({ db, principal, now: "2026-12-28T00:00:00.000Z", id: "ws_1234567890abcdef" });
    assert.deepEqual(result, { workspace_id: "ws_1234567890abcdef", revision: 1, role: "owner" });
    assert.equal(db.batches.length, 1); assert.equal(db.batches[0].length, 3);
  });
  it("fails closed when multiple owner workspaces already exist", async () => {
    const db = fakeDb({ memberships: [{ workspace_id: "ws_existing123456", revision: 1, role: "owner" }, { workspace_id: "ws_existing654321", revision: 1, role: "owner" }] });
    await assert.rejects(() => ensureOwnerWorkspace({ db, principal }), error => error.code === "workspace_unavailable");
    assert.equal(db.batches.length, 0);
  });
});
