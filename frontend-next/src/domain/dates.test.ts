import { describe, expect, it } from "vitest";
import {
  addCalendarDays,
  assertDateOnly,
  compareDateOnly,
  dateOnlyFromInstant,
  dateOnlyFromParts,
  isDateOnly,
  parseDateOnly,
} from "./dates";

describe("D2 date-only primitives", () => {
  it("validates Gregorian dates including leap years and rejects impossible dates", () => {
    expect(isDateOnly("2024-02-29")).toBe(true);
    expect(isDateOnly("2025-02-29")).toBe(false);
    expect(isDateOnly("2026-04-31")).toBe(false);
    expect(isDateOnly("2026-13-01")).toBe(false);
    expect(isDateOnly("2026-2-01")).toBe(false);
    expect(isDateOnly("2026-12-24T00:00:00Z")).toBe(false);
    expect(parseDateOnly("0001-01-01")).toEqual({ year: 1, month: 1, day: 1 });
    expect(() => assertDateOnly("0000-01-01")).toThrow(RangeError);
  });

  it("compares date-only values lexicographically after validation", () => {
    expect(compareDateOnly(assertDateOnly("2026-12-23"), assertDateOnly("2026-12-24"))).toBe(-1);
    expect(compareDateOnly(assertDateOnly("2026-12-24"), assertDateOnly("2026-12-24"))).toBe(0);
    expect(compareDateOnly(assertDateOnly("2026-12-25"), assertDateOnly("2026-12-24"))).toBe(1);
  });

  it("adds and subtracts calendar days across month, year and leap-day boundaries", () => {
    expect(addCalendarDays(assertDateOnly("2026-12-31"), 1)).toBe("2027-01-01");
    expect(addCalendarDays(assertDateOnly("2027-01-01"), -1)).toBe("2026-12-31");
    expect(addCalendarDays(assertDateOnly("2024-02-28"), 1)).toBe("2024-02-29");
    expect(addCalendarDays(assertDateOnly("2024-02-29"), 1)).toBe("2024-03-01");
    expect(() => addCalendarDays(assertDateOnly("0001-01-01"), -1)).toThrow(RangeError);
  });

  it("derives an effective date from an instant only with an explicit timezone", () => {
    const nearIndiaMidnight = Date.parse("2026-12-23T18:30:00.000Z");
    expect(dateOnlyFromInstant(nearIndiaMidnight, "Asia/Kolkata")).toBe("2026-12-24");
    expect(dateOnlyFromInstant(nearIndiaMidnight, "UTC")).toBe("2026-12-23");
    expect(dateOnlyFromInstant(Date.parse("2026-06-01T04:00:00.000Z"), "America/New_York")).toBe("2026-06-01");
  });

  it("rejects invalid instants and missing or invalid timezone identifiers", () => {
    expect(() => dateOnlyFromInstant(Number.NaN, "Asia/Kolkata")).toThrow(RangeError);
    expect(() => dateOnlyFromInstant(Date.now(), "")).toThrow(TypeError);
    expect(() => dateOnlyFromInstant(Date.now(), "Not/A-Timezone")).toThrow(RangeError);
  });

  it("builds a validated date from parts", () => {
    expect(dateOnlyFromParts({ year: 2026, month: 12, day: 24 })).toBe("2026-12-24");
    expect(() => dateOnlyFromParts({ year: 2026, month: 2, day: 30 })).toThrow(RangeError);
  });
});
