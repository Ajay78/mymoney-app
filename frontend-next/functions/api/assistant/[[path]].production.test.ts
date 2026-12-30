import { describe, expect, it, vi } from "vitest";
import { onRequest } from "./[[path]]";

const origin = "https://mymoney-next.pages.dev";

describe("production assistant Pages route", () => {
  it("forwards the chat request unchanged through the production service binding", async () => {
    const upstream = vi.fn(async (request: Request) => {
      expect(request.url).toBe(origin + "/api/assistant/chat");
      expect(request.method).toBe("POST");
      expect(await request.clone().json()).toEqual({ message: "How do I find recurring payments?" });
      return Response.json({ reply: "Open More, then Payments & Recurring." });
    });
    const request = new Request(origin + "/api/assistant/chat", {
      method: "POST",
      headers: { Origin: origin, "Sec-Fetch-Site": "same-origin", "Content-Type": "application/json" },
      body: JSON.stringify({ message: "How do I find recurring payments?" })
    });

    const response = await onRequest({
      request,
      env: { MY_MONEY_API_ENV: "production", MY_MONEY_API_ORIGIN: origin, MY_MONEY_API: { fetch: upstream } }
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ reply: "Open More, then Payments & Recurring." });
    expect(upstream).toHaveBeenCalledOnce();
  });

  it("fails closed when the production marker or binding is absent", async () => {
    const upstream = vi.fn();
    const response = await onRequest({
      request: new Request(origin + "/api/assistant/chat", { method: "POST", headers: { Origin: origin } }),
      env: { MY_MONEY_API_ENV: "staging", MY_MONEY_API_ORIGIN: origin, MY_MONEY_API: { fetch: upstream } }
    });

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ error: "backend_not_ready" });
    expect(upstream).not.toHaveBeenCalled();
  });

  it("rejects cross-origin requests before forwarding", async () => {
    const upstream = vi.fn();
    const response = await onRequest({
      request: new Request(origin + "/api/assistant/chat", {
        method: "POST",
        headers: { Origin: "https://evil.example", "Sec-Fetch-Site": "cross-site" }
      }),
      env: { MY_MONEY_API_ENV: "production", MY_MONEY_API_ORIGIN: origin, MY_MONEY_API: { fetch: upstream } }
    });

    expect(response.status).toBe(403);
    expect(upstream).not.toHaveBeenCalled();
  });

  it("rejects a mismatched configured origin and never falls back to staging", async () => {
    const upstream = vi.fn();
    const response = await onRequest({
      request: new Request(origin + "/api/assistant/chat", { method: "POST", headers: { Origin: origin } }),
      env: {
        MY_MONEY_API_ENV: "production",
        MY_MONEY_API_ORIGIN: "https://staging-next.mymoney-next-staging.pages.dev",
        MY_MONEY_API: { fetch: upstream }
      }
    });

    expect(response.status).toBe(503);
    expect(upstream).not.toHaveBeenCalled();
  });

  it("rejects paths outside the assistant API namespace", async () => {
    const upstream = vi.fn();
    const response = await onRequest({
      request: new Request(origin + "/api/workspaces/private", { headers: { Origin: origin } }),
      env: { MY_MONEY_API_ENV: "production", MY_MONEY_API_ORIGIN: origin, MY_MONEY_API: { fetch: upstream } }
    });

    expect(response.status).toBe(404);
    expect(upstream).not.toHaveBeenCalled();
  });
});
