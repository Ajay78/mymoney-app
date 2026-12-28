import { describe, expect, it } from "vitest";
import { createFullTestSnapshot } from "./test-fixtures";
import { deriveWorkspaceFinancialProjection, reconcileWorkspaceSnapshots } from "./legacy-import-financial-projection";
import {
  applyImportRecoveryEvidence, classifyAmbiguousImportOutcome,
  markImportAmbiguous, markImportSubmitted, type ImportRecoveryState,
} from "./legacy-import-recovery";

describe("workspace financial projection adapter", () => {
  it("uses canonical account and Lending Pool posting projections for a synthetic workspace", () => {
    const result = deriveWorkspaceFinancialProjection(createFullTestSnapshot());
    expect(result.asOfDate).toBe("2026-12-26");
    expect(result.accountBalances.length).toBeGreaterThan(0);
    expect(result.accountPostingCount).toBeGreaterThan(0);
    expect(result.poolPostingCount).toBeGreaterThan(0);
    expect(result.poolBalanceMinor).not.toBeNull();
  });

  it("changes calculated balances when a real posting input changes", () => {
    const snapshot = createFullTestSnapshot();
    const before = deriveWorkspaceFinancialProjection(snapshot);
    snapshot.transactions.push({
      id: "synthetic-projection-extra", kind: "Income", amount: 100,
      date: "2026-12-20", title: "Synthetic test", category: "Test", accountId: "test-acc-hdfc",
    });
    const after = deriveWorkspaceFinancialProjection(snapshot);
    const oldBalance = before.accountBalances.find(row => row.accountId === "test-acc-hdfc")!.calculatedMinor;
    const newBalance = after.accountBalances.find(row => row.accountId === "test-acc-hdfc")!.calculatedMinor;
    expect(newBalance - oldBalance).toBe(10000);
  });

  it("fails closed when no valid financial date exists", () => {
    const snapshot = createFullTestSnapshot();
    snapshot.transactions = [];
    snapshot.cashAdjustments = [];
    snapshot.lendingLoans = [];
    snapshot.lendingPoolFunds = [];
    snapshot.lendingPoolAdjustments = [];
    snapshot.lendingPoolOpeningBalance = null;
    expect(() => deriveWorkspaceFinancialProjection(snapshot)).toThrow(/no valid dated financial activity/);
  });
});

describe("ambiguous import recovery state machine", () => {
  const prepared: ImportRecoveryState = { status: "prepared", idempotencyKey: "synthetic-key", requestSha256: "a".repeat(64) };
  it("requires prepared → submitted → ambiguous before evidence is accepted", () => {
    const submitted = markImportSubmitted(prepared);
    const ambiguous = markImportAmbiguous(submitted);
    expect(ambiguous.status).toBe("ambiguous");
    expect(() => applyImportRecoveryEvidence(submitted, {
      lookup: "committed", candidateReadBackMatches: true, preImportReadBackMatches: false, fullReconciliationPassed: true,
    })).toThrow(/ambiguous import/);
  });
  it("marks committed only when server lookup and full read-back both prove it", () => {
    expect(classifyAmbiguousImportOutcome({
      lookup: "committed", candidateReadBackMatches: true, preImportReadBackMatches: false, fullReconciliationPassed: true,
    })).toBe("committed");
  });
  it("keeps a missing lookup ambiguous because the original request may still commit", () => {
    expect(classifyAmbiguousImportOutcome({
      lookup: "not_found_now", candidateReadBackMatches: false, preImportReadBackMatches: true, fullReconciliationPassed: false,
    })).toBe("unknown");
  });
  it("marks not committed only after explicit rejection and unchanged pre-import snapshot", () => {
    expect(classifyAmbiguousImportOutcome({
      lookup: "rejected", candidateReadBackMatches: false, preImportReadBackMatches: true, fullReconciliationPassed: false,
    })).toBe("not_committed");
  });
  it("blocks conflicting and unavailable evidence without permitting retry", () => {
    const ambiguous = markImportAmbiguous(markImportSubmitted(prepared));
    const blocked = applyImportRecoveryEvidence(ambiguous, {
      lookup: "unavailable", candidateReadBackMatches: false, preImportReadBackMatches: false, fullReconciliationPassed: false,
    });
    expect(blocked.status).toBe("blocked");
    expect(() => markImportSubmitted(blocked)).toThrow();
  });
  it("does not classify committed server state as complete without full reconciliation", () => {
    expect(classifyAmbiguousImportOutcome({
      lookup: "committed", candidateReadBackMatches: true, preImportReadBackMatches: false, fullReconciliationPassed: false,
    })).toBe("blocked");
  });
});

describe("snapshot-to-readback reconciliation wiring", () => {
  it("calculates candidate and remote projections independently before reconciliation", async () => {
    const candidate = createFullTestSnapshot();
    const result = await reconcileWorkspaceSnapshots({
      expectedWorkspaceId: "synthetic-workspace",
      remoteWorkspaceId: "synthetic-workspace",
      remoteWorkspaceRevision: 4,
      commitAuditEventPresent: true,
      candidate,
      remote: structuredClone(candidate),
    });
    expect(result.reconciled).toBe(true);
    expect(result.financialProjectionMatches).toBe(true);
  });

  it("blocks when the remote financial projection differs even if projection values were never supplied by the caller", async () => {
    const candidate = createFullTestSnapshot();
    const remote = structuredClone(candidate);
    remote.transactions[0].amount += 1;
    const result = await reconcileWorkspaceSnapshots({
      expectedWorkspaceId: "synthetic-workspace",
      remoteWorkspaceId: "synthetic-workspace",
      remoteWorkspaceRevision: 4,
      commitAuditEventPresent: true,
      candidate,
      remote,
    });
    expect(result.reconciled).toBe(false);
    expect(result.financialProjectionMatches).toBe(false);
  });
});
