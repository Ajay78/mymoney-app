import { describe, expect, it } from "vitest";
import { createFullTestSnapshot } from "./test-fixtures";
import { reconcileLegacyImport } from "./legacy-import-reconciliation";
import type { LegacyFinancialProjection } from "./legacy-migration";

const projection: LegacyFinancialProjection = {
  asOfDate: "2026-12-27",
  accountPostingCount: 3,
  poolPostingCount: 2,
  poolBalanceMinor: 125000,
  accountBalances: [
    { accountId: "account-a", name: "Synthetic account", calculatedMinor: 500000 }
  ],
  issues: []
};
const base = (): Parameters<typeof reconcileLegacyImport>[0] => {
  const candidate = createFullTestSnapshot();
  return {
    expectedWorkspaceId: "workspace-staging-test",
    remoteWorkspaceId: "workspace-staging-test",
    remoteWorkspaceRevision: 12,
    commitAuditEventPresent: true,
    candidate,
    remote: structuredClone(candidate),
    candidateFinancialProjection: projection,
    remoteFinancialProjection: structuredClone(projection)
  };
};

describe("legacy import read-back reconciliation", () => {
  it("accepts an exact snapshot, settings and independent financial projection match", async () => {
    const result = await reconcileLegacyImport(base());
    expect(result.reconciled).toBe(true);
    expect(result.blockers).toEqual([]);
    expect(result.collections).toHaveLength(23);
    expect(result.collections.every(item => item.missingIds.length === 0 && item.extraIds.length === 0 && item.changedIds.length === 0)).toBe(true);
    expect(result.financialProjectionMatches).toBe(true);
  });

  it("detects changed record content and supplies hashes without exposing record payloads", async () => {
    const input = base();
    input.remote.accounts[0].openingBalance += 1;
    const result = await reconcileLegacyImport(input);
    const accounts = result.collections.find(item => item.collection === "accounts");
    expect(result.reconciled).toBe(false);
    expect(accounts?.changedIds).toContain(input.candidate.accounts[0].id);
    expect(accounts?.changedHashes[0].candidateSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(accounts?.changedHashes[0].remoteSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(JSON.stringify(result)).not.toContain("openingBalance");
  });

  it("reports missing and extra record identities", async () => {
    const input = base();
    input.remote.accounts = input.remote.accounts.slice(1);
    input.remote.transactions.push({ ...input.remote.transactions[0], id: "remote-only-transaction" });
    const result = await reconcileLegacyImport(input);
    const accounts = result.collections.find(item => item.collection === "accounts");
    const transactions = result.collections.find(item => item.collection === "transactions");
    expect(accounts?.missingIds).toContain(input.candidate.accounts[0].id);
    expect(transactions?.extraIds).toContain("remote-only-transaction");
    expect(result.reconciled).toBe(false);
  });

  it("compares workspace settings including absent-versus-present values", async () => {
    const input = base();
    input.candidateSettings = { brokerCashAccountIds: ["account-a"], lendingPoolOpeningBalance: null };
    input.remoteSettings = { brokerCashAccountIds: [], lendingPoolOpeningBalance: null };
    const result = await reconcileLegacyImport(input);
    expect(result.settingsMismatches).toEqual(["brokerCashAccountIds"]);
    expect(result.reconciled).toBe(false);
  });

  it("blocks mismatched independent account and lending projections", async () => {
    const input = base();
    input.remoteFinancialProjection = { ...projection, poolBalanceMinor: 124999 };
    const result = await reconcileLegacyImport(input);
    expect(result.financialProjectionMatches).toBe(false);
    expect(result.blockers).toContain("The independently recalculated account or lending financial projections do not match.");
  });

  it("blocks wrong workspace, invalid revision and missing import audit event", async () => {
    const input = base();
    input.remoteWorkspaceId = "another-workspace";
    input.remoteWorkspaceRevision = 0;
    input.commitAuditEventPresent = false;
    const result = await reconcileLegacyImport(input);
    expect(result.reconciled).toBe(false);
    expect(result.workspaceIdMatches).toBe(false);
    expect(result.auditEventPresent).toBe(false);
    expect(result.blockers).toHaveLength(3);
  });

  it("uses the stable key identity for data health reviews", async () => {
    const input = base();
    const review = { key: "review-key", status: "expected" as const, group: "synthetic", title: "Synthetic review", detail: "Test-only review", target: null, reviewedAt: "2026-12-27T00:00:00.000Z" };
    input.candidate.dataHealthReviews.push(review);
    input.remote.dataHealthReviews.push({ ...review, key: "different-review-key" });
    const result = await reconcileLegacyImport(input);
    const reviews = result.collections.find(item => item.collection === "dataHealthReviews");
    expect(reviews?.missingIds.length).toBe(1);
    expect(reviews?.extraIds).toContain("different-review-key");
  });
});
