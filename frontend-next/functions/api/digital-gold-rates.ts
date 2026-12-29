const BHAVFLOW_URL = "https://bhavflow.com/open-data/bhavflow-daily-rates.json";
const LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/";

type RateRow = { date?: unknown; gold24_inr_per_10g?: unknown; gold22_inr_per_10g?: unknown; gold18_inr_per_10g?: unknown; basis?: unknown };
type Feed = { source?: unknown; license?: unknown; updatedAt?: unknown; rows?: unknown };

const validDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
const indiaToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

export const onRequestGet = async (): Promise<Response> => {
  try {
    const upstream = await fetch(BHAVFLOW_URL, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(12000) });
    if (!upstream.ok) throw new Error("Gold benchmark provider is temporarily unavailable.");
    const feed = await upstream.json() as Feed;
    if (feed.source !== "Bhavflow (bhavflow.com)" || feed.license !== LICENSE_URL || !Array.isArray(feed.rows) || typeof feed.updatedAt !== "string") {
      throw new Error("Gold benchmark provider returned an unexpected or unlicensed response.");
    }
    const updatedAt = Date.parse(feed.updatedAt);
    if (!Number.isFinite(updatedAt) || Date.now() - updatedAt > 48 * 60 * 60 * 1000 || updatedAt > Date.now() + 5 * 60 * 1000) {
      throw new Error("Gold benchmark data is stale. Previous valuations were kept.");
    }
    const today = indiaToday();
    const rows = (feed.rows as RateRow[]).filter(row => validDate(row.date) && row.date <= today).sort((a,b) => String(b.date).localeCompare(String(a.date)));
    const latest = rows[0];
    if (!latest) throw new Error("No current Indian gold benchmark rate is available.");
    const ratesPer10g = {
      "24K": Number(latest.gold24_inr_per_10g),
      "22K": Number(latest.gold22_inr_per_10g),
      "18K": Number(latest.gold18_inr_per_10g),
    };
    if (Object.values(ratesPer10g).some(value => !Number.isFinite(value) || value <= 0)) {
      throw new Error("Gold benchmark contains an invalid purity rate.");
    }
    return Response.json({
      source: "Bhavflow (bhavflow.com)",
      license: LICENSE_URL,
      updatedAt: feed.updatedAt,
      effectiveDate: latest.date,
      basis: latest.basis === "recorded" ? "recorded" : "backfilled",
      ratesPer10g,
      units: "INR per 10 g, excluding GST and making charges",
    }, { headers: { "Cache-Control": "public, max-age=900, s-maxage=900", "X-Content-Type-Options": "nosniff" } });
  } catch (cause) {
    return Response.json({ error: cause instanceof Error ? cause.message : "Gold benchmark could not be fetched." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
};
