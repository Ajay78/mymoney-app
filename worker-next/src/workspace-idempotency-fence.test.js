import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFile } from "node:fs/promises";
import { VERIFIED_PRINCIPAL_ISSUER } from "./workspace-access.js";
import { readWorkspaceIdempotencyResult } from "./workspace-idempotency.js";

const storage = await readFile(new URL("../migrations/0001_workspace_storage.sql", import.meta.url), "utf8");
const fences = await readFile(new URL("../migrations/0008_workspace_mutation_fences.sql", import.meta.url), "utf8");
const principal = { issuer: VERIFIED_PRINCIPAL_ISSUER, id: "owner-idempotency-test" };

describe("idempotency lookup for terminal mutation fences", () => {
  it("returns rejected only when a durable exact-key fence exists", async () => {
    const db = new DatabaseSync(":memory:");
    try {
      db.exec("PRAGMA foreign_keys=ON;");
      db.exec(storage);
      db.prepare("INSERT INTO workspaces (id,name,created_at,updated_at) VALUES ('ws','Test','t0','t0')").run();
      db.prepare("INSERT INTO workspace_memberships (workspace_id,principal_id,role,created_at) VALUES ('ws',?,'owner','t0')").run(principal.id);
      db.exec(fences);
      const d1 = { prepare(sql) { return { bind(...values) { return { first: async () => db.prepare(sql).get(...values) ?? null }; } }; } };
      const missing = await readWorkspaceIdempotencyResult({ db: d1, principal, workspaceId: "ws", idempotencyKey: "missing" });
      assert.equal(missing.status, "not_found_now");
      const hash = "e".repeat(64);
      db.prepare(`INSERT INTO workspace_mutation_fences
        (workspace_id,principal_id,idempotency_key,request_hash,expected_workspace_revision,terminal_code,created_at)
        VALUES ('ws',?,'fenced-key',?,1,'import_not_committed','t1')`).run(principal.id, hash);
      const fenced = await readWorkspaceIdempotencyResult({ db: d1, principal, workspaceId: "ws", idempotencyKey: "fenced-key" });
      assert.equal(fenced.status, "rejected");
      assert.equal(fenced.requestSha256, hash);
      assert.equal(fenced.expectedWorkspaceRevision, 1);
    } finally { db.close(); }
  });
});
