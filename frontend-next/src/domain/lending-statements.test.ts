import { describe, expect, it } from "vitest";
import { buildBorrowerStatement, buildBorrowerStatementCsv, buildBorrowerStatementPdf } from "./lending-statements";
import { createFullTestSnapshot } from "../transactions/test-fixtures";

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

  it("generates a consolidated PDF containing every borrower and loan", () => {\n    const secondLoan = { ...loans[0], id: "l2", borrower: "Neha", principal: 2500, repayments: [] };\n    const statement = buildBorrowerStatement([...loans, secondLoan], accounts, "2026-10-18");\n    expect(statement.loans.map(loan => loan.borrower)).toEqual(["=SUM(A1:A2)", "Neha"]);\n    expect(statement.summary.principalLent).toBe(12500);\n    const blob = buildBorrowerStatementPdf(statement, "All Borrowers", "2026-10-18");\n    expect(blob.type).toBe("application/pdf");\n    expect(blob.size).toBeGreaterThan(100);\n  });\n\n  it("generates a styled multi-section PDF statement blob", () => {
    const statement = buildBorrowerStatement(loans, accounts, "2026-10-18");
    const blob = buildBorrowerStatementPdf(statement, "Test borrower", "2026-10-18");
    expect(blob.type).toBe("application/pdf");
    expect(blob.size).toBeGreaterThan(100);
  });
});

describe("FM-01G synthetic lending test workspace", () => {
  it("includes repeat-borrower, partial, interest-only, advance-credit, settled and Pool cases", () => {
    const snapshot = createFullTestSnapshot();
    const loans = snapshot.lendingLoans as Array<Record<string, unknown>>;
    const ajayLoans = loans.filter(loan => loan.borrower === "Ajay Ingole");
    const repayments = (loan: Record<string, unknown>) => Array.isArray(loan.repayments)
      ? loan.repayments as Array<Record<string, unknown>> : [];
    expect(ajayLoans).toHaveLength(2);
    expect(ajayLoans.some(loan => repayments(loan).some(repayment => Number(repayment.principal) === 0 && Number(repayment.interest) > 0))).toBe(true);
    expect(ajayLoans.some(loan => repayments(loan).some(repayment => Number(repayment.principal) > 0 && Number(repayment.principal) < Number(loan.principal)))).toBe(true);
    expect(loans.some(loan => repayments(loan).some(repayment => Number(repayment.interest) > Number(repayment.interestDue)))).toBe(true);
    expect(loans.some(loan => loan.paymentMode === "Lending Pool")).toBe(true);
    expect(loans.some(loan => repayments(loan).length > 0 && repayments(loan).reduce((sum, repayment) => sum + Number(repayment.principal), 0) >= Number(loan.principal))).toBe(true);
  });
});
