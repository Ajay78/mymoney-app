import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFile } from "node:fs/promises";
import { VERIFIED_PRINCIPAL_ISSUER } from "./workspace-access.js";
import { mutateWorkspace } from "./workspace-mutation.js";

const migrations = await Promise.all([1,2,3,4,5,6,7].map(n => readFile(
  new URL("../migrations/000" + n + "_" + [
    "workspace_storage.sql",
    "atomic_record_updates.sql",
    "workspace_revision_guard.sql",
    "atomic_workspace_mutations.sql",
    "passkey_auth.sql",
    "auth_rate_limits.sql",
    "atomic_workspace_settings.sql"
  ][n-1], import.meta.url), "utf8"
)));
const principal = { issuer: VERIFIED_PRINCIPAL_ISSUER, id: "principal-settings-test" };

function seed() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys=ON;");
  for (const migration of migrations) db.exec(migration);
  db.prepare("INSERT INTO workspaces (id,name,created_at,updated_at) VALUES ('ws-settings','Synthetic','t0','t0')").run();
  db.prepare("INSERT INTO workspace_memberships (workspace_id,principal_id,role,created_at) VALUES ('ws-settings','principal-settings-test','owner','t0')").run();
  const d1 = {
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
  return { db, d1 };
}
const base = {
  principal, workspaceId: "ws-settings", expectedWorkspaceRevision: 1,
  now: "2026-12-27T10:00:00.000Z", expiresAt: "2026-12-28T10:00:00.000Z",
  changes: []
};

describe("atomic workspace settings mutations", () => {
  it("writes a setting, audit event and workspace revision in one atomic mutation", async () => {
    const { db, d1 } = seed();
    try {
      const args = { ...base, db: d1, idempotencyKey: "setting-upsert-1", settingsChanges: [
        { key: "brokerCashAccountIds", operation: "upsert", expectedPresent: false, value: [] }
      ]};
      const result = await mutateWorkspace(args);
      assert.equal(result.response.workspaceRevision, 2);
      assert.deepEqual(db.prepare("SELECT value_json FROM workspace_settings WHERE setting_key='brokerCashAccountIds'").get(), { value_json: "[]" });
      assert.equal(db.prepare("SELECT count(*) AS n FROM workspace_audit_events").get().n, 1);
      assert.equal(db.prepare("SELECT count(*) AS n FROM workspace_mutation_settings WHERE applied=1").get().n, 1);
      assert.equal(db.prepare("SELECT revision FROM workspaces WHERE id='ws-settings'").get().revision, 2);
      const replay = await mutateWorkspace(args);
      assert.equal(replay.replayed, true);
      assert.equal(db.prepare("SELECT count(*) AS n FROM workspace_audit_events").get().n, 1);
    } finally { db.close(); }
  });

  it("deletes a setting only when its expected value still matches", async () => {
    const { db, d1 } = seed();
    try {
      await mutateWorkspace({ ...base, db: d1, idempotencyKey: "setting-create", settingsChanges: [
        { key: "brokerCashAccountIds", operation: "upsert", expectedPresent: false, value: [] }
      ]});
      await assert.rejects(mutateWorkspace({
        ...base, db: d1, expectedWorkspaceRevision: 2, idempotencyKey: "setting-stale",
        settingsChanges: [{ key: "brokerCashAccountIds", operation: "delete", expectedPresent: true, expectedValue: ["stale"] }]
      }), error => error.code === "revision_conflict" && error.status === 409);
      const deleted = await mutateWorkspace({
        ...base, db: d1, expectedWorkspaceRevision: 2, idempotencyKey: "setting-delete",
        settingsChanges: [{ key: "brokerCashAccountIds", operation: "delete", expectedPresent: true, expectedValue: [] }]
      });
      assert.equal(deleted.response.workspaceRevision, 3);
      assert.equal(db.prepare("SELECT count(*) AS n FROM workspace_settings WHERE setting_key='brokerCashAccountIds'").get().n, 0);
      assert.equal(db.prepare("SELECT count(*) AS n FROM workspace_audit_events").get().n, 2);
    } finally { db.close(); }
  });
});
