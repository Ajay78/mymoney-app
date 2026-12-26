import { describe, expect, it } from "vitest";
import { buildBorrowerStatement, buildBorrowerStatementCsv, buildBorrowerStatementPdf } from "./lending-statements";

const accounts = [{ id: "a1", name: "Main account" }];
const loans = [{
  id: "l1", borrower: "=SUM(A1:A2)", principal: 10000, date: "2026-08-18", monthlyInterestRate: 3,
  paymentMode: "Account", accountId: "a1",
  repayments: [
    { id: "r1", principal: 0, interest: 300, interestDue: 300, date: "2026-09-18", paymentMode: "Cash", balanceAffecting: false, interestMonths: 1 },
    { id: "r2", principal: 4000, interest: 0, interestDue: 120, date: "2026-10-18", paymentMode: "Account", accountId: "a1", interestMonths: 2 },
  ],
}];

describe("borrower lending statements", () => {
  it("builds a chronological principal and interest summary without mixing interest into principal", () => {
    const statement = buildBorrowerStatement(loans, accounts, "2026-10-18");
    expect(statement.summary.principalLent).toBe(10000);
    expect(statement.summary.principalRecovered).toBe(4000);
    expect(statement.summary.outstandingPrincipal).toBe(6000);
    expect(statement.summary.interestReceived).toBe(300);
    expect(statement.events.map(event => event.event)).toEqual(["Principal lent", "Interest received", "Principal repayment"]);
    expect(statement.events[2].runningBalance).toBe(6000);
    expect(statement.events[1].historical).toBe(true);
  });

  it("creates spreadsheet-safe CSV with due, received, pending and advance-credit fields", () => {
    const statement = buildBorrowerStatement(loans, accounts, "2026-10-18");
    const csv = buildBorrowerStatementCsv(statement, loans[0].borrower, "2026-10-18");
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("'=SUM(A1:A2)");
    expect(csv).toContain("Interest pending");
    expect(csv).toContain("Advance interest credit");
    expect(csv).toContain("Historical · balance unchanged");
  });

  it("generates a paginated PDF blob with a valid PDF header", async () => {
    const statement = buildBorrowerStatement(loans, accounts, "2026-10-18");
    const blob = buildBorrowerStatementPdf(statement, "Test borrower", "2026-10-18");
    expect(blob.type).toBe("application/pdf");
    expect((await blob.text()).startsWith("%PDF-1.4")).toBe(true);
  });
});
