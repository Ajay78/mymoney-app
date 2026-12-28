import { describe, expect, it, vi } from "vitest";
import { proxyToStagingApi, type StagingApiEnvironment } from "../../functions/_shared/staging-api-proxy";

const ORIGIN = "https://mymoney-staging.pages.dev";

function makeRequest(path: string, init: RequestInit = {}): Request {
  return new Request(`${ORIGIN}${path}`, {
    ...init,
    headers: {
      "Sec-Fetch-Site": "same-origin",
      ...(init.headers as Record<string, string> | undefined)
    }
  });
}

function configuredEnvironment(fetch = vi.fn().mockResolvedValue(new Response("ok"))): StagingApiEnvironment {
  return {
    MY_MONEY_API_ENV: "staging",
    MY_MONEY_API_ORIGIN: ORIGIN,
    MY_MONEY_API: { fetch }
  };
}

describe("Pages-to-Worker staging API proxy", () => {
  it("fails closed when the Service Binding is missing", async () => {
    const response = await proxyToStagingApi(makeRequest("/auth/session"), {
      MY_MONEY_API_ENV: "staging",
      MY_MONEY_API_ORIGIN: ORIGIN
    }, "/auth/");

    expect(response.status).toBe(503);
    expect(response.headers.get("cache-control")).toBe("no-store, max-age=0");
  });

  it("fails closed unless the environment is explicitly staging", async () => {
    const fetch = vi.fn();
    const response = await proxyToStagingApi(makeRequest("/auth/session"), {
      ...configuredEnvironment(fetch),
      MY_MONEY_API_ENV: "production"
    }, "/auth/");

    expect(response.status).toBe(503);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("forwards requests from preview hostnames in this Pages project", async () => {
    const upstream = new Response("preview-staging-ok", { status: 200 });
    const fetch = vi.fn().mockResolvedValue(upstream);
    const request = new Request("https://abc123.mymoney-staging.pages.dev/auth/session", {
      headers: { "Sec-Fetch-Site": "same-origin" }
    });
    const response = await proxyToStagingApi(request, configuredEnvironment(fetch), "/auth/");

    expect(response).toBe(upstream);
    expect(response.status).toBe(200);
    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledWith(request);
  });

  it("rejects preview hostnames outside this Pages project", async () => {
    const fetch = vi.fn();
    const request = new Request("https://abc123.other-project.pages.dev/auth/session", {
      headers: { "Sec-Fetch-Site": "same-origin" }
    });
    const response = await proxyToStagingApi(request, configuredEnvironment(fetch), "/auth/");

    expect(response.status).toBe(503);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rejects the separate Next staging Pages project", async () => {
    const fetch = vi.fn();
    const request = new Request("https://abc123.mymoney-next-staging.pages.dev/auth/session", {
      headers: { "Sec-Fetch-Site": "same-origin" }
    });
    const response = await proxyToStagingApi(request, configuredEnvironment(fetch), "/auth/");
    expect(response.status).toBe(503);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rejects a cross-origin browser request", async () => {
    const fetch = vi.fn();
    const response = await proxyToStagingApi(makeRequest("/auth/session", {
      headers: { Origin: "https://attacker.invalid" }
    }), configuredEnvironment(fetch), "/auth/");

    expect(response.status).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rejects insecure, path-bearing or malformed configured origins", async () => {
    for (const origin of [
      "http://mymoney-staging.pages.dev",
      "https://mymoney-staging.pages.dev/auth",
      "https://mymoney-staging.pages.dev/",
      "https://user@mymoney-staging.pages.dev",
      "not-a-url"
    ]) {
      const fetch = vi.fn();
      const response = await proxyToStagingApi(makeRequest("/auth/session"), {
        ...configuredEnvironment(fetch),
        MY_MONEY_API_ORIGIN: origin
      }, "/auth/");
      expect(response.status).toBe(503);
      expect(fetch).not.toHaveBeenCalled();
    }
  });

  it("forwards the original same-origin request through the staging binding", async () => {
    const upstream = new Response("worker-response", {
      status: 201,
      headers: { "X-Upstream": "staging-worker" }
    });
    const fetch = vi.fn().mockResolvedValue(upstream);
    const request = makeRequest("/api/workspaces/demo/mutations", {
      method: "POST",
      headers: { Origin: ORIGIN, "Content-Type": "application/json" },
      body: JSON.stringify({ mutationId: "synthetic-test" })
    });

    const response = await proxyToStagingApi(request, configuredEnvironment(fetch), "/api/workspaces/");

    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledWith(request);
    expect(response).toBe(upstream);
    expect(response.status).toBe(201);
    expect(response.headers.get("x-upstream")).toBe("staging-worker");
  });

  it("does not forward paths outside the route family", async () => {
    const fetch = vi.fn();
    const response = await proxyToStagingApi(makeRequest("/oauth/start"), configuredEnvironment(fetch), "/auth/");

    expect(response.status).toBe(404);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("fails closed if the Service Binding throws", async () => {
    const fetch = vi.fn().mockRejectedValue(new Error("private worker detail"));
    const response = await proxyToStagingApi(makeRequest("/auth/session"), configuredEnvironment(fetch), "/auth/");

    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("private worker detail");
  });
});
