import { describe, expect, it, vi } from "vitest";
import { fetchNseStockQuotes } from "./nse-stock-quotes";

describe("NSE stock quote client", () => {
  it("sends a deduplicated list to the same-origin endpoint and validates quotes", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ quotes: [
        { symbol: "RELIANCE", price: 1450.25, priceType: "ltp", marketDate: "2026-12-29", timestamp: "2026-12-29T05:00:00.000Z" },
        { symbol: "TCS", price: 3200, priceType: "close", marketDate: "2026-12-28", timestamp: "2026-12-28" },
        { symbol: "BAD", price: -1, priceType: "close", marketDate: "2026-12-28", timestamp: "2026-12-28" },
      ] }),
    });
    vi.stubGlobal("fetch", fetcher);
    const quotes = await fetchNseStockQuotes(["reliance", "TCS", "RELIANCE"]);
    expect(fetcher).toHaveBeenCalledWith("/api/nse-stock-quotes", expect.objectContaining({ method: "POST" }));
    vi.unstubAllGlobals();
    expect(quotes).toEqual([
      { symbol: "RELIANCE", price: 1450.25, priceType: "ltp", marketDate: "2026-12-29", timestamp: "2026-12-29T05:00:00.000Z" },
      { symbol: "TCS", price: 3200, priceType: "close", marketDate: "2026-12-28", timestamp: "2026-12-28" },
    ]);
  });

  it("rejects invalid or oversized symbol lists before making a request", async () => {
    await expect(fetchNseStockQuotes([""])).rejects.toThrow(/valid NSE/);
    await expect(fetchNseStockQuotes(Array.from({ length: 51 }, (_, i) => `S${i}`))).rejects.toThrow(/valid NSE/);
  });
});
