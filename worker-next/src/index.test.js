import { describe, it } from "node:test";
import assert from "node:assert/strict";
import worker from "./index.js";

const ORIGIN = "https://staging-next.mymoney-next-staging.pages.dev";
const env = {
  AUTH_ORIGIN: ORIGIN,
  AUTH_RP_ID: "staging-next.mymoney-next-staging.pages.dev",
  AUTH_RP_NAME: "My Money",
  DB: {
    batch() { return []; },
    prepare() {
      return { first: async () => null };
    }
  }
};

describe("My Money Next Worker staging route boundary", () => {
  it("does not expose an unhandled root route", async () => {
    const response = await worker.fetch(new Request(ORIGIN + "/"));
    assert.equal(response.status, 404);
    assert.equal(response.headers.get("cache-control"), "no-store, max-age=0");
    assert.deepEqual(await response.json(), { error: "not_found", message: "Not found." });
  });

  it("keeps authentication unavailable when D1 is not bound", async () => {
    const response = await worker.fetch(new Request(ORIGIN + "/auth/session"), {});
    assert.equal(response.status, 503);
    assert.equal(response.headers.get("cache-control"), "no-store, max-age=0");
  });

  it("dispatches same-origin session reads to the passkey handler", async () => {
    const response = await worker.fetch(new Request(ORIGIN + "/auth/session", {
      method: "GET",
      headers: { Origin: ORIGIN, "Sec-Fetch-Site": "same-origin" }
    }), env);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { authenticated: false });
    assert.equal(response.headers.get("cache-control"), "no-store, max-age=0");
  });

  it("dispatches workspace writes through the CSRF and origin boundary", async () => {
    const response = await worker.fetch(new Request(ORIGIN + "/api/workspaces/primary/mutations", {
      method: "POST",
      headers: {
        Origin: ORIGIN,
        "Sec-Fetch-Site": "same-origin",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ expectedWorkspaceRevision: 1, changes: [], idempotencyKey: "test" })
    }), env);
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), {
      error: "csrf_forbidden",
      message: "This request is not allowed."
    });
  });

  it("keeps the assistant endpoint unavailable until the AI binding is explicitly configured", async () => {
    const response = await worker.fetch(new Request(ORIGIN + "/api/assistant/chat", {
      method: "POST",
      headers: { Origin: ORIGIN, "Sec-Fetch-Site": "same-origin", "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Help" })
    }), env);
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), {
      error: "assistant_not_ready",
      message: "The assistant is not configured."
    });
  });

  it("does not expose database or environment details on unknown routes", async () => {
    const response = await worker.fetch(new Request(ORIGIN + "/health"), env);
    const body = await response.text();
    assert.equal(response.status, 404);
    assert.equal(body.includes("DB"), false);
    assert.equal(body.includes("production"), false);
    assert.equal(body.includes("secret"), false);
  });
});
