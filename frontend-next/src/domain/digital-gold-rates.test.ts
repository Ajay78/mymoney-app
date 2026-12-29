import { describe, expect, it, vi } from "vitest";
import { fetchDigitalGoldBenchmark } from "./digital-gold-rates";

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
