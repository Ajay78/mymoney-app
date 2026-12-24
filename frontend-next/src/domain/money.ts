/**
 * FM-01E D2 money primitives.
 *
 * Domain amounts are safe integer minor units (paise for INR). Existing
 * workspace records remain rupee numbers; callers must cross this boundary
 * through the explicit adapters below. No implicit rounding is performed.
 */

declare const minorUnitsBrand: unique symbol;

/** A safe integer count of currency minor units. */
export type MinorUnits = number & { readonly [minorUnitsBrand]: "MinorUnits" };

const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);
const MIN_SAFE_BIGINT = BigInt(Number.MIN_SAFE_INTEGER);
const DECIMAL_RUPEES_PATTERN = /^([+-]?)(\d+)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/;

export function assertMinorUnits(value: number): MinorUnits {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError("Money must be represented as a safe integer number of minor units.");
  }
  return value as MinorUnits;
}

/**
 * Convert a rupee value into paise without floating-point multiplication.
 *
 * Values with sub-paise precision are rejected rather than rounded or
 * truncated. Numeric strings are accepted only when they are plain decimal
 * representations (optionally with an exponent); whitespace and coercion
 * from unrelated types are intentionally rejected.
 */
export function rupeesToMinorUnits(value: number | string): MinorUnits {
  if (typeof value !== "number" && typeof value !== "string") {
    throw new TypeError("Rupee amount must be a number or decimal string.");
  }
  if (typeof value === "number" && !Number.isFinite(value)) {
    throw new RangeError("Rupee amount must be finite.");
  }

  const source = String(value);
  const match = DECIMAL_RUPEES_PATTERN.exec(source);
  if (!match) {
    throw new TypeError("Rupee amount must be a plain decimal value.");
  }

  const sign = match[1] === "-" ? -1n : 1n;
  const whole = match[2];
  const fraction = match[3] ?? "";
  const exponent = Number(match[4] ?? "0");
  if (!Number.isSafeInteger(exponent) || Math.abs(exponent) > 1000) {
    throw new RangeError("Rupee amount exponent is outside the supported range.");
  }

  const digits = BigInt(`${whole}${fraction}`);
  const minorPower = 2 + exponent - fraction.length;
  let absoluteMinor: bigint;

  if (minorPower >= 0) {
    if (minorPower > 18) {
      throw new RangeError("Rupee amount exceeds the safe minor-unit range.");
    }
    absoluteMinor = digits * (10n ** BigInt(minorPower));
  } else {
    const divisorPower = -minorPower;
    if (divisorPower > 1000) {
      if (digits === 0n) return assertMinorUnits(0);
      throw new RangeError("Rupee amount has precision smaller than one minor unit.");
    }
    const divisor = 10n ** BigInt(divisorPower);
    if (digits % divisor !== 0n) {
      throw new RangeError("Rupee amount has sub-paise precision; no rounding rule was applied.");
    }
    absoluteMinor = digits / divisor;
  }

  const minor = absoluteMinor * sign;
  if (minor > MAX_SAFE_BIGINT || minor < MIN_SAFE_BIGINT) {
    throw new RangeError("Rupee amount exceeds the safe minor-unit range.");
  }
  return assertMinorUnits(Number(minor));
}

/** Convert safe integer paise to an exact decimal rupee string. */
export function minorUnitsToRupees(value: MinorUnits): string {
  const safe = assertMinorUnits(value);
  const amount = BigInt(safe);
  const negative = amount < 0n;
  const absolute = negative ? -amount : amount;
  const whole = absolute / 100n;
  const fraction = String(absolute % 100n).padStart(2, "0");
  return `${negative ? "-" : ""}${whole}.${fraction}`;
}

/**
 * Adapt paise to the legacy rupee-number persistence boundary.
 * Reject values that cannot round-trip exactly through a JavaScript number.
 */
export function minorUnitsToRupeeNumber(value: MinorUnits): number {
  const decimal = minorUnitsToRupees(value);
  const rupees = Number(decimal);
  if (!Number.isFinite(rupees) || rupeesToMinorUnits(rupees) !== value) {
    throw new RangeError("This amount cannot be represented exactly by the legacy rupee-number format.");
  }
  return rupees;
}

export function addMinorUnits(left: MinorUnits, right: MinorUnits): MinorUnits {
  const result = BigInt(assertMinorUnits(left)) + BigInt(assertMinorUnits(right));
  if (result > MAX_SAFE_BIGINT || result < MIN_SAFE_BIGINT) {
    throw new RangeError("Money addition exceeds the safe minor-unit range.");
  }
  return assertMinorUnits(Number(result));
}

export function subtractMinorUnits(left: MinorUnits, right: MinorUnits): MinorUnits {
  const result = BigInt(assertMinorUnits(left)) - BigInt(assertMinorUnits(right));
  if (result > MAX_SAFE_BIGINT || result < MIN_SAFE_BIGINT) {
    throw new RangeError("Money subtraction exceeds the safe minor-unit range.");
  }
  return assertMinorUnits(Number(result));
}

export function sumMinorUnits(values: readonly MinorUnits[]): MinorUnits {
  return values.reduce<MinorUnits>((total, value) => addMinorUnits(total, value), assertMinorUnits(0));
}
