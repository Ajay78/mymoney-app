import { describe, expect, it } from "vitest";
import { SYNC_COLLECTIONS, toRemoteCollections, type SyncCollection } from "../auth/workspace-sync";
import { createFullTestSnapshot } from "./test-fixtures";
import { buildLegacyImportPreflight } from "./legacy-import-preflight";

function emptyCollections(): Record<SyncCollection, unknown[]> {
  return Object.fromEntries(SYNC_COLLECTIONS.map(name => [name, []])) as unknown as Record<SyncCollection, unknown[]>;
}
function candidateWithOneAccount() {
  const snapshot = createFullTestSnapshot();
  return {
    ...snapshot,
    accounts: [snapshot.accounts[0]],
    transactions: [], cashAdjustments: [], reconciliations: [],
    cashLegacyReviews: [], dataHealthReviews: [], duplicateReviews: [],
    lendingLoans: [], lendingPoolFunds: [], lendingPoolAdjustments: [],
    lendingPoolReconciliations: [], budgets: [], goals: [], goalEntries: [],
    recurringTemplates: [], recurringOccurrences: [], paymentCommitments: [],
    investmentHoldings: [], investmentValuations: [], investmentContributions: [],
    investmentBasisAdjustments: [], liabilities: [], manualAssets: [],
    auditLog: [], brokerCashAccountIds: [], lendingPoolOpeningBalance: null
  };
}
const base = () => ({
  currentCollections: emptyCollections(),
  candidate: candidateWithOneAccount(),
  revisions: {},
  currentSettings: {},
  workspaceRevision: 1,
  sourceFingerprintVerified: true,
  mapperErrorCount: 0,
  pendingOfflineWrites: 0,
  mutationInFlight: false
});

describe("legacy atomic import preflight", () => {
  it("marks a small, verified, clean candidate eligible and counts its exact changes", () => {
    const result = buildLegacyImportPreflight(base());
    expect(result.eligible).toBe(true);
    expect(result.changes).toEqual({ inserts: 1, updates: 0, deletes: 0, settings: 0, total: 1 });
    expect(result.requestByteLength).toBeGreaterThan(0);
    expect(result.requestByteLength).toBeLessThanOrEqual(result.limits.maxRequestBytes);
  });

  it("reports an unchanged candidate as a no-op instead of throwing while building an empty mutation", () => {
    const input = base();
    const result = buildLegacyImportPreflight({ ...input, currentCollections: toRemoteCollections(input.candidate) });
    expect(result.eligible).toBe(false);
    expect(result.changes.total).toBe(0);
    expect(result.requestByteLength).toBeNull();
    expect(result.blockers.join(" ")).toContain("already matches the current workspace");
  });

  it("rejects a candidate over the 100-change atomic limit without creating a chunked request", () => {
    const input = base();
    const snapshot = input.candidate;
    const transactions = Array.from({ length: 101 }, (_, index) => ({
      id: `synthetic-tx-${index}`, kind: "Expense", amount: 1, date: "2026-01-01",
      title: "Synthetic", category: "Test", accountId: "test-acc-hdfc"
    }));
    const result = buildLegacyImportPreflight({ ...input, candidate: { ...snapshot, accounts: [], transactions } });
    expect(result.eligible).toBe(false);
    expect(result.changes.total).toBe(101);
    expect(result.requestByteLength).toBeNull();
    expect(result.blockers.join(" ")).toContain("No chunked import is allowed");
  });

  it("includes workspace settings in the same atomic change count", () => {
    const input = base();
    const candidate = { ...input.candidate, brokerCashAccountIds: ["test-acc-hdfc"] };
    const result = buildLegacyImportPreflight({ ...input, candidate });
    expect(result.eligible).toBe(true);
    expect(result.changes.settings).toBe(1);
    expect(result.changes.total).toBe(2);
  });

  it("rejects a request over 256 KiB even when the change count fits", () => {
    const input = base();
    const snapshot = input.candidate;
    const oversizedAccount = { ...snapshot.accounts[0], name: "x".repeat(270_000) };
    const result = buildLegacyImportPreflight({
      ...input, candidate: { ...snapshot, accounts: [oversizedAccount] }
    });
    expect(result.eligible).toBe(false);
    expect(result.changes.total).toBe(1);
    expect(result.requestByteLength).toBeGreaterThan(result.limits.maxRequestBytes);
    expect(result.blockers.join(" ")).toContain("HTTP limit");
  });

  it("blocks an unverified source, mapper errors, pending queue and in-flight mutation", () => {
    const result = buildLegacyImportPreflight({
      ...base(), sourceFingerprintVerified: false, mapperErrorCount: 1,
      pendingOfflineWrites: 2, mutationInFlight: true
    });
    expect(result.eligible).toBe(false);
    expect(result.blockers).toHaveLength(4);
  });

  it("rejects stale or missing workspace revisions", () => {
    const result = buildLegacyImportPreflight({ ...base(), workspaceRevision: 0 });
    expect(result.eligible).toBe(false);
    expect(result.requestByteLength).toBeNull();
    expect(result.blockers).toContain("A current secure workspace revision is required.");
  });

  it("rejects duplicate candidate identities before any request can be sized", () => {
    const snapshot = candidateWithOneAccount();
    const resultInput = {
      ...base(),
      candidate: { ...snapshot, accounts: [snapshot.accounts[0], snapshot.accounts[0]] }
    };
    expect(() => buildLegacyImportPreflight(resultInput)).toThrow("duplicate");
  });
});
