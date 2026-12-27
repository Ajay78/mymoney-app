import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";

const migration = await readFile(new URL("../migrations/0001_workspace_storage.sql", import.meta.url), "utf8");

function createDatabase() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(migration);
  return db;
}
function seedWorkspace(db) {
  db.prepare("INSERT INTO workspaces (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)")
    .run("ws-test", "Synthetic workspace", "2026-12-27T00:00:00.000Z", "2026-12-27T00:00:00.000Z");
  db.prepare("INSERT INTO workspace_memberships (workspace_id, principal_id, role, created_at) VALUES (?, ?, ?, ?)")
    .run("ws-test", "principal-test", "owner", "2026-12-27T00:00:00.000Z");
}

describe("My Money Next D1 schema migration 0001", () => {
  it("creates all version-one tables", () => {
    const db = createDatabase();
    try {
      const names = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all().map(row => row.name);
      assert.deepEqual(names, ["idempotency_keys", "workspace_audit_events", "workspace_memberships", "workspace_records", "workspace_settings", "workspaces"]);
      assert.equal(db.prepare("SELECT schema_version FROM workspaces WHERE id = ?").get("missing"), undefined);
      seedWorkspace(db);
      assert.doesNotThrow(() => db.prepare("UPDATE workspaces SET schema_version = 2 WHERE id = 'ws-test'").run());
    } finally { db.close(); }
  });

  it("stores ID-based records and key-based Data Health reviews with revision metadata", () => {
    const db = createDatabase();
    try {
      seedWorkspace(db);
      const insert = db.prepare("INSERT INTO workspace_records (workspace_id, collection, record_id, payload_json, revision, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)");
      insert.run("ws-test", "accounts", "account-1", JSON.stringify({ id: "account-1", openingBalance: 1234.56 }), 1, "t0", "t0");
      insert.run("ws-test", "dataHealthReviews", "review-1", JSON.stringify({ key: "review-1", status: "expected" }), 1, "t0", "t0");
      const rows = db.prepare("SELECT collection, record_id, payload_json, revision FROM workspace_records ORDER BY collection").all();
      assert.equal(rows.length, 2);
      assert.equal(JSON.parse(rows[0].payload_json).id, "account-1");
      assert.equal(JSON.parse(rows[1].payload_json).key, "review-1");
      assert.equal(rows[0].revision, 1);
    } finally { db.close(); }
  });

  it("rejects unknown collections, malformed/non-object JSON and mismatched identities", () => {
    const db = createDatabase();
    try {
      seedWorkspace(db);
      const insert = db.prepare("INSERT INTO workspace_records (workspace_id, collection, record_id, payload_json, created_at, updated_at) VALUES ('ws-test', ?, ?, ?, 't0', 't0')");
      assert.throws(() => insert.run("unknownCollection", "x", JSON.stringify({ id: "x" })));
      assert.throws(() => insert.run("accounts", "x", "not-json"));
      assert.throws(() => insert.run("accounts", "x", JSON.stringify({ id: "different" })));
      assert.throws(() => insert.run("accounts", "x", JSON.stringify(["not", "an object"])));
    } finally { db.close(); }
  });

  it("enforces unique memberships, valid roles and workspace foreign keys", () => {
    const db = createDatabase();
    try {
      seedWorkspace(db);
      const insert = db.prepare("INSERT INTO workspace_memberships (workspace_id, principal_id, role, created_at) VALUES (?, ?, ?, ?)");
      assert.throws(() => insert.run("ws-test", "principal-test", "editor", "t1"));
      assert.throws(() => insert.run("ws-test", "another-principal", "admin", "t1"));
      assert.throws(() => insert.run("missing-workspace", "principal-2", "viewer", "t1"));
    } finally { db.close(); }
  });

  it("stores workspace settings, audit events and valid idempotency state", () => {
    const db = createDatabase();
    try {
      seedWorkspace(db);
      const settingInsert = db.prepare("INSERT INTO workspace_settings (workspace_id, setting_key, value_json, updated_at) VALUES (?, ?, ?, ?)");
      settingInsert.run("ws-test", "brokerCashAccountIds", JSON.stringify(["account-1"]), "t0");
      assert.throws(() => settingInsert.run("ws-test", "brokerCashAccountIds", JSON.stringify({ invalid: true }), "t0"));
      assert.throws(() => settingInsert.run("ws-test", "lendingPoolOpeningBalance", JSON.stringify(["invalid"]), "t0"));
      db.prepare("INSERT INTO workspace_audit_events (workspace_id, event_id, actor_principal_id, event_json, created_at) VALUES (?, ?, ?, ?, ?)")
        .run("ws-test", "event-1", "principal-test", JSON.stringify({ action: "create", entityType: "account" }), "t0");
      db.prepare("INSERT INTO idempotency_keys (workspace_id, principal_id, idempotency_key, operation, request_hash, state, response_json, created_at, expires_at) VALUES (?, ?, ?, ?, ?, 'completed', ?, ?, ?)")
        .run("ws-test", "principal-test", "request-1", "record.create", "a".repeat(64), JSON.stringify({ recordId: "account-1" }), "t0", "t1");
      assert.equal(db.prepare("SELECT count(*) AS n FROM workspace_settings WHERE workspace_id = ?").get("ws-test").n, 1);
      assert.equal(db.prepare("SELECT count(*) AS n FROM workspace_audit_events WHERE workspace_id = ?").get("ws-test").n, 1);
      assert.equal(db.prepare("SELECT count(*) AS n FROM idempotency_keys WHERE workspace_id = ?").get("ws-test").n, 1);
      assert.throws(() => db.prepare("INSERT INTO idempotency_keys (workspace_id, principal_id, idempotency_key, operation, request_hash, state, created_at, expires_at) VALUES ('ws-test', 'principal-test', 'bad-state', 'record.create', ?, 'completed', 't0', 't1')").run("b".repeat(64)));
    } finally { db.close(); }
  });

  it("cascades deletion only within the selected workspace", () => {
    const db = createDatabase();
    try {
      seedWorkspace(db);
      db.prepare("INSERT INTO workspaces (id, name, created_at, updated_at) VALUES ('ws-other', 'Other synthetic', 't0', 't0')").run();
      db.prepare("INSERT INTO workspace_records (workspace_id, collection, record_id, payload_json, created_at, updated_at) VALUES ('ws-test', 'accounts', 'a1', '{\"id\":\"a1\"}', 't0', 't0'), ('ws-other', 'accounts', 'a2', '{\"id\":\"a2\"}', 't0', 't0')").run();
      db.prepare("DELETE FROM workspaces WHERE id = 'ws-test'").run();
      assert.equal(db.prepare("SELECT count(*) AS n FROM workspace_records WHERE workspace_id = 'ws-test'").get().n, 0);
      assert.equal(db.prepare("SELECT count(*) AS n FROM workspace_records WHERE workspace_id = 'ws-other'").get().n, 1);
    } finally { db.close(); }
  });
});
