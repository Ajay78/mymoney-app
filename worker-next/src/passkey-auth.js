import {
  generateRegistrationOptions, verifyRegistrationResponse,
  generateAuthenticationOptions, verifyAuthenticationResponse
} from "@simplewebauthn/server";
import { VERIFIED_PRINCIPAL_ISSUER } from "./workspace-access.js";

const CHALLENGE_TTL = 300000;
const IDLE_TTL = 7 * 86400000;
const ABSOLUTE_TTL = 30 * 86400000;
const COOKIE = "__Host-mymoney_session";
const HEX = "0123456789abcdef";

export class PasskeyAuthError extends Error {
  constructor(code, message, status = 400) {
    super(message); this.name = "PasskeyAuthError"; this.code = code; this.status = status;
  }
}
function fail(code, message, status = 400) { throw new PasskeyAuthError(code, message, status); }
function timestamp(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) throw new TypeError("A valid timestamp is required.");
  return date.toISOString();
}
function hex(bytes) {
  let out = "";
  for (const b of bytes) out += HEX[b >>> 4] + HEX[b & 15];
  return out;
}
async function hash(value) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));
}
function equal(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function randomToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i], hb = i + 1 < bytes.length, hc = i + 2 < bytes.length;
    const b = hb ? bytes[i + 1] : 0, c = hc ? bytes[i + 2] : 0;
    out += alphabet[a >>> 2] + alphabet[((a & 3) << 4) | (b >>> 4)];
    if (hb) out += alphabet[((b & 15) << 2) | (c >>> 6)];
    if (hc) out += alphabet[c & 63];
  }
  return out;
}
function decodeClientData(encoded) {
  if (typeof encoded !== "string" || !/^[A-Za-z0-9_-]+$/.test(encoded)) fail("invalid_passkey_response", "The passkey response is invalid.");
  let binary;
  try {
    const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    binary = atob(base64 + "=".repeat((4 - base64.length % 4) % 4));
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(
      Uint8Array.from(binary, c => c.charCodeAt(0))
    ));
  } catch {
    fail("invalid_passkey_response", "The passkey response is invalid.");
  }
}
function config(env) {
  const rpId = env?.AUTH_RP_ID, origin = env?.AUTH_ORIGIN;
  let parsed;
  try { parsed = new URL(origin); } catch { fail("auth_not_configured", "Passkey authentication is not configured.", 503); }
  if (typeof rpId !== "string" || !/^[a-z0-9.-]{1,253}$/.test(rpId) ||
      parsed.origin !== origin || parsed.hostname !== rpId ||
      (parsed.protocol !== "https:" && parsed.hostname !== "localhost") ||
      parsed.username || parsed.password) {
    fail("auth_not_configured", "Passkey authentication is not configured.", 503);
  }
  return { rpId, origin, rpName: typeof env.AUTH_RP_NAME === "string" ? env.AUTH_RP_NAME.slice(0, 64) : "My Money" };
}
function requireDb(db) {
  if (!db || typeof db.prepare !== "function" || typeof db.batch !== "function") throw new TypeError("A Cloudflare D1-compatible database binding is required.");
}
async function ownerRow(db) {
  const row = await db.prepare("SELECT owner_id, bootstrap_verifier_hash, bootstrap_expires_at, bootstrap_consumed_at FROM auth_owner LIMIT 1").first();
  if (!row) fail("owner_not_provisioned", "The staging owner has not been provisioned.", 503);
  return row;
}
async function bootstrap(db, env, secret, now) {
  if (typeof secret !== "string" || secret.length < 32 || typeof env?.OWNER_BOOTSTRAP_SECRET !== "string" ||
      !equal(secret, env.OWNER_BOOTSTRAP_SECRET)) fail("bootstrap_invalid", "Owner setup is unavailable or the one-time code is invalid.", 401);
  const owner = await ownerRow(db), digest = await hash(secret);
  if (owner.bootstrap_consumed_at !== null || !equal(owner.bootstrap_verifier_hash, digest) ||
      typeof owner.bootstrap_expires_at !== "string" || owner.bootstrap_expires_at <= now) {
    fail("bootstrap_invalid", "Owner setup is unavailable or the one-time code is invalid.", 401);
  }
  const active = await db.prepare("SELECT credential_id FROM passkey_credentials WHERE owner_id = ? AND revoked_at IS NULL LIMIT 1").bind(owner.owner_id).first();
  if (active) fail("bootstrap_consumed", "Owner setup has already been completed.", 409);
  return { owner, digest };
}
async function saveChallenge(db, options, ceremony, cfg, now) {
  const created = timestamp(now), expires = new Date(Date.parse(created) + CHALLENGE_TTL).toISOString();
  const id = crypto.randomUUID(), digest = await hash(options.challenge);
  await db.prepare("INSERT INTO auth_challenges (challenge_id, challenge_hash, ceremony, rp_id, origin, credential_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?, NULL, ?, ?)")
    .bind(id, digest, ceremony, cfg.rpId, cfg.origin, created, expires).run();
  return { challengeId: id, options };
}
async function consumeChallenge(db, id, response, ceremony, cfg, now) {
  const nowIso = timestamp(now);
  if (typeof id !== "string" || id.length < 16 || id.length > 100) fail("challenge_invalid", "The passkey challenge is invalid or expired.");
  const row = await db.prepare("SELECT challenge_hash, ceremony, rp_id, origin, expires_at, consumed_at FROM auth_challenges WHERE challenge_id = ?").bind(id).first();
  if (!row || row.ceremony !== ceremony || row.rp_id !== cfg.rpId || row.origin !== cfg.origin ||
      row.consumed_at !== null || typeof row.expires_at !== "string" || row.expires_at <= nowIso) {
    fail("challenge_invalid", "The passkey challenge is invalid or expired.");
  }
  const client = decodeClientData(response?.response?.clientDataJSON);
  const expectedType = ceremony === "authentication" ? "webauthn.get" : "webauthn.create";
  if (client.type !== expectedType || client.origin !== cfg.origin || client.crossOrigin === true ||
      typeof client.challenge !== "string" || !equal(await hash(client.challenge), row.challenge_hash)) {
    fail("challenge_invalid", "The passkey challenge is invalid or expired.");
  }
  const used = await db.prepare("UPDATE auth_challenges SET consumed_at = ? WHERE challenge_id = ? AND ceremony = ? AND rp_id = ? AND origin = ? AND challenge_hash = ? AND consumed_at IS NULL AND expires_at > ? RETURNING challenge_id")
    .bind(nowIso, id, ceremony, cfg.rpId, cfg.origin, row.challenge_hash, nowIso).first();
  if (!used) fail("challenge_invalid", "The passkey challenge is invalid or expired.");
  return client.challenge;
}
async function issueSession(db, ownerId, now) {
  const created = timestamp(now), idle = new Date(Date.parse(created) + IDLE_TTL).toISOString();
  const absolute = new Date(Date.parse(created) + ABSOLUTE_TTL).toISOString();
  const token = randomToken(), digest = await hash(token);
  await db.batch([
    db.prepare("UPDATE auth_sessions SET revoked_at = ? WHERE owner_id = ? AND revoked_at IS NULL").bind(created, ownerId),
    db.prepare("INSERT INTO auth_sessions (session_hash, owner_id, created_at, last_seen_at, idle_expires_at, absolute_expires_at) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(digest, ownerId, created, created, idle, absolute)
  ]);
  return { sessionToken: token, idleExpiresAt: idle, absoluteExpiresAt: absolute };
}

export async function createOwnerRegistrationOptions({ db, env, bootstrapSecret, now = new Date(), engine = null }) {
  requireDb(db);
  const cfg = config(env), { owner } = await bootstrap(db, env, bootstrapSecret, timestamp(now));
  const api = engine ?? { generateRegistrationOptions, verifyRegistrationResponse, generateAuthenticationOptions, verifyAuthenticationResponse };
  const options = await api.generateRegistrationOptions({
    rpName: cfg.rpName, rpID: cfg.rpId, userID: new TextEncoder().encode(owner.owner_id),
    userName: "owner", userDisplayName: "My Money owner", attestationType: "none", timeout: 60000,
    supportedAlgorithmIDs: [-7, -257],
    authenticatorSelection: { residentKey: "required", userVerification: "required", authenticatorAttachment: "platform" }
  });
  return saveChallenge(db, options, "registration", cfg, now);
}

export async function verifyOwnerRegistration({ db, env, bootstrapSecret, challengeId, response, now = new Date(), engine = null }) {
  requireDb(db);
  const cfg = config(env), nowIso = timestamp(now);
  const { owner, digest } = await bootstrap(db, env, bootstrapSecret, nowIso);
  const expectedChallenge = await consumeChallenge(db, challengeId, response, "registration", cfg, now);
  const api = engine ?? { generateRegistrationOptions, verifyRegistrationResponse, generateAuthenticationOptions, verifyAuthenticationResponse };
  let result;
  try {
    result = await api.verifyRegistrationResponse({ response, expectedChallenge, expectedOrigin: cfg.origin, expectedRPID: cfg.rpId, requireUserVerification: true });
  } catch {
    fail("passkey_verification_failed", "The passkey could not be verified. Start again.", 401);
  }
  const info = result?.registrationInfo, credential = info?.credential;
  if (!result?.verified || info.userVerified !== true || !credential || typeof credential.id !== "string" ||
      !(credential.publicKey instanceof Uint8Array) || !Number.isSafeInteger(credential.counter) || credential.counter < 0) {
    fail("passkey_verification_failed", "The passkey could not be verified. Start again.", 401);
  }
  const transports = Array.isArray(credential.transports) ? credential.transports : [];
  const deviceType = info.credentialDeviceType === "multiDevice" ? "multiDevice" : "singleDevice";
  const insertedAt = nowIso;
  const recoveryCode = randomToken(), recoveryHash = await hash(recoveryCode);
  const recoveryExpires = new Date(Date.parse(insertedAt) + RECOVERY_TTL).toISOString();
  const sessionToken = randomToken(), sessionHash = await hash(sessionToken);
  const idleExpires = new Date(Date.parse(insertedAt) + IDLE_TTL).toISOString();
  const absoluteExpires = new Date(Date.parse(insertedAt) + ABSOLUTE_TTL).toISOString();
  const recoveryVerifierId = crypto.randomUUID();
  const writes = await db.batch([
    db.prepare("INSERT INTO passkey_credentials (credential_id, owner_id, public_key, sign_count, transports_json, device_type, backed_up, created_at) " +
      "SELECT ?, owner_id, ?, ?, ?, ?, ?, ? FROM auth_owner WHERE owner_id = ? AND bootstrap_verifier_hash = ? AND bootstrap_consumed_at IS NULL " +
      "AND bootstrap_expires_at > ? AND NOT EXISTS (SELECT 1 FROM passkey_credentials WHERE owner_id = auth_owner.owner_id AND revoked_at IS NULL) RETURNING credential_id")
      .bind(credential.id, credential.publicKey, credential.counter, JSON.stringify(transports), deviceType, info.credentialBackedUp === true ? 1 : 0,
        insertedAt, owner.owner_id, digest, nowIso),
    db.prepare("UPDATE auth_owner SET bootstrap_verifier_hash = NULL, bootstrap_expires_at = NULL, bootstrap_consumed_at = ? " +
      "WHERE owner_id = ? AND bootstrap_verifier_hash = ? AND bootstrap_consumed_at IS NULL " +
      "AND EXISTS (SELECT 1 FROM passkey_credentials WHERE owner_id = ? AND credential_id = ?) RETURNING owner_id")
      .bind(insertedAt, owner.owner_id, digest, owner.owner_id, credential.id),
    db.prepare("INSERT INTO auth_recovery_verifiers (verifier_id, owner_id, verifier_hash, created_at, expires_at) " +
      "SELECT ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM auth_owner WHERE owner_id = ? AND bootstrap_consumed_at = ?) " +
      "AND EXISTS (SELECT 1 FROM passkey_credentials WHERE owner_id = ? AND credential_id = ?) RETURNING verifier_id")
      .bind(recoveryVerifierId, owner.owner_id, recoveryHash, insertedAt, recoveryExpires, owner.owner_id, insertedAt, owner.owner_id, credential.id),
    db.prepare("INSERT INTO auth_sessions (session_hash, owner_id, created_at, last_seen_at, idle_expires_at, absolute_expires_at) " +
      "SELECT ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM auth_owner WHERE owner_id = ? AND bootstrap_consumed_at = ?) " +
      "AND EXISTS (SELECT 1 FROM passkey_credentials WHERE owner_id = ? AND credential_id = ?) RETURNING session_hash")
      .bind(sessionHash, owner.owner_id, insertedAt, insertedAt, idleExpires, absoluteExpires, owner.owner_id, insertedAt, owner.owner_id, credential.id)
  ]);
  if (!writes?.[0]?.results?.[0] || !writes?.[1]?.results?.[0] || !writes?.[2]?.results?.[0] || !writes?.[3]?.results?.[0]) {
    fail("bootstrap_consumed", "Owner setup could not be completed atomically. Start the enrolment again.", 409);
  }
  return { ownerId: owner.owner_id, credentialId: credential.id, recoveryCode, sessionToken, idleExpiresAt: idleExpires, absoluteExpiresAt: absoluteExpires };
}

export async function createAuthenticationOptions({ db, env, now = new Date(), engine = null }) {
  requireDb(db);
  const cfg = config(env), owner = await ownerRow(db);
  const enrolled = await db.prepare("SELECT credential_id FROM passkey_credentials WHERE owner_id = ? AND revoked_at IS NULL LIMIT 1").bind(owner.owner_id).first();
  if (!enrolled) fail("passkey_not_enrolled", "No active passkey is enrolled.", 401);
  const api = engine ?? { generateRegistrationOptions, verifyRegistrationResponse, generateAuthenticationOptions, verifyAuthenticationResponse };
  const options = await api.generateAuthenticationOptions({ rpID: cfg.rpId, userVerification: "required", timeout: 60000 });
  return saveChallenge(db, options, "authentication", cfg, now);
}

export async function verifyAuthentication({ db, env, challengeId, response, now = new Date(), engine = null }) {
  requireDb(db);
  const cfg = config(env), owner = await ownerRow(db);
  if (!response || typeof response.id !== "string" || response.id.length < 1 || response.id.length > 1024) fail("passkey_verification_failed", "The passkey could not be verified.", 401);
  const stored = await db.prepare("SELECT credential_id, public_key, sign_count, transports_json FROM passkey_credentials WHERE credential_id = ? AND owner_id = ? AND revoked_at IS NULL")
    .bind(response.id, owner.owner_id).first();
  if (!stored) fail("passkey_verification_failed", "The passkey could not be verified.", 401);
  const expectedChallenge = await consumeChallenge(db, challengeId, response, "authentication", cfg, now);
  let transports;
  try { transports = JSON.parse(stored.transports_json); } catch { fail("credential_storage_invalid", "The stored passkey is invalid.", 500); }
  if (!Array.isArray(transports)) fail("credential_storage_invalid", "The stored passkey is invalid.", 500);
  const api = engine ?? { generateRegistrationOptions, verifyRegistrationResponse, generateAuthenticationOptions, verifyAuthenticationResponse };
  let result;
  try {
    result = await api.verifyAuthenticationResponse({
      response, expectedChallenge, expectedOrigin: cfg.origin, expectedRPID: cfg.rpId, requireUserVerification: true,
      credential: { id: stored.credential_id, publicKey: stored.public_key instanceof Uint8Array ? stored.public_key : new Uint8Array(stored.public_key), counter: stored.sign_count, transports }
    });
  } catch {
    fail("passkey_verification_failed", "The passkey could not be verified.", 401);
  }
  const info = result?.authenticationInfo;
  if (!result?.verified || !info || info.userVerified !== true || (info.credentialID && info.credentialID !== stored.credential_id) || !Number.isSafeInteger(info.newCounter) || info.newCounter < 0) fail("passkey_verification_failed", "The passkey could not be verified.", 401);
  const updated = await db.prepare("UPDATE passkey_credentials SET sign_count = ?, device_type = ?, backed_up = ?, last_used_at = ? WHERE credential_id = ? AND owner_id = ? AND revoked_at IS NULL RETURNING credential_id")
    .bind(info.newCounter, info.credentialDeviceType === "multiDevice" ? "multiDevice" : "singleDevice",
      info.credentialBackedUp === true ? 1 : 0, timestamp(now), stored.credential_id, owner.owner_id).first();
  if (!updated) fail("passkey_verification_failed", "The passkey could not be verified.", 401);
  return { ownerId: owner.owner_id, credentialId: stored.credential_id, ...(await issueSession(db, owner.owner_id, now)) };
}

export function assertTrustedOrigin(request, env) {
  const cfg = config(env), origin = request?.headers?.get("Origin"), site = request?.headers?.get("Sec-Fetch-Site");
  if (origin !== cfg.origin || (site && site !== "same-origin")) fail("origin_forbidden", "This request origin is not allowed.", 403);
  return true;
}

export async function consumeRateLimit({ db, scope, subject, maxAttempts, windowMs, now = new Date() }) {
  requireDb(db);
  if (typeof scope !== "string" || !/^[a-z0-9:_-]{1,80}$/i.test(scope) ||
      typeof subject !== "string" || !subject.length || subject.length > 256 ||
      !Number.isSafeInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 1000 ||
      !Number.isSafeInteger(windowMs) || windowMs < 1000 || windowMs > 86400000) throw new TypeError("Invalid rate-limit parameters.");
  const start = timestamp(now), end = new Date(Date.parse(start) + windowMs).toISOString(), bucket = await hash(scope + ":" + subject);
  await db.prepare("DELETE FROM auth_rate_limits WHERE expires_at <= ?").bind(start).run();
  const row = await db.prepare("INSERT INTO auth_rate_limits (bucket_hash, window_started_at, attempt_count, expires_at) VALUES (?, ?, 1, ?) " +
    "ON CONFLICT(bucket_hash) DO UPDATE SET window_started_at = CASE WHEN auth_rate_limits.expires_at <= ? THEN excluded.window_started_at ELSE auth_rate_limits.window_started_at END, " +
    "attempt_count = CASE WHEN auth_rate_limits.expires_at <= ? THEN 1 ELSE auth_rate_limits.attempt_count + 1 END, " +
    "expires_at = CASE WHEN auth_rate_limits.expires_at <= ? THEN excluded.expires_at ELSE auth_rate_limits.expires_at END RETURNING attempt_count")
    .bind(bucket, start, end, start, start, start).first();
  if (!row || !Number.isSafeInteger(row.attempt_count)) fail("rate_limit_unavailable", "Authentication is temporarily unavailable.", 503);
  if (row.attempt_count > maxAttempts) fail("rate_limited", "Too many authentication attempts. Try again later.", 429);
  return { allowed: true, remaining: maxAttempts - row.attempt_count, resetAt: end };
}

export function sessionCookie(token, maxAgeSeconds = 2592000) {
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{40,64}$/.test(token) || !Number.isSafeInteger(maxAgeSeconds) || maxAgeSeconds < 1 || maxAgeSeconds > 2592000) throw new TypeError("Invalid session cookie.");
  return COOKIE + "=" + token + "; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=" + maxAgeSeconds;
}
export function clearSessionCookie() { return COOKIE + "=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0"; }

export async function resolveVerifiedSession({ db, sessionToken, now = new Date() }) {
  requireDb(db);
  if (typeof sessionToken !== "string" || !/^[A-Za-z0-9_-]{40,64}$/.test(sessionToken)) return null;
  const current = timestamp(now), digest = await hash(sessionToken);
  const session = await db.prepare("SELECT absolute_expires_at FROM auth_sessions WHERE session_hash = ? AND revoked_at IS NULL").bind(digest).first();
  if (!session || session.absolute_expires_at <= current) return null;
  const idle = new Date(Math.min(Date.parse(current) + IDLE_TTL, Date.parse(session.absolute_expires_at))).toISOString();
  const live = await db.prepare("UPDATE auth_sessions SET last_seen_at = ?, idle_expires_at = ? WHERE session_hash = ? AND revoked_at IS NULL AND idle_expires_at > ? AND absolute_expires_at > ? RETURNING owner_id")
    .bind(current, idle, digest, current, current).first();
  return live ? Object.freeze({ issuer: VERIFIED_PRINCIPAL_ISSUER, id: live.owner_id }) : null;
}
export async function revokeSession({ db, sessionToken, now = new Date() }) {
  requireDb(db);
  if (typeof sessionToken !== "string" || !/^[A-Za-z0-9_-]{40,64}$/.test(sessionToken)) return false;
  const result = await db.prepare("UPDATE auth_sessions SET revoked_at = ? WHERE session_hash = ? AND revoked_at IS NULL RETURNING session_hash")
    .bind(timestamp(now), await hash(sessionToken)).first();
  return Boolean(result);
}
export const PASSKEY_SESSION_COOKIE_NAME = COOKIE;
export const PASSKEY_SESSION_POLICY = Object.freeze({ challengeTtlMs: CHALLENGE_TTL, idleTtlMs: IDLE_TTL, absoluteTtlMs: ABSOLUTE_TTL });


const RECOVERY_TTL = 365 * 86400000;

export async function createRecoveryKit({ db, ownerId, now = new Date() }) {
  requireDb(db);
  if (typeof ownerId !== "string" || !ownerId.length || ownerId.length > 200) throw new TypeError("A valid owner ID is required.");
  const owner = await ownerRow(db);
  if (owner.owner_id !== ownerId) fail("recovery_unavailable", "Recovery is unavailable.", 403);
  const code = randomToken(), created = timestamp(now);
  const expires = new Date(Date.parse(created) + RECOVERY_TTL).toISOString();
  const verifierId = crypto.randomUUID(), verifierHash = await hash(code);
  const writes = await db.batch([
    db.prepare("UPDATE auth_recovery_verifiers SET used_at = ? WHERE owner_id = ? AND used_at IS NULL").bind(created, ownerId),
    db.prepare("INSERT INTO auth_recovery_verifiers (verifier_id, owner_id, verifier_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?)").bind(verifierId, ownerId, verifierHash, created, expires)
  ]);
  if (!writes?.[1]?.success) fail("recovery_unavailable", "Recovery is unavailable.", 503);
  return code;
}

async function recoveryVerifier(db, code, now) {
  if (typeof code !== "string" || !/^[A-Za-z0-9_-]{40,64}$/.test(code)) fail("recovery_invalid", "The recovery code is invalid or expired.", 401);
  const owner = await ownerRow(db), verifierHash = await hash(code), current = timestamp(now);
  const row = await db.prepare("SELECT verifier_id FROM auth_recovery_verifiers WHERE owner_id = ? AND verifier_hash = ? AND used_at IS NULL AND expires_at > ?")
    .bind(owner.owner_id, verifierHash, current).first();
  if (!row) fail("recovery_invalid", "The recovery code is invalid or expired.", 401);
  return { owner, verifierId: row.verifier_id, verifierHash };
}

export async function createRecoveryRegistrationOptions({ db, env, recoveryCode, now = new Date(), engine = null }) {
  requireDb(db);
  const cfg = config(env);
  const { owner } = await recoveryVerifier(db, recoveryCode, now);
  const api = engine ?? { generateRegistrationOptions, verifyRegistrationResponse, generateAuthenticationOptions, verifyAuthenticationResponse };
  const options = await api.generateRegistrationOptions({
    rpName: cfg.rpName, rpID: cfg.rpId, userID: new TextEncoder().encode(owner.owner_id),
    userName: "owner", userDisplayName: "My Money owner", attestationType: "none", timeout: 60000,
    supportedAlgorithmIDs: [-7, -257],
    authenticatorSelection: { residentKey: "required", userVerification: "required", authenticatorAttachment: "platform" }
  });
  return saveChallenge(db, options, "recovery", cfg, now);
}

export async function verifyRecoveryRegistration({ db, env, recoveryCode, challengeId, response, now = new Date(), engine = null }) {
  requireDb(db);
  const cfg = config(env), current = timestamp(now);
  const { owner, verifierId, verifierHash } = await recoveryVerifier(db, recoveryCode, current);
  const expectedChallenge = await consumeChallenge(db, challengeId, response, "recovery", cfg, current);
  const api = engine ?? { generateRegistrationOptions, verifyRegistrationResponse, generateAuthenticationOptions, verifyAuthenticationResponse };
  let result;
  try {
    result = await api.verifyRegistrationResponse({
      response, expectedChallenge, expectedOrigin: cfg.origin, expectedRPID: cfg.rpId, requireUserVerification: true
    });
  } catch {
    fail("passkey_verification_failed", "The replacement passkey could not be verified. Start again.", 401);
  }
  const info = result?.registrationInfo, credential = info?.credential;
  if (!result?.verified || info.userVerified !== true || !credential || typeof credential.id !== "string" ||
      !(credential.publicKey instanceof Uint8Array) || !Number.isSafeInteger(credential.counter) || credential.counter < 0) {
    fail("passkey_verification_failed", "The replacement passkey could not be verified. Start again.", 401);
  }
  const transports = Array.isArray(credential.transports) ? credential.transports : [];
  const deviceType = info.credentialDeviceType === "multiDevice" ? "multiDevice" : "singleDevice";
  const replacementCode = randomToken(), replacementHash = await hash(replacementCode);
  const sessionToken = randomToken(), sessionHash = await hash(sessionToken);
  const idleExpires = new Date(Date.parse(current) + IDLE_TTL).toISOString();
  const absoluteExpires = new Date(Date.parse(current) + ABSOLUTE_TTL).toISOString();
  const consumptionMarker = current + ":" + crypto.randomUUID();
  const expires = new Date(Date.parse(current) + RECOVERY_TTL).toISOString();
  const writes = await db.batch([
    db.prepare("UPDATE auth_recovery_verifiers SET used_at = ? WHERE verifier_id = ? AND owner_id = ? AND verifier_hash = ? AND used_at IS NULL AND expires_at > ? RETURNING verifier_id")
      .bind(consumptionMarker, verifierId, owner.owner_id, verifierHash, current),
    db.prepare("UPDATE auth_sessions SET revoked_at = ? WHERE owner_id = ? AND revoked_at IS NULL AND EXISTS (SELECT 1 FROM auth_recovery_verifiers WHERE verifier_id = ? AND used_at = ?) RETURNING session_hash")
      .bind(current, owner.owner_id, verifierId, consumptionMarker),
    db.prepare("UPDATE passkey_credentials SET revoked_at = ? WHERE owner_id = ? AND revoked_at IS NULL AND EXISTS (SELECT 1 FROM auth_recovery_verifiers WHERE verifier_id = ? AND used_at = ?) RETURNING credential_id")
      .bind(current, owner.owner_id, verifierId, consumptionMarker),
    db.prepare("INSERT INTO passkey_credentials (credential_id, owner_id, public_key, sign_count, transports_json, device_type, backed_up, created_at) SELECT ?, ?, ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM auth_recovery_verifiers WHERE verifier_id = ? AND used_at = ?) RETURNING credential_id")
      .bind(credential.id, owner.owner_id, credential.publicKey, credential.counter, JSON.stringify(transports), deviceType,
        info.credentialBackedUp === true ? 1 : 0, current, verifierId, consumptionMarker),
    db.prepare("INSERT INTO auth_recovery_verifiers (verifier_id, owner_id, verifier_hash, created_at, expires_at) SELECT ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM auth_recovery_verifiers WHERE verifier_id = ? AND used_at = ?) RETURNING verifier_id")
      .bind(crypto.randomUUID(), owner.owner_id, replacementHash, current, expires, verifierId, consumptionMarker),
    db.prepare("INSERT INTO auth_sessions (session_hash, owner_id, created_at, last_seen_at, idle_expires_at, absolute_expires_at) " +
      "SELECT ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM auth_recovery_verifiers WHERE verifier_id = ? AND used_at = ?) " +
      "AND EXISTS (SELECT 1 FROM passkey_credentials WHERE owner_id = ? AND credential_id = ?) RETURNING session_hash")
      .bind(sessionHash, owner.owner_id, current, current, idleExpires, absoluteExpires, verifierId, consumptionMarker, owner.owner_id, credential.id)
  ]);
  if (!writes?.[0]?.results?.[0] || !writes?.[3]?.results?.[0] || !writes?.[4]?.results?.[0] || !writes?.[5]?.results?.[0]) {
    fail("recovery_invalid", "The recovery code is invalid or has already been used.", 401);
  }
  return { ownerId: owner.owner_id, credentialId: credential.id, recoveryCode: replacementCode, sessionToken, idleExpiresAt: idleExpires, absoluteExpiresAt: absoluteExpires };
}
