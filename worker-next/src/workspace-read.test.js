import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFile } from "node:fs/promises";
import { VERIFIED_PRINCIPAL_ISSUER } from "./workspace-access.js";
import { readWorkspaceSnapshot } from "./workspace-read.js";

const migration = await readFile(new URL("../migrations/0001_workspace_storage.sql", import.meta.url), "utf8");
const migration2 = await readFile(new URL("../migrations/0002_atomic_record_updates.sql", import.meta.url), "utf8");
const migration3 = await readFile(new URL("../migrations/0003_workspace_revision_guard.sql", import.meta.url), "utf8");
const principal = { issuer: VERIFIED_PRINCIPAL_ISSUER, id: "principal-read-test" };

function seed() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(migration);
  db.exec(migration2);
  db.exec(migration3);
  db.prepare("INSERT INTO workspaces (id,name,created_at,updated_at) VALUES ('ws-read','Synthetic','t0','t0')").run();
  db.prepare("INSERT INTO workspace_memberships (workspace_id,principal_id,role,created_at) VALUES ('ws-read','principal-read-test','owner','t0')").run();
  db.prepare("INSERT INTO workspace_records (workspace_id,collection,record_id,payload_json,revision,created_at,updated_at) VALUES ('ws-read','accounts','account-1',?,2,'t0','t1')")
    .run(JSON.stringify({ id: "account-1", name: "Main", accountType: "Bank" }));
  db.prepare("INSERT INTO workspace_records (workspace_id,collection,record_id,payload_json,revision,created_at,updated_at) VALUES ('ws-read','transactions','tx-1',?,1,'t0','t0')")
    .run(JSON.stringify({ id: "tx-1", accountId: "account-1", kind: "Expense", amount: 10, date: "2026-12-27" }));
  db.prepare("INSERT INTO workspace_settings (workspace_id,setting_key,value_json,updated_at) VALUES ('ws-read','brokerCashAccountIds','[]','t0')")
    .run();
  return db;
}

function createD1(db) {
  let batches = 0;
  return {
    get batches() { return batches; },
    prepare(sql) {
      return {
        bind(...values) {
          return {
            all() {
              const result = db.prepare(sql).all(...values);
              return { success: true, results: result };
            }
          };
        }
      };
    },
    async batch(statements) {
      batches += 1;
      db.exec("BEGIN");
      try {
        const result = statements.map(item => item.all());
        db.exec("COMMIT");
        return result;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    }
  };
}

describe("consistent workspace snapshot reads", () => {
  it("reads records, settings, revisions and diagnostics in one D1 batch", async () => {
    const db = seed();
    try {
      const d1 = createD1(db);
      const snapshot = await readWorkspaceSnapshot({ db: d1, principal, workspaceId: "ws-read" });
      assert.equal(d1.batches, 1);
      assert.equal(snapshot.role, "owner");
      assert.equal(snapshot.workspaceRevision, 1);
      assert.equal(snapshot.collections.accounts.length, 1);
      assert.equal(snapshot.collections.transactions.length, 1);
      assert.equal(snapshot.settings.brokerCashAccountIds.length, 0);
      assert.equal(snapshot.revisions["accounts:account-1"], 2);
      assert.equal(snapshot.diagnostics.valid, true);
      assert.deepEqual(snapshot.diagnostics.structural, []);
      assert.deepEqual(snapshot.diagnostics.financial, []);
    } finally {
      db.close();
    }
  });

  it("returns financial and structural diagnostics without mutating stored data", async () => {
    const db = seed();
    try {
      db.prepare("INSERT INTO workspace_records (workspace_id,collection,record_id,payload_json,revision,created_at,updated_at) VALUES ('ws-read','transactions','tx-2',?,1,'t0','t0')")
        .run(JSON.stringify({ id: "tx-2", accountId: "missing-account", kind: "Expense", amount: -10, date: "2026-12-27" }));
      const before = db.prepare("SELECT count(*) AS count FROM workspace_records").get().count;
      const snapshot = await readWorkspaceSnapshot({ db: createD1(db), principal, workspaceId: "ws-read" });
      assert.equal(snapshot.diagnostics.valid, false);
      assert.ok(snapshot.diagnostics.structural.some(issue => issue.code === "dangling_reference"));
      assert.ok(snapshot.diagnostics.financial.length > 0);
      assert.equal(db.prepare("SELECT count(*) AS count FROM workspace_records").get().count, before);
    } finally {
      db.close();
    }
  });

  it("denies non-members and viewers only receive read access", async () => {
    const db = seed();
    try {
      db.prepare("UPDATE workspace_memberships SET role='viewer' WHERE principal_id='principal-read-test'").run();
      const snapshot = await readWorkspaceSnapshot({ db: createD1(db), principal, workspaceId: "ws-read" });
      assert.equal(snapshot.role, "viewer");
      await assert.rejects(
        readWorkspaceSnapshot({ db: createD1(db), principal: { ...principal, id: "not-a-member" }, workspaceId: "ws-read" }),
        error => error.code === "workspace_forbidden" && error.status === 403
      );
    } finally {
      db.close();
    }
  });

  it("fails closed on corrupt stored JSON", async () => {
    const db = seed();
    try {
      // Bypass the schema CHECK only to simulate legacy/corrupt storage on disk.
      db.exec("PRAGMA ignore_check_constraints = ON;");
      db.prepare("DELETE FROM workspace_records WHERE workspace_id='ws-read' AND collection='accounts' AND record_id='account-1'").run();
      db.prepare("INSERT INTO workspace_records (workspace_id,collection,record_id,payload_json,revision,created_at,updated_at) VALUES ('ws-read','accounts','account-1','not-json',2,'t0','t1')").run();
      await assert.rejects(
        readWorkspaceSnapshot({ db: createD1(db), principal, workspaceId: "ws-read" }),
        error => error.code === "storage_corrupt" && error.status === 500
      );
    } finally {
      db.close();
    }
  });
});
