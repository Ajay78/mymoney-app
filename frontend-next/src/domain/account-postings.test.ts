import { describe, expect, it } from "vitest";
import { assertDateOnly } from "./dates";
import { rupeesToMinorUnits } from "./money";
import {
  adaptLegacyAccount, adaptLegacyCashAdjustment, adaptLegacyTransaction,
} from "./records";
import { deriveAccountPostings } from "./account-postings";

const account = (id: string, type = "Savings", opening = 0, openingDate = "") =>
  adaptLegacyAccount({ id, name: id, bank: type === "Cash" ? "Cash" : "Bank", type,
    purpose: "", opening, openingDate }).value;
const tx = (id: string, kind: string, amount: number, date: string,
  accountId?: string, toAccountId?: string, cashBalanceTreatment?: string) =>
  adaptLegacyTransaction({ id, kind, amount, date, title: id, category: "Test",
    ...(accountId !== undefined ? { accountId } : {}),
    ...(toAccountId !== undefined ? { toAccountId } : {}),
    ...(cashBalanceTreatment !== undefined ? { cashBalanceTreatment } : {}) }).value;
const adjustment = (id: string, accountId: string, amount: number, date: string, direction: string) =>
  adaptLegacyCashAdjustment({ id, accountId, amount, date, direction, reason: "Test" }).value;
const asOf = (value: string) => assertDateOnly(value);

describe("FM-01E D3 deterministic account-posting projection", () => {
  it("covers D1-mapped opening, income, outflow, transfer and Cash adjustment rules", () => {
    const result = deriveAccountPostings(
      [account("a", "Savings", 10000), account("b", "Savings", 5000), account("cash", "Cash", 10000, "2026-11-01")],
      [
        tx("i", "Income", 500, "2026-12-01", "a"),
        tx("e", "Expense", 100, "2026-12-02", "a"),
        tx("inv", "Investment", 200, "2026-12-03", "a"),
        tx("to", "Transfer", 300, "2026-12-04", "a", "b"),
        tx("from", "Transfer", 100, "2026-12-05", "b", "a"),
        tx("excluded", "Income", 999, "2026-12-05", "a", undefined, "exclude"),
        tx("future", "Income", 900, "2027-01-01", "a"),
      ],
      [adjustment("inc", "cash", 50, "2026-12-09", "increase"),
        adjustment("dec", "cash", 20, "2026-12-10", "decrease")],
      asOf("2026-12-31"),
    );
    const a = result.accounts.find((item) => item.accountId === "a")!;
    const b = result.accounts.find((item) => item.accountId === "b")!;
    expect(a.breakdown.calculatedMinor).toBe(10000 * 100);
    expect(a.breakdown).toMatchObject({
      openingMinor: 1000000, incomeMinor: 50000, outflowsMinor: 30000,
      transferInMinor: 10000, transferOutMinor: 30000, cashAdjustmentsMinor: 0,
    });
    expect(b.breakdown.calculatedMinor).toBe(500000 + 30000 - 10000);
    expect(result.accounts.find((item) => item.accountId === "cash")?.breakdown.calculatedMinor).toBe(1003000);
    expect(result.issues).toEqual([]);
  });

  it("keeps Cash opening balance inactive before opening and includes only explicitly included history", () => {
    const result = deriveAccountPostings(
      [account("cash", "Cash", 1000, "2026-12-10")],
      [
        tx("included", "Income", 100, "2026-12-05", "cash", undefined, "include"),
        tx("excluded", "Expense", 50, "2026-12-06", "cash", undefined, "exclude"),
      ], [], asOf("2026-12-09"),
    );
    expect(result.accounts[0].breakdown.calculatedMinor).toBe(0);
    const active = deriveAccountPostings(
      [account("cash", "Cash", 1000, "2026-12-10")],
      [
        tx("included", "Income", 100, "2026-12-05", "cash", undefined, "include"),
        tx("excluded", "Expense", 50, "2026-12-06", "cash", undefined, "exclude"),
      ], [], asOf("2026-12-10"),
    );
    expect(active.accounts[0].breakdown.calculatedMinor).toBe(110000);
  });

  it("preserves the transfer equal-and-opposite invariant", () => {
    const result = deriveAccountPostings(
      [account("from", "Savings", 500), account("to", "Savings", 100)],
      [tx("move", "Transfer", 125, "2026-12-24", "from", "to")], [], asOf("2026-12-24"),
    );
    const balances = result.accounts.map((item) => item.breakdown.calculatedMinor);
    expect(balances).toEqual([37500, 22500]);
    expect(balances.reduce((sum, value) => sum + value, 0)).toBe(60000);
    expect(result.accounts[0].postings[1].amountMinor).toBe(-12500);
    expect(result.accounts[1].postings[1].amountMinor).toBe(12500);
  });

  it("does not create a one-sided transfer when either account link is invalid", () => {
    const result = deriveAccountPostings(
      [account("source", "Savings", 500)],
      [tx("broken-transfer", "Transfer", 125, "2026-12-24", "source")],
      [], asOf("2026-12-31"),
    );
    expect(result.accounts[0].breakdown.calculatedMinor).toBe(50000);
    expect(result.issues.map((issue) => issue.code)).toContain("invalid-transfer-links");
  });

  it("keeps historical transfer legs atomic across Cash opening-date treatment", () => {
    const accounts = [
      account("bank", "Savings", 500),
      account("cash", "Cash", 1000, "2026-12-10"),
    ];
    const linkOnly = deriveAccountPostings(
      accounts, [tx("old-transfer", "Transfer", 125, "2026-12-05", "bank", "cash")],
      [], asOf("2026-12-31"),
    );
    expect(linkOnly.accounts.map((item) => item.breakdown.calculatedMinor)).toEqual([50000, 100000]);
    const include = deriveAccountPostings(
      accounts, [tx("old-transfer", "Transfer", 125, "2026-12-05", "bank", "cash", "include")],
      [], asOf("2026-12-31"),
    );
    expect(include.accounts.map((item) => item.breakdown.calculatedMinor)).toEqual([37500, 112500]);
    expect(include.accounts.reduce((total, item) => total + item.breakdown.calculatedMinor, 0)).toBe(150000);
  });

  it("filters all events by effective date while keeping future activity available for later projections", () => {
    const accounts = [account("a", "Savings", 100)];
    const transactions = [
      tx("future-income", "Income", 500, "2027-01-01", "a"),
      tx("future-expense", "Expense", 300, "2027-01-02", "a"),
    ];
    const today = deriveAccountPostings(accounts, transactions, [], asOf("2026-12-24"));
    const future = deriveAccountPostings(accounts, transactions, [], asOf("2027-01-02"));
    expect(today.accounts[0].breakdown.calculatedMinor).toBe(10000);
    expect(future.accounts[0].breakdown.calculatedMinor).toBe(30000);
  });

  it("preserves unknown historical kinds and applies the legacy non-Income/non-Transfer outflow rule with a review issue", () => {
    const legacy = tx("legacy-kind", "LegacySpecial", 25, "2026-12-01", "a");
    const result = deriveAccountPostings([account("a", "Savings", 100)], [legacy], [], asOf("2026-12-31"));
    expect(result.accounts[0].breakdown.outflowsMinor).toBe(rupeesToMinorUnits(25));
    expect(result.accounts[0].breakdown.calculatedMinor).toBe(rupeesToMinorUnits(75));
    expect(result.accounts[0].postings).toContainEqual(expect.objectContaining({
      sourceRecordId: "legacy-kind", component: "outflow", amountMinor: -rupeesToMinorUnits(25),
    }));
    expect(result.issues).toContainEqual(expect.objectContaining({
      code: "unknown-transaction-kind", sourceRecordId: "legacy-kind",
    }));
    expect(legacy.kind).toBe("LegacySpecial");
  });

  it("surfaces invalid dates and malformed amounts without assigning a guessed date or zero amount", () => {
    const invalidDate = adaptLegacyTransaction({
      id: "bad-date", kind: "Expense", amount: 10, date: "2026-02-30",
      title: "Bad", category: "Test", accountId: "a",
    }).value;
    const invalidAmount = adaptLegacyTransaction({
      id: "bad-amount", kind: "Expense", amount: "1.001", date: "2026-12-01",
      title: "Bad", category: "Test", accountId: "a",
    }).value;
    const result = deriveAccountPostings(
      [account("a", "Savings", 100)], [invalidDate, invalidAmount], [], asOf("2026-12-31"),
    );
    expect(result.accounts[0].breakdown.calculatedMinor).toBe(10000);
    expect(result.accounts[0].breakdown.undatedCount).toBe(1);
    expect(result.issues.map((issue) => issue.code)).toEqual(
      expect.arrayContaining(["undated-transaction", "invalid-transaction-amount"]),
    );
  });

  it("surfaces historical unlinked transactions without assigning an account", () => {
    const unlinked = adaptLegacyTransaction({
      id: "legacy-unlinked", kind: "Expense", amount: 20, date: "2026-01-01",
      title: "Old cash", category: "Cash",
    }).value;
    const result = deriveAccountPostings(
      [account("a", "Savings", 100)], [unlinked], [], asOf("2026-12-31"),
    );
    expect(result.accounts[0].breakdown.calculatedMinor).toBe(10000);
    expect(result.issues.map((issue) => issue.code)).toContain("unlinked-transaction");
  });

  it("applies balance adjustments to ordinary bank accounts as well as Cash Wallets", () => {
    const result = deriveAccountPostings(
      [account("bank", "Savings", 5000, "2026-01-01"), account("cash", "Cash", 1000, "2026-01-01")],
      [],
      [adjustment("bank-up", "bank", 250, "2026-12-10", "increase"),
        adjustment("bank-down", "bank", 75, "2026-12-11", "decrease"),
        adjustment("cash-up", "cash", 50, "2026-12-12", "increase")],
      asOf("2026-12-31"),
    );
    expect(result.accounts.find((item) => item.accountId === "bank")?.breakdown).toMatchObject({
      openingMinor: 500000, cashAdjustmentsMinor: 17500, calculatedMinor: 517500,
    });
    expect(result.accounts.find((item) => item.accountId === "cash")?.breakdown.calculatedMinor).toBe(105000);
    expect(result.issues).toEqual([]);
  });

  it("treats reconciliation and audit records as outside the posting input contract", () => {
    const result = deriveAccountPostings([account("a", "Savings", 250)], [], [], asOf("2026-12-24"));
    expect(result.accounts[0].postings).toHaveLength(1);
    expect(result.accounts[0].breakdown.calculatedMinor).toBe(rupeesToMinorUnits(250));
  });
});
