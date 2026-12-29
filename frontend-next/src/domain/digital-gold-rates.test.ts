import { describe, expect, it, vi } from "vitest";
import { calculateDigitalGoldValuePaise, fetchDigitalGoldBenchmark } from "./digital-gold-rates";

const valid = {
  source: "Bhavflow (bhavflow.com)",
  license: "https://creativecommons.org/licenses/by/4.0/",
  updatedAt: "2026-12-29T05:08:47.722Z",
  effectiveDate: "2026-12-29",
  basis: "recorded",
  ratesPer10g: { "24K": 125434, "22K": 114981, "18K": 94076 },
};

describe("digital gold benchmark client", () => {
  it("loads and validates the licensed INR purity rates", async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => valid });
    const result = await fetchDigitalGoldBenchmark(fetcher as unknown as typeof fetch);
    expect(fetcher).toHaveBeenCalledWith("/api/digital-gold-rates", expect.objectContaining({ cache: "no-store" }));
    expect(result).toMatchObject({ source: "Bhavflow (bhavflow.com)", effectiveDate: "2026-12-29", ratesPer10g: { "24K": 125434, "22K": 114981, "18K": 94076 } });
  });

  it("rejects an unlicensed or incomplete quote", async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ ...valid, license: "unknown" }) });
    await expect(fetchDigitalGoldBenchmark(fetcher as unknown as typeof fetch)).rejects.toThrow(/incomplete or unsupported/);
  });

  it("preserves the provider error when refresh fails", async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: "Gold benchmark data is stale." }) });
    await expect(fetchDigitalGoldBenchmark(fetcher as unknown as typeof fetch)).rejects.toThrow(/data is stale/);
  });
});

describe("digital gold valuation calculation", () => {
  const rates = { "24K": 125000, "22K": 114000, "18K": 94000 };
  it("calculates estimated value from grams and matching purity", () => {
    expect(calculateDigitalGoldValuePaise(2.5, "grams", "24K", rates)).toBe(3125000);
    expect(calculateDigitalGoldValuePaise(0.001, "kg", "999", rates)).toBe(1250000);
    expect(calculateDigitalGoldValuePaise(1, "gms", "999", rates)).toBe(1250000);
    expect(calculateDigitalGoldValuePaise(10, "g", "916", rates)).toBe(11400000);
  });
  it("rejects unsupported weight units, missing weight and unknown purity", () => {
    expect(() => calculateDigitalGoldValuePaise(1, "tola", "24K", rates)).toThrow(/weight unit/);
    expect(() => calculateDigitalGoldValuePaise(0, "grams", "24K", rates)).toThrow(/weight/);
    expect(() => calculateDigitalGoldValuePaise(1, "grams", "14K", rates)).toThrow(/purity/);
  });
});
