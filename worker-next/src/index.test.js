import { describe, it } from "node:test";
import assert from "node:assert/strict";
import worker from "./index.js";

describe("My Money Next Worker safety shell", () => {
  it("fails closed for the root route", async () => {
    const response = await worker.fetch(new Request("https://example.invalid/"));
    assert.equal(response.status, 503);
    assert.equal(response.headers.get("cache-control"), "no-store, max-age=0");
    assert.deepEqual(await response.json(), {
      error: "backend_not_ready",
      message: "My Money Next backend is not enabled yet."
    });
  });

  it("fails closed for API-looking routes and non-GET methods", async () => {
    for (const [path, method] of [
      ["/api/v1/records", "GET"],
      ["/oauth/start", "GET"],
      ["/backup", "PUT"],
      ["/api/v1/records", "POST"],
      ["/auth/session", "GET"],
      ["/auth/login/options", "POST"],
      ["/auth/register/options", "POST"],
      ["/api/workspaces/demo", "GET"],
      ["/api/workspaces/demo/mutations", "POST"]
    ]) {
      const response = await worker.fetch(
        new Request(`https://example.invalid${path}`, { method })
      );
      assert.equal(response.status, 503, `${method} ${path}`);
      assert.equal(response.headers.get("cache-control"), "no-store, max-age=0");
    }
  });

  it("does not enable routes merely because environment bindings are present", async () => {
    const env = {
      DB: { prepare() { throw new Error("The disabled shell must not access D1."); } },
      AUTH_ORIGIN: "https://example.invalid",
      AUTH_RP_ID: "example.invalid",
      OWNER_BOOTSTRAP_SECRET: "synthetic-only-placeholder"
    };
    for (const [path, method] of [
      ["/auth/session", "GET"],
      ["/auth/login/options", "POST"],
      ["/api/workspaces/demo", "GET"],
      ["/api/workspaces/demo/mutations", "POST"]
    ]) {
      const response = await worker.fetch(
        new Request(`https://example.invalid${path}`, { method }), env, {}
      );
      assert.equal(response.status, 503, `${method} ${path}`);
      assert.deepEqual(await response.json(), {
        error: "backend_not_ready",
        message: "My Money Next backend is not enabled yet."
      });
    }
  });

  it("does not expose database or environment details", async () => {
    const response = await worker.fetch(new Request("https://example.invalid/health"));
    const body = await response.text();
    assert.equal(response.status, 503);
    assert.equal(body.includes("DB"), false);
    assert.equal(body.includes("production"), false);
    assert.equal(body.includes("secret"), false);
  });
});
