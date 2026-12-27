import { isDateOnly } from "./dates";
import { addMinorUnits, assertMinorUnits, type MinorUnits } from "./money";

export type LiabilityType = "Home loan" | "Personal loan" | "Vehicle loan" | "Credit card" | "Other";

export interface LiabilityTerms {
  outstandingPaise: MinorUnits;
  /** Annual percentage rate in basis points: 10.85% is 1085. */
  annualRateBasisPoints: number;
  emiPaise: MinorUnits;
  monthlyExtraPaise: MinorUnits;
  annualExtraPaise: MinorUnits;
}

export interface LiabilityPayoffEstimate {
  valid: boolean;
  months: number | null;
  interestPaise: MinorUnits | null;
}

export interface LiabilityBalanceSnapshot {
  id: string;
  date: string;
  amountPaise: MinorUnits;
}

export interface LiabilityBaseline {\n  date: string;\n  openingOutstandingPaise: MinorUnits;\n  terms: LiabilityTerms;\n}\n\nexport interface LiabilityRecord extends LiabilityTerms {
  id: string;
  name: string;
  type: LiabilityType;
  remainingMonths: number;
  recurringTemplateId?: string;
  balanceHistory: LiabilityBalanceSnapshot[];\n  baseline?: LiabilityBaseline;
}

export interface RecurringExpenseTemplate {
  id: string;
  kind: string;
  liabilityId?: string;
}

export interface LiabilityRelationshipState {
  liabilities: LiabilityRecord[];
  recurringTemplates: RecurringExpenseTemplate[];
}

const nonNegative = (value: number, label: string): number => {
  const safe = assertMinorUnits(value);
  if (safe < 0) throw new Error(`${label} cannot be negative.`);
  return safe;
};

function validateTerms(terms: LiabilityTerms): void {
  nonNegative(terms.outstandingPaise, "Outstanding balance");
  nonNegative(terms.emiPaise, "EMI");
  nonNegative(terms.monthlyExtraPaise, "Monthly extra");
  nonNegative(terms.annualExtraPaise, "Annual extra");
  if (!Number.isSafeInteger(terms.annualRateBasisPoints) || terms.annualRateBasisPoints < 0) {
    throw new Error("Annual interest rate must be a non-negative whole number of basis points.");
  }
}

/** Monthly interest = balance × annual rate / 12, rounded to the nearest paise. */
export function calculateMonthlyInterestPaise(balancePaise: MinorUnits, annualRateBasisPoints: number): MinorUnits {
  const balance = nonNegative(balancePaise, "Outstanding balance");
  if (!Number.isSafeInteger(annualRateBasisPoints) || annualRateBasisPoints < 0) {
    throw new Error("Annual interest rate must be a non-negative whole number of basis points.");
  }
  const numerator = BigInt(balance) * BigInt(annualRateBasisPoints);
  const denominator = 120000n;
  const rounded = (numerator + denominator / 2n) / denominator;
  if (rounded > BigInt(Number.MAX_SAFE_INTEGER)) throw new RangeError("Monthly interest exceeds the supported precision range.");
  return assertMinorUnits(Number(rounded));
}

/**
 * Legacy parity: charge monthly interest, pay EMI + monthly extra, then apply
 * annual extra after the regular payment on simulated months 12, 24, 36, etc.
 * This is a scenario estimate, not a lender-provided amortisation schedule.
 */
export function estimateLiabilityPayoff(terms: LiabilityTerms): LiabilityPayoffEstimate {
  validateTerms(terms);
  let balance = terms.outstandingPaise;
  if (balance <= 0) return { valid: true, months: 0, interestPaise: assertMinorUnits(0) };
  if (terms.emiPaise <= 0) return { valid: false, months: null, interestPaise: null };

  let interestTotal = assertMinorUnits(0);
  let months = 0;
  while (balance > 0 && months < 1200) {
    months += 1;
    const interest = calculateMonthlyInterestPaise(balance, terms.annualRateBasisPoints);
    interestTotal = addMinorUnits(interestTotal, interest);
    balance = addMinorUnits(balance, interest);
    const regularPayment = addMinorUnits(terms.emiPaise, terms.monthlyExtraPaise);
    const annualExtraDue = terms.annualExtraPaise > 0 && months % 12 === 0;
    if (regularPayment <= interest && !annualExtraDue) {
      return { valid: false, months: null, interestPaise: null };
    }
    balance = assertMinorUnits(Math.max(0, balance - Math.min(balance, regularPayment)));
    if (annualExtraDue) balance = assertMinorUnits(Math.max(0, balance - Math.min(balance, terms.annualExtraPaise)));
  }
  return balance === 0
    ? { valid: true, months, interestPaise: interestTotal }
    : { valid: false, months: null, interestPaise: null };
}

/** Project a balance using the same monthly/annual payment order as the payoff estimate. */
export function projectLiabilityBalance(terms: LiabilityTerms, months: number): MinorUnits {
  validateTerms(terms);
  if (!Number.isInteger(months) || months < 0 || months > 1200) {
    throw new Error("Projection months must be a whole number from 0 to 1,200.");
  }
  let balance = terms.outstandingPaise;
  for (let month = 1; month <= months && balance > 0; month += 1) {
    const interest = calculateMonthlyInterestPaise(balance, terms.annualRateBasisPoints);
    balance = addMinorUnits(balance, interest);
    const regularPayment = addMinorUnits(terms.emiPaise, terms.monthlyExtraPaise);
    balance = assertMinorUnits(Math.max(0, balance - Math.min(balance, regularPayment)));
    if (month % 12 === 0 && terms.annualExtraPaise > 0) {
      balance = assertMinorUnits(Math.max(0, balance - Math.min(balance, terms.annualExtraPaise)));
    }
  }
  return assertMinorUnits(balance);
}

/** Dated manual observation; same-day edits replace that date, earlier dates are rejected. */
export function upsertLiabilityBalanceSnapshot(
  history: readonly LiabilityBalanceSnapshot[],
  next: LiabilityBalanceSnapshot,
): LiabilityBalanceSnapshot[] {
  if (!next.id || !isDateOnly(next.date)) throw new Error("A balance snapshot ID and valid date are required.");
  nonNegative(next.amountPaise, "Outstanding balance");
  const latest = [...history].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  if (latest && next.date < latest.date) throw new Error("A balance snapshot cannot be dated before the latest recorded balance.");
  const result = history.filter(item => item.date !== next.date);
  result.push({ ...next });
  return result.sort((a, b) => a.date.localeCompare(b.date));
}

function cloneRelationships(state: LiabilityRelationshipState): LiabilityRelationshipState {
  return {
    liabilities: state.liabilities.map(item => ({ ...item, balanceHistory: item.balanceHistory.map(row => ({ ...row })) })),
    recurringTemplates: state.recurringTemplates.map(item => ({ ...item })),
  };
}

/** Enforces one-to-one reciprocal reminder metadata without creating a payment or balance movement. */
export function setLiabilityRecurringLink(
  state: LiabilityRelationshipState,
  liabilityId: string,
  recurringTemplateId: string | null,
): LiabilityRelationshipState {
  const next = cloneRelationships(state);
  const liability = next.liabilities.find(item => item.id === liabilityId);
  if (!liability) throw new Error("The liability no longer exists.");
  if (recurringTemplateId) {
    const template = next.recurringTemplates.find(item => item.id === recurringTemplateId);
    if (!template || template.kind !== "Expense") throw new Error("Choose an existing Expense recurring template.");
  }

  const previousTemplateId = liability.recurringTemplateId;
  if (previousTemplateId) {
    const previous = next.recurringTemplates.find(item => item.id === previousTemplateId);
    if (previous?.liabilityId === liabilityId) delete previous.liabilityId;
  }
  for (const other of next.liabilities) {
    if (other.id !== liabilityId && other.recurringTemplateId === recurringTemplateId) delete other.recurringTemplateId;
  }
  for (const template of next.recurringTemplates) {
    if (template.id !== recurringTemplateId && template.liabilityId === liabilityId) delete template.liabilityId;
  }

  if (recurringTemplateId) {
    const template = next.recurringTemplates.find(item => item.id === recurringTemplateId)!;
    const previousLiability = next.liabilities.find(item => item.id === template.liabilityId);
    if (previousLiability && previousLiability.id !== liabilityId) delete previousLiability.recurringTemplateId;
    liability.recurringTemplateId = recurringTemplateId;
    template.liabilityId = liabilityId;
  } else {
    delete liability.recurringTemplateId;
  }
  return next;
}

/** Deleting a liability removes only its reciprocal reminder reference, never the reminder. */
export function deleteLiabilityAndClearLink(
  state: LiabilityRelationshipState,
  liabilityId: string,
): LiabilityRelationshipState {
  const next = cloneRelationships(state);
  const liability = next.liabilities.find(item => item.id === liabilityId);
  if (!liability) return next;
  for (const template of next.recurringTemplates) {
    if (template.id === liability.recurringTemplateId || template.liabilityId === liabilityId) delete template.liabilityId;
  }
  next.liabilities = next.liabilities.filter(item => item.id !== liabilityId);
  return next;
}

/** Deleting a reminder removes only its reciprocal liability reference, never the liability. */
export function deleteRecurringTemplateAndClearLink(
  state: LiabilityRelationshipState,
  recurringTemplateId: string,
): LiabilityRelationshipState {
  const next = cloneRelationships(state);
  for (const liability of next.liabilities) {
    if (liability.recurringTemplateId === recurringTemplateId) delete liability.recurringTemplateId;
  }
  next.recurringTemplates = next.recurringTemplates.filter(item => item.id !== recurringTemplateId);
  return next;
}
