import { describe, expect, it } from "vitest";
import {
  addMinorUnits,
  assertMinorUnits,
  minorUnitsToRupeeNumber,
  minorUnitsToRupees,
  rupeesToMinorUnits,
  subtractMinorUnits,
  sumMinorUnits,
} from "./money";

describe("D2 money primitives", () => {
  it("converts exact rupee decimals to integer paise and back", () => {
    expect(rupeesToMinorUnits("0.01")).toBe(1);
    expect(rupeesToMinorUnits("1")).toBe(100);
    expect(rupeesToMinorUnits("1.2")).toBe(120);
    expect(rupeesToMinorUnits("1.2300")).toBe(123);
    expect(rupeesToMinorUnits("-12.34")).toBe(-1234);
    expect(minorUnitsToRupees(rupeesToMinorUnits("123456789.09"))).toBe("123456789.09");
    expect(minorUnitsToRupeeNumber(rupeesToMinorUnits("123.45"))).toBe(123.45);
  });

  it("supports exact numeric legacy values and decimal exponents", () => {
    expect(rupeesToMinorUnits(12.34)).toBe(1234);
    expect(rupeesToMinorUnits("1.23e2")).toBe(12300);
    expect(rupeesToMinorUnits("1e-2")).toBe(1);
    expect(rupeesToMinorUnits("0e-30")).toBe(0);
  });

  it("rejects sub-paise precision rather than silently rounding or truncating", () => {
    for (const value of ["1.005", "1.999", "0.001", "0.30000000000000004"]) {
      expect(() => rupeesToMinorUnits(value)).toThrow(RangeError);
    }
    expect(() => rupeesToMinorUnits(0.1 + 0.2)).toThrow(RangeError);
  });

  it("rejects malformed, empty, non-finite and unsupported inputs", () => {
    for (const value of ["", " 1.00", "1.00 ", "₹10", "1,000.00", "NaN", "Infinity"]) {
      expect(() => rupeesToMinorUnits(value)).toThrow();
    }
    expect(() => rupeesToMinorUnits(Number.NaN)).toThrow(RangeError);
    expect(() => rupeesToMinorUnits(Number.POSITIVE_INFINITY)).toThrow(RangeError);
    expect(() => rupeesToMinorUnits({} as unknown as string)).toThrow(TypeError);
  });

  it("rejects values outside the safe integer paise range", () => {
    expect(() => rupeesToMinorUnits("90071992547409.92")).toThrow(RangeError);
    expect(() => assertMinorUnits(Number.MAX_SAFE_INTEGER + 1)).toThrow(RangeError);
    expect(() => minorUnitsToRupeeNumber(assertMinorUnits(Number.MAX_SAFE_INTEGER))).toThrow(RangeError);
  });

  it("adds, subtracts and sums only safe integer minor units", () => {
    const a = rupeesToMinorUnits("10.25");
    const b = rupeesToMinorUnits("0.75");
    expect(addMinorUnits(a, b)).toBe(1100);
    expect(subtractMinorUnits(a, b)).toBe(950);
    expect(sumMinorUnits([a, b, rupeesToMinorUnits("-1.00")])).toBe(1000);
    expect(() => addMinorUnits(assertMinorUnits(Number.MAX_SAFE_INTEGER), assertMinorUnits(1))).toThrow(RangeError);
  });

  it("round-trips legacy paise fixtures without introducing a global rounding rule", () => {
    const legacyValues = ["0.01", "0.10", "1.23", "10000.00", "100.50", "0.30"];
    for (const legacyValue of legacyValues) {
      const paise = rupeesToMinorUnits(legacyValue);
      expect(rupeesToMinorUnits(minorUnitsToRupees(paise))).toBe(paise);
    }
  });
});
