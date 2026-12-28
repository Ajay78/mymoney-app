/**
 * FM-01E D2 date-only primitives.
 *
 * Financial effective dates are calendar dates, not UTC instants. All
 * instant-to-date conversions require an explicit IANA timezone.
 */

declare const dateOnlyBrand: unique symbol;

/** A validated Gregorian calendar date in YYYY-MM-DD form. */
export type DateOnly = string & { readonly [dateOnlyBrand]: "DateOnly" };

export type DateOnlyParts = Readonly<{
  year: number;
  month: number;
  day: number;
}>;

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

export function parseDateOnly(value: unknown): DateOnlyParts | null {
  if (typeof value !== "string") return null;
  const match = DATE_ONLY_PATTERN.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || year > 9999 || month < 1 || month > 12) return null;
  if (day < 1 || day > daysInMonth(year, month)) return null;

  return { year, month, day };
}

export function isDateOnly(value: unknown): value is DateOnly {
  return parseDateOnly(value) !== null;
}

export function assertDateOnly(value: unknown): DateOnly {
  if (!isDateOnly(value)) {
    throw new RangeError("Date must be a valid Gregorian calendar date in YYYY-MM-DD format.");
  }
  return value;
}

export function dateOnlyFromParts(parts: DateOnlyParts): DateOnly {
  const value = [
    String(parts.year).padStart(4, "0"),
    String(parts.month).padStart(2, "0"),
    String(parts.day).padStart(2, "0"),
  ].join("-");
  return assertDateOnly(value);
}

/** Compare canonical date-only values without parsing them as instants. */
export function compareDateOnly(left: DateOnly, right: DateOnly): -1 | 0 | 1 {
  const a = assertDateOnly(left);
  const b = assertDateOnly(right);
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

/** Add whole calendar days without depending on the host machine timezone. */
export function addCalendarDays(value: DateOnly, days: number): DateOnly {
  const parts = parseDateOnly(assertDateOnly(value));
  if (!parts || !Number.isSafeInteger(days)) {
    throw new RangeError("Calendar-day offset must be a safe integer.");
  }

  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(parts.year, parts.month - 1, parts.day);
  date.setUTCDate(date.getUTCDate() + days);

  if (!Number.isFinite(date.getTime())) {
    throw new RangeError("Calendar-day result is outside the supported date range.");
  }
  return dateOnlyFromParts({
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  });
}

/**
 * Convert an instant to its calendar date in an explicitly supplied timezone.
 * This is intentionally separate from parsing a date-only effective date.
 */
export function dateOnlyFromInstant(instant: Date | number, timeZone: string): DateOnly {
  const date = instant instanceof Date ? new Date(instant.getTime()) : new Date(instant);
  if (!Number.isFinite(date.getTime())) {
    throw new RangeError("Instant must be a valid Date or finite timestamp.");
  }
  if (!timeZone) {
    throw new TypeError("An explicit IANA timezone is required.");
  }

  const parts = new Intl.DateTimeFormat("en-US-u-ca-gregory-nu-latn", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const fields = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return dateOnlyFromParts({
    year: Number(fields.year),
    month: Number(fields.month),
    day: Number(fields.day),
  });
}
