import { describe, expect, it, vi } from "vitest";
import { onRequest } from "./[[path]]";

const origin = "https://staging-next.mymoney-next-staging.pages.dev";

describe("staging assistant Pages route", () => {
  it("forwards the chat request unchanged through the staging service binding", async () => {
    const upstream = vi.fn(async (request: Request) => {
      expect(request.url).toBe(origin + "/api/assistant/chat");
      expect(request.method).toBe("POST");
      expect(await request.clone().json()).toEqual({ message: "How do I find recurring payments?" });
      return Response.json({ reply: "Open Recurring." });
    });
    const request = new Request(origin + "/api/assistant/chat", {
      method: "POST",
      headers: { Origin: origin, "Content-Type": "application/json" },
      body: JSON.stringify({ message: "How do I find recurring payments?" })
    });

    const response = await onRequest({
      request,
      env: { MY_MONEY_API_ENV: "staging", MY_MONEY_API_ORIGIN: origin, MY_MONEY_API: { fetch: upstream } }
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ reply: "Open Recurring." });
    expect(upstream).toHaveBeenCalledOnce();
  });

  it("fails closed without a staging binding", async () => {
    const response = await onRequest({
      request: new Request(origin + "/api/assistant/chat", { method: "POST", headers: { Origin: origin } }),
      env: { MY_MONEY_API_ENV: "production", MY_MONEY_API_ORIGIN: "https://mymoney-next.pages.dev" }
    });

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ error: "backend_not_ready" });
  });

  it("rejects cross-origin requests before forwarding", async () => {
    const upstream = vi.fn();
    const response = await onRequest({
      request: new Request(origin + "/api/assistant/chat", { method: "POST", headers: { Origin: "https://evil.example" } }),
      env: { MY_MONEY_API_ENV: "staging", MY_MONEY_API_ORIGIN: origin, MY_MONEY_API: { fetch: upstream } }
    });

    expect(response.status).toBe(403);
    expect(upstream).not.toHaveBeenCalled();
  });
});
