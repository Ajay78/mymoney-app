import { describe, expect, it } from "vitest";
import { buildBorrowerStatement, buildBorrowerStatementCsv, buildBorrowerStatementPdf, buildLendingPoolCsv } from "./lending-statements";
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

describe("Lending Pool CSV export", () => {
  it("keeps negative outflows numeric and separates daily balance and reconciliation fields", () => {
    const csv = buildLendingPoolCsv([
      { date: "2026-12-01", movement: "Principal lent", amount: -2500, endOfDayBalance: 7500, principal: -2500, interest: null, sourceDetails: "Loan 1", countedBalance: null, calculatedBalance: null, variance: null },
      { date: "2026-12-02", movement: "Repayment received", amount: 530, endOfDayBalance: 8030, principal: 500, interest: 30, sourceDetails: "Loan 1", countedBalance: null, calculatedBalance: null, variance: null },
      { date: "2026-12-03", movement: "Reconciliation snapshot", amount: null, endOfDayBalance: 8030, principal: null, interest: null, sourceDetails: "Historical snapshot", countedBalance: 8000, calculatedBalance: 8030, variance: -30 },
    ]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("\r\n");
    expect(csv).toContain("-2500,7500,-2500,\"\"");
    expect(csv).toContain("500,30");
    expect(csv).toContain(",8000,8030,-30");
    expect(csv).not.toContain("'-2500");
  });

  it("still protects text cells that begin with spreadsheet formulas", () => {
    const csv = buildLendingPoolCsv([
      { date: "2026-12-01", movement: "=HYPERLINK(\"bad\")", amount: -10, endOfDayBalance: 90, principal: -10, interest: null, sourceDetails: "@SUM(A1)", countedBalance: null, calculatedBalance: null, variance: null },
    ]);
    expect(csv).toContain("'=HYPERLINK");
    expect(csv).toContain("'@SUM(A1)");
    expect(csv).toContain(",-10,90,-10,\"\"");
  });
});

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

  it("keeps consolidated running principal balances separate for each borrower identity", () => {
    const secondLoan = { ...loans[0], id: "l2", borrower: "Neha", principal: 2500, repayments: [] };
    const repeatLoan = { ...loans[0], id: "l3", borrower: "Ajay", borrowerPhone: "9876543210", principal: 5000, repayments: [
      { id: "r3", principal: 1000, interest: 0, interestDue: 0, date: "2026-09-18", paymentMode: "Cash" },
    ] };
    const statement = buildBorrowerStatement([
      { ...loans[0], borrower: "Ajay", borrowerPhone: "9876543210" },
      secondLoan,
      repeatLoan,
    ], accounts, "2026-10-18");
    const byBorrower = new Map<string, number>();
    for (const event of statement.events) {
      const key = String(event.borrowerKey);
      const expected = (byBorrower.get(key) ?? 0) + Number(event.principalLent ?? 0) - Number(event.principalRecovered ?? 0);
      byBorrower.set(key, expected);
      expect(event.runningBalance).toBe(expected);
    }
    expect(statement.events.filter(event => event.borrower === "Neha").map(event => event.runningBalance)).toEqual([2500]);
    const csv = buildBorrowerStatementCsv(statement, "All Borrowers", "2026-10-18");
    expect(csv).toContain('"Date","Borrower","Event","Loan #"');
    expect(csv).toContain("Ajay");
    expect(csv).toContain("Neha");
  });

  it("generates a consolidated PDF containing every borrower and loan", () => {
    const secondLoan = { ...loans[0], id: "l2", borrower: "Neha", principal: 2500, repayments: [] };
    const statement = buildBorrowerStatement([...loans, secondLoan], accounts, "2026-10-18");
    expect(statement.loans.map(loan => loan.borrower)).toEqual(["=SUM(A1:A2)", "Neha"]);
    expect(statement.summary.principalLent).toBe(12500);
    const blob = buildBorrowerStatementPdf(statement, "All Borrowers", "2026-10-18");
    expect(blob.type).toBe("application/pdf");
    expect(blob.size).toBeGreaterThan(100);
  });

  it("generates a styled multi-section PDF statement blob", () => {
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
