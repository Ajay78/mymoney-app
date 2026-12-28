import { describe, expect, it } from "vitest";
import type { BackupProvider, LocalCheckpoint } from "../backup/backup-manager";
import { convertLegacyBackup } from "./legacy-migration";
import {
  buildLegacyMigrationManifest,
  createVerifiedMigrationRollbackCheckpoint,
  rollbackFromMigrationCheckpoint,
  verifyMigrationSourceFingerprint
} from "./legacy-migration-safety";

function fixture() {
  return {
    _backupUpdatedAt: "2026-12-16T07:59:37.414Z",
    brokerCashAccountIds: ["a1"],
    accounts: [{ id: "a1", name: "Main", bank: "HDFC", type: "Savings", opening: 1000, openingDate: "2026-01-01", purpose: "Household" }],
    transactions: [{ id: "t1", kind: "Expense", amount: 10.25, date: "2026-12-01", title: "Groceries", category: "Food", accountId: "a1" }],
    assets: [], liabilities: [], budgets: [], goals: [], investments: [], recurringTemplates: [], recurringOccurrences: [],
    paymentCommitments: [], lendingLoans: [{ id: "loan-1", repayments: [{ id: "repay-1" }] }],
    accountReconciliations: [], cashAdjustments: [], cashLegacyReviews: [], duplicateReviews: [], dataHealthReviews: [], auditLog: [],
    recurring: [], lendingPoolFunds: [], lendingPoolAdjustments: []
  };
}

function validFixture() {
  return {
    _backupUpdatedAt: "2026-12-16T07:59:37.414Z",
    brokerCashAccountIds: ["a1"],
    accounts: [{ id: "a1", name: "Main", bank: "HDFC", type: "Savings", opening: 1000, openingDate: "2026-01-01", purpose: "Household" }],
    transactions: [{ id: "t1", kind: "Expense", amount: 10.25, date: "2026-12-01", title: "Groceries", category: "Food", accountId: "a1" }],
    assets: [{ id: "as1", name: "Home", category: "Property", value: 100000 }],
    liabilities: [{ id: "l1", name: "Home loan", kind: "Home loan", amount: 500000, rate: 10.85, emi: 5000, remainingMonths: 120, monthlyExtra: 0, annualExtra: 0, balanceHistory: [{ date: "2026-12-01", amount: 500000 }] }],
    budgets: [{ id: "b1", month: "2026-12", category: "Food", amount: 5000 }],
    goals: [{ id: "g1", name: "Emergency", target: 100000, saved: 1000 }],
    investments: [{ id: "i1", name: "Index fund", type: "Mutual Funds", invested: 10000, value: 11000 }],
    recurringTemplates: [{ id: "rt1", name: "Internet", title: "Internet", amount: 900, kind: "Expense", category: "Bills", accountId: "a1", frequency: "monthly", nextDue: "2027-01-05" }],
    recurringOccurrences: [{ id: "ro1", templateId: "rt1", dueDate: "2026-12-05", amount: 900, status: "paid", transactionId: "t1" }],
    paymentCommitments: [{ id: "p1", name: "Insurance", amount: 1000, dueDate: "2027-01-01", accountId: "a1", transactionId: "t1" }],
    lendingLoans: [], accountReconciliations: [], cashAdjustments: [], cashLegacyReviews: [],
    duplicateReviews: [], dataHealthReviews: [], auditLog: [], recurring: [],
    lendingPoolFunds: [], lendingPoolAdjustments: []
  };
}

class MemoryProvider implements BackupProvider {
  readonly id = "memory";
  readonly label = "memory";
  rows = new Map<string, LocalCheckpoint>();
  async save(checkpoint: LocalCheckpoint) { this.rows.set(checkpoint.id, structuredClone(checkpoint)); }
  async list(scope: string) {
    return [...this.rows.values()].filter(row => row.scope === scope).map(row => ({ id: row.id, scope: row.scope, createdAt: row.createdAt, workspaceUpdatedAt: row.workspaceUpdatedAt, recordCount: row.recordCount }));
  }
  async read(id: string) { const value = this.rows.get(id); return value ? structuredClone(value) : null; }
}

const envelope = (value: string) => JSON.stringify({
  schemaVersion: 1, createdAt: "2026-12-27T00:00:00.000Z", updatedAt: "2026-12-27T00:00:00.000Z",
  data: { accounts: [{ id: value }], transactions: [] }
});

describe("legacy migration safety manifest", () => {
  it("fingerprints exact source bytes and keeps incomplete settings mappings ineligible", async () => {
    const source = JSON.stringify(fixture());
    const result = convertLegacyBackup(JSON.parse(source));
    const manifest = await buildLegacyMigrationManifest(source, result, "2026-12-27T00:00:00.000Z");
    expect(manifest.source.byteLength).toBe(new TextEncoder().encode(source).byteLength);
    expect(manifest.source.nestedRepaymentCount).toBe(1);
    expect(manifest.source.totalRecordCount).toBeGreaterThan(1);
    expect(manifest.target.nestedRepaymentCount).toBe(0);
    expect(manifest.importEligible).toBe(false);
    expect(JSON.stringify(manifest)).not.toContain("t1");
    expect(JSON.stringify(manifest)).not.toContain("loan-1");
    expect(manifest.diagnostics.issues.every(issue => !("recordId" in issue))).toBe(true);
    expect(await verifyMigrationSourceFingerprint(source, manifest.source.sha256)).toBe(true);
    expect(await verifyMigrationSourceFingerprint(source + " ", manifest.source.sha256)).toBe(false);
  });


  it("marks a valid candidate eligible at the manifest level when no settings are unmapped", async () => {
    const sourceData = validFixture();
    sourceData.brokerCashAccountIds = [];
    const source = JSON.stringify(sourceData);
    const result = convertLegacyBackup(JSON.parse(source));
    expect(result.candidate).not.toBeNull();
    const manifest = await buildLegacyMigrationManifest(source, result, "2026-12-27T00:00:00.000Z");
    expect(manifest.diagnostics.blockingCount).toBe(0);
    expect(manifest.diagnostics.unmappedSettings).toEqual([]);
    expect(manifest.importEligible).toBe(true);
  });

  it("produces identical manifests for the same source, mapper and timestamp", async () => {
    const source = JSON.stringify(fixture());
    const result = convertLegacyBackup(JSON.parse(source));
    const first = await buildLegacyMigrationManifest(source, result, "2026-12-27T00:00:00.000Z");
    const second = await buildLegacyMigrationManifest(source, result, "2026-12-27T00:00:00.000Z");
    expect(second).toEqual(first);
  });

  it("fingerprints the original file bytes, including a UTF-8 BOM", async () => {
    const sourceText = JSON.stringify(fixture());
    const sourceBytes = new TextEncoder().encode("\uFEFF" + sourceText);
    const decoded = new TextDecoder("utf-8", { fatal: true }).decode(sourceBytes);
    const result = convertLegacyBackup(JSON.parse(decoded));
    const manifest = await buildLegacyMigrationManifest(decoded, result, "2026-12-27T00:00:00.000Z", undefined, sourceBytes);
    expect(manifest.source.byteLength).toBe(sourceBytes.byteLength);
    expect(await verifyMigrationSourceFingerprint(sourceBytes, manifest.source.sha256)).toBe(true);
    expect(await verifyMigrationSourceFingerprint(decoded, manifest.source.sha256)).toBe(false);
  });

  it("rejects a manifest when the mapper result came from a different source", async () => {
    const first = JSON.stringify(fixture());
    const second = JSON.stringify({ ...fixture(), accounts: [] });
    const result = convertLegacyBackup(JSON.parse(first));
    await expect(buildLegacyMigrationManifest(second, result)).rejects.toThrow("does not match the selected source file");
  });

  it("rejects source bytes that do not decode to the mapped source text", async () => {
    const source = JSON.stringify(fixture());
    const result = convertLegacyBackup(JSON.parse(source));
    const otherBytes = new TextEncoder().encode(source + " ");
    await expect(buildLegacyMigrationManifest(source, result, undefined, undefined, otherBytes))
      .rejects.toThrow("do not decode to the selected source text");
  });

  it("counts only remotely synced collections and reports local audit history separately", async () => {
    const source = JSON.stringify(validFixture());
    const result = convertLegacyBackup(JSON.parse(source));
    expect(result.candidate).not.toBeNull();
    const manifest = await buildLegacyMigrationManifest(source, result, "2026-12-27T00:00:00.000Z");
    expect(manifest.target.collectionCounts?.accounts).toBe(1);
    expect(manifest.target.collectionCounts?.transactions).toBe(1);
    expect(manifest.target.collectionCounts).not.toHaveProperty("auditLog");
    expect(manifest.source.settingsCount).toBe(1);
    expect(manifest.target.settingsCount).toBe(0);
    expect(manifest.diagnostics.unmappedSettings).toEqual(["brokerCashAccountIds"]);
    expect(JSON.stringify(manifest)).not.toContain("a1");
    expect(manifest.target.retainedLocalAuditCount).toBe(0);
  });

  it("rejects malformed fingerprint inputs", async () => {
    expect(await verifyMigrationSourceFingerprint("{}", "not-a-hash")).toBe(false);
  });
});

describe("verified local migration rollback checkpoints", () => {
  it("writes and reads back a same-scope checkpoint without changing the current workspace", async () => {
    const provider = new MemoryProvider();
    const payload = envelope("current");
    const result = await createVerifiedMigrationRollbackCheckpoint({
      payload, scope: "staging-workspace", provider, createdAt: "2026-12-27T01:00:00.000Z", id: "rollback-1"
    });
    expect(result.checkpoint.id).toBe("rollback-1");
    expect(result.checkpoint.recordCount).toBe(1);
    expect(result.payloadSha256).toHaveLength(64);
    expect((await provider.read("rollback-1"))?.payload).toBe(payload);
  });

  it("never overwrites an existing rollback checkpoint ID", async () => {
    const provider = new MemoryProvider();
    await createVerifiedMigrationRollbackCheckpoint({
      payload: envelope("original"), scope: "staging-workspace", provider, id: "fixed-id"
    });
    await expect(createVerifiedMigrationRollbackCheckpoint({
      payload: envelope("replacement"), scope: "staging-workspace", provider, id: "fixed-id"
    })).rejects.toThrow("refusing to overwrite");
    expect((await provider.read("fixed-id"))?.payload).toBe(envelope("original"));
  });

  it("refuses invalid workspace envelopes before saving anything", async () => {
    const provider = new MemoryProvider();
    await expect(createVerifiedMigrationRollbackCheckpoint({
      payload: "{bad", scope: "staging-workspace", provider
    })).rejects.toThrow("valid JSON");
    expect(provider.rows.size).toBe(0);
  });

  it("requires a same-scope checkpoint and saves a guard before rollback", async () => {
    const provider = new MemoryProvider();
    const oldPayload = envelope("before");
    const currentPayload = envelope("after");
    const oldCheckpoint = await createVerifiedMigrationRollbackCheckpoint({
      payload: oldPayload, scope: "staging-workspace", provider, id: "old-checkpoint"
    });
    let restored = "";
    const guard = await rollbackFromMigrationCheckpoint({
      checkpointId: "old-checkpoint", expectedCheckpointSha256: oldCheckpoint.payloadSha256, scope: "staging-workspace", currentPayload, provider,
      restore: async payload => { restored = payload; expect((await provider.list("staging-workspace")).length).toBe(2); }, createdAt: "2026-12-27T02:00:00.000Z"
    });
    expect(restored).toBe(oldPayload);
    expect(guard.checkpoint.scope).toBe("staging-workspace");
    expect((await provider.list("staging-workspace")).length).toBe(2);
  });

  it("blocks rollback when the checkpoint fingerprint does not match", async () => {
    const provider = new MemoryProvider();
    await createVerifiedMigrationRollbackCheckpoint({
      payload: envelope("before"), scope: "staging-workspace", provider, id: "checkpoint"
    });
    let invoked = false;
    await expect(rollbackFromMigrationCheckpoint({
      checkpointId: "checkpoint", expectedCheckpointSha256: "0".repeat(64),
      scope: "staging-workspace", currentPayload: envelope("current"), provider,
      restore: () => { invoked = true; }
    })).rejects.toThrow("fingerprint does not match");
    expect(invoked).toBe(false);
    expect((await provider.list("staging-workspace")).length).toBe(1);
  });

  it("keeps the guard checkpoint when the restore callback fails", async () => {
    const provider = new MemoryProvider();
    const previous = await createVerifiedMigrationRollbackCheckpoint({
      payload: envelope("before"), scope: "staging-workspace", provider, id: "previous"
    });
    await expect(rollbackFromMigrationCheckpoint({
      checkpointId: "previous", expectedCheckpointSha256: previous.payloadSha256,
      scope: "staging-workspace", currentPayload: envelope("current"), provider,
      restore: () => { throw new Error("restore rejected"); },
      createdAt: "2026-12-27T03:00:00.000Z"
    })).rejects.toThrow("restore rejected");
    expect((await provider.list("staging-workspace")).length).toBe(2);
  });

  it("does not invoke restore if the checkpoint belongs to another workspace", async () => {
    const provider = new MemoryProvider();
    await createVerifiedMigrationRollbackCheckpoint({
      payload: envelope("other"), scope: "other-workspace", provider, id: "other-checkpoint"
    });
    let invoked = false;
    await expect(rollbackFromMigrationCheckpoint({
      checkpointId: "other-checkpoint", expectedCheckpointSha256: "0".repeat(64), scope: "staging-workspace", currentPayload: envelope("current"),
      provider, restore: () => { invoked = true; }
    })).rejects.toThrow("another workspace");
    expect(invoked).toBe(false);
  });
});
