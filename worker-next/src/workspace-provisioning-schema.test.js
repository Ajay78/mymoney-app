import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
const base = await readFile(new URL("../migrations/0001_workspace_storage.sql", import.meta.url), "utf8");
const migration = await readFile(new URL("../migrations/0008_single_owner_workspace.sql", import.meta.url), "utf8");
describe("D1 migration 0008 single owner workspace", () => {
  it("allows only one owner workspace per principal while preserving other roles", () => {
    const db = new DatabaseSync(":memory:");
    try {
      db.exec("PRAGMA foreign_keys=ON;"); db.exec(base); db.exec(migration);
      db.prepare("INSERT INTO workspaces (id,name,created_at,updated_at) VALUES ('w1','One','t0','t0'),('w2','Two','t0','t0')").run();
      db.prepare("INSERT INTO workspace_memberships (workspace_id,principal_id,role,created_at) VALUES ('w1','owner-1','owner','t0')").run();
      assert.throws(() => db.prepare("INSERT INTO workspace_memberships (workspace_id,principal_id,role,created_at) VALUES ('w2','owner-1','owner','t0')").run());
      assert.doesNotThrow(() => db.prepare("INSERT INTO workspace_memberships (workspace_id,principal_id,role,created_at) VALUES ('w2','owner-1','viewer','t0')").run());
      assert.doesNotThrow(() => db.prepare("INSERT INTO workspace_memberships (workspace_id,principal_id,role,created_at) VALUES ('w2','owner-2','owner','t0')").run());
    } finally { db.close(); }
  });
});
