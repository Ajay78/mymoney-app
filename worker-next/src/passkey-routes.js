import {
  createOwnerRegistrationOptions, verifyOwnerRegistration,
  createAuthenticationOptions, verifyAuthentication,
  assertTrustedOrigin, consumeRateLimit, resolveVerifiedSession, revokeSession,
  sessionCookie, clearSessionCookie, PASSKEY_SESSION_COOKIE_NAME,
  createRecoveryRegistrationOptions, verifyRecoveryRegistration
} from "./passkey-auth.js";

const CSRF_COOKIE = "__Host-mymoney_csrf";
const MAX_BODY_BYTES = 16384;
const jsonHeaders = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store, max-age=0",
  "Pragma": "no-cache",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer"
};

function response(payload, status = 200, extraHeaders = {}) {
  const headers = new Headers(jsonHeaders);
  for (const [name, value] of Object.entries(extraHeaders)) {
    if (Array.isArray(value)) for (const item of value) headers.append(name, item);
    else headers.set(name, value);
  }
  return new Response(JSON.stringify(payload), { status, headers });
}
function cookieValue(request, name) {
  const header = request.headers.get("Cookie") || "";
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index > 0 && part.slice(0, index).trim() === name) return part.slice(index + 1).trim();
  }
  return "";
}
function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function constantTimeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
}
function csrfCookie(token, age = 2592000) {
  return CSRF_COOKIE + "=" + token + "; Path=/; Secure; SameSite=Strict; Max-Age=" + age;
}
function clearCsrfCookie() {
  return CSRF_COOKIE + "=; Path=/; Secure; SameSite=Strict; Max-Age=0";
}
function assertCsrf(request) {
  const cookie = cookieValue(request, CSRF_COOKIE);
  const header = request.headers.get("X-MyMoney-CSRF");
  if (!cookie || !header || !constantTimeEqual(cookie, header)) {
    const error = new Error("CSRF validation failed.");
    error.code = "csrf_forbidden";
    error.status = 403;
    throw error;
  }
}
async function readJson(request) {
  const declared = Number(request.headers.get("Content-Length") || 0);
  if (declared > MAX_BODY_BYTES) throw Object.assign(new Error("Request body is too large."), { code: "body_too_large", status: 413 });
  const reader = request.body?.getReader();
  if (!reader) return {};
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel();
        throw Object.assign(new Error("Request body is too large."), { code: "body_too_large", status: 413 });
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  if (!total) return {};
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try {
    const value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Expected object.");
    return value;
  } catch {
    throw Object.assign(new Error("Request body must be a JSON object."), { code: "invalid_json", status: 400 });
  }
}
function sessionToken(request) {
  const token = cookieValue(request, PASSKEY_SESSION_COOKIE_NAME);
  return /^[A-Za-z0-9_-]{40,64}$/.test(token) ? token : "";
}
function clientIp(request) {
  const value = request.headers.get("CF-Connecting-IP");
  if (!value || value.length > 64 || /[,\s]/.test(value)) {
    const error = new Error("Authentication is temporarily unavailable.");
    error.code = "client_ip_unavailable";
    error.status = 503;
    throw error;
  }
  return value;
}
async function rate(request, env, scope, maxAttempts, deps) {
  await (deps.consumeRateLimit || consumeRateLimit)({
    db: env.DB, scope, subject: clientIp(request), maxAttempts, windowMs: 60000
  });
}
async function rateBySubject(env, scope, subject, maxAttempts, deps) {
  if (typeof subject !== "string" || !subject.length || subject.length > 1024) return;
  await (deps.consumeRateLimit || consumeRateLimit)({
    db: env.DB, scope, subject, maxAttempts, windowMs: 60000
  });
}
function authError(error) {
  const status = Number.isInteger(error?.status) ? error.status : 500;
  const safe = new Set([
    "auth_not_configured", "owner_not_provisioned", "passkey_not_enrolled",
    "bootstrap_invalid", "bootstrap_consumed", "recovery_invalid", "recovery_unavailable", "challenge_invalid",
    "passkey_verification_failed", "rate_limited", "rate_limit_unavailable",
    "origin_forbidden", "csrf_forbidden", "body_too_large", "invalid_json",
    "client_ip_unavailable"
  ]);
  const code = safe.has(error?.code) ? error.code : "authentication_failed";
  const message = status >= 500 ? "Authentication is temporarily unavailable." :
    code === "rate_limited" ? "Too many attempts. Try again later." :
    code === "csrf_forbidden" || code === "origin_forbidden" ? "This request is not allowed." :
    "Authentication could not be completed.";
  return response({ error: code, message }, status);
}

export async function handlePasskeyRequest(request, env, deps = {}) {
  try {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, "") || "/";
    const method = request.method.toUpperCase();
    const db = env?.DB;
    if (!db) return response({ error: "backend_not_ready", message: "Authentication is not configured." }, 503);

    if (method === "GET" && path === "/auth/session") {
      const origin = request.headers.get("Origin");
      const site = request.headers.get("Sec-Fetch-Site");
      if ((origin && origin !== env.AUTH_ORIGIN) || (!origin && site !== "same-origin") ||
          new URL(request.url).origin !== env.AUTH_ORIGIN) {
        const error = new Error("This request origin is not allowed.");
        error.code = "origin_forbidden"; error.status = 403; throw error;
      }
      const principal = await (deps.resolveVerifiedSession || resolveVerifiedSession)({
        db, sessionToken: sessionToken(request)
      });
      return response({ authenticated: Boolean(principal) });
    }

    if (method === "POST") {
      assertTrustedOrigin(request, env);
      if (path === "/auth/logout") {
        assertCsrf(request);
        const token = sessionToken(request);
        if (token) await (deps.revokeSession || revokeSession)({ db, sessionToken: token });
        return response({ authenticated: false }, 200, {
          "Set-Cookie": [clearSessionCookie(), clearCsrfCookie()]
        });
      }

      if (path === "/auth/register/options") {
        await rate(request, env, "register-options", 5, deps);
        const result = await (deps.createOwnerRegistrationOptions || createOwnerRegistrationOptions)({
          db, env, bootstrapSecret: request.headers.get("X-MyMoney-Bootstrap") || ""
        });
        return response(result);
      }
      if (path === "/auth/register/verify") {
        await rate(request, env, "register-verify", 5, deps);
        const body = await readJson(request);
        const bootstrapSecret = request.headers.get("X-MyMoney-Bootstrap") || "";
        await rateBySubject(env, "register-bootstrap", bootstrapSecret, 5, deps);
        const result = await (deps.verifyOwnerRegistration || verifyOwnerRegistration)({
          db, env, bootstrapSecret,
          challengeId: body.challengeId, response: body.response
        });
        const csrf = randomToken();
        return response({ authenticated: true, recoveryCode: result.recoveryCode }, 200, {
          "Set-Cookie": [sessionCookie(result.sessionToken), csrfCookie(csrf)]
        });
      }
      if (path === "/auth/recovery/options") {
        await rate(request, env, "recovery-options", 5, deps);
        const body = await readJson(request);
        await rateBySubject(env, "recovery-code-options", body.recoveryCode, 5, deps);
        const result = await (deps.createRecoveryRegistrationOptions || createRecoveryRegistrationOptions)({
          db, env, recoveryCode: body.recoveryCode
        });
        return response(result);
      }
      if (path === "/auth/recovery/verify") {
        await rate(request, env, "recovery-verify", 5, deps);
        const body = await readJson(request);
        await rateBySubject(env, "recovery-code-verify", body.recoveryCode, 5, deps);
        const result = await (deps.verifyRecoveryRegistration || verifyRecoveryRegistration)({
          db, env, recoveryCode: body.recoveryCode, challengeId: body.challengeId, response: body.response
        });
        const csrf = randomToken();
        return response({ authenticated: true, recoveryCode: result.recoveryCode }, 200, {
          "Set-Cookie": [sessionCookie(result.sessionToken), csrfCookie(csrf)]
        });
      }
      if (path === "/auth/login/options") {
        await rate(request, env, "login-options", 10, deps);
        return response(await (deps.createAuthenticationOptions || createAuthenticationOptions)({ db, env }));
      }
      if (path === "/auth/login/verify") {
        await rate(request, env, "login-verify", 10, deps);
        const body = await readJson(request);
        await rateBySubject(env, "login-credential", body.response?.id, 10, deps);
        const result = await (deps.verifyAuthentication || verifyAuthentication)({
          db, env, challengeId: body.challengeId, response: body.response
        });
        const csrf = randomToken();
        return response({ authenticated: true }, 200, {
          "Set-Cookie": [sessionCookie(result.sessionToken), csrfCookie(csrf)]
        });
      }
    }
    if (path.startsWith("/auth/")) {
      return response({ error: "method_or_route_not_allowed", message: "This authentication route is not available." }, 405, { Allow: "GET, POST" });
    }
    return response({ error: "not_found", message: "Not found." }, 404);
  } catch (error) {
    return authError(error);
  }
}

export const PASSKEY_ROUTE_POLICY = Object.freeze({
  maxBodyBytes: MAX_BODY_BYTES,
  csrfCookieName: CSRF_COOKIE,
  sessionCookieName: PASSKEY_SESSION_COOKIE_NAME
});
