import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFile } from "node:fs/promises";
import { VERIFIED_PRINCIPAL_ISSUER } from "./workspace-access.js";
import { handleWorkspaceRequest } from "./workspace-routes.js";
import { readWorkspaceSnapshot, readWorkspaceAuditEvents } from "./workspace-read.js";
import { mutateWorkspace } from "./workspace-mutation.js";
import { readWorkspaceIdempotencyResult } from "./workspace-idempotency.js";

const migrations = await Promise.all([
  "0001_workspace_storage.sql",
  "0002_atomic_record_updates.sql",
  "0003_workspace_revision_guard.sql",
  "0004_atomic_workspace_mutations.sql",
  "0005_passkey_auth.sql",
  "0006_auth_rate_limits.sql",
  "0007_atomic_workspace_settings.sql",
  "0008_workspace_mutation_fences.sql"
].map(name => readFile(new URL("../migrations/" + name, import.meta.url), "utf8")));

const origin = "https://staging.example.test";
const session = "A".repeat(43);
const csrf = "synthetic-csrf-token";
const principal = Object.freeze({ issuer: VERIFIED_PRINCIPAL_ISSUER, id: "owner-import-e2e" });
const workspaceId = "workspace-import-e2e";
const idempotencyKey = "legacy-import-e2e-key";
const headers = {
  Origin: origin,
  Cookie: "__Host-mymoney_session=" + session + "; __Host-mymoney_csrf=" + csrf,
  "X-MyMoney-CSRF": csrf,
  "CF-Connecting-IP": "192.0.2.45",
  "Content-Type": "application/json"
};

function createD1(db) {
  return {
    prepare(sql) {
      return {
        bind(...values) {
          return {
            first() { return db.prepare(sql).get(...values) ?? null; },
            all() { return { success: true, results: db.prepare(sql).all(...values) }; },
            run() { return db.prepare(sql).run(...values); },
            isRead: sql.trimStart().toUpperCase().startsWith("SELECT")
          };
        }
      };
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
}

function setup() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys=ON;");
  for (const migration of migrations.slice(0, 3)) sqlite.exec(migration);
  sqlite.prepare("INSERT INTO workspaces (id,name,created_at,updated_at) VALUES (?,?,?,?)")
    .run(workspaceId, "Synthetic import recovery", "2026-12-28T03:00:00.000Z", "2026-12-28T03:00:00.000Z");
  sqlite.prepare("INSERT INTO workspace_memberships (workspace_id,principal_id,role,created_at) VALUES (?,?,?,?)")
    .run(workspaceId, principal.id, "owner", "2026-12-28T03:00:00.000Z");
  sqlite.prepare("INSERT INTO workspace_records (workspace_id,collection,record_id,payload_json,revision,created_at,updated_at) VALUES (?,?,?,?,?,?,?)")
    .run(workspaceId, "accounts", "account-import-1", JSON.stringify({ id: "account-import-1", name: "Before import" }), 1,
      "2026-12-28T03:00:00.000Z", "2026-12-28T03:00:00.000Z");
  for (const migration of migrations.slice(3)) sqlite.exec(migration);
  return { sqlite, db: createD1(sqlite) };
}

function dependencies(db, onMutation) {
  return {
    resolveVerifiedSession: async ({ sessionToken }) => sessionToken === session ? principal : null,
    consumeRateLimit: async () => ({ allowed: true }),
    readWorkspaceSnapshot: args => readWorkspaceSnapshot(args),
    mutateWorkspace: async args => {
      const result = await mutateWorkspace(args);
      return onMutation ? onMutation(result) : result;
    },
    readWorkspaceIdempotencyResult: args => readWorkspaceIdempotencyResult(args),
    readWorkspaceAuditEvents: args => readWorkspaceAuditEvents(args)
  };
}

function request(path, { method = "GET", body } = {}) {
  return new Request(origin + path, {
    method,
    headers: method === "POST" ? headers : { Origin: origin, Cookie: headers.Cookie, "CF-Connecting-IP": headers["CF-Connecting-IP"], ...(body ? { "Content-Type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
}

describe("Worker/D1 synthetic legacy-import recovery boundary", () => {
  it("recovers a committed mutation after a lost HTTP response and replays it without duplicate audit", async () => {
    const { sqlite, db } = setup();
    let loseResponse = true;
    const env = { DB: db, AUTH_ORIGIN: origin, AUTH_RP_ID: "staging.example.test" };
    const deps = dependencies(db, result => {
      if (loseResponse) {
        loseResponse = false;
        throw new Error("synthetic client response lost after D1 commit");
      }
      return result;
    });
    const mutation = {
      expectedWorkspaceRevision: 1,
      idempotencyKey,
      changes: [{
        operation: "update", collection: "accounts", recordId: "account-import-1",
        expectedRevision: 1, payload: { id: "account-import-1", name: "Imported account" }
      }]
    };
    try {
      const lost = await handleWorkspaceRequest(request("/api/workspaces/" + workspaceId + "/mutations", { method: "POST", body: mutation }), env, deps);
      assert.equal(lost.status, 500);

      const lookup = await handleWorkspaceRequest(request("/api/workspaces/" + workspaceId + "/idempotency/" + idempotencyKey), env, deps);
      assert.equal(lookup.status, 200);
      const idempotency = await lookup.json();
      assert.equal(idempotency.status, "committed");
      assert.match(idempotency.requestSha256, /^[a-f0-9]{64}$/);
      assert.equal(idempotency.response.workspaceRevision, 2);

      const read = await handleWorkspaceRequest(request("/api/workspaces/" + workspaceId), env, deps);
      assert.equal(read.status, 200);
      const snapshot = await read.json();
      assert.equal(snapshot.workspaceRevision, 2);
      assert.equal(snapshot.collections.accounts[0].name, "Imported account");

      const audit = await handleWorkspaceRequest(request("/api/workspaces/" + workspaceId + "/audit?limit=25"), env, deps);
      assert.equal(audit.status, 200);
      assert.equal((await audit.json()).events.length, 1);

      const replay = await handleWorkspaceRequest(request("/api/workspaces/" + workspaceId + "/mutations", { method: "POST", body: mutation }), env, deps);
      assert.equal(replay.status, 200);
      assert.equal((await replay.json()).replayed, true);
      assert.equal(sqlite.prepare("SELECT count(*) AS n FROM workspace_audit_events").get().n, 1);
      assert.equal(sqlite.prepare("SELECT revision FROM workspaces WHERE id=?").get(workspaceId).revision, 2);

      const conflict = await handleWorkspaceRequest(request("/api/workspaces/" + workspaceId + "/mutations", {
        method: "POST",
        body: { ...mutation, changes: [{ ...mutation.changes[0], payload: { id: "account-import-1", name: "Different request" } }] }
      }), env, deps);
      assert.equal(conflict.status, 409);
      assert.equal((await conflict.json()).error, "idempotency_conflict");
      assert.equal(sqlite.prepare("SELECT count(*) AS n FROM workspace_audit_events").get().n, 1);
    } finally {
      sqlite.close();
    }
  });

  it("keeps not-found, in-progress and expired lookup results distinct and non-terminal", async () => {
    const { sqlite, db } = setup();
    const env = { DB: db, AUTH_ORIGIN: origin, AUTH_RP_ID: "staging.example.test" };
    const deps = dependencies(db);
    try {
      const missing = await handleWorkspaceRequest(request("/api/workspaces/" + workspaceId + "/idempotency/no-such-key"), env, deps);
      assert.equal((await missing.json()).status, "not_found_now");

      sqlite.prepare("INSERT INTO idempotency_keys (workspace_id,principal_id,idempotency_key,operation,request_hash,state,response_json,created_at,expires_at) VALUES (?,?,?,?,?,?,?,?,?)")
        .run(workspaceId, principal.id, "processing-key", "workspace.mutate", "a".repeat(64), "processing", null,
          "2026-12-28T03:00:00.000Z", "2026-12-29T03:00:00.000Z");
      const processing = await handleWorkspaceRequest(request("/api/workspaces/" + workspaceId + "/idempotency/processing-key"), env, deps);
      assert.equal((await processing.json()).status, "in_progress");

      sqlite.prepare("INSERT INTO idempotency_keys (workspace_id,principal_id,idempotency_key,operation,request_hash,state,response_json,created_at,expires_at) VALUES (?,?,?,?,?,?,?,?,?)")
        .run(workspaceId, principal.id, "expired-key", "workspace.mutate", "b".repeat(64), "completed", JSON.stringify({ workspaceRevision: 2 }),
          "2026-12-26T03:00:00.000Z", "2026-12-27T03:00:00.000Z");
      const expired = await handleWorkspaceRequest(request("/api/workspaces/" + workspaceId + "/idempotency/expired-key"), env, deps);
      assert.equal((await expired.json()).status, "expired");
      assert.equal(sqlite.prepare("SELECT revision FROM workspaces WHERE id=?").get(workspaceId).revision, 1);
    } finally {
      sqlite.close();
    }
  });
});
