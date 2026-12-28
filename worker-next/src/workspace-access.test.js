import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  authorizeWorkspaceAction,
  assertRevisionMatches,
  canonicalJson,
  hashIdempotencyRequest,
  requireExpectedRevision,
  requireVerifiedPrincipal,
  validateRecordIdentity,
  VERIFIED_PRINCIPAL_ISSUER,
  WorkspaceAccessError
} from "./workspace-access.js";

const principal = { issuer: VERIFIED_PRINCIPAL_ISSUER, id: "user-1" };
const membership = { workspace_id: "ws-1", principal_id: "user-1", role: "owner" };

describe("workspace access contract", () => {
  it("rejects absent, forged and malformed principals", () => {
    for (const candidate of [null, { id: "user-1" }, { issuer: "client", id: "user-1" }, { issuer: VERIFIED_PRINCIPAL_ISSUER, id: "" }]) {
      assert.throws(() => requireVerifiedPrincipal(candidate), error =>
        error instanceof WorkspaceAccessError && error.status === 401
      );
    }
  });

  it("requires membership to match both authenticated principal and requested workspace", () => {
    assert.deepEqual(
      authorizeWorkspaceAction({ principal, workspaceId: "ws-1", membership, action: "write" }),
      { workspaceId: "ws-1", principalId: "user-1", role: "owner" }
    );
    for (const args of [
      { principal, workspaceId: "ws-2", membership, action: "read" },
      { principal: { ...principal, id: "other" }, workspaceId: "ws-1", membership, action: "read" },
      { principal, workspaceId: "ws-1", membership: { ...membership, role: "admin" }, action: "read" }
    ]) {
      assert.throws(() => authorizeWorkspaceAction(args), error => error.status === 403);
    }
  });

  it("enforces viewer/editor/owner capabilities", () => {
    const check = (role, action) => authorizeWorkspaceAction({
      principal, workspaceId: "ws-1",
      membership: { ...membership, role }, action
    });
    assert.doesNotThrow(() => check("viewer", "read"));
    assert.throws(() => check("viewer", "write"), error => error.status === 403);
    assert.doesNotThrow(() => check("editor", "write"));
    assert.throws(() => check("editor", "manage"), error => error.status === 403);
    assert.doesNotThrow(() => check("owner", "manage"));
  });

  it("requires an explicit positive revision and rejects stale writes", () => {
    for (const value of [undefined, null, 0, -1, 1.5, "2"]) {
      assert.throws(() => requireExpectedRevision(value), error => error.status === 428);
    }
    assert.doesNotThrow(() => assertRevisionMatches(3, 3));
    assert.throws(() => assertRevisionMatches(4, 3), error =>
      error.code === "revision_conflict" && error.status === 409
    );
  });

  it("checks ID and key identity without rewriting payloads", () => {
    assert.doesNotThrow(() => validateRecordIdentity("accounts", "a-1", { id: "a-1", balance: 1200 }));
    assert.doesNotThrow(() => validateRecordIdentity("dataHealthReviews", "r-1", { key: "r-1" }));
    assert.throws(() => validateRecordIdentity("accounts", "a-1", { id: "a-2" }), error => error.status === 400);
    assert.throws(() => validateRecordIdentity("accounts", "a-1", ["a-1"]), error => error.status === 400);
  });

  it("canonicalizes object keys while preserving array order", () => {
    assert.equal(canonicalJson({ b: 2, a: 1 }), '{"a":1,"b":2}');
    assert.equal(canonicalJson({ a: [1, 2] }), '{"a":[1,2]}');
    assert.notEqual(canonicalJson([1, 2]), canonicalJson([2, 1]));
    assert.throws(() => canonicalJson({ amount: Infinity }));
  });

  it("hashes equivalent request objects to the same SHA-256 digest", async () => {
    const first = await hashIdempotencyRequest("record.update", { id: "a-1", amount: 250 });
    const second = await hashIdempotencyRequest("record.update", { amount: 250, id: "a-1" });
    const different = await hashIdempotencyRequest("record.update", { id: "a-1", amount: 251 });
    assert.equal(first, second);
    assert.notEqual(first, different);
    assert.match(first, /^[a-f0-9]{64}$/);
  });
});
