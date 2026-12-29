export type DigitalGoldPurity = "24K" | "22K" | "18K";
export interface DigitalGoldBenchmark {
  source: "Bhavflow (bhavflow.com)";
  effectiveDate: string;
  updatedAt: string;
  basis: "recorded" | "backfilled";
  ratesPer10g: Record<DigitalGoldPurity, number>;
}
const ENDPOINT = "/api/digital-gold-rates";
const LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/";

export async function fetchDigitalGoldBenchmark(fetcher: typeof fetch = fetch): Promise<DigitalGoldBenchmark> {
  const response = await fetcher(ENDPOINT, { headers: { Accept: "application/json" }, cache: "no-store" });
  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as { error?: unknown };
    throw new Error(typeof body.error === "string" ? body.error : "Indian gold benchmark is temporarily unavailable.");
  }
  const body = await response.json() as Record<string, unknown>;
  const rates = body.ratesPer10g as Record<string, unknown> | undefined;
  const updatedAt = typeof body.updatedAt === "string" ? Date.parse(body.updatedAt) : NaN;
  const effectiveDate = typeof body.effectiveDate === "string" ? body.effectiveDate : "";
  if (body.source !== "Bhavflow (bhavflow.com)" || body.license !== LICENSE_URL ||
      !/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate) || !Number.isFinite(updatedAt) ||
      !rates || !["24K", "22K", "18K"].every(key => Number.isFinite(Number(rates[key])) && Number(rates[key]) > 0)) {
    throw new Error("Gold benchmark returned incomplete or unsupported data.");
  }
  return {
    source: "Bhavflow (bhavflow.com)",
    effectiveDate,
    updatedAt: new Date(updatedAt).toISOString(),
    basis: body.basis === "recorded" ? "recorded" : "backfilled",
    ratesPer10g: { "24K": Number(rates["24K"]), "22K": Number(rates["22K"]), "18K": Number(rates["18K"]) },
  };
}
