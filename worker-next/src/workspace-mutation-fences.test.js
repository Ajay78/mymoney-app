import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFile } from "node:fs/promises";

const storage = await readFile(new URL("../migrations/0001_workspace_storage.sql", import.meta.url), "utf8");
const fenceMigration = await readFile(new URL("../migrations/0008_workspace_mutation_fences.sql", import.meta.url), "utf8");

function database() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys=ON;");
  db.exec(storage);
  db.prepare("INSERT INTO workspaces (id,name,created_at,updated_at) VALUES ('ws','Test','t0','t0')").run();
  db.exec(fenceMigration);
  return db;
}

describe("durable workspace mutation fences", () => {
  it("blocks a delayed original mutation after the terminal fence wins", () => {
    const db = database();
    try {
      db.prepare(`INSERT INTO workspace_mutation_fences
        (workspace_id,principal_id,idempotency_key,request_hash,expected_workspace_revision,terminal_code,created_at)
        VALUES ('ws','owner','import-key',?,1,'import_not_committed','t1')`).run("a".repeat(64));

      assert.throws(() => db.prepare(`INSERT INTO idempotency_keys
        (workspace_id,principal_id,idempotency_key,operation,request_hash,state,response_json,created_at,expires_at)
        VALUES ('ws','owner','import-key','workspace.mutate',?,'processing',NULL,'t2','t3')`).run("a".repeat(64)), /terminally fenced/);

      // A different request body cannot reuse the terminalized key either.
      assert.throws(() => db.prepare(`INSERT INTO idempotency_keys
        (workspace_id,principal_id,idempotency_key,operation,request_hash,state,response_json,created_at,expires_at)
        VALUES ('ws','owner','import-key','workspace.mutate',?,'processing',NULL,'t2','t3')`).run("b".repeat(64)), /terminally fenced/);
      assert.equal(db.prepare("SELECT count(*) AS n FROM idempotency_keys").get().n, 0);
    } finally { db.close(); }
  });

  it("does not install a fence when the mutation key already exists", () => {
    const db = database();
    try {
      const hash = "c".repeat(64);
      db.prepare(`INSERT INTO idempotency_keys
        (workspace_id,principal_id,idempotency_key,operation,request_hash,state,response_json,created_at,expires_at)
        VALUES ('ws','owner','committed-key','workspace.mutate',?,'completed','{}','t1','t3')`).run(hash);

      const result = db.prepare(`INSERT INTO workspace_mutation_fences
        (workspace_id,principal_id,idempotency_key,request_hash,expected_workspace_revision,terminal_code,created_at)
        SELECT 'ws','owner','committed-key',?,1,'import_not_committed','t2'
        WHERE NOT EXISTS (SELECT 1 FROM idempotency_keys
          WHERE workspace_id='ws' AND principal_id='owner' AND idempotency_key='committed-key')`).run(hash);
      assert.equal(result.changes, 0);
      assert.equal(db.prepare("SELECT count(*) AS n FROM workspace_mutation_fences").get().n, 0);
      assert.equal(db.prepare("SELECT state FROM idempotency_keys WHERE idempotency_key='committed-key'").get().state, "completed");
    } finally { db.close(); }
  });

  it("keeps fences immutable and permanent", () => {
    const db = database();
    try {
      db.prepare(`INSERT INTO workspace_mutation_fences
        (workspace_id,principal_id,idempotency_key,request_hash,expected_workspace_revision,terminal_code,created_at)
        VALUES ('ws','owner','key',?,1,'import_not_committed','t1')`).run("d".repeat(64));
      assert.throws(() => db.prepare("UPDATE workspace_mutation_fences SET terminal_code='other' WHERE idempotency_key='key'").run(), /immutable/);
      assert.throws(() => db.prepare("DELETE FROM workspace_mutation_fences WHERE idempotency_key='key'").run(), /permanent/);
    } finally { db.close(); }
  });
});
