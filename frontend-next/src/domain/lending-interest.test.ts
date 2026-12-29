import { describe, expect, it } from "vitest";
import {
  calculateLendingInterest,
  getLendingInterestPosition,
  lendingAnniversaryDate,
  lendingInterestStartDate,
  lendingMonthMatch,
  lendingMonthCountForDate,
  lendingPrincipalOutstandingAtDate,
  lendingOutstanding,
} from "./lending-interest";

describe("canonical Personal Lending interest", () => {
  it("matches the legacy ±5-day anniversary rule, including first-of-month boundaries", () => {
    expect(lendingMonthMatch("2026-08-18", "2026-09-13")).toBe(1);
    expect(lendingMonthMatch("2026-08-18", "2026-09-23")).toBe(1);
    expect(lendingMonthMatch("2026-08-18", "2026-09-24")).toBeNull();
    expect(lendingMonthMatch("2026-08-01", "2026-08-27")).toBe(1);
    expect(lendingMonthMatch("2026-08-01", "2026-09-05")).toBe(1);
    expect(lendingMonthMatch("2026-08-01", "2026-09-06")).toBeNull();
  });

  it("clamps month-end anniversaries without JavaScript date overflow", () => {
    expect(lendingAnniversaryDate("2026-01-31", 1)).toBe("2026-02-28");
    expect(lendingAnniversaryDate("2028-01-31", 1)).toBe("2028-02-29");
    expect(lendingMonthMatch("2026-01-31", "2026-02-28")).toBe(1);
  });

  it("calculates simple monthly interest to paise precision", () => {
    expect(calculateLendingInterest({ date: "2026-01-01", principal: 10000, monthlyInterestRate: 3 }, 10000, "2026-08-01", 7).amount).toBe(2100);
    expect(calculateLendingInterest({ date: "2026-01-01", principal: 10000, monthlyInterestRate: 2.5 }, 1000, "2026-03-01", 1.5).amount).toBe(37.5);
  });

  it("carries unpaid interest forward and offsets excess receipts as advance credit", () => {
    const loan = {
      date: "2026-08-18", principal: 10000, monthlyInterestRate: 3,
      repayments: [
        { id: "r1", date: "2026-12-18", principal: 0, interest: 600, interestDue: 0, interestMonths: 4 },
      ],
    };
    const position = getLendingInterestPosition(loan, "2026-12-18");
    expect(position.totalDue).toBe(1200);
    expect(position.received).toBe(600);
    expect(position.pending).toBe(600);
    expect(position.prepaid).toBe(0);
    const advance = getLendingInterestPosition({ ...loan, repayments: [{ ...loan.repayments[0], interest: 1500 }] }, "2026-12-18");
    expect(advance.pending).toBe(0);
    expect(advance.prepaid).toBe(300);
  });

  it("keeps interest-only receipts separate from principal and calculates later accrual on remaining principal", () => {
    const loan = {
      date: "2026-08-18", principal: 10000, monthlyInterestRate: 3,
      repayments: [
        { id: "interest-only", date: "2026-10-18", principal: 0, interest: 300, interestDue: 0, interestMonths: 2 },
        { id: "partial", date: "2026-11-18", principal: 5000, interest: 0, interestDue: 900, interestMonths: 3 },
      ],
    };
    expect(lendingOutstanding(loan)).toBe(5000);
    const position = getLendingInterestPosition(loan, "2026-12-18");
    expect(position.storedDue).toBe(900);
    expect(position.accrued).toBe(150);
    expect(position.totalDue).toBe(1050);
    expect(position.received).toBe(300);
    expect(position.pending).toBe(750);
  });

  it("starts post-prepayment accrual from the principal repayment date and uses the prepayment balance for due interest", () => {
    const loan = {
      date: "2026-04-01", principal: 50000, monthlyInterestRate: 2,
      repayments: [
        { id: "partial", date: "2026-08-07", principal: 25000, interest: 0, interestDue: 4000, interestMonths: 4 },
      ],
    };
    expect(lendingInterestStartDate(loan, "2026-12-29")).toBe("2026-08-07");
    expect(lendingPrincipalOutstandingAtDate(loan, "2026-08-06")).toBe(50000);
    expect(lendingPrincipalOutstandingAtDate(loan, "2026-08-07")).toBe(25000);
    const position = getLendingInterestPosition(loan, "2026-12-29");
    expect(position.principalOutstanding).toBe(25000);
    expect(position.storedDue).toBe(4000);
    expect(position.months).toBe(4);
    expect(position.accrued).toBe(2000);
    expect(position.totalDue).toBe(6000);
  });

  it("does not accrue a full month only days after a principal repayment", () => {
    const loan = {
      date: "2026-09-01", principal: 150000, monthlyInterestRate: 3,
      repayments: [{
        id: "partial-principal", date: "2026-12-22", principal: 50000,
        interest: 10000, interestDue: 18000, interestWrittenOff: 3000, interestMonths: 4,
      }],
    };
    expect(lendingMonthCountForDate(loan, "2026-12-29")).toBe(0);
    const afterSevenDays = getLendingInterestPosition(loan, "2026-12-29");
    expect(afterSevenDays.principalOutstanding).toBe(100000);
    expect(afterSevenDays.storedDue).toBe(18000);
    expect(afterSevenDays.accrued).toBe(0);
    expect(afterSevenDays.totalDue).toBe(18000);
    expect(afterSevenDays.received).toBe(10000);
    expect(afterSevenDays.writtenOff).toBe(3000);
    expect(afterSevenDays.pending).toBe(5000);

    expect(lendingMonthCountForDate(loan, "2027-01-22")).toBe(1);
    const afterOneFullMonth = getLendingInterestPosition(loan, "2027-01-22");
    expect(afterOneFullMonth.accrued).toBe(3000);
    expect(afterOneFullMonth.pending).toBe(8000);
  });

  it("excludes future-dated repayments from an as-of position", () => {
    const loan = {
      date: "2026-08-18", principal: 10000, monthlyInterestRate: 3,
      repayments: [{ id: "future", date: "2027-01-18", principal: 5000, interest: 100, interestDue: 300, interestMonths: 5 }],
    };
    const position = getLendingInterestPosition(loan, "2026-12-18");
    expect(position.principalOutstanding).toBe(10000);
    expect(position.received).toBe(0);
  });

  it("can exclude the repayment being edited without losing its stored month override", () => {
    const loan = {
      date: "2026-08-18", principal: 10000, monthlyInterestRate: 3,
      repayments: [{ id: "edit-me", date: "2026-12-18", principal: 1000, interest: 200, interestDue: 120, interestMonths: 4 }],
    };
    const position = getLendingInterestPosition(loan, "2026-12-18", "edit-me");
    expect(position.principalOutstanding).toBe(10000);
    expect(position.received).toBe(0);
    expect(position.months).toBe(4);
  });
  it("writes off discounted interest without changing principal or future accrual", () => {
    const loan = {
      date: "2026-01-01", principal: 10000, monthlyInterestRate: 2,
      repayments: [{ id: "discounted", date: "2026-02-01", principal: 5000, interest: 3000,
        interestDue: 4000, interestWrittenOff: 1000, interestMonths: 1 }],
    };
    const position = getLendingInterestPosition(loan, "2026-03-01");
    expect(position.principalOutstanding).toBe(5000);
    expect(position.storedDue).toBe(4000);
    expect(position.received).toBe(3000);
    expect(position.writtenOff).toBe(1000);
    expect(position.accrued).toBe(100);
    expect(position.pending).toBe(100);
  });

});
