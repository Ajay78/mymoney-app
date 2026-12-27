import { describe, expect, it } from "vitest";
import {
  SYNC_COLLECTIONS, buildWorkspaceChanges, buildWorkspaceSettingsChanges, createWorkspaceMutation,
  fromRemoteSnapshot, toRemoteCollections, toRemoteSettings
} from "./workspace-sync";
import type { SyncCollection } from "./workspace-sync";
import type { WorkspaceSnapshot } from "../transactions/store";
import type { SyncCollection } from "./workspace-sync";

const emptyCollections = (): Record<SyncCollection, unknown[]> => Object.fromEntries(SYNC_COLLECTIONS.map(name => [name, []])) as unknown as Record<SyncCollection, unknown[]>;
const localSnapshot = (overrides: Partial<WorkspaceSnapshot> = {}) => ({
  accounts: [], transactions: [], cashAdjustments: [], reconciliations: [], auditLog: [],
  cashLegacyReviews: [], dataHealthReviews: [], duplicateReviews: [], lendingLoans: [],
  lendingPoolFunds: [], lendingPoolAdjustments: [], lendingPoolOpeningBalance: null,
  lendingPoolReconciliations: [], budgets: [], goals: [], goalEntries: [],
  recurringTemplates: [], recurringOccurrences: [], paymentCommitments: [],
  investmentHoldings: [], investmentValuations: [], investmentContributions: [],
  investmentBasisAdjustments: [], liabilities: [], manualAssets: [], brokerCashAccountIds: [],
  ...overrides
}) as WorkspaceSnapshot;

describe("workspace sync adapter", () => {
  it("maps every supported collection and keeps workspace settings separate", () => {
    const snapshot = localSnapshot({
      accounts: [{ id: "a1", name: "Cash" } as never],
      brokerCashAccountIds: ["a1"],
      lendingPoolOpeningBalance: { id: "opening-1", amount: 1000 } as never
    });
    const collections = toRemoteCollections(snapshot);
    expect(collections.accounts).toEqual([{ id: "a1", name: "Cash" }]);
    expect(Object.keys(collections)).toEqual([...SYNC_COLLECTIONS]);
    expect(toRemoteSettings(snapshot)).toEqual({
      brokerCashAccountIds: ["a1"],
      lendingPoolOpeningBalance: { id: "opening-1", amount: 1000 }
    });
  });

  it("hydrates a complete remote snapshot without inventing audit events", () => {
    const remote = {
      workspaceId: "workspace-1", role: "owner" as const, workspaceRevision: 4,
      collections: emptyCollections(), revisions: {},
      settings: { brokerCashAccountIds: ["a1"], lendingPoolOpeningBalance: null }
    };
    const hydrated = fromRemoteSnapshot(remote, []);
    expect(hydrated.accounts).toEqual([]);
    expect(hydrated.brokerCashAccountIds).toEqual(["a1"]);
    expect(hydrated.auditLog).toEqual([]);
  });

  it("creates insert, update and delete operations with record revisions", () => {
    const before = emptyCollections() as ReturnType<typeof emptyCollections>;
    const after = emptyCollections() as ReturnType<typeof emptyCollections>;
    before.accounts = [{ id: "update-1", name: "Old" }, { id: "delete-1", name: "Gone" }];
    after.accounts = [{ id: "update-1", name: "New" }, { id: "insert-1", name: "New account" }];
    const changes = buildWorkspaceChanges(before, after, {
      "accounts:update-1": 3, "accounts:delete-1": 2
    });
    expect(changes).toEqual([
      { collection: "accounts", recordId: "update-1", operation: "update", expectedRevision: 3, payload: { id: "update-1", name: "New" } },
      { collection: "accounts", recordId: "insert-1", operation: "insert", expectedRevision: 0, payload: { id: "insert-1", name: "New account" } },
      { collection: "accounts", recordId: "delete-1", operation: "delete", expectedRevision: 2 }
    ]);
  });

  it("uses the workspace revision and idempotency key for one atomic request", () => {
    const changes = [{ collection: "accounts", recordId: "a1", operation: "insert", expectedRevision: 0, payload: { id: "a1" } }] as const;
    expect(createWorkspaceMutation({ workspaceRevision: 7, revisions: {} }, [...changes], "request-1")).toEqual({
      expectedWorkspaceRevision: 7, changes: [...changes], idempotencyKey: "request-1"
    });
  });

  it("builds guarded setting updates and omits unchanged defaults", () => {
    expect(buildWorkspaceSettingsChanges({}, {
      brokerCashAccountIds: ["broker-1"], lendingPoolOpeningBalance: null
    })).toEqual([{
      key: "brokerCashAccountIds", operation: "upsert", expectedPresent: false, value: ["broker-1"]
    }]);
    expect(buildWorkspaceSettingsChanges({
      brokerCashAccountIds: ["broker-1"], lendingPoolOpeningBalance: null
    }, {
      brokerCashAccountIds: [], lendingPoolOpeningBalance: null
    })).toEqual([{
      key: "brokerCashAccountIds", operation: "delete", expectedPresent: true, expectedValue: ["broker-1"]
    }]);
  });

  it("includes settings in the same bounded idempotent workspace mutation", () => {
    const settings = buildWorkspaceSettingsChanges({}, { brokerCashAccountIds: ["broker-1"] });
    const mutation = createWorkspaceMutation(
      { workspaceRevision: 7, revisions: {} }, [], "settings-request-1", settings
    );
    expect(mutation).toEqual({
      expectedWorkspaceRevision: 7,
      changes: [],
      settings,
      idempotencyKey: "settings-request-1"
    });
  });

  it("refuses to split a cross-collection change set above the server atomic limit", () => {
    const before = emptyCollections();
    const after = emptyCollections();
    after.accounts = Array.from({ length: 101 }, (_, index) => ({ id: `a${index}` }));
    expect(() => buildWorkspaceChanges(before, after, {})).toThrow(/atomic limit of 100/);
  });

  it("rejects duplicate local identities and incomplete remote collections", () => {
    expect(() => toRemoteCollections(localSnapshot({
      accounts: [{ id: "same" }, { id: "same" }] as never
    }))).toThrow(/duplicate record IDs/);
    const collections = emptyCollections();
    delete (collections as Record<string, unknown>).liabilities;
    expect(() => fromRemoteSnapshot({
      workspaceId: "workspace-1", role: "owner", workspaceRevision: 1,
      collections, revisions: {}
    })).toThrow(/missing its liabilities collection/);
  });
});
