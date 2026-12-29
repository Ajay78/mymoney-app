import { rupeesToMinorUnits } from "./money";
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

export function calculateDigitalGoldValuePaise(weight: number, weightUnit: string, purityInput: string, ratesPer10g: Record<DigitalGoldPurity, number>): number {
  if (!Number.isFinite(weight) || weight <= 0) throw new Error("Gold weight is missing or invalid.");
  const unit = weightUnit.trim().toLowerCase();
  const grams = ["kg", "kilogram", "kilograms"].includes(unit) ? weight * 1000
    : ["g", "gm", "gms", "gram", "grams"].includes(unit) ? weight : NaN;
  if (!Number.isFinite(grams) || grams <= 0) throw new Error("Set weight unit to grams or kg.");
  const purity = purityInput.trim().toUpperCase().replace(/\s/g, "");
  const key: DigitalGoldPurity | null = ["24K", "999", "999.9", "9999"].includes(purity) ? "24K"
    : ["22K", "916", "916.7"].includes(purity) ? "22K"
    : ["18K", "750"].includes(purity) ? "18K" : null;
  if (!key) throw new Error("Set purity to 24K/999, 22K/916 or 18K/750.");
  const rate = ratesPer10g[key];
  if (!Number.isFinite(rate) || rate <= 0) throw new Error("Gold benchmark rate is invalid.");
  return rupeesToMinorUnits((grams * rate / 10).toFixed(2));
}
