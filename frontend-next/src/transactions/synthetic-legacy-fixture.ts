const marker = "FM01K_SYNTHETIC_STAGING_FIXTURE_V2";

export function createSyntheticLegacyBackupFixture() {
  return {
    __fm01kSyntheticFixture: marker,
    _backupUpdatedAt: "2026-12-01T00:00:00.000Z",
    accounts: [
      { id: "synthetic-account-main", name: "Synthetic Main Account", bank: "HDFC", type: "Savings", opening: 10000, openingDate: "2026-01-01", purpose: "Synthetic migration verification" }
    ],
    transactions: [
      { id: "synthetic-transaction-expense", kind: "Expense", amount: 125, date: "2026-12-01", title: "Synthetic migration test expense", category: "Testing", accountId: "synthetic-account-main" },
      { id: "synthetic-transaction-expense-v2", kind: "Expense", amount: 126, date: "2026-12-02", title: "Synthetic migration test expense v2", category: "Testing", accountId: "synthetic-account-main" }
    ],
    assets: [], liabilities: [], budgets: [], goals: [], investments: [],
    recurringTemplates: [], recurringOccurrences: [], paymentCommitments: [],
    lendingLoans: [], accountReconciliations: [], cashAdjustments: [],
    cashLegacyReviews: [], duplicateReviews: [], dataHealthReviews: [],
    auditLog: [], recurring: [], lendingPoolFunds: [], lendingPoolAdjustments: [],
    lendingPoolReconciliations: []
  } as const;
}

function canonical(value: unknown): string {
  if (value === undefined) return '"[undefined]"';
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  const record = value as Record<string, unknown>;
  return "{" + Object.keys(record).sort().map(key => JSON.stringify(key) + ":" + canonical(record[key])).join(",") + "}";
}

/** Exact-content allowlist: a warning/checkbox alone must never authorize a personal backup on public staging. */
export function isApprovedSyntheticLegacyFixture(sourceBytes: Uint8Array): boolean {
  try {
    const parsed: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(sourceBytes));
    return canonical(parsed) === canonical(createSyntheticLegacyBackupFixture());
  } catch {
    return false;
  }
}
