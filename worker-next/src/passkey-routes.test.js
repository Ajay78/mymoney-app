import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { handlePasskeyRequest, PASSKEY_ROUTE_POLICY } from "./passkey-routes.js";

const env = {
  AUTH_RP_ID: "mymoney-next-staging.pages.dev",
  AUTH_ORIGIN: "https://mymoney-next-staging.pages.dev",
  AUTH_RP_NAME: "My Money Staging",
  DB: {}
};
const ip = "203.0.113.10";
const postHeaders = {
  Origin: env.AUTH_ORIGIN,
  "Sec-Fetch-Site": "same-origin",
  "CF-Connecting-IP": ip
};
const rate = async () => ({ allowed: true, remaining: 4, resetAt: "2026-12-27T11:00:00.000Z" });

describe("passkey HTTP route boundary (handler is not wired to Worker)", () => {
  it("keeps unknown auth routes closed and rejects unsupported methods", async () => {
    const res = await handlePasskeyRequest(new Request(env.AUTH_ORIGIN + "/auth/other", { method: "POST", headers: postHeaders }), env);
    assert.equal(res.status, 405);
    assert.equal(res.headers.get("cache-control"), "no-store, max-age=0");
    const get = await handlePasskeyRequest(new Request(env.AUTH_ORIGIN + "/auth/login/options"), env);
    assert.equal(get.status, 405);
  });

  it("requires exact Origin for authentication POSTs and a stable client IP for rate limiting", async () => {
    const badOrigin = await handlePasskeyRequest(new Request(env.AUTH_ORIGIN + "/auth/login/options", {
      method: "POST", headers: { ...postHeaders, Origin: "https://evil.example" }
    }), env, { consumeRateLimit: rate });
    assert.equal(badOrigin.status, 403);
    const missingIp = await handlePasskeyRequest(new Request(env.AUTH_ORIGIN + "/auth/login/options", {
      method: "POST", headers: { Origin: env.AUTH_ORIGIN, "Sec-Fetch-Site": "same-origin" }
    }), env, { consumeRateLimit: rate });
    assert.equal(missingIp.status, 503);
  });

  it("limits streamed JSON bodies before parsing", async () => {
    const body = JSON.stringify({ response: "x".repeat(PASSKEY_ROUTE_POLICY.maxBodyBytes + 10) });
    const res = await handlePasskeyRequest(new Request(env.AUTH_ORIGIN + "/auth/login/verify", {
      method: "POST", headers: { ...postHeaders, "Content-Type": "application/json" }, body
    }), env, { consumeRateLimit: rate });
    assert.equal(res.status, 413);
  });

  it("issues only HttpOnly session cookies and never returns the opaque token in JSON", async () => {
    const res = await handlePasskeyRequest(new Request(env.AUTH_ORIGIN + "/auth/login/verify", {
      method: "POST", headers: { ...postHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({ challengeId: "challenge-id-123456", response: { id: "credential" } })
    }), env, {
      consumeRateLimit: rate,
      verifyAuthentication: async () => ({ ownerId: "owner-synthetic", sessionToken: "S".repeat(43) })
    });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { authenticated: true });
    const cookies = res.headers.getSetCookie();
    assert.equal(cookies.length, 2);
    assert.match(cookies[0], /__Host-mymoney_session=/);
    assert.match(cookies[0], /HttpOnly/);
    assert.match(cookies[0], /Secure/);
    assert.match(cookies[0], /SameSite=Strict/);
    assert.match(cookies[1], /__Host-mymoney_csrf=/);
  });

  it("returns a one-time recovery code and supports recovery route orchestration", async () => {
    const registered = await handlePasskeyRequest(new Request(env.AUTH_ORIGIN + "/auth/register/verify", {
      method: "POST", headers: { ...postHeaders, "Content-Type": "application/json", "X-MyMoney-Bootstrap": "B".repeat(40) },
      body: JSON.stringify({ challengeId: "registration-challenge", response: { id: "synthetic" } })
    }), env, {
      consumeRateLimit: rate,
      verifyOwnerRegistration: async () => ({ sessionToken: "S".repeat(43), recoveryCode: "R".repeat(43) })
    });
    assert.deepEqual(await registered.json(), { authenticated: true, recoveryCode: "R".repeat(43) });

    const options = await handlePasskeyRequest(new Request(env.AUTH_ORIGIN + "/auth/recovery/options", {
      method: "POST", headers: { ...postHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({ recoveryCode: "R".repeat(43) })
    }), env, {
      consumeRateLimit: rate,
      createRecoveryRegistrationOptions: async ({ recoveryCode }) => ({ challengeId: "recovery-challenge", accepted: recoveryCode === "R".repeat(43) })
    });
    assert.equal(options.status, 200);
    assert.equal((await options.json()).accepted, true);

    const recovered = await handlePasskeyRequest(new Request(env.AUTH_ORIGIN + "/auth/recovery/verify", {
      method: "POST", headers: { ...postHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({ recoveryCode: "R".repeat(43), challengeId: "recovery-challenge", response: { id: "replacement" } })
    }), env, {
      consumeRateLimit: rate,
      verifyRecoveryRegistration: async () => ({ sessionToken: "N".repeat(43), recoveryCode: "Q".repeat(43) })
    });
    assert.deepEqual(await recovered.json(), { authenticated: true, recoveryCode: "Q".repeat(43) });
    assert.equal(recovered.headers.getSetCookie().length, 2);
  });

  it("applies both IP and secret/credential-specific rate limits", async () => {
    const calls = [];
    const limiter = async args => { calls.push({ scope: args.scope, subject: args.subject }); return { allowed: true }; };
    const login = await handlePasskeyRequest(new Request(env.AUTH_ORIGIN + "/auth/login/verify", {
      method: "POST", headers: { ...postHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({ challengeId: "challenge-id-123456", response: { id: "credential-sensitive-id" } })
    }), env, {
      consumeRateLimit: limiter,
      verifyAuthentication: async () => ({ sessionToken: "L".repeat(43) })
    });
    assert.equal(login.status, 200);
    assert.ok(calls.some(item => item.scope === "login-verify" && item.subject === ip));
    assert.ok(calls.some(item => item.scope === "login-credential" && item.subject === "credential-sensitive-id"));
  });

  it("requires a matching double-submit CSRF cookie/header before logout", async () => {
    let revoked = false;
    const token = "T".repeat(43), csrf = "C".repeat(43);
    const missing = await handlePasskeyRequest(new Request(env.AUTH_ORIGIN + "/auth/logout", {
      method: "POST", headers: { ...postHeaders, Cookie: "__Host-mymoney_session=" + token }
    }), env, { consumeRateLimit: rate, revokeSession: async () => { revoked = true; } });
    assert.equal(missing.status, 403);
    assert.equal(revoked, false);
    const good = await handlePasskeyRequest(new Request(env.AUTH_ORIGIN + "/auth/logout", {
      method: "POST", headers: {
        ...postHeaders,
        Cookie: "__Host-mymoney_session=" + token + "; __Host-mymoney_csrf=" + csrf,
        "X-MyMoney-CSRF": csrf
      }
    }), env, { revokeSession: async args => { revoked = args.sessionToken === token; return true; } });
    assert.equal(good.status, 200);
    assert.equal(revoked, true);
    assert.ok(good.headers.getSetCookie().some(value => /Max-Age=0/.test(value)));
  });

  it("returns only minimal session state and rejects a foreign same-origin context", async () => {
    const good = await handlePasskeyRequest(new Request(env.AUTH_ORIGIN + "/auth/session", {
      headers: { "Sec-Fetch-Site": "same-origin", Cookie: "__Host-mymoney_session=" + "T".repeat(43) }
    }), env, { resolveVerifiedSession: async () => ({ id: "owner-synthetic" }) });
    assert.deepEqual(await good.json(), { authenticated: true });
    const bad = await handlePasskeyRequest(new Request(env.AUTH_ORIGIN + "/auth/session", {
      headers: { Origin: "https://evil.example", "Sec-Fetch-Site": "cross-site" }
    }), env);
    assert.equal(bad.status, 403);
  });
});
