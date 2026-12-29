export interface NseStockQuote {
  symbol: string;
  close: number;
  date: string;
}

export async function fetchNseStockQuotes(symbols: string[]): Promise<NseStockQuote[]> {
  const unique = [...new Set(symbols.map(symbol => symbol.trim().toUpperCase()).filter(Boolean))];
  if (!unique.length || unique.length > 50 || unique.some(symbol => !/^[A-Z0-9&.-]{1,24}$/.test(symbol))) {
    throw new Error("Select between 1 and 50 valid NSE stock symbols.");
  }
  const response = await fetch("/api/nse-stock-quotes", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ symbols: unique }),
  });
  const payload = await response.json() as { quotes?: unknown; error?: string };
  if (!response.ok) throw new Error(payload.error || "NSE stock prices could not be refreshed.");
  if (!Array.isArray(payload.quotes)) throw new Error("NSE returned an unexpected quote response.");
  return payload.quotes.filter((item): item is NseStockQuote => {
    if (!item || typeof item !== "object") return false;
    const quote = item as Record<string, unknown>;
    return typeof quote.symbol === "string" && typeof quote.close === "number" &&
      Number.isFinite(quote.close) && quote.close > 0 &&
      typeof quote.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(quote.date);
  });
}
