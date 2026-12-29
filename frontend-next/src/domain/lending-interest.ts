export type LendingRepaymentRecord = {
  id?: string;
  date?: string;
  principal?: number;
  interest?: number;
  interestDue?: number;
  interestWrittenOff?: number;
  interestMonths?: number | string | null;
};

export type LendingLoanRecord = {
  date: string;
  principal: number;
  monthlyInterestRate?: number | string | null;
  repayments?: LendingRepaymentRecord[];
};

export type LendingInterestPosition = {
  principalOutstanding: number;
  principalReturned: number;
  storedDue: number;
  accrued: number;
  totalDue: number;
  received: number;
  writtenOff: number;
  net: number;
  pending: number;
  prepaid: number;
  months: number | null;
};

const amount = (value: unknown) => Number.isFinite(Number(value)) ? Number(value) : 0;
const cents = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export function isLendingDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? ""));
  if (!match) return false;
  const [, y, m, d] = match;
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  return date.getUTCFullYear() === Number(y) && date.getUTCMonth() === Number(m) - 1 && date.getUTCDate() === Number(d);
}

export function lendingAnniversaryDate(startDate: string, months: number): string | null {
  if (!isLendingDate(startDate) || !Number.isInteger(months) || months < 0) return null;
  const [year, month, day] = startDate.split("-").map(Number);
  const index = year * 12 + month - 1 + months;
  const targetYear = Math.floor(index / 12);
  const targetMonth = index % 12;
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  return [String(targetYear).padStart(4, "0"), String(targetMonth + 1).padStart(2, "0"), String(Math.min(day, lastDay)).padStart(2, "0")].join("-");
}

export function lendingMonthMatch(startDate: string, endDate: string): number | null {
  if (!isLendingDate(startDate) || !isLendingDate(endDate) || endDate < startDate) return null;
  if (endDate === startDate) return 0;
  const [startYear, startMonth] = startDate.split("-").map(Number);
  const [endYear, endMonth] = endDate.split("-").map(Number);
  const difference = (endYear - startYear) * 12 + endMonth - startMonth;
  for (let months = 1; months <= difference + 1; months += 1) {
    const anniversary = lendingAnniversaryDate(startDate, months);
    if (!anniversary) continue;
    const [year, month, day] = anniversary.split("-").map(Number);
    const stamp = Date.UTC(year, month - 1, day);
    const from = day === 1
      ? new Date(Date.UTC(year, month - 2, 25)).toISOString().slice(0, 10)
      : new Date(stamp - 5 * 86400000).toISOString().slice(0, 10);
    const to = day === 1
      ? [String(year).padStart(4, "0"), String(month).padStart(2, "0"), "05"].join("-")
      : new Date(stamp + 5 * 86400000).toISOString().slice(0, 10);
    if (endDate >= from && endDate <= to) return months;
  }
  return null;
}

export function calculateLendingInterest(
  loan: LendingLoanRecord,
  principal: number,
  date: string,
  monthsOverride?: number | null,
): { months: number | null; rate: number | null; amount: number } {
  const hasRate = loan.monthlyInterestRate !== undefined && loan.monthlyInterestRate !== null && loan.monthlyInterestRate !== "";
  const rate = hasRate ? Number(loan.monthlyInterestRate) : null;
  if (rate === null || !Number.isFinite(rate) || rate < 0 || !(principal > 0)) {
    return { months: 0, rate, amount: 0 };
  }
  const matched = lendingMonthMatch(loan.date, date);
  const months = monthsOverride !== undefined && monthsOverride !== null
    ? Number(monthsOverride)
    : (matched ?? 0);
  if (!Number.isFinite(months) || months < 0) return { months: null, rate, amount: 0 };
  return { months, rate, amount: cents(principal * rate * months / 100) };
}

export function lendingPrincipalOutstandingAtDate(loan: LendingLoanRecord, date: string, excludeRepaymentId = ""): number {
  const returned = (loan.repayments ?? []).reduce((sum, repayment) => {
    const repaymentDate = String(repayment.date ?? "");
    return repayment.id !== excludeRepaymentId && isLendingDate(repaymentDate) && repaymentDate <= date
      ? sum + amount(repayment.principal)
      : sum;
  }, 0);
  return Math.max(0, cents(amount(loan.principal) - returned));
}

export function lendingInterestStartDate(loan: LendingLoanRecord, date: string, excludeRepaymentId = ""): string {
  return (loan.repayments ?? [])
    .filter(repayment =>
      repayment.id !== excludeRepaymentId &&
      amount(repayment.principal) > 0 &&
      isLendingDate(String(repayment.date ?? "")) &&
      String(repayment.date) <= date,
    )
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))[0]?.date ?? loan.date;
}

function calendarElapsedMonths(startDate: string, endDate: string): number | null {
  if (!isLendingDate(startDate) || !isLendingDate(endDate) || endDate < startDate) return null;
  const [startYear, startMonth] = startDate.split("-").map(Number);
  const [endYear, endMonth] = endDate.split("-").map(Number);
  return (endYear - startYear) * 12 + endMonth - startMonth;
}

export function lendingMonthCountForDate(loan: LendingLoanRecord, date: string, excludeRepaymentId = ""): number | null {
  const startDate = lendingInterestStartDate(loan, date, excludeRepaymentId);
  const cumulativeMonths = (targetDate: string) =>
    lendingMonthMatch(loan.date, targetDate) ?? calendarElapsedMonths(loan.date, targetDate);
  const totalMonths = cumulativeMonths(date);
  const monthsBeforeSegment = cumulativeMonths(startDate);
  if (totalMonths === null || monthsBeforeSegment === null) return null;
  // Derive each segment from the same original-loan month scale. This preserves
  // the legacy anniversary tolerance while ensuring split periods add up.
  return Math.max(0, totalMonths - monthsBeforeSegment);
}

export function getLendingInterestPosition(
  loan: LendingLoanRecord,
  asOfDate: string,
  excludeRepaymentId = "",
  monthsOverride?: number | null,
): LendingInterestPosition {
  const included = (loan.repayments ?? []).filter(repayment =>
    repayment.id !== excludeRepaymentId && (!isLendingDate(String(repayment.date ?? "")) || String(repayment.date) <= asOfDate),
  );
  const storedDue = cents(included.reduce((sum, repayment) => sum + amount(repayment.interestDue), 0));
  const received = cents(included.reduce((sum, repayment) => sum + amount(repayment.interest), 0));
  const writtenOff = cents(included.reduce((sum, repayment) => sum + amount(repayment.interestWrittenOff), 0));
  const principalReturned = cents(included.reduce((sum, repayment) => sum + amount(repayment.principal), 0));
  const principalOutstanding = Math.max(0, cents(amount(loan.principal) - principalReturned));
  const interestStartDate = lendingInterestStartDate(
    { ...loan, repayments: included },
    asOfDate,
  );
  const matched = lendingMonthCountForDate({ ...loan, repayments: included }, asOfDate);
  const months = monthsOverride !== undefined && monthsOverride !== null
    ? Number(monthsOverride)
    : matched;
  const accrued = months === null
    ? 0
    : calculateLendingInterest({ ...loan, date: interestStartDate }, principalOutstanding, asOfDate, months).amount;
  const totalDue = cents(storedDue + accrued);
  const net = cents(totalDue - received - writtenOff);
  return {
    principalOutstanding, principalReturned, storedDue, accrued, totalDue, received, writtenOff, net,
    pending: Math.max(0, net), prepaid: Math.max(0, -net), months,
  };
}

export function lendingOutstanding(loan: LendingLoanRecord): number {
  return Math.max(0, cents(amount(loan.principal) - (loan.repayments ?? []).reduce((sum, repayment) => sum + amount(repayment.principal), 0)));
}
