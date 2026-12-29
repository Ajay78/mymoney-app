import { describe, expect, it, vi } from "vitest";
import { fetchMutualFundValuation } from "./mutual-fund-nav";

describe("free mutual fund NAV lookup", () => {
  it("requires one exact scheme match and values units at the latest published NAV", async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [{ schemeCode: 123, schemeName: "Example Fund - Direct Plan - Growth" }] })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ status: "SUCCESS", meta: { scheme_name: "Example Fund - Direct Plan - Growth" }, data: [{ nav: "125.50000", date: "28-12-2026" }] }) });
    const result = await fetchMutualFundValuation("Example Fund - Direct Plan - Growth", 10, fetcher as unknown as typeof fetch);
    expect(result).toMatchObject({ effectiveDate: "2026-12-28", valuePaise: 125500, nav: "125.5", units: "10" });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("rejects ambiguous or partial scheme matches without requesting a NAV", async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => [
      { schemeCode: 1, schemeName: "Example Fund - Direct Plan - Growth" },
      { schemeCode: 2, schemeName: "Example Fund - Direct Plan - Growth" },
    ] });
    await expect(fetchMutualFundValuation("Example Fund - Direct Plan - Growth", 10, fetcher as unknown as typeof fetch)).rejects.toThrow(/More than one exact/);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("rejects invalid NAV and preserves invalid units", async () => {
    const fetcher = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => [{ schemeCode: 1, schemeName: "Fund" }] })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ status: "SUCCESS", meta: { scheme_name: "Fund" }, data: [{ nav: "NaN", date: "28-12-2026" }] }) });
    await expect(fetchMutualFundValuation("Fund", 1, fetcher as unknown as typeof fetch)).rejects.toThrow(/incomplete or invalid/);
    await expect(fetchMutualFundValuation("Fund", 0, fetcher as unknown as typeof fetch)).rejects.toThrow(/positive units/);
  });
});
