const NSE_BHAVCOPY_URL = "https://mcp.nseindia.in/bhavcopy/cm/mcp";
const NSE_LIVE_URL = "https://mcp.nseindia.in/cmmkt/mcp";
const SYMBOL_PATTERN = /^[A-Z0-9&.-]{1,24}$/;
const MONTHS: Record<string, string> = { Jan:"01",Feb:"02",Mar:"03",Apr:"04",May:"05",Jun:"06",Jul:"07",Aug:"08",Sep:"09",Oct:"10",Nov:"11",Dec:"12" };

type Quote = { symbol: string; price: number; priceType: "ltp" | "close"; marketDate: string; timestamp: string };
type McpReply = { payload: unknown; sessionId?: string };

async function mcpRequest(url: string, body: unknown, sessionId?: string): Promise<McpReply> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", ...(sessionId ? { "Mcp-Session-Id": sessionId } : {}) },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("NSE quote service is temporarily unavailable.");
  const text = await response.text();
  const dataLine = text.split(/\r?\n/).find(line => line.startsWith("data:"));
  let payload: unknown;
  try { payload = JSON.parse(dataLine ? dataLine.slice(5).trim() : text); }
  catch { throw new Error("NSE returned an unreadable quote response."); }
  return { payload, sessionId: response.headers.get("Mcp-Session-Id") ?? sessionId };
}

async function callTool(url: string, name: string, args: Record<string, unknown>): Promise<unknown> {
  const initialized = await mcpRequest(url, {
    jsonrpc: "2.0", id: 1, method: "initialize",
    params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "my-money-preview", version: "1.0.0" } },
  });
  const init = initialized.payload as Record<string, unknown>;
  if (init.error) throw new Error("NSE quote service initialization failed.");
  const notification = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", ...(initialized.sessionId ? { "Mcp-Session-Id": initialized.sessionId } : {}) },
    body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
    signal: AbortSignal.timeout(15000),
  });
  if (!notification.ok) throw new Error("NSE quote service initialization failed.");
  const called = await mcpRequest(url, { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name, arguments: args } }, initialized.sessionId);
  return unwrap(called.payload);
}

function unwrap(payload: unknown): unknown {
  if (!payload || typeof payload !== "object") return payload;
  const value = payload as Record<string, unknown>;
  if (value.error) throw new Error("NSE could not provide stock quotes right now.");
  const result = value.result;
  if (result && typeof result === "object") {
    const r = result as Record<string, unknown>;
    if (Array.isArray(r.content)) {
      const block = r.content.find(item => item && typeof item === "object" && typeof (item as Record<string, unknown>).text === "string") as Record<string, unknown> | undefined;
      if (block) {
        try { return JSON.parse(String(block.text)); } catch { /* inspect structured content below */ }
      }
    }
    return r.structuredContent ?? r.content ?? result;
  }
  return payload;
}

function collectRows(value: unknown, rows: Record<string, unknown>[] = []): Record<string, unknown>[] {
  if (Array.isArray(value)) {
    for (const item of value) collectRows(item, rows);
  } else if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record).map(key => key.toLowerCase().replace(/[^a-z]/g, ""));
    if (keys.some(key => ["symbol", "tradingsymbol", "ticker"].includes(key))) rows.push(record);
    for (const child of Object.values(record)) if (child && typeof child === "object") collectRows(child, rows);
  }
  return rows;
}

function pick(record: Record<string, unknown>, names: string[]): unknown {
  const wanted = names.map(name => name.toLowerCase().replace(/[^a-z]/g, ""));
  const key = Object.keys(record).find(item => wanted.includes(item.toLowerCase().replace(/[^a-z]/g, "")));
  return key ? record[key] : undefined;
}

function indiaDate(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

function isRegularNseSession(date = new Date()): boolean {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
  const get = (type: string) => parts.find(part => part.type === type)?.value ?? "";
  const weekday = get("weekday");
  const minuteOfDay = Number(get("hour")) * 60 + Number(get("minute"));
  return ["Mon", "Tue", "Wed", "Thu", "Fri"].includes(weekday) && minuteOfDay >= 555 && minuteOfDay < 930;
}

function parseMarketTimestamp(raw: unknown): { iso: string; date: string } | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const value = raw.trim();
  const indiaMatch = /^(\\d{1,2})-([A-Za-z]{3})-(\\d{4})[ T](\\d{1,2}):(\\d{2})(?::(\\d{2}))?$/.exec(value);
  let parsed: Date;
  if (indiaMatch && MONTHS[indiaMatch[2]]) {
    parsed = new Date(Date.UTC(Number(indiaMatch[3]), Number(MONTHS[indiaMatch[2]]) - 1, Number(indiaMatch[1]), Number(indiaMatch[4]) - 5, Number(indiaMatch[5]) - 30, Number(indiaMatch[6] ?? 0)));
  } else {
    parsed = new Date(value);
    if (Number.isFinite(parsed.getTime()) && !/(Z|[+-]\\d{2}:?\\d{2})$/i.test(value)) {
      const isoLocal = /^(\\d{4})-(\\d{2})-(\\d{2})[ T](\\d{2}):(\\d{2})(?::(\\d{2}))?$/.exec(value);
      if (isoLocal) parsed = new Date(Date.UTC(Number(isoLocal[1]), Number(isoLocal[2]) - 1, Number(isoLocal[3]), Number(isoLocal[4]) - 5, Number(isoLocal[5]) - 30, Number(isoLocal[6] ?? 0)));
    }
  }
  if (!Number.isFinite(parsed.getTime())) return null;
  return { iso: parsed.toISOString(), date: indiaDate(parsed) };
}

function parseLiveQuote(payload: unknown, expectedSymbol: string, now = new Date()): Quote | null {
  const row = collectRows(payload).find(item => String(pick(item, ["symbol", "tradingSymbol", "ticker"]) ?? "").trim().toUpperCase() === expectedSymbol);
  if (!row) return null;
  const price = Number(pick(row, ["ltp", "lastPrice", "lastTradedPrice"]));
  const stamp = parseMarketTimestamp(pick(row, ["latestTimestamp", "timestamp", "updatedAt", "lastCrawled"]));
  if (!Number.isFinite(price) || price <= 0 || !stamp || stamp.date !== indiaDate(now)) return null;
  const ageMs = now.getTime() - Date.parse(stamp.iso);
  if (ageMs < -60_000 || ageMs > 10 * 60_000) return null;
  return { symbol: expectedSymbol, price, priceType: "ltp", marketDate: stamp.date, timestamp: stamp.iso };
}

function parseClosingQuote(payload: unknown, expectedSymbols: string[]): Quote[] {
  const expected = new Set(expectedSymbols);
  const result: Quote[] = [];
  for (const row of collectRows(payload)) {
    const symbol = String(pick(row, ["symbol", "tradingSymbol", "ticker"]) ?? "").trim().toUpperCase();
    const price = Number(pick(row, ["close", "closePrice"]));
    const rawDate = String(pick(row, ["date", "tradeDate", "timestamp", "asOf"]) ?? "");
    const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(rawDate);
    const india = /^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/.exec(rawDate);
    const marketDate = iso ? `${iso[1]}-${iso[2]}-${iso[3]}` : india && MONTHS[india[2]] ? `${india[3]}-${MONTHS[india[2]]}-${india[1].padStart(2, "0")}` : "";
    if (expected.has(symbol) && SYMBOL_PATTERN.test(symbol) && Number.isFinite(price) && price > 0 && /^\d{4}-\d{2}-\d{2}$/.test(marketDate)) {
      result.push({ symbol, price, priceType: "close", marketDate, timestamp: marketDate });
    }
  }
  return result;
}

export const onRequestPost = async ({ request }: { request: Request }): Promise<Response> => {
  try {
    const body = await request.json() as { symbols?: unknown };
    if (!Array.isArray(body.symbols) || body.symbols.length < 1 || body.symbols.length > 50 ||
        body.symbols.some(symbol => typeof symbol !== "string" || !SYMBOL_PATTERN.test(symbol.trim().toUpperCase()))) {
      return Response.json({ error: "Provide between 1 and 50 valid NSE symbols." }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }
    const symbols = [...new Set((body.symbols as string[]).map(symbol => symbol.trim().toUpperCase()))];
    const quotes: Quote[] = [];
    if (isRegularNseSession()) {
      // A current-session LTP is accepted only when NSE's own timestamp is today's and no more than 10 minutes old.
      // If NSE has not published today's feed (e.g. a market holiday), use the explicitly labelled last close.
      // A same-day but stale timestamp is treated as a feed failure; it is never silently presented as current.
      const liveResults: { symbol: string; quote?: Quote; error?: string }[] = [];
      for (let index = 0; index < symbols.length; index += 5) {
        const batch = symbols.slice(index, index + 5);
        liveResults.push(...await Promise.all(batch.map(async symbol => {
          try {
            const payload = await callTool(NSE_LIVE_URL, "cm_get_stock_quote", { symbol });
            const quote = parseLiveQuote(payload, symbol);
            if (quote) return { symbol, quote };
            const rows = collectRows(payload);
            const row = rows.find(item => String(pick(item, ["symbol", "tradingSymbol", "ticker"]) ?? "").trim().toUpperCase() === symbol);
            const stamp = row ? parseMarketTimestamp(pick(row, ["latestTimestamp", "timestamp", "updatedAt", "lastCrawled"])) : null;
            if (stamp && stamp.date === indiaDate()) return { symbol, error: "NSE intraday quote is stale; previous value kept." };
            return { symbol, error: "No current-session quote; using the last published close." };
          } catch (cause) {
            return { symbol, error: cause instanceof Error ? cause.message : "NSE live quote unavailable." };
          }
        })));
      }
      quotes.push(...liveResults.flatMap(item => item.quote ? [item.quote] : []));
      const needsClose = liveResults.filter(item => !item.quote && item.error === "No current-session quote; using the last published close.").map(item => item.symbol);
      if (needsClose.length) {
        const closed = parseClosingQuote(await callTool(NSE_BHAVCOPY_URL, "get_bulk_quote", { symbols: needsClose }), needsClose);
        quotes.push(...closed);
      }
    } else {
      quotes.push(...parseClosingQuote(await callTool(NSE_BHAVCOPY_URL, "get_bulk_quote", { symbols }), symbols));
    }
    if (!quotes.length) throw new Error("NSE did not return a fresh intraday quote or a valid closing price. Previous valuations were kept.");
    return Response.json({ quotes }, { headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
  } catch (cause) {
    return Response.json({ error: cause instanceof Error ? cause.message : "NSE quotes could not be fetched." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
};
