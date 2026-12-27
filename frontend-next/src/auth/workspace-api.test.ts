import { afterEach, describe, expect, it, vi } from "vitest";
import { getWorkspaceIdempotencyResult, getWorkspaceSnapshot, mutateWorkspace, mutateWorkspaceExact } from "./workspace-api";

describe("protected workspace API client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("reads a snapshot through the same-origin route without caching", async () => {
    const payload = { workspaceId: "owner", role: "owner", workspaceRevision: 4, collections: {}, revisions: {} };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => payload
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(getWorkspaceSnapshot("owner/private")).resolves.toEqual(payload);

    expect(fetchMock).toHaveBeenCalledWith("/api/workspaces/owner%2Fprivate", {
      method: "GET",
      headers: {},
      credentials: "same-origin",
      cache: "no-store"
    });
  });

  it("posts atomic changes with revision, idempotency and CSRF protection", async () => {
    vi.stubGlobal("document", { cookie: "__Host-mymoney_csrf=csrf-token" });
    const payload = { applied: true, workspaceRevision: 5 };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => payload
    });
    vi.stubGlobal("fetch", fetchMock);
    const mutation = {
      expectedWorkspaceRevision: 4,
      changes: [{ operation: "update", collection: "transactions", recordId: "txn-1", payload: { id: "txn-1" }, expectedRevision: 2 }],
      idempotencyKey: "mutation-key-000001"
    };

    await expect(mutateWorkspace("owner", mutation)).resolves.toEqual(payload);

    expect(fetchMock).toHaveBeenCalledWith("/api/workspaces/owner/mutations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-MyMoney-CSRF": "csrf-token"
      },
      body: JSON.stringify(mutation),
      credentials: "same-origin",
      cache: "no-store"
    });
  });

  it("refuses mutations when the CSRF cookie is missing", async () => {
    vi.stubGlobal("document", { cookie: "" });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(mutateWorkspace("owner", {
      expectedWorkspaceRevision: 1,
      changes: [{ operation: "insert" }],
      idempotencyKey: "mutation-key-000001"
    })).rejects.toThrow(/security token/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("validates mutation revision, changes and idempotency key before sending", async () => {
    vi.stubGlobal("document", { cookie: "__Host-mymoney_csrf=csrf-token" });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(mutateWorkspace("owner", {
      expectedWorkspaceRevision: 0,
      changes: [{ operation: "insert" }],
      idempotencyKey: "mutation-key-000001"
    })).rejects.toThrow(/revision/i);

    await expect(mutateWorkspace("owner", {
      expectedWorkspaceRevision: 1,
      changes: [],
      idempotencyKey: "mutation-key-000001"
    })).rejects.toThrow(/change/i);

    await expect(mutateWorkspace("owner", {
      expectedWorkspaceRevision: 1,
      changes: [{ operation: "insert" }],
      idempotencyKey: ""
    })).rejects.toThrow(/idempotency/i);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("surfaces a safe server message on authorization or revision failure", async () => {
    vi.stubGlobal("document", { cookie: "__Host-mymoney_csrf=csrf-token" });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 409,
      json: async () => ({ message: "Workspace revision conflict." })
    }));

    await expect(mutateWorkspace("owner", {
      expectedWorkspaceRevision: 1,
      changes: [{ operation: "insert" }],
      idempotencyKey: "mutation-key-000001"
    })).rejects.toThrow("Workspace revision conflict.");
  });
});
