import { describe, expect, it, vi } from "vitest";
import { proxyToStagingApi, type StagingApiEnvironment } from "./staging-api-proxy";

function makeEnv(): StagingApiEnvironment {
  return {
    MY_MONEY_API_ENV: "staging",
    MY_MONEY_API_ORIGIN: "https://mymoney-staging.pages.dev",
    MY_MONEY_API: {
      fetch: vi.fn(async () => new Response("staging-ok", { status: 200 }))
    }
  };
}

function makeRequest(url: string, origin?: string): Request {
  return new Request(url, {
    headers: origin ? { Origin: origin } : { "Sec-Fetch-Site": "same-origin" }
  });
}

describe("staging Pages API proxy", () => {
  it("forwards requests from the stable staging origin", async () => {
    const env = makeEnv();
    const response = await proxyToStagingApi(
      makeRequest("https://mymoney-staging.pages.dev/api/workspaces/current", "https://mymoney-staging.pages.dev"),
      env,
      "/api/workspaces/"
    );
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("staging-ok");
    expect(env.MY_MONEY_API?.fetch).toHaveBeenCalledOnce();
  });

  it("forwards requests from a preview hostname in this Pages project", async () => {
    const env = makeEnv();
    const previewOrigin = "https://fix-legacy-preflight-diagnos.mymoney-staging.pages.dev";
    const response = await proxyToStagingApi(
      makeRequest(previewOrigin + "/api/workspaces/current", previewOrigin),
      env,
      "/api/workspaces/"
    );
    expect(response.status).toBe(200);
    expect(env.MY_MONEY_API?.fetch).toHaveBeenCalledOnce();
  });

  it("rejects a hostname outside this Pages project", async () => {
    const env = makeEnv();
    const response = await proxyToStagingApi(
      makeRequest("https://attacker.pages.dev/api/workspaces/current", "https://attacker.pages.dev"),
      env,
      "/api/workspaces/"
    );
    expect(response.status).toBe(503);
    expect(env.MY_MONEY_API?.fetch).not.toHaveBeenCalled();
  });

  it("rejects a mismatched Origin header even on an allowed preview hostname", async () => {
    const env = makeEnv();
    const previewOrigin = "https://fix-legacy-preflight-diagnos.mymoney-staging.pages.dev";
    const response = await proxyToStagingApi(
      makeRequest(previewOrigin + "/api/workspaces/current", "https://evil.example"),
      env,
      "/api/workspaces/"
    );
    expect(response.status).toBe(403);
    expect(env.MY_MONEY_API?.fetch).not.toHaveBeenCalled();
  });

  it("does not forward when the explicit staging service binding is absent", async () => {
    const env = makeEnv();
    delete env.MY_MONEY_API;
    const previewOrigin = "https://fix-legacy-preflight-diagnos.mymoney-staging.pages.dev";
    const response = await proxyToStagingApi(
      makeRequest(previewOrigin + "/api/workspaces/current", previewOrigin),
      env,
      "/api/workspaces/"
    );
    expect(response.status).toBe(503);
  });

  it("does not accept the separate Next staging Pages project", async () => {
    const env = makeEnv();
    const response = await proxyToStagingApi(
      makeRequest("https://abc123.mymoney-next-staging.pages.dev/api/workspaces/current", "https://abc123.mymoney-next-staging.pages.dev"),
      env,
      "/api/workspaces/"
    );
    expect(response.status).toBe(503);
    expect(env.MY_MONEY_API?.fetch).not.toHaveBeenCalled();
  });

  it("does not accept a similarly named but unrelated hostname", async () => {
    const env = makeEnv();
    const response = await proxyToStagingApi(
      makeRequest("https://mymoney-staging.pages.dev.attacker.example/api/workspaces/current", "https://mymoney-staging.pages.dev.attacker.example"),
      env,
      "/api/workspaces/"
    );
    expect(response.status).toBe(503);
    expect(env.MY_MONEY_API?.fetch).not.toHaveBeenCalled();
  });
});
