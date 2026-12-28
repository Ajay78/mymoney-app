import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFile } from "node:fs/promises";
import { VERIFIED_PRINCIPAL_ISSUER } from "./workspace-access.js";
import { updateWorkspaceRecord } from "./workspace-write.js";

const migration1 = await readFile(new URL("../migrations/0001_workspace_storage.sql", import.meta.url), "utf8");
const migration2 = await readFile(new URL("../migrations/0002_atomic_record_updates.sql", import.meta.url), "utf8");
const migration3 = await readFile(new URL("../migrations/0003_workspace_revision_guard.sql", import.meta.url), "utf8");
const principal = { issuer: VERIFIED_PRINCIPAL_ISSUER, id: "principal-test" };
const request = (overrides = {}) => ({
  db: null,
  principal,
  workspaceId: "ws-test",
  collection: "accounts",
  recordId: "account-1",
  payload: { id: "account-1", name: "Updated account" },
  expectedRevision: 1,
  idempotencyKey: "request-1",
  eventId: "event-1",
  now: "2026-12-27T10:00:00.000Z",
  expiresAt: "2026-12-28T10:00:00.000Z",
  ...overrides
});

function createD1(db, beforeBatch) {
  return {
    prepare(sql) {
      return {
        bind(...values) {
          return {
            first() { return db.prepare(sql).get(...values) ?? null; },
            all() { return db.prepare(sql).all(...values); },
            run() { return db.prepare(sql).run(...values); }
          };
        }
      };
    },
    async batch(statements) {
      beforeBatch?.(db);
      db.exec("BEGIN IMMEDIATE");
      try {
        const result = statements.map(item => item.run());
        db.exec("COMMIT");
        return result;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    }
  };
}
function seed() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(migration1);
  db.exec(migration2);
  db.exec(migration3);
  db.prepare("INSERT INTO workspaces (id,name,created_at,updated_at) VALUES ('ws-test','Synthetic','t0','t0')").run();
  db.prepare("INSERT INTO workspace_memberships (workspace_id,principal_id,role,created_at) VALUES ('ws-test','principal-test','owner','t0')").run();
  db.prepare("INSERT INTO workspace_records (workspace_id,collection,record_id,payload_json,revision,created_at,updated_at) VALUES ('ws-test','accounts','account-1',?,1,'t0','t0')")
    .run(JSON.stringify({ id: "account-1", name: "Original account" }));
  return db;
}
function count(db, table) { return db.prepare(`SELECT count(*) AS n FROM ${table}`).get().n; }

describe("atomic D1 workspace record update", () => {
  it("updates the record, appends audit and completes idempotency in one batch", async () => {
    const db = seed();
    try {
      const result = await updateWorkspaceRecord(request({ db: createD1(db) }));
      assert.equal(result.replayed, false);
      assert.equal(result.response.revision, 2);
      assert.equal(result.response.workspaceRevision, 2);
      assert.equal(db.prepare("SELECT revision FROM workspaces WHERE id='ws-test'").get().revision, 2);
      assert.equal(db.prepare("SELECT revision FROM workspace_records WHERE record_id='account-1'").get().revision, 2);
      assert.equal(JSON.parse(db.prepare("SELECT payload_json FROM workspace_records WHERE record_id='account-1'").get().payload_json).name, "Updated account");
      assert.equal(count(db, "workspace_audit_events"), 1);
      assert.equal(db.prepare("SELECT state FROM idempotency_keys").get().state, "completed");
      assert.equal(count(db, "workspace_write_guards"), 0);
    } finally { db.close(); }
  });

  it("replays the exact response without duplicating audit or revision changes", async () => {
    const db = seed();
    try {
      const d1 = createD1(db);
      const args = request({ db: d1 });
      const first = await updateWorkspaceRecord(args);
      const second = await updateWorkspaceRecord(args);
      assert.deepEqual(second, { replayed: true, response: first.response });
      assert.equal(db.prepare("SELECT revision FROM workspace_records").get().revision, 2);
      assert.equal(count(db, "workspace_audit_events"), 1);
    } finally { db.close(); }
  });

  it("rejects reuse of an idempotency key with a different request body", async () => {
    const db = seed();
    try {
      const d1 = createD1(db);
      await updateWorkspaceRecord(request({ db: d1 }));
      await assert.rejects(
        updateWorkspaceRecord(request({ db: d1, payload: { id: "account-1", name: "Different" } })),
        error => error.code === "idempotency_conflict" && error.status === 409
      );
    } finally { db.close(); }
  });

  it("rejects stale revisions before writing", async () => {
    const db = seed();
    try {
      await assert.rejects(
        updateWorkspaceRecord(request({ db: createD1(db), expectedRevision: 2 })),
        error => error.code === "revision_conflict" && error.status === 409
      );
      assert.equal(count(db, "idempotency_keys"), 0);
      assert.equal(count(db, "workspace_audit_events"), 0);
    } finally { db.close(); }
  });

  it("rejects viewer writes", async () => {
    const db = seed();
    try {
      db.prepare("UPDATE workspace_memberships SET role='viewer' WHERE principal_id='principal-test'").run();
      await assert.rejects(
        updateWorkspaceRecord(request({ db: createD1(db) })),
        error => error.code === "workspace_forbidden" && error.status === 403
      );
      assert.equal(count(db, "idempotency_keys"), 0);
    } finally { db.close(); }
  });

  it("rolls back if membership is revoked after preflight but before the batch", async () => {
    const db = seed();
    try {
      const d1 = createD1(db, database => {
        database.prepare("DELETE FROM workspace_memberships WHERE workspace_id='ws-test' AND principal_id='principal-test'").run();
      });
      await assert.rejects(updateWorkspaceRecord(request({ db: d1 })), /workspace write precondition failed/);
      assert.equal(db.prepare("SELECT revision FROM workspace_records").get().revision, 1);
      assert.equal(count(db, "idempotency_keys"), 0);
      assert.equal(count(db, "workspace_audit_events"), 0);
      assert.equal(count(db, "workspace_write_guards"), 0);
    } finally { db.close(); }
  });

  it("rolls back the record and idempotency claim if audit insertion fails", async () => {
    const db = seed();
    try {
      const d1 = createD1(db);
      await updateWorkspaceRecord(request({ db: d1 }));
      await assert.rejects(
        updateWorkspaceRecord(request({
          db: d1,
          expectedRevision: 2,
          idempotencyKey: "request-2",
          eventId: "event-1",
          payload: { id: "account-1", name: "Must roll back" }
        })),
        /UNIQUE constraint failed/
      );
      assert.equal(db.prepare("SELECT revision FROM workspace_records").get().revision, 2);
      assert.equal(count(db, "idempotency_keys"), 1);
      assert.equal(count(db, "workspace_write_guards"), 0);
      assert.equal(count(db, "workspace_audit_events"), 1);
    } finally { db.close(); }
  });

  it("enforces append-only audit events at the database layer", async () => {
    const db = seed();
    try {
      await updateWorkspaceRecord(request({ db: createD1(db) }));
      assert.throws(() => db.prepare("UPDATE workspace_audit_events SET event_json='{}' WHERE event_id='event-1'").run(), /append-only/);
      assert.throws(() => db.prepare("DELETE FROM workspace_audit_events WHERE event_id='event-1'").run(), /append-only/);
    } finally { db.close(); }
  });

  it("rejects a write when another change advances the workspace after preflight", async () => {
    const db = seed();
    try {
      const d1 = createD1(db, database => {
        database.prepare("UPDATE workspaces SET revision = revision + 1 WHERE id='ws-test'").run();
      });
      await assert.rejects(updateWorkspaceRecord(request({ db: d1 })), /workspace write precondition failed/);
      assert.equal(db.prepare("SELECT revision FROM workspace_records").get().revision, 1);
      assert.equal(db.prepare("SELECT revision FROM workspaces WHERE id='ws-test'").get().revision, 2);
      assert.equal(count(db, "idempotency_keys"), 0);
      assert.equal(count(db, "workspace_audit_events"), 0);
      assert.equal(count(db, "workspace_write_guards"), 0);
    } finally { db.close(); }
  });

  it("rejects a stale expected revision at the database guard", () => {
    const db = seed();
    try {
      db.prepare(`INSERT INTO idempotency_keys
        (workspace_id,principal_id,idempotency_key,operation,request_hash,state,response_json,created_at,expires_at)
        VALUES ('ws-test','principal-test','stale-key','record.update',?,'processing',NULL,'t0','t1')`)
        .run("a".repeat(64));
      assert.throws(() => db.prepare(`INSERT INTO workspace_write_guards
        (workspace_id,principal_id,idempotency_key,request_hash,collection,record_id,expected_revision,event_id,valid,created_at)
        VALUES ('ws-test','principal-test','stale-key',?,'accounts','account-1',2,'stale-event',1,'t0')`)
        .run("a".repeat(64)), /workspace write precondition failed/);
      assert.equal(db.prepare("SELECT revision FROM workspace_records").get().revision, 1);
      assert.equal(count(db, "workspace_write_guards"), 0);
      assert.equal(count(db, "workspace_audit_events"), 0);
    } finally { db.close(); }
  });
});
