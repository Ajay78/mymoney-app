import { describe, expect, it } from "vitest";
import { applySyncConflictChoices, buildSyncConflictReview } from "./workspace-sync-conflict-review";

describe("granular workspace conflict review", () => {
  it("shows only same-field overlapping changes when a common base exists", () => {
    const base = { accounts: [{ id: "a1", name: "Base", balance: 100 }] };
    const device = { accounts: [{ id: "a1", name: "Device name", balance: 100 }] };
    const server = { accounts: [{ id: "a1", name: "Server name", balance: 200 }] };
    const review = buildSyncConflictReview(base, device, server);
    expect(review.items).toHaveLength(1);
    expect(review.items[0].fields.map(field => field.key)).toEqual(["name"]);
  });

  it("lets the user choose fields independently while retaining non-conflicting server fields", () => {
    const base = { accounts: [{ id: "a1", name: "Base", balance: 100, note: "same" }] };
    const device = { accounts: [{ id: "a1", name: "Device name", balance: 100, note: "same" }] };
    const server = { accounts: [{ id: "a1", name: "Server name", balance: 200, note: "same" }] };
    const review = buildSyncConflictReview(base, device, server);
    const result = applySyncConflictChoices(server, device, review, { "accounts:a1#name": "device" }, server);
    expect(result.accounts[0]).toEqual({ id: "a1", name: "Device name", balance: 200, note: "same" });
  });

  it("requires an explicit choice for each conflicting field", () => {
    const base = { accounts: [{ id: "a1", name: "Base", balance: 100 }] };
    const device = { accounts: [{ id: "a1", name: "Device", balance: 100 }] };
    const server = { accounts: [{ id: "a1", name: "Server", balance: 100 }] };
    const review = buildSyncConflictReview(base, device, server);
    expect(() => applySyncConflictChoices(server, device, review, {})).toThrow(/Resolve every highlighted field/);
  });

  it("requires a record-level choice for an edit-versus-delete conflict", () => {
    const base = { accounts: [{ id: "a1", name: "Base" }] };
    const device = { accounts: [{ id: "a1", name: "Edited" }] };
    const server = { accounts: [] };
    const review = buildSyncConflictReview(base, device, server);
    expect(review.items[0].fields[0].kind).toBe("record");
    const keptDevice = applySyncConflictChoices(server, device, review, { "accounts:a1": "device" }, server);
    expect(keptDevice.accounts).toEqual([{ id: "a1", name: "Edited" }]);
    const keptServer = applySyncConflictChoices(server, device, review, { "accounts:a1": "server" }, server);
    expect(keptServer.accounts).toEqual([]);
  });

  it("marks first-sync comparisons as two-way and surfaces differing records", () => {
    const device = { accounts: [{ id: "a1", name: "Device" }] };
    const server = { accounts: [{ id: "a1", name: "Server" }] };
    const review = buildSyncConflictReview({}, device, server, true);
    expect(review.twoWay).toBe(true);
    expect(review.items[0].fields.map(field => field.key)).toEqual(["name"]);
  });
});
