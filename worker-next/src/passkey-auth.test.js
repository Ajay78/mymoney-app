import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFile } from "node:fs/promises";
import { createHash, generateKeyPairSync, randomBytes, sign } from "node:crypto";
import {
  createOwnerRegistrationOptions, verifyOwnerRegistration, createAuthenticationOptions, verifyAuthentication,
  assertTrustedOrigin, consumeRateLimit, resolveVerifiedSession, revokeSession,
  sessionCookie, clearSessionCookie, PASSKEY_SESSION_COOKIE_NAME, PASSKEY_SESSION_POLICY,
  createRecoveryKit, createRecoveryRegistrationOptions, verifyRecoveryRegistration
} from "./passkey-auth.js";

const migration5 = await readFile(new URL("../migrations/0005_passkey_auth.sql", import.meta.url), "utf8");
const migration6 = await readFile(new URL("../migrations/0006_auth_rate_limits.sql", import.meta.url), "utf8");
const now = new Date("2026-12-27T10:00:00.000Z");
const env = {
  AUTH_RP_ID: "mymoney-next-staging.pages.dev",
  AUTH_ORIGIN: "https://mymoney-next-staging.pages.dev",
  AUTH_RP_NAME: "My Money Staging",
  OWNER_BOOTSTRAP_SECRET: "synthetic-only-bootstrap-secret-value-32chars"
};
const bootstrapSecret = env.OWNER_BOOTSTRAP_SECRET;

async function digest(value) {
  const bytes = new TextEncoder().encode(value);
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), b => b.toString(16).padStart(2, "0")).join("");
}
function clientData(challenge, type, origin = env.AUTH_ORIGIN) {
  const bytes = new TextEncoder().encode(JSON.stringify({ type, challenge, origin }));
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i], hb = i + 1 < bytes.length, hc = i + 2 < bytes.length;
    const b = hb ? bytes[i + 1] : 0, c = hc ? bytes[i + 2] : 0;
    out += chars[a >>> 2] + chars[((a & 3) << 4) | (b >>> 4)];
    if (hb) out += chars[((b & 15) << 2) | (c >>> 6)];
    if (hc) out += chars[c & 63];
  }
  return out;
}
function d1(db) {
  return {
    prepare(sql) {
      return {
        sql, values: [],
        bind(...values) { this.values = values; return this; },
        async first() { return db.prepare(sql).get(...this.values) ?? null; },
        async run() { const r = db.prepare(sql).run(...this.values); return { success: true, meta: { changes: Number(r.changes ?? 0) } }; },
        async all() { return { success: true, results: db.prepare(sql).all(...this.values) }; }
      };
    },
    async batch(statements) {
      db.exec("BEGIN");
      try {
        const output = statements.map(s => ({ success: true, results: db.prepare(s.sql).all(...s.values) }));
        db.exec("COMMIT");
        return output;
      } catch (error) { db.exec("ROLLBACK"); throw error; }
    }
  };
}
const engine = {
  async generateRegistrationOptions(options) {
    return { challenge: "registration-challenge-0123456789", authenticatorSelection: options.authenticatorSelection };
  },
  async verifyRegistrationResponse(args) {
    assert.equal(args.expectedChallenge, "registration-challenge-0123456789");
    assert.equal(args.expectedOrigin, env.AUTH_ORIGIN);
    assert.equal(args.expectedRPID, env.AUTH_RP_ID);
    assert.equal(args.requireUserVerification, true);
    return { verified: true, registrationInfo: {
      credential: { id: args.response.id, publicKey: new Uint8Array([1, 2, 3]), counter: 0, transports: ["internal"] },
      credentialDeviceType: "multiDevice", credentialBackedUp: true, userVerified: true
    } };
  },
  async generateAuthenticationOptions(args) {
    assert.equal(args.userVerification, "required");
    return { challenge: "authentication-challenge-0123456789" };
  },
  async verifyAuthenticationResponse(args) {
    assert.equal(args.expectedChallenge, "authentication-challenge-0123456789");
    assert.equal(args.requireUserVerification, true);
    assert.deepEqual([...args.credential.publicKey], [1, 2, 3]);
    return { verified: true, authenticationInfo: { newCounter: 1, credentialDeviceType: "multiDevice", credentialBackedUp: true, userVerified: true } };
  }
};

function cborHead(major, value) {
  if (value < 24) return Buffer.from([(major << 5) | value]);
  if (value <= 0xff) return Buffer.from([(major << 5) | 24, value]);
  if (value <= 0xffff) { const b = Buffer.alloc(3); b[0] = (major << 5) | 25; b.writeUInt16BE(value, 1); return b; }
  const b = Buffer.alloc(5); b[0] = (major << 5) | 26; b.writeUInt32BE(value, 1); return b;
}
function encodeCbor(value) {
  if (value instanceof Uint8Array || Buffer.isBuffer(value)) {
    const bytes = Buffer.from(value); return Buffer.concat([cborHead(2, bytes.length), bytes]);
  }
  if (typeof value === "string") {
    const bytes = Buffer.from(value, "utf8"); return Buffer.concat([cborHead(3, bytes.length), bytes]);
  }
  if (typeof value === "number") return value >= 0 ? cborHead(0, value) : cborHead(1, -1 - value);
  const entries = value instanceof Map ? [...value.entries()] : Object.entries(value);
  return Buffer.concat([cborHead(5, entries.length), ...entries.flatMap(([key, item]) => [encodeCbor(key), encodeCbor(item)])]);
}
function b64url(value) { return Buffer.from(value).toString("base64url"); }
function clientDataBytes(challenge, type) {
  return Buffer.from(JSON.stringify({ type, challenge, origin: env.AUTH_ORIGIN }));
}
function authenticatorData(flags, counter, extra = Buffer.alloc(0)) {
  const rpHash = createHash("sha256").update(env.AUTH_RP_ID).digest();
  const count = Buffer.alloc(4); count.writeUInt32BE(counter);
  return Buffer.concat([rpHash, Buffer.from([flags]), count, extra]);
}
function createAuthenticatorKey() {
  const pair = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const jwk = pair.publicKey.export({ format: "jwk" });
  return {
    privateKey: pair.privateKey,
    cose: encodeCbor(new Map([
      [1, 2], [3, -7], [-1, 1],
      [-2, Buffer.from(jwk.x, "base64url")],
      [-3, Buffer.from(jwk.y, "base64url")]
    ]))
  };
}

async function seedOwner(db) {
  db.prepare("INSERT INTO auth_owner (owner_id, bootstrap_verifier_hash, bootstrap_expires_at, created_at) VALUES (?, ?, ?, ?)")
    .run("owner-synthetic", await digest(bootstrapSecret), "2026-12-28T10:00:00.000Z", "2026-12-27T09:00:00.000Z");
}
async function seedCredential(db) {
  await seedOwner(db);
  db.prepare("UPDATE auth_owner SET bootstrap_verifier_hash = NULL, bootstrap_expires_at = NULL, bootstrap_consumed_at = ? WHERE owner_id = ?")
    .run("2026-12-27T09:30:00.000Z", "owner-synthetic");
  db.prepare("INSERT INTO passkey_credentials (credential_id, owner_id, public_key, sign_count, transports_json, device_type, backed_up, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .run("credential-synthetic-1", "owner-synthetic", new Uint8Array([1, 2, 3]), 0, '["internal"]', "multiDevice", 1, "2026-12-27T09:30:00.000Z");
}
function newDb() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(migration5);
  db.exec(migration6);
  return db;
}

describe("single-owner WebAuthn ceremony and session service", () => {
  it("creates platform-only registration options and stores a hashed short-lived challenge", async () => {
    const db = newDb(); await seedOwner(db);
    try {
      const created = await createOwnerRegistrationOptions({ db: d1(db), env, bootstrapSecret, now, engine });
      assert.equal(created.options.authenticatorSelection.authenticatorAttachment, "platform");
      const row = db.prepare("SELECT ceremony, challenge_hash, origin, rp_id, expires_at FROM auth_challenges WHERE challenge_id = ?").get(created.challengeId);
      assert.equal(row.ceremony, "registration");
      assert.equal(row.challenge_hash, await digest(created.options.challenge));
      assert.equal(row.origin, env.AUTH_ORIGIN);
      assert.equal(row.rp_id, env.AUTH_RP_ID);
      assert.equal(row.expires_at, "2026-12-27T10:05:00.000Z");
    } finally { db.close(); }
  });

  it("verifies first enrollment, consumes bootstrap, and stores only a hashed opaque session", async () => {
    const db = newDb(); await seedOwner(db);
    try {
      const api = d1(db);
      const options = await createOwnerRegistrationOptions({ db: api, env, bootstrapSecret, now, engine });
      const result = await verifyOwnerRegistration({
        db: api, env, bootstrapSecret, challengeId: options.challengeId,
        response: { id: "credential-synthetic-1", response: { clientDataJSON: clientData(options.options.challenge, "webauthn.create") } },
        now, engine
      });
      assert.equal(result.ownerId, "owner-synthetic");
      assert.equal(db.prepare("SELECT count(*) AS n FROM passkey_credentials").get().n, 1);
      const owner = db.prepare("SELECT bootstrap_verifier_hash, bootstrap_expires_at, bootstrap_consumed_at FROM auth_owner").get();
      assert.equal(owner.bootstrap_verifier_hash, null);
      assert.equal(owner.bootstrap_expires_at, null);
      assert.equal(owner.bootstrap_consumed_at, now.toISOString());
      const storedHash = db.prepare("SELECT session_hash FROM auth_sessions").get().session_hash;
      assert.equal(storedHash, await digest(result.sessionToken));
      assert.notEqual(storedHash, result.sessionToken);
    } finally { db.close(); }
  });

  it("rolls back owner enrolment if the recovery kit cannot be persisted", async () => {
    const db = newDb(); await seedOwner(db);
    try {
      db.exec("CREATE TRIGGER reject_recovery_insert BEFORE INSERT ON auth_recovery_verifiers BEGIN SELECT RAISE(ABORT, 'synthetic recovery storage failure'); END;");
      const api = d1(db);
      const options = await createOwnerRegistrationOptions({ db: api, env, bootstrapSecret, now, engine });
      await assert.rejects(verifyOwnerRegistration({
        db: api, env, bootstrapSecret, challengeId: options.challengeId,
        response: { id: "credential-synthetic-atomic", response: { clientDataJSON: clientData(options.options.challenge, "webauthn.create") } },
        now, engine
      }));
      assert.equal(db.prepare("SELECT count(*) AS n FROM passkey_credentials").get().n, 0);
      assert.equal(db.prepare("SELECT count(*) AS n FROM auth_sessions").get().n, 0);
      assert.equal(db.prepare("SELECT count(*) AS n FROM auth_recovery_verifiers").get().n, 0);
      const owner = db.prepare("SELECT bootstrap_verifier_hash, bootstrap_consumed_at FROM auth_owner").get();
      assert.ok(owner.bootstrap_verifier_hash);
      assert.equal(owner.bootstrap_consumed_at, null);
    } finally { db.close(); }
  });

  it("consumes recovery once and atomically rotates credentials, recovery code and session", async () => {
    const db = newDb(); await seedCredential(db);
    try {
      const api = d1(db), oldToken = "O".repeat(43);
      db.prepare("INSERT INTO auth_sessions (session_hash, owner_id, created_at, last_seen_at, idle_expires_at, absolute_expires_at) VALUES (?, ?, ?, ?, ?, ?)")
        .run(await digest(oldToken), "owner-synthetic", "2026-12-27T09:40:00.000Z", "2026-12-27T09:40:00.000Z", "2027-01-03T09:40:00.000Z", "2027-01-26T09:40:00.000Z");
      const recoveryCode = await createRecoveryKit({ db: api, ownerId: "owner-synthetic", now });
      const options = await createRecoveryRegistrationOptions({ db: api, env, recoveryCode, now, engine });
      const recovered = await verifyRecoveryRegistration({
        db: api, env, recoveryCode, challengeId: options.challengeId,
        response: { id: "credential-synthetic-replacement", response: { clientDataJSON: clientData(options.options.challenge, "webauthn.create") } },
        now, engine
      });
      assert.equal(recovered.credentialId, "credential-synthetic-replacement");
      assert.notEqual(recovered.recoveryCode, recoveryCode);
      assert.equal(db.prepare("SELECT revoked_at FROM passkey_credentials WHERE credential_id = ?").get("credential-synthetic-1").revoked_at, now.toISOString());
      assert.equal(db.prepare("SELECT count(*) AS n FROM passkey_credentials WHERE revoked_at IS NULL").get().n, 1);
      assert.equal(db.prepare("SELECT revoked_at FROM auth_sessions WHERE session_hash = ?").get(await digest(oldToken)).revoked_at, now.toISOString());
      assert.equal(db.prepare("SELECT session_hash FROM auth_sessions WHERE revoked_at IS NULL").get().session_hash, await digest(recovered.sessionToken));
      assert.deepEqual(await resolveVerifiedSession({ db: api, sessionToken: oldToken, now }), null);
      assert.deepEqual(await resolveVerifiedSession({ db: api, sessionToken: recovered.sessionToken, now }),
        { issuer: "mymoney-next-verified-session", id: "owner-synthetic" });
      await assert.rejects(createRecoveryRegistrationOptions({ db: api, env, recoveryCode, now, engine }), error => error.code === "recovery_invalid");
      const replacementOptions = await createRecoveryRegistrationOptions({ db: api, env, recoveryCode: recovered.recoveryCode, now, engine });
      assert.ok(replacementOptions.challengeId);
    } finally { db.close(); }
  });

  it("rejects wrong origin, expired challenge, and reused bootstrap", async () => {
    const db = newDb(); await seedOwner(db);
    try {
      const api = d1(db);
      const options = await createOwnerRegistrationOptions({ db: api, env, bootstrapSecret, now, engine });
      await assert.rejects(verifyOwnerRegistration({
        db: api, env, bootstrapSecret, challengeId: options.challengeId,
        response: { id: "credential-synthetic-1", response: { clientDataJSON: clientData(options.options.challenge, "webauthn.create", "https://evil.example") } },
        now, engine
      }), e => e.code === "challenge_invalid");
      await verifyOwnerRegistration({
        db: api, env, bootstrapSecret, challengeId: options.challengeId,
        response: { id: "credential-synthetic-1", response: { clientDataJSON: clientData(options.options.challenge, "webauthn.create") } },
        now, engine
      });
      await assert.rejects(verifyOwnerRegistration({
        db: api, env, bootstrapSecret, challengeId: options.challengeId,
        response: { id: "credential-synthetic-1", response: { clientDataJSON: clientData(options.options.challenge, "webauthn.create") } },
        now, engine
      }), e => e.code === "bootstrap_invalid");
    } finally { db.close(); }

    const expiredDb = newDb(); await seedOwner(expiredDb);
    try {
      const api = d1(expiredDb);
      const options = await createOwnerRegistrationOptions({ db: api, env, bootstrapSecret, now, engine });
      await assert.rejects(verifyOwnerRegistration({
        db: api, env, bootstrapSecret, challengeId: options.challengeId,
        response: { id: "credential-synthetic-1", response: { clientDataJSON: clientData(options.options.challenge, "webauthn.create") } },
        now: new Date("2026-12-27T10:06:00.000Z"), engine
      }), e => e.code === "challenge_invalid");
    } finally { expiredDb.close(); }
  });

  it("verifies discoverable login, updates the counter, and revokes server-side sessions", async () => {
    const db = newDb(); await seedCredential(db);
    try {
      const api = d1(db);
      const oldToken = "B".repeat(43);
      db.prepare("INSERT INTO auth_sessions (session_hash, owner_id, created_at, last_seen_at, idle_expires_at, absolute_expires_at) VALUES (?, ?, ?, ?, ?, ?)")
        .run(await digest(oldToken), "owner-synthetic", "2026-12-27T09:40:00.000Z", "2026-12-27T09:40:00.000Z", "2027-01-03T09:40:00.000Z", "2027-01-26T09:40:00.000Z");
      const options = await createAuthenticationOptions({ db: api, env, now, engine });
      const login = await verifyAuthentication({
        db: api, env, challengeId: options.challengeId,
        response: { id: "credential-synthetic-1", response: { clientDataJSON: clientData(options.options.challenge, "webauthn.get") } },
        now, engine
      });
      assert.equal(db.prepare("SELECT sign_count FROM passkey_credentials").get().sign_count, 1);
      assert.equal(db.prepare("SELECT revoked_at FROM auth_sessions WHERE session_hash = ?").get(await digest(oldToken)).revoked_at, now.toISOString());
      assert.equal(await resolveVerifiedSession({ db: api, sessionToken: oldToken, now }), null);
      assert.deepEqual(await resolveVerifiedSession({ db: api, sessionToken: login.sessionToken, now }),
        { issuer: "mymoney-next-verified-session", id: "owner-synthetic" });
      assert.equal(await revokeSession({ db: api, sessionToken: login.sessionToken, now }), true);
      assert.equal(await resolveVerifiedSession({ db: api, sessionToken: login.sessionToken, now }), null);
      await assert.rejects(verifyAuthentication({
        db: api, env, challengeId: options.challengeId,
        response: { id: "credential-synthetic-1", response: { clientDataJSON: clientData(options.options.challenge, "webauthn.get") } },
        now, engine
      }), e => e.code === "challenge_invalid");
    } finally { db.close(); }
  });

  it("enforces exact Origin, hashed rate limits, and secure host-only cookie flags", async () => {
    const db = newDb();
    try {
      const api = d1(db);
      assert.equal(assertTrustedOrigin(new Request(env.AUTH_ORIGIN + "/auth", { headers: { Origin: env.AUTH_ORIGIN, "Sec-Fetch-Site": "same-origin" } }), env), true);
      assert.throws(() => assertTrustedOrigin(new Request(env.AUTH_ORIGIN + "/auth", { headers: { Origin: "https://evil.example" } }), env), e => e.code === "origin_forbidden");
      assert.equal((await consumeRateLimit({ db: api, scope: "login", subject: "synthetic-ip", maxAttempts: 2, windowMs: 60000, now })).remaining, 1);
      assert.equal((await consumeRateLimit({ db: api, scope: "login", subject: "synthetic-ip", maxAttempts: 2, windowMs: 60000, now })).remaining, 0);
      await assert.rejects(consumeRateLimit({ db: api, scope: "login", subject: "synthetic-ip", maxAttempts: 2, windowMs: 60000, now }), e => e.code === "rate_limited");
      const cookie = sessionCookie("A".repeat(43));
      assert.ok(cookie.startsWith(PASSKEY_SESSION_COOKIE_NAME + "="));
      assert.match(cookie, /Path=\//);
      assert.match(cookie, /Secure/);
      assert.match(cookie, /HttpOnly/);
      assert.match(cookie, /SameSite=Strict/);
      assert.match(clearSessionCookie(), /Max-Age=0/);
      assert.equal(PASSKEY_SESSION_POLICY.idleTtlMs, 604800000);
    } finally { db.close(); }
  });

  it("calls the real WebAuthn verifier and fails closed on malformed attestation", async () => {
    const db = newDb(); await seedOwner(db);
    try {
      const api = d1(db);
      const options = await createOwnerRegistrationOptions({ db: api, env, bootstrapSecret, now });
      const malformed = {
        id: "Y3JlZA", rawId: "Y3JlZA", type: "public-key",
        response: { clientDataJSON: clientData(options.options.challenge, "webauthn.create"), attestationObject: "AA" },
        clientExtensionResults: {}, authenticatorAttachment: "platform"
      };
      await assert.rejects(verifyOwnerRegistration({
        db: api, env, bootstrapSecret, challengeId: options.challengeId, response: malformed, now
      }), error => error.code === "passkey_verification_failed" && error.status === 401);
      assert.equal(db.prepare("SELECT count(*) AS n FROM passkey_credentials").get().n, 0);
    } finally { db.close(); }
  });

  it("calls the real WebAuthn assertion verifier and fails closed on an invalid signature", async () => {
    const db = newDb(); await seedCredential(db);
    try {
      const api = d1(db);
      const options = await createAuthenticationOptions({ db: api, env, now });
      const malformed = {
        id: "credential-synthetic-1", rawId: "credential-synthetic-1", type: "public-key",
        response: {
          clientDataJSON: clientData(options.options.challenge, "webauthn.get"),
          authenticatorData: "AA", signature: "AA", userHandle: null
        },
        clientExtensionResults: {}
      };
      await assert.rejects(verifyAuthentication({
        db: api, env, challengeId: options.challengeId, response: malformed, now
      }), error => error.code === "passkey_verification_failed" && error.status === 401);
    } finally { db.close(); }
  });


  it("completes registration and assertion with the real WebAuthn verifier and a cryptographic authenticator fixture", async () => {
    const db = newDb(); await seedOwner(db);
    try {
      const api = d1(db), key = createAuthenticatorKey(), credentialRawId = randomBytes(16);
      const credentialId = b64url(credentialRawId);
      const registrationOptions = await createOwnerRegistrationOptions({ db: api, env, bootstrapSecret, now });
      const registrationClientData = clientDataBytes(registrationOptions.options.challenge, "webauthn.create");
      const attestedCredentialData = Buffer.concat([
        Buffer.alloc(16),
        Buffer.from([credentialRawId.length >>> 8, credentialRawId.length & 0xff]),
        credentialRawId,
        key.cose
      ]);
      const registrationAuthData = authenticatorData(0x45, 0, attestedCredentialData);
      const attestationObject = encodeCbor(new Map([
        ["fmt", "none"], ["authData", registrationAuthData], ["attStmt", new Map()]
      ]));
      const registered = await verifyOwnerRegistration({
        db: api, env, bootstrapSecret, challengeId: registrationOptions.challengeId, now,
        response: {
          id: credentialId, rawId: credentialId, type: "public-key",
          response: {
            clientDataJSON: b64url(registrationClientData),
            attestationObject: b64url(attestationObject)
          },
          clientExtensionResults: {}, authenticatorAttachment: "platform"
        }
      });
      assert.equal(registered.credentialId, credentialId);
      assert.match(registered.recoveryCode, /^[A-Za-z0-9_-]{40,64}$/);

      const loginOptions = await createAuthenticationOptions({ db: api, env, now });
      const loginClientData = clientDataBytes(loginOptions.options.challenge, "webauthn.get");
      const assertionAuthData = authenticatorData(0x05, 1);
      const signedBytes = Buffer.concat([
        assertionAuthData,
        createHash("sha256").update(loginClientData).digest()
      ]);
      const assertionSignature = sign("sha256", signedBytes, key.privateKey);
      const loggedIn = await verifyAuthentication({
        db: api, env, challengeId: loginOptions.challengeId, now,
        response: {
          id: credentialId, rawId: credentialId, type: "public-key",
          response: {
            clientDataJSON: b64url(loginClientData),
            authenticatorData: b64url(assertionAuthData),
            signature: b64url(assertionSignature),
            userHandle: null
          },
          clientExtensionResults: {}
        }
      });
      assert.equal(loggedIn.credentialId, credentialId);
      assert.equal(db.prepare("SELECT sign_count FROM passkey_credentials WHERE credential_id = ?").get(credentialId).sign_count, 1);
      assert.deepEqual(await resolveVerifiedSession({ db: api, sessionToken: loggedIn.sessionToken, now }),
        { issuer: "mymoney-next-verified-session", id: "owner-synthetic" });
    } finally { db.close(); }
  });

  it("rejects wildcard RP origins and malformed session tokens", async () => {
    assert.throws(() => assertTrustedOrigin(new Request("https://evil.example", { headers: { Origin: "https://evil.example" } }), { ...env, AUTH_ORIGIN: "https://*.pages.dev" }), e => e.code === "auth_not_configured");
    const db = newDb();
    try { assert.equal(await resolveVerifiedSession({ db: d1(db), sessionToken: "invalid", now }), null); }
    finally { db.close(); }
  });
});
