import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";

const migration = await readFile(new URL("../migrations/0005_passkey_auth.sql", import.meta.url), "utf8");

describe("My Money single-owner passkey persistence migration 0005", () => {
  it("creates isolated owner, credential, challenge, session and recovery tables", () => {
    const db = new DatabaseSync(":memory:");
    try {
      db.exec("PRAGMA foreign_keys=ON;");
      db.exec(migration);
      const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all().map(x => x.name);
      assert.deepEqual(tables, ["auth_challenges","auth_owner","auth_recovery_verifiers","auth_sessions","passkey_credentials"]);
    } finally { db.close(); }
  });

  it("permits one immutable owner and rejects a second owner", () => {
    const db = new DatabaseSync(":memory:");
    try {
      db.exec(migration);
      db.prepare("INSERT INTO auth_owner(owner_id,created_at) VALUES (?,?)").run("owner-1","t0");
      assert.throws(() => db.prepare("INSERT INTO auth_owner(owner_id,created_at) VALUES (?,?)").run("owner-2","t1"));
      assert.throws(() => db.prepare("UPDATE auth_owner SET owner_id='owner-2' WHERE owner_id='owner-1'").run());
    } finally { db.close(); }
  });

  it("stores only verifier hashes and public keys, enforces expiry and immutable credential keys", () => {
    const db = new DatabaseSync(":memory:");
    try {
      db.exec(migration);
      db.prepare("INSERT INTO auth_owner(owner_id,created_at) VALUES ('owner-1','t0')").run();
      db.prepare("INSERT INTO passkey_credentials(credential_id,owner_id,public_key,created_at) VALUES ('cred-1','owner-1',X'0102','t0')").run();
      assert.throws(() => db.prepare("UPDATE passkey_credentials SET public_key=X'0304' WHERE credential_id='cred-1'").run());
      assert.throws(() => db.prepare("DELETE FROM passkey_credentials WHERE credential_id='cred-1'").run());
      assert.throws(() => db.prepare("INSERT INTO auth_recovery_verifiers(verifier_id,owner_id,verifier_hash,created_at,expires_at) VALUES ('r1','owner-1',?,'t2','t1')").run("a".repeat(64)));
    } finally { db.close(); }
  });

  it("binds short-lived challenges to ceremony, RP ID and exact origin and prevents reuse", () => {
    const db = new DatabaseSync(":memory:");
    try {
      db.exec(migration);
      db.prepare("INSERT INTO auth_challenges(challenge_id,challenge_hash,ceremony,rp_id,origin,created_at,expires_at) VALUES ('c1',?,'authentication','staging.example.com','https://staging.example.com','t0','t1')").run("b".repeat(64));
      db.prepare("UPDATE auth_challenges SET consumed_at='t0' WHERE challenge_id='c1'").run();
      assert.throws(() => db.prepare("UPDATE auth_challenges SET consumed_at='t2' WHERE challenge_id='c1'").run());
    } finally { db.close(); }
  });

  it("supports revocable opaque sessions with bounded idle and absolute expiry", () => {
    const db = new DatabaseSync(":memory:");
    try {
      db.exec(migration);
      db.prepare("INSERT INTO auth_owner(owner_id,created_at) VALUES ('owner-1','t0')").run();
      db.prepare("INSERT INTO auth_sessions(session_hash,owner_id,created_at,last_seen_at,idle_expires_at,absolute_expires_at) VALUES (?,'owner-1','t0','t0','t1','t2')").run("c".repeat(64));
      db.prepare("UPDATE auth_sessions SET revoked_at='t1' WHERE session_hash=?").run("c".repeat(64));
      assert.throws(() => db.prepare("DELETE FROM auth_sessions WHERE session_hash=?").run("c".repeat(64)));
    } finally { db.close(); }
  });
});
