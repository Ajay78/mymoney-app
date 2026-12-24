import { describe, expect, it } from "vitest";
import { assertDateOnly } from "./dates";
import { adaptLegacyAccount, adaptLegacyTransaction } from "./records";
import { deriveAccountPostings } from "./account-postings";
import { assessOutgoingTransactionBalance } from "./balance-assessment";

const account = (id: string, opening: number, type = "Savings", openingDate = "") =>
  adaptLegacyAccount({ id, name: id, bank: type === "Cash" ? "Cash" : "Bank", type, purpose: "", opening, openingDate }).value;
const tx = (id: string, kind: string, amount: number, date: string, accountId: string, toAccountId?: string) =>
  adaptLegacyTransaction({ id, kind, amount, date, title: id, category: "Test", accountId, ...(toAccountId ? { toAccountId } : {}) }).value;

describe("FM-01E D3 DEC-050 date-effective balance assessment", () => {
  it("requires confirmation when a today-dated outgoing transaction would make balance negative", () => {
    const result = assessOutgoingTransactionBalance(
      tx("candidate", "Expense", 150, "2026-12-24", "a"),
      [account("a", 100)], [], [],
    );
    expect(result.status).toBe("confirmation-required");
    expect(result.sourceBalanceBeforeMinor).toBe(10000);
    expect(result.sourceBalanceAfterMinor).toBe(-5000);
    expect(result.candidateAmountMinor).toBe(15000);
  });

  it("accepts a future expense when previously recorded future income covers it", () => {
    const result = assessOutgoingTransactionBalance(
      tx("candidate", "Expense", 150, "2027-01-10", "a"),
      [account("a", 100)],
      [tx("future-income", "Income", 100, "2027-01-05", "a")], [],
    );
    expect(result.status).toBe("ready");
    expect(result.sourceBalanceBeforeMinor).toBe(20000);
    expect(result.sourceBalanceAfterMinor).toBe(5000);
  });

  it("requires confirmation when a future expense occurs before future income", () => {
    const result = assessOutgoingTransactionBalance(
      tx("candidate", "Expense", 150, "2027-01-03", "a"),
      [account("a", 100)],
      [tx("future-income", "Income", 100, "2027-01-05", "a")], [],
    );
    expect(result.status).toBe("confirmation-required");
    expect(result.sourceBalanceAfterMinor).toBe(-5000);
  });

  it("includes future-dated outflows before the candidate date", () => {
    const result = assessOutgoingTransactionBalance(
      tx("candidate", "Expense", 100, "2027-01-10", "a"),
      [account("a", 100)],
      [
        tx("future-income", "Income", 100, "2027-01-05", "a"),
        tx("future-outflow", "Expense", 120, "2027-01-08", "a"),
      ], [],
    );
    expect(result.status).toBe("confirmation-required");
    expect(result.sourceBalanceBeforeMinor).toBe(8000);
    expect(result.sourceBalanceAfterMinor).toBe(-2000);
  });

  it("includes already-recorded same-day events as a date bucket", () => {
    const result = assessOutgoingTransactionBalance(
      tx("candidate", "Expense", 150, "2027-01-05", "a"),
      [account("a", 100)],
      [tx("same-day-income", "Income", 100, "2027-01-05", "a")], [],
    );
    expect(result.status).toBe("ready");
    expect(result.sourceBalanceBeforeMinor).toBe(20000);
  });

  it("excludes the prior version of the candidate when editing", () => {
    const result = assessOutgoingTransactionBalance(
      tx("candidate", "Expense", 150, "2027-01-05", "a"),
      [account("a", 100)],
      [tx("candidate", "Expense", 80, "2027-01-01", "a")], [],
    );
    expect(result.status).toBe("confirmation-required");
    expect(result.sourceBalanceBeforeMinor).toBe(10000);
    expect(result.sourceBalanceAfterMinor).toBe(-5000);
  });

  it("evaluates transfer legs atomically and keeps combined cash unchanged", () => {
    const result = assessOutgoingTransactionBalance(
      tx("candidate", "Transfer", 150, "2026-12-24", "a", "b"),
      [account("a", 100), account("b", 50)], [], [],
    );
    expect(result.status).toBe("confirmation-required");
    expect(result.sourceBalanceAfterMinor).toBe(-5000);
    expect(result.destinationBalanceAfterMinor).toBe(20000);
    expect((result.sourceBalanceAfterMinor ?? 0) + (result.destinationBalanceAfterMinor ?? 0)).toBe(15000);
  });

  it("rejects same-account or missing-destination transfers", () => {
    const same = assessOutgoingTransactionBalance(
      tx("same", "Transfer", 10, "2026-12-24", "a", "a"), [account("a", 100)], [], [],
    );
    const missing = assessOutgoingTransactionBalance(
      tx("missing", "Transfer", 10, "2026-12-24", "a", "b"), [account("a", 100)], [], [],
    );
    expect(same.status).toBe("invalid");
    expect(missing.status).toBe("invalid");
  });

  it("does not guess balances when relevant source records are malformed", () => {
    const malformed = adaptLegacyTransaction({
      id: "bad", kind: "Expense", amount: "1.001", date: "2027-01-01",
      title: "Malformed", category: "Test", accountId: "a",
    }).value;
    const result = assessOutgoingTransactionBalance(
      tx("candidate", "Expense", 10, "2027-01-02", "a"),
      [account("a", 100)], [malformed], [],
    );
    expect(result.status).toBe("review-required");
    expect(result.issues.length).toBeGreaterThan(0);
  });

  it("rejects an unrecognised candidate historical Cash treatment for review", () => {
    const candidate = adaptLegacyTransaction({
      id: "candidate", kind: "Expense", amount: 10, date: "2026-12-24",
      title: "Cash expense", category: "Test", accountId: "cash", cashBalanceTreatment: "mystery",
    }).value;
    const result = assessOutgoingTransactionBalance(
      candidate, [account("cash", 100, "Cash", "2026-01-01")], [], [],
    );
    expect(result.status).toBe("invalid");
    expect(result.issues[0].code).toBe("invalid-candidate");
  });

  it("assesses the requested effective date without changing today's projection", () => {
    const accounts = [account("a", 100)];
    const transactions = [tx("future-income", "Income", 100, "2027-01-05", "a")];
    const candidate = tx("candidate", "Expense", 150, "2027-01-10", "a");
    const result = assessOutgoingTransactionBalance(candidate, accounts, transactions, []);
    const today = deriveAccountPostings(accounts, transactions, [], assertDateOnly("2026-12-24"));
    expect(result.status).toBe("ready");
    expect(today.accounts[0].breakdown.calculatedMinor).toBe(10000);
  });
});
