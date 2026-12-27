import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFile } from "node:fs/promises";
import { VERIFIED_PRINCIPAL_ISSUER } from "./workspace-access.js";
import { mutateWorkspace } from "./workspace-mutation.js";
import { updateWorkspaceRecord } from "./workspace-write.js";

const migrations = await Promise.all([1,2,3,4].map(n =>
  readFile(new URL(`../migrations/000${n}_${[
    "workspace_storage.sql",
    "atomic_record_updates.sql",
    "workspace_revision_guard.sql",
    "atomic_workspace_mutations.sql"
  ][n-1]}`, import.meta.url), "utf8")
));
const principal = { issuer: VERIFIED_PRINCIPAL_ISSUER, id: "principal-mutation-test" };
const base = {
  principal, workspaceId: "ws-mutation", expectedWorkspaceRevision: 1,
  idempotencyKey: "mutation-1", now: "2026-12-27T10:00:00.000Z",
  expiresAt: "2026-12-28T10:00:00.000Z"
};

function createD1(db, beforeBatch) {
  return {
    prepare(sql) {
      return { bind(...values) {
        return {
          first() { return db.prepare(sql).get(...values) ?? null; },
          all() { return { success: true, results: db.prepare(sql).all(...values) }; },
          run() { return db.prepare(sql).run(...values); },
          isRead: sql.trimStart().toUpperCase().startsWith("SELECT")
        };
      }};
    },
    async batch(items) {
      await beforeBatch?.(db);
      db.exec("BEGIN IMMEDIATE");
      try {
        const result = items.map(item => item.isRead ? item.all() : item.run());
        db.exec("COMMIT");
        return result;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    }
  };
}
function seed(beforeBatch) {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys=ON;");
  for (const migration of migrations.slice(0, 3)) db.exec(migration);
  db.prepare("INSERT INTO workspaces (id,name,created_at,updated_at) VALUES ('ws-mutation','Synthetic','t0','t0')").run();
  db.prepare("INSERT INTO workspace_memberships (workspace_id,principal_id,role,created_at) VALUES ('ws-mutation','principal-mutation-test','owner','t0')").run();
  db.prepare("INSERT INTO workspace_records (workspace_id,collection,record_id,payload_json,revision,created_at,updated_at) VALUES ('ws-mutation','accounts','account-1',?,1,'t0','t0')")
    .run(JSON.stringify({ id: "account-1", name: "Original" }));
  db.prepare("INSERT INTO workspace_records (workspace_id,collection,record_id,payload_json,revision,created_at,updated_at) VALUES ('ws-mutation','accounts','account-2',?,1,'t0','t0')")
    .run(JSON.stringify({ id: "account-2", name: "Second" }));
  db.exec(migrations[3]);
  return { db, d1: createD1(db, beforeBatch) };
}
const count = (db, table) => db.prepare(`SELECT count(*) AS n FROM ${table}`).get().n;

describe("atomic multi-record workspace mutation", () => {
  it("validates and commits multiple records, audit events and one workspace revision atomically", async () => {
    const { db, d1 } = seed();
    try {
      const result = await mutateWorkspace({ ...base, db: d1, changes: [
        { operation: "update", collection: "accounts", recordId: "account-1", expectedRevision: 1,
          payload: { id: "account-1", name: "Updated" } },
        { operation: "insert", collection: "accounts", recordId: "account-3", expectedRevision: 0,
          payload: { id: "account-3", name: "New" } }
      ]});
      assert.equal(result.replayed, false);
      assert.equal(result.response.workspaceRevision, 2);
      assert.equal(db.prepare("SELECT revision FROM workspaces WHERE id='ws-mutation'").get().revision, 2);
      assert.equal(db.prepare("SELECT revision FROM workspace_records WHERE record_id='account-1'").get().revision, 2);
      assert.equal(db.prepare("SELECT revision FROM workspace_records WHERE record_id='account-3'").get().revision, 1);
      assert.equal(count(db, "workspace_audit_events"), 2);
      assert.equal(db.prepare("SELECT state FROM idempotency_keys").get().state, "completed");
      assert.equal(count(db, "workspace_mutation_guards"), 0);
      assert.equal(count(db, "workspace_mutation_items"), 0);
    } finally { db.close(); }
  });

  it("replays an identical mutation without repeating records or audit", async () => {
    const { db, d1 } = seed();
    try {
      const args = { ...base, db: d1, changes: [
        { operation: "update", collection: "accounts", recordId: "account-1", expectedRevision: 1,
          payload: { id: "account-1", name: "Updated" } }
      ]};
      const first = await mutateWorkspace(args);
      const second = await mutateWorkspace(args);
      assert.deepEqual(second, { replayed: true, response: first.response });
      assert.equal(count(db, "workspace_audit_events"), 1);
      assert.equal(db.prepare("SELECT revision FROM workspaces").get().revision, 2);
    } finally { db.close(); }
  });

  it("rejects an invalid candidate workspace before any durable write", async () => {
    const { db, d1 } = seed();
    try {
      await assert.rejects(mutateWorkspace({ ...base, db: d1, changes: [
        { operation: "insert", collection: "transactions", recordId: "tx-1", expectedRevision: 0,
          payload: { id: "tx-1", accountId: "missing-account", amount: 100, type: "expense" } }
      ]}), error => error.code === "workspace_validation_failed" && error.status === 422);
      assert.equal(count(db, "idempotency_keys"), 0);
      assert.equal(count(db, "workspace_audit_events"), 0);
      assert.equal(db.prepare("SELECT revision FROM workspaces").get().revision, 1);
    } finally { db.close(); }
  });

  it("rejects a workspace revision race and rolls back every mutation effect", async () => {
    let batches = 0;
    const { db, d1 } = seed(async database => {
      batches += 1;
      if (batches === 2) {
        await updateWorkspaceRecord({
          db: createD1(database), principal, workspaceId: "ws-mutation",
          collection: "accounts", recordId: "account-2",
          payload: { id: "account-2", name: "Concurrent legitimate update" },
          expectedRevision: 1, idempotencyKey: "race-other", eventId: "race-event",
          now: "2026-12-27T10:00:01.000Z", expiresAt: "2026-12-28T10:00:01.000Z"
        });
      }
    });
    try {
      await assert.rejects(mutateWorkspace({ ...base, db: d1, changes: [
        { operation: "update", collection: "accounts", recordId: "account-1", expectedRevision: 1,
          payload: { id: "account-1", name: "Must not persist" } }
      ]}));
      assert.equal(db.prepare("SELECT payload_json FROM workspace_records WHERE record_id='account-1'").get().payload_json,
        JSON.stringify({ id: "account-1", name: "Original" }));
      assert.equal(count(db, "idempotency_keys"), 1);
      assert.equal(db.prepare("SELECT idempotency_key FROM idempotency_keys").get().idempotency_key, "race-other");
      assert.equal(count(db, "workspace_audit_events"), 1);
      assert.equal(count(db, "workspace_mutation_guards"), 0);
      assert.equal(db.prepare("SELECT revision FROM workspaces").get().revision, 2);
    } finally { db.close(); }
  });
});
