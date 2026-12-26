export type BorrowerLoanLike = {
  borrower: string;
  borrowerPhone?: unknown;
  phone?: unknown;
};

export type BorrowerLoanGroup<T> = {
  key: string;
  name: string;
  phone: string;
  loans: T[];
};

/** Stable borrower grouping; phone digits disambiguate people with the same name. */
export function borrowerIdentity(loan: BorrowerLoanLike): string {
  const name = String(loan.borrower ?? "").trim().toLocaleLowerCase();
  const digits = String(loan.borrowerPhone ?? loan.phone ?? "").replace(/\D/g, "");
  // Treat the common Indian +91 prefix as equivalent to the same 10-digit local number.
  const phone = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  return name + "|" + phone;
}

export function groupBorrowerLoans<T extends BorrowerLoanLike>(loans: T[]): BorrowerLoanGroup<T>[] {
  const groups = new Map<string, BorrowerLoanGroup<T>>();
  loans.forEach(loan => {
    const key = borrowerIdentity(loan);
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        name: String(loan.borrower ?? "").trim(),
        phone: String(loan.borrowerPhone ?? loan.phone ?? "").trim(),
        loans: [],
      });
    }
    groups.get(key)!.loans.push(loan);
  });
  return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Calendar-month suggestion only. Callers must ask the user to explicitly apply it. */
export function suggestElapsedMonths(startDate: string, endDate: string): number | null {
  const valid = (value: string) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return false;
    const [year, month, day] = match.slice(1).map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  };
  if (!valid(startDate) || !valid(endDate) || endDate < startDate) return null;
  const [startYear, startMonth] = startDate.split("-").map(Number);
  const [endYear, endMonth] = endDate.split("-").map(Number);
  return (endYear - startYear) * 12 + endMonth - startMonth;
}
