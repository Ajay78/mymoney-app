const NSE_MCP_URL = "https://mcp.nseindia.in/bhavcopy/cm/mcp";
const SYMBOL_PATTERN = /^[A-Z0-9&.-]{1,24}$/;

type Quote = { symbol: string; close: number; date: string };

async function mcpRequest(body: unknown, sessionId?: string): Promise<{ payload: unknown; sessionId?: string }> {
  const response = await fetch(NSE_MCP_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      ...(sessionId ? { "Mcp-Session-Id": sessionId } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("NSE quote service is temporarily unavailable.");
  const text = await response.text();
  const dataLine = text.split(/\r?\n/).find(line => line.startsWith("data:"));
  let payload: unknown;
  try {
    payload = JSON.parse(dataLine ? dataLine.slice(5).trim() : text);
  } catch {
    throw new Error("NSE returned an unreadable quote response.");
  }
  return { payload, sessionId: response.headers.get("Mcp-Session-Id") ?? sessionId };
}

function unwrap(payload: unknown): unknown {
  if (!payload || typeof payload !== "object") return payload;
  const value = payload as Record<string, unknown>;
  if (value.error) throw new Error("NSE could not provide stock quotes right now.");
  const result = value.result;
  if (result && typeof result === "object") {
    const r = result as Record<string, unknown>;
    if (Array.isArray(r.content)) {
      const text = r.content.find(item => item && typeof item === "object" && typeof (item as Record<string, unknown>).text === "string") as Record<string, unknown> | undefined;
      if (text) {
        try { return JSON.parse(String(text.text)); } catch { /* inspect structured content below */ }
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
    for (const child of Object.values(record)) {
      if (child && typeof child === "object") collectRows(child, rows);
    }
  }
  return rows;
}

function pick(record: Record<string, unknown>, names: string[]): unknown {
  const wanted = names.map(name => name.toLowerCase().replace(/[^a-z]/g, ""));
  const key = Object.keys(record).find(item => wanted.includes(item.toLowerCase().replace(/[^a-z]/g, "")));
  return key ? record[key] : undefined;
}

function parseQuotes(payload: unknown): Quote[] {
  const rows = collectRows(unwrap(payload));
  const quotes: Quote[] = [];
  for (const row of rows) {
    const symbol = String(pick(row, ["symbol", "tradingSymbol", "ticker"]) ?? "").trim().toUpperCase();
    const close = Number(pick(row, ["close", "closePrice", "lastPrice", "ltp"]));
    const rawDate = String(pick(row, ["date", "tradeDate", "timestamp", "asOf"]) ?? "");
    const dateMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(rawDate);
    const indiaDate = /^(\d{2})-([A-Za-z]{3})-(\d{4})$/.exec(rawDate);
    const months: Record<string, string> = { Jan:"01",Feb:"02",Mar:"03",Apr:"04",May:"05",Jun:"06",Jul:"07",Aug:"08",Sep:"09",Oct:"10",Nov:"11",Dec:"12" };
    const date = dateMatch ? `${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}` : indiaDate && months[indiaDate[2]] ? `${indiaDate[3]}-${months[indiaDate[2]]}-${indiaDate[1]}` : "";
    if (SYMBOL_PATTERN.test(symbol) && Number.isFinite(close) && close > 0 && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      quotes.push({ symbol, close, date });
    }
  }
  return quotes;
}

export const onRequestPost = async ({ request }: { request: Request }): Promise<Response> => {
  try {
    const body = await request.json() as { symbols?: unknown };
    if (!Array.isArray(body.symbols) || body.symbols.length < 1 || body.symbols.length > 50 ||
        body.symbols.some(symbol => typeof symbol !== "string" || !SYMBOL_PATTERN.test(symbol.trim().toUpperCase()))) {
      return Response.json({ error: "Provide between 1 and 50 valid NSE symbols." }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }
    const symbols = [...new Set((body.symbols as string[]).map(symbol => symbol.trim().toUpperCase()))];
    const initialized = await mcpRequest({
      jsonrpc: "2.0", id: 1, method: "initialize",
      params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "my-money-preview", version: "1.0.0" } },
    });
    const init = initialized.payload as Record<string, unknown>;
    if (init.error) throw new Error("NSE quote service initialization failed.");
    const notification = await fetch(NSE_MCP_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", ...(initialized.sessionId ? { "Mcp-Session-Id": initialized.sessionId } : {}) },
      body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
      signal: AbortSignal.timeout(15000),
    });
    if (!notification.ok) throw new Error("NSE quote service initialization failed.");
    const called = await mcpRequest({
      jsonrpc: "2.0", id: 2, method: "tools/call",
      params: { name: "get_bulk_quote", arguments: { symbols } },
    }, initialized.sessionId);
    const quotes = parseQuotes(called.payload);
    if (!quotes.length) throw new Error("NSE did not return usable closing prices for these symbols.");
    return Response.json({ quotes }, { headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
  } catch (cause) {
    return Response.json(
      { error: cause instanceof Error ? cause.message : "NSE quotes could not be fetched." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
};
