import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFile } from "node:fs/promises";
import { VERIFIED_PRINCIPAL_ISSUER } from "./workspace-access.js";
import { terminalizeWorkspaceMutation } from "./workspace-mutation-fence.js";

const storage = await readFile(new URL("../migrations/0001_workspace_storage.sql", import.meta.url), "utf8");
const atomicRecords = await readFile(new URL("../migrations/0002_atomic_record_updates.sql", import.meta.url), "utf8");
const revision = await readFile(new URL("../migrations/0003_workspace_revision_guard.sql", import.meta.url), "utf8");
const fences = await readFile(new URL("../migrations/0008_workspace_mutation_fences.sql", import.meta.url), "utf8");
const principal = { issuer: VERIFIED_PRINCIPAL_ISSUER, id: "owner-fence-test" };

function setup(role = "owner") {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys=ON;");
  db.exec(storage);
  db.exec(atomicRecords);
  db.exec(revision);
  db.prepare("INSERT INTO workspaces (id,name,created_at,updated_at) VALUES ('ws-fence','Test','t0','t0')").run();
  db.prepare("INSERT INTO workspace_memberships (workspace_id,principal_id,role,created_at) VALUES ('ws-fence',? ,?,'t0')").run(principal.id, role);
  db.exec(fences);
  const d1 = {
    prepare(sql) {
      return { bind(...values) {
        return {
          first: async () => db.prepare(sql).get(...values) ?? null,
          run: async () => {
            const result = db.prepare(sql).run(...values);
            return { success: true, meta: { changes: result.changes } };
          }
        };
      }};
    }
  };
  return { db, d1 };
}

describe("terminalizeWorkspaceMutation", () => {
  it("installs a permanent fence for an owner at the exact current revision", async () => {
    const { db, d1 } = setup();
    try {
      const hash = "a".repeat(64);
      const result = await terminalizeWorkspaceMutation({
        db: d1, principal, workspaceId: "ws-fence", idempotencyKey: "import-key",
        requestSha256: hash, expectedWorkspaceRevision: 1, now: "2026-12-28T15:00:00.000Z"
      });
      assert.equal(result.status, "rejected");
      const repeated = await terminalizeWorkspaceMutation({
        db: d1, principal, workspaceId: "ws-fence", idempotencyKey: "import-key",
        requestSha256: hash, expectedWorkspaceRevision: 1, now: "2026-12-28T15:01:00.000Z"
      });
      assert.equal(repeated.status, "rejected");
      assert.equal(db.prepare("SELECT request_hash FROM workspace_mutation_fences WHERE idempotency_key='import-key'").get().request_hash, hash);
      assert.throws(() => db.prepare(`INSERT INTO idempotency_keys
        (workspace_id,principal_id,idempotency_key,operation,request_hash,state,response_json,created_at,expires_at)
        VALUES ('ws-fence',?,'import-key','workspace.mutate',?,'processing',NULL,'t1','t2')`).run(principal.id, hash), /terminally fenced/);
    } finally { db.close(); }
  });

  it("reports an already committed request instead of fencing it", async () => {
    const { db, d1 } = setup();
    try {
      const hash = "b".repeat(64);
      db.prepare(`INSERT INTO idempotency_keys
        (workspace_id,principal_id,idempotency_key,operation,request_hash,state,response_json,created_at,expires_at)
        VALUES ('ws-fence',?,'done-key','workspace.mutate',?,'completed','{}','t1','t2')`).run(principal.id, hash);
      const result = await terminalizeWorkspaceMutation({
        db: d1, principal, workspaceId: "ws-fence", idempotencyKey: "done-key",
        requestSha256: hash, expectedWorkspaceRevision: 1, now: "2026-12-28T15:00:00.000Z"
      });
      assert.equal(result.status, "committed");
      assert.equal(db.prepare("SELECT count(*) AS n FROM workspace_mutation_fences").get().n, 0);
    } finally { db.close(); }
  });

  it("rejects non-owner callers and stale pre-import revisions", async () => {
    const editor = setup("editor");
    try {
      await assert.rejects(terminalizeWorkspaceMutation({
        db: editor.d1, principal, workspaceId: "ws-fence", idempotencyKey: "key",
        requestSha256: "c".repeat(64), expectedWorkspaceRevision: 1
      }), error => error.code === "workspace_forbidden");
    } finally { editor.db.close(); }

    const stale = setup();
    try {
      stale.db.prepare("UPDATE workspaces SET revision=2 WHERE id='ws-fence'").run();
      const result = await terminalizeWorkspaceMutation({
        db: stale.d1, principal, workspaceId: "ws-fence", idempotencyKey: "key",
        requestSha256: "d".repeat(64), expectedWorkspaceRevision: 1
      });
      assert.equal(result.status, "revision_changed");
      assert.equal(stale.db.prepare("SELECT count(*) AS n FROM workspace_mutation_fences").get().n, 0);
    } finally { stale.db.close(); }
  });
});
