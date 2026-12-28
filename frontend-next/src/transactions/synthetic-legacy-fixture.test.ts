import { describe, expect, it } from "vitest";
import { convertLegacyBackup } from "./legacy-migration";
import { createSyntheticLegacyBackupFixture, isApprovedSyntheticLegacyFixture } from "./synthetic-legacy-fixture";

describe("public staging synthetic legacy fixture gate", () => {
  it("accepts only the exact built-in fixture and converts it without blocking errors", () => {
    const fixture = createSyntheticLegacyBackupFixture();
    const bytes = new TextEncoder().encode(JSON.stringify(fixture));
    expect(isApprovedSyntheticLegacyFixture(bytes)).toBe(true);
    const result = convertLegacyBackup(fixture);
    expect(result.candidate).not.toBeNull();
    expect(result.issues.filter(issue => issue.severity === "error")).toEqual([]);
    expect(result.candidate?.accounts.map(row => row.id)).toEqual(["synthetic-account-main"]);
    expect(result.candidate?.transactions.map(row => row.id)).toEqual(["synthetic-transaction-expense", "synthetic-transaction-expense-v2"]);
  });

  it("rejects personal or modified backups even when they copy the synthetic marker", () => {
    const altered = {
      ...createSyntheticLegacyBackupFixture(),
      accounts: [{ id: "personal-account", name: "Personal", bank: "HDFC", type: "Savings", opening: 500000, openingDate: "2026-01-01" }]
    };
    expect(isApprovedSyntheticLegacyFixture(new TextEncoder().encode(JSON.stringify(altered)))).toBe(false);
    expect(isApprovedSyntheticLegacyFixture(new TextEncoder().encode(JSON.stringify({ accounts: [{ id: "personal" }] })))).toBe(false);
  });
});
