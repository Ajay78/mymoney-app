export interface MutualFundValuation {
  schemeName: string;
  nav: string;
  units: string;
  effectiveDate: string;
  valuePaise: number;
}
type SchemeSearchItem = { schemeCode?: number; schemeName?: string };
type LatestNavResponse = {
  status?: string;
  meta?: { scheme_name?: string };
  data?: Array<{ nav?: string; date?: string }>;
};
const API_BASE = "https://api.mfapi.in";
function normalizeSchemeName(value: string): string {
  return value.toLocaleLowerCase("en-IN").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}
function parseNavDate(value: string): string {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value);
  if (!match) throw new Error("The NAV provider returned an invalid date.");
  const iso = `${match[3]}-${match[2]}-${match[1]}`;
  const parsed = new Date(`${iso}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== iso) throw new Error("The NAV provider returned an invalid date.");
  return iso;
}
export async function fetchMutualFundValuation(
  schemeName: string,
  units: number,
  fetcher: typeof fetch = fetch,
): Promise<MutualFundValuation> {
  if (!schemeName.trim() || !Number.isFinite(units) || units <= 0) throw new Error("Enter a valid fund name and positive units.");
  const searchUrl = `${API_BASE}/mf/search?q=${encodeURIComponent(schemeName.trim())}`;
  const searchResponse = await fetcher(searchUrl, { headers: { Accept: "application/json" } });
  if (!searchResponse.ok) throw new Error("Mutual fund scheme search is temporarily unavailable.");
  const matches = await searchResponse.json() as SchemeSearchItem[];
  if (!Array.isArray(matches)) throw new Error("The NAV provider returned an unexpected scheme search response.");
  const exact = matches.filter(item => typeof item.schemeCode === "number" && normalizeSchemeName(item.schemeName ?? "") === normalizeSchemeName(schemeName));
  if (exact.length !== 1) throw new Error(exact.length ? "More than one exact scheme match was found; use manual valuation until the scheme can be identified." : "No exact scheme-name match was found; check the holding name against the fund statement.");
  const navResponse = await fetcher(`${API_BASE}/mf/${exact[0].schemeCode}/latest`, { headers: { Accept: "application/json" } });
  if (!navResponse.ok) throw new Error("Latest NAV is temporarily unavailable.");
  const payload = await navResponse.json() as LatestNavResponse;
  const latest = payload.data?.[0];
  const nav = Number(latest?.nav);
  if (payload.status !== "SUCCESS" || !latest?.date || !payload.meta?.scheme_name || normalizeSchemeName(payload.meta.scheme_name) !== normalizeSchemeName(schemeName) || !Number.isFinite(nav) || nav <= 0) {
    throw new Error("The NAV provider returned incomplete or invalid valuation data.");
  }
  const valuePaise = Math.round(nav * units * 100);
  if (!Number.isSafeInteger(valuePaise) || valuePaise < 0) throw new Error("Calculated valuation is outside the supported amount range.");
  return { schemeName: payload.meta.scheme_name, nav: nav.toString(), units: units.toString(), effectiveDate: parseNavDate(latest.date), valuePaise };
}
