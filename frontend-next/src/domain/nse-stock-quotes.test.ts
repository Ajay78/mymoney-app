import { describe, expect, it, vi } from "vitest";
import { fetchNseStockQuotes } from "./nse-stock-quotes";

describe("NSE stock quote client", () => {
  it("sends a deduplicated list to the same-origin endpoint and validates quotes", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ quotes: [
        { symbol: "RELIANCE", close: 1450.25, date: "2026-12-28" },
        { symbol: "TCS", close: 3200, date: "2026-12-28" },
        { symbol: "BAD", close: -1, date: "2026-12-28" },
      ] }),
    });
    vi.stubGlobal("fetch", fetcher);
    const quotes = await fetchNseStockQuotes(["reliance", "TCS", "RELIANCE"]);
    expect(fetcher).toHaveBeenCalledWith("/api/nse-stock-quotes", expect.objectContaining({ method: "POST" }));
    vi.unstubAllGlobals();
    expect(quotes).toEqual([
      { symbol: "RELIANCE", close: 1450.25, date: "2026-12-28" },
      { symbol: "TCS", close: 3200, date: "2026-12-28" },
    ]);
  });

  it("rejects invalid or oversized symbol lists before making a request", async () => {
    await expect(fetchNseStockQuotes([""])).rejects.toThrow(/valid NSE/);
    await expect(fetchNseStockQuotes(Array.from({ length: 51 }, (_, i) => `S${i}`))).rejects.toThrow(/valid NSE/);
  });
});
