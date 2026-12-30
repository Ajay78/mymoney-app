import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  calculateHoldingPosition, calculateReturnPercentage, createBasisAdjustment, upsertManualValuation,
  type HoldingType, type InvestmentHolding, type InvestmentHoldingDetails,
} from "../domain/investments";
import { assertMinorUnits, minorUnitsToRupees, rupeesToMinorUnits } from "../domain/money";
import { fetchMutualFundValuation, fetchMutualFundValuationBySchemeCode, prefetchMutualFundNavFeed, searchMutualFundSchemes } from "../domain/mutual-fund-nav";
import { fetchNseStockQuotes } from "../domain/nse-stock-quotes";
import { calculateDigitalGoldValuePaise, fetchDigitalGoldBenchmark } from "../domain/digital-gold-rates";
import { getWorkspaceSnapshot, linkInvestmentContribution, recordInvestmentContribution, setSharedInvestmentRecords, subscribeWorkspace } from "./store";
import "./investments-workspace.css";

const types: HoldingType[] = ["Mutual Fund", "Stocks", "EPF/PPF", "Gold", "Other"];
const holdingNameLabels: Record<HoldingType, string> = {
  "Mutual Fund": "Exact fund / scheme name",
  Stocks: "Company / security name",
  "EPF/PPF": "Account name",
  Gold: "Gold holding name",
  Other: "Asset name",
};
const holdingNamePlaceholders: Record<HoldingType, string> = {
  "Mutual Fund": "Paste full scheme name from Groww (include Direct/Regular and Growth/IDCW)",
  Stocks: "e.g. Reliance Industries",
  "EPF/PPF": "e.g. Employee Provident Fund",
  Gold: "e.g. 22K jewellery / Digital Gold",
  Other: "e.g. Residential plot / RBI Bond",
};
const categoryFields: Record<HoldingType, { key: string; label: string; placeholder: string; numeric?: boolean }[]> = {
  "Mutual Fund": [
    { key: "scheme", label: "Scheme / fund name", placeholder: "e.g. Nifty 50 Index Fund" },
    { key: "amc", label: "AMC", placeholder: "e.g. SBI Mutual Fund" },
    { key: "folio", label: "Folio reference", placeholder: "Optional; avoid full account details" },
    { key: "plan", label: "Plan & option", placeholder: "e.g. Direct · Growth" },
    { key: "units", label: "Units held", placeholder: "e.g. 125.450", numeric: true },
    { key: "nav", label: "Latest NAV (₹)", placeholder: "Optional", numeric: true },
  ],
  Stocks: [
    { key: "company", label: "Company", placeholder: "Company / security name" },
    { key: "ticker", label: "Ticker / symbol", placeholder: "e.g. RELIANCE" },
    { key: "exchange", label: "Exchange", placeholder: "NSE / BSE" },
    { key: "quantity", label: "Quantity held", placeholder: "Number of shares", numeric: true },
    { key: "averagePrice", label: "Average buy price (₹)", placeholder: "Optional", numeric: true },
    { key: "broker", label: "Broker / demat label", placeholder: "Optional" },
  ],
  "EPF/PPF": [
    { key: "accountKind", label: "Account type", placeholder: "EPF / VPF / PPF" },
    { key: "memberRef", label: "Member / account reference", placeholder: "Use a masked reference only" },
    { key: "employer", label: "Employer / institution", placeholder: "Optional" },
    { key: "employeeShare", label: "Employee contribution (₹)", placeholder: "Optional", numeric: true },
    { key: "employerShare", label: "Employer contribution (₹)", placeholder: "Optional", numeric: true },
  ],
  Gold: [
    { key: "goldForm", label: "Gold type", placeholder: "Physical / Digital / ETF / SGB" },
    { key: "purity", label: "Purity", placeholder: "e.g. 22K / 24K / 999" },
    { key: "weight", label: "Weight", placeholder: "e.g. 10.000", numeric: true },
    { key: "weightUnit", label: "Weight unit", placeholder: "grams / kg" },
    { key: "storage", label: "Storage / provider", placeholder: "Optional" },
  ],
  Other: [
    { key: "assetCategory", label: "Asset category", placeholder: "Property / bonds / other" },
    { key: "provider", label: "Provider / institution", placeholder: "Optional" },
    { key: "reference", label: "Reference", placeholder: "Optional masked reference" },
    { key: "description", label: "Description", placeholder: "Add useful details" },
  ],
};
const isDigitalGold = (holding: InvestmentHolding) => /digital/i.test(holding.details?.goldForm ?? "") || /safe\s*gold|cred/i.test(holding.details?.storage ?? "");
const hasProviderSpecificGoldRate = (holding: InvestmentHolding) => /safe\s*gold|cred/i.test(`${holding.details?.storage ?? ""} ${holding.details?.provider ?? ""}`);
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const money = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(minorUnitsToRupees(paise as never)));
const moneyCompact = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", notation: "compact", compactDisplay: "short", maximumFractionDigits: 2 }).format(Number(minorUnitsToRupees(paise as never)));
const amountInput = (paise: number) => minorUnitsToRupees(paise as never);
const returnLabel = (investedPaise: number, currentValuePaise: number) => {
  const value = calculateReturnPercentage(assertMinorUnits(investedPaise), assertMinorUnits(currentValuePaise));
  return value === null ? "—" : `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
};
const validDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

export default function InvestmentsWorkspace() {
  const data = useSyncExternalStore(subscribeWorkspace, getWorkspaceSnapshot, getWorkspaceSnapshot);
  const [showHoldingForm, setShowHoldingForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<HoldingType>("Mutual Fund");
  const [invested, setInvested] = useState("");
  const [openingValue, setOpeningValue] = useState("");
  const [openingDate, setOpeningDate] = useState("");
  const [holdingDetails, setHoldingDetails] = useState<InvestmentHoldingDetails>({});
  const [detailPanel, setDetailPanel] = useState<"valuation" | "basis" | "link" | "history" | "contribute">("valuation");
  const [valuationDate, setValuationDate] = useState(today());
  const [valuationValue, setValuationValue] = useState("");
  const [valuationNote, setValuationNote] = useState("");
  const [basisTarget, setBasisTarget] = useState("");
  const [basisReason, setBasisReason] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [contributionAmount, setContributionAmount] = useState("");
  const [contributionDate, setContributionDate] = useState(today());
  const [contributionAccountId, setContributionAccountId] = useState("");
  const [savingContribution, setSavingContribution] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [schemeSuggestions, setSchemeSuggestions] = useState<{ schemeCode: number; schemeName: string }[]>([]);
  const [schemeSearchLoading, setSchemeSearchLoading] = useState(false);
  const [schemeSearchError, setSchemeSearchError] = useState("");
  const [selectedSchemeCode, setSelectedSchemeCode] = useState<number | null>(null);
  const [savingHolding, setSavingHolding] = useState(false);
  const [refreshingStocks, setRefreshingStocks] = useState(false);
  const [refreshingGold, setRefreshingGold] = useState(false);

  useEffect(() => {
    if (selectedSchemeCode !== null) return;
    const query = name.trim();
    if (!showHoldingForm || type !== "Mutual Fund" || query.length < 3) {
      setSchemeSuggestions([]);
      setSchemeSearchLoading(false);
      setSchemeSearchError("");
      return;
    }
    let active = true;
    let timeoutId: number | undefined;
    const debounceId = window.setTimeout(() => {
      const timeout = new Promise<never>((_, reject) => {
        timeoutId = window.setTimeout(() => reject(new Error("Scheme search timed out. Check your connection and try again.")), 12000);
      });
      Promise.race([searchMutualFundSchemes(query), timeout])
        .then(matches => {
          if (!active) return;
          setSchemeSuggestions(matches);
          setSchemeSearchError("");
        })
        .catch(cause => {
          if (!active) return;
          setSchemeSuggestions([]);
          setSchemeSearchError(cause instanceof Error ? cause.message : "Scheme search is temporarily unavailable.");
        })
        .finally(() => {
          if (timeoutId !== undefined) window.clearTimeout(timeoutId);
          if (active) setSchemeSearchLoading(false);
        });
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(debounceId);
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, [name, type, showHoldingForm, selectedSchemeCode]);

  const holdings = data.investmentHoldings.filter(item => !item.archived);
  const archivedHoldings = data.investmentHoldings.filter(item => item.archived);
  const positions = useMemo(() => holdings.map(holding => ({
    holding,
    position: calculateHoldingPosition(holding, data.investmentValuations, data.investmentContributions, data.investmentBasisAdjustments),
  })), [holdings, data.investmentValuations, data.investmentContributions, data.investmentBasisAdjustments]);
  const totals = positions.reduce((sum, item) => ({ invested: sum.invested + item.position.investedPaise, value: sum.value + item.position.currentValuePaise }), { invested: 0, value: 0 });
  const selected = holdings.find(item => item.id === selectedId) ?? null;
  const selectedPosition = positions.find(item => item.holding.id === selectedId)?.position ?? null;
  const linkedTransactions = new Set(data.investmentContributions.map(item => item.transactionId));
  const eligibleTransactions = data.transactions.filter(item => item.kind === "Investment" && !item.systemManaged && !item.linkedRecordType && !item.recurringTemplateId && !item.recurringOccurrenceId && !item.lendingLoanId && !item.plannedPaymentId && item.amount > 0 && item.date <= today() && !linkedTransactions.has(item.id));
  const contributionAccounts = data.accounts.filter(item => ["Savings", "Current", "Investment"].includes(item.type));

  async function refreshNseStockValues() {
    if (refreshingStocks) return;
    const eligible = holdings.filter(item => item.type === "Stocks" && (item.details?.exchange ?? "NSE").trim().toUpperCase() === "NSE" && /^[A-Z0-9&.-]{1,24}$/.test((item.details?.ticker ?? "").trim().toUpperCase()));
    if (!eligible.length) { setNotice("Add an NSE ticker and share quantity to refresh stock values."); return; }
    setRefreshingStocks(true); clearMessages();    const outcomes: { holding: InvestmentHolding; price?: number; quoteDate?: string; priceType?: "ltp" | "close"; timestamp?: string; error?: string }[] = [];
    try {
      const symbols = [...new Set(eligible.map(item => (item.details?.ticker ?? "").trim().toUpperCase()))];
      const quoteBatches = await Promise.all(Array.from({ length: Math.ceil(symbols.length / 50) }, (_, index) => fetchNseStockQuotes(symbols.slice(index * 50, (index + 1) * 50))));
      const bySymbol = new Map(quoteBatches.flat().map(quote => [quote.symbol, quote]));
      for (const holding of eligible) {
        const symbol = (holding.details?.ticker ?? "").trim().toUpperCase();
        const quote = bySymbol.get(symbol);
        const quantity = Number(holding.details?.quantity);
        if (!Number.isFinite(quantity) || quantity <= 0) { outcomes.push({ holding, error: "Quantity is missing or invalid." }); continue; }
        if (!quote) { outcomes.push({ holding, error: "NSE did not return a fresh quote or closing price." }); continue; }
        outcomes.push({ holding, price: quote.price, quoteDate: quote.marketDate, priceType: quote.priceType, timestamp: quote.timestamp });
      }
      const createdAt = new Date().toISOString();
      let next = data.investmentValuations;
      let refreshed = 0;
      for (const item of outcomes) {
        if (item.price === undefined || !item.quoteDate || !item.priceType || !item.timestamp) continue;
        try {
          const quantity = Number(item.holding.details?.quantity);
          const valuePaise = rupeesToMinorUnits((item.price * quantity).toFixed(2));
          next = upsertManualValuation(next, {
            id: makeId("valuation"), holdingId: item.holding.id, effectiveDate: today(),
            createdAt, valuePaise, source: item.priceType === "ltp" ? "nse-ltp" : "nse-close",
            note: `NSE ${item.priceType === "ltp" ? "delayed LTP" : "closing price"} ₹${item.price.toFixed(2)} × ${quantity} shares · ${item.holding.details?.ticker?.toUpperCase()} · market date ${item.quoteDate} ${item.priceType === "ltp" ? ` · quote time ${new Date(item.timestamp).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST` : ""}`,
          });
          refreshed++;
        } catch (cause) {
          item.error = cause instanceof Error ? cause.message : "Could not calculate stock value.";
        }
      }
      if (refreshed) setSharedInvestmentRecords({ investmentValuations: next }, `Refreshed ${refreshed} NSE stock ${refreshed === 1 ? "holding" : "holdings"}.`);
      const failed = outcomes.filter(item => item.error).length;
      setNotice(failed ? `Updated ${refreshed} stock ${refreshed === 1 ? "holding" : "holdings"}; ${failed} skipped. Previous values were kept for skipped holdings.` : `Updated ${refreshed} NSE stock ${refreshed === 1 ? "holding" : "holdings"} using NSE delayed LTP / latest closing prices.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "NSE stock prices could not be refreshed. Previous values were kept.");
    } finally { setRefreshingStocks(false); }
  }

  async function refreshDigitalGoldValues() {
    if (refreshingGold) return;
    const digitalGold = holdings.filter(item => item.type === "Gold" && isDigitalGold(item));
    const providerPriced = digitalGold.filter(hasProviderSpecificGoldRate);
    const eligible = digitalGold.filter(item => !hasProviderSpecificGoldRate(item));
    if (!eligible.length) { setNotice(providerPriced.length ? "CRED / SafeGold holdings were left unchanged. Use the sell-back value shown in the provider app and enter it under Update valuation; the indicative benchmark is not a provider redemption quote." : "Add a Gold holding and set Gold type to Digital to refresh it."); return; }
    setRefreshingGold(true); clearMessages();
    try {
      const benchmark = await fetchDigitalGoldBenchmark();
      const createdAt = new Date().toISOString();
      let next = data.investmentValuations;
      const failures: string[] = [];
      let refreshed = 0;
      for (const holding of eligible) {
        try {
          const weight = Number(holding.details?.weight);
          const weightUnit = holding.details?.weightUnit ?? "";
          const purity = (holding.details?.purity ?? "").trim().toUpperCase().replace(/\s/g, "");
          const normalizedPurity = ["24K", "999", "999.9", "9999"].includes(purity) ? "24K"
            : ["22K", "916", "916.7"].includes(purity) ? "22K"
            : ["18K", "750"].includes(purity) ? "18K" : "unsupported";
          const grams = ["kg", "kilogram", "kilograms"].includes(weightUnit.trim().toLowerCase()) ? weight * 1000 : weight;
          const valuePaise = calculateDigitalGoldValuePaise(weight, weightUnit, purity, benchmark.ratesPer10g);
          const ratePer10g = benchmark.ratesPer10g[normalizedPurity as "24K" | "22K" | "18K"];
          next = upsertManualValuation(next, {
            id: makeId("valuation"), holdingId: holding.id, effectiveDate: today(), createdAt,
            valuePaise: assertMinorUnits(valuePaise), source: "gold-benchmark",
            note: `Estimated digital gold · ${normalizedPurity} · ${grams.toFixed(4)} g × ₹${(ratePer10g / 10).toFixed(2)}/g · Bhavflow indicative benchmark dated ${benchmark.effectiveDate} (INR rate excludes GST and making charges)`,
          });
          refreshed++;
        } catch (cause) {
          failures.push(`${holding.name}: ${cause instanceof Error ? cause.message : "Could not calculate estimated value."}`);
        }
      }
      if (refreshed) setSharedInvestmentRecords({ investmentValuations: next }, `Refreshed ${refreshed} estimated digital gold ${refreshed === 1 ? "valuation" : "valuations"}.`);
      setNotice(refreshed ? `Updated ${refreshed} non-provider digital gold ${refreshed === 1 ? "holding" : "holdings"} using the indicative Indian gold benchmark.${providerPriced.length ? " CRED / SafeGold holdings were left unchanged; enter their displayed sell-back values manually." : ""}` : "No digital gold valuations were refreshed; previous values were kept.");
      if (failures.length) setError(failures.join(" "));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Digital gold benchmark could not be fetched. Previous values were kept.");
    } finally { setRefreshingGold(false); }
  }

  async function refreshMutualFundNavs() {
    if (refreshing) return;
    const eligible = holdings.filter(item => item.type === "Mutual Fund");
    if (!eligible.length) { setNotice("Add a mutual fund holding to refresh NAV."); return; }
    setRefreshing(true); clearMessages();
    const createdAt = new Date().toISOString();
    const outcomes = await Promise.all(eligible.map(async holding => {
      try {
        const units = Number(holding.details?.units);
        if (!Number.isFinite(units) || units <= 0) throw new Error("Units held are missing or invalid.");
        const code = Number(holding.details?.schemeCode);
        const quote = Number.isSafeInteger(code) && code > 0 ? await fetchMutualFundValuationBySchemeCode(holding.name, units, code) : await fetchMutualFundValuation(holding.name, units);
        return { holding, quote };
      } catch (cause) {
        return { holding, error: cause instanceof Error ? cause.message : "NAV could not be refreshed." };
      }
    }));
    const successful = outcomes.filter((item): item is { holding: InvestmentHolding; quote: Awaited<ReturnType<typeof fetchMutualFundValuation>> } => "quote" in item);
    if (successful.length) {
      const next = successful.reduce((all, item) => upsertManualValuation(all, {
        id: makeId("valuation"), holdingId: item.holding.id, effectiveDate: item.quote.effectiveDate,
        createdAt, valuePaise: assertMinorUnits(item.quote.valuePaise),
        note: `NAV ₹${item.quote.nav} × ${item.quote.units} units · ${item.quote.schemeName}`,
        source: "amfi",
      }), data.investmentValuations);
      try { setSharedInvestmentRecords({ investmentValuations: next }, "Refresh mutual fund valuations from official AMFI NAVs"); }
      catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save refreshed valuations."); setRefreshing(false); return; }
    }
    const failed = outcomes.filter(item => "error" in item);
    setNotice(successful.length
      ? `Refreshed ${successful.length} mutual fund ${successful.length === 1 ? "valuation" : "valuations"} from AMFI.${failed.length ? ` ${failed.length} could not be refreshed; previous values were kept.` : ""}`
      : "No mutual fund valuations were refreshed. Existing values were kept.");
    if (failed.length) setError(failed.map(item => `${item.holding.name}: ${item.error}`).join(" "));
    setRefreshing(false);
  }
  function clearMessages() { setError(""); setNotice(""); }
  function resetHoldingForm() {
    setShowHoldingForm(false); setEditingId(null); setName(""); setType("Mutual Fund");
    setInvested(""); setOpeningValue(""); setOpeningDate(""); setHoldingDetails({}); setSelectedSchemeCode(null); setSchemeSuggestions([]); setSchemeSearchLoading(false); clearMessages();
  }
  function startCreate() { resetHoldingForm(); setShowHoldingForm(true); }
  function startEdit(holding: InvestmentHolding) {
    setEditingId(holding.id); setName(holding.name); setType(holding.type);
    setInvested(amountInput(holding.openingInvestedPaise)); setOpeningValue(amountInput(holding.openingValuePaise));
    setOpeningDate(holding.openingValuationDate ?? ""); setHoldingDetails({ ...(holding.details ?? {}) }); setSelectedSchemeCode(Number(holding.details?.schemeCode) || null); setShowHoldingForm(true); clearMessages();
  }
  function restoreHolding(holding: InvestmentHolding) {
    try {
      setSharedInvestmentRecords({
        investmentHoldings: data.investmentHoldings.map(item => item.id === holding.id ? { ...item, archived: false } : item),
      }, `Restore investment holding: ${holding.name}`);
      setNotice(`${holding.name} restored to active Investments and Wealth totals.`);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not restore this holding.");
    }
  }

  function archiveHolding(holding: InvestmentHolding) {
    const position = calculateHoldingPosition(holding, data.investmentValuations, data.investmentContributions, data.investmentBasisAdjustments);
    const contributionCount = data.investmentContributions.filter(item => item.holdingId === holding.id).length;
    const confirmed = window.confirm(
      `Archive ${holding.name}? This removes its ₹${money(position.currentValuePaise)} current value and ₹${money(position.investedPaise)} invested basis from active portfolio / Wealth totals. ${contributionCount} linked contribution record(s), valuations and audit history will be retained. No Activity transaction or account balance will be changed. You can restore this holding later.`
    );
    if (!confirmed) return;
    try {
      setSharedInvestmentRecords({
        investmentHoldings: data.investmentHoldings.map(item => item.id === holding.id ? { ...item, archived: true } : item),
      }, `Archive investment holding: ${holding.name}`);
      setSelectedId(null);
      setNotice(`${holding.name} archived. Its history and linked transactions were retained.`);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not archive this holding.");
    }
  }

  async function saveHolding(event: React.FormEvent) {
    event.preventDefault();
    if (savingHolding) return;
    setSavingHolding(true);
    try {
      if (!name.trim()) throw new Error("Enter a holding name.");
      const openingInvestedPaise = rupeesToMinorUnits(invested);
      let openingValuePaise = openingValue.trim() ? rupeesToMinorUnits(openingValue) : assertMinorUnits(0);
      let effectiveOpeningDate = openingDate;
      let navRefreshedOnCreate = false;
      let savedDetails = holdingDetails;
      if (openingInvestedPaise < 0 || openingValuePaise < 0) throw new Error("Amounts cannot be negative.");
      if (openingDate && !validDate(openingDate)) throw new Error("Choose a valid opening valuation date.");
      const existing = data.investmentHoldings.find(item => item.id === editingId);
      if (!editingId && type === "Mutual Fund" && Number(holdingDetails.units) > 0) {
        try {
          const quote = selectedSchemeCode ? await fetchMutualFundValuationBySchemeCode(name.trim(), Number(holdingDetails.units), selectedSchemeCode) : await fetchMutualFundValuation(name.trim(), Number(holdingDetails.units));
          openingValuePaise = assertMinorUnits(quote.valuePaise);
          effectiveOpeningDate = quote.effectiveDate;
          navRefreshedOnCreate = true;
          savedDetails = { ...holdingDetails, nav: quote.nav, schemeCode: String(quote.schemeCode) };
        } catch {
          if (!openingValue.trim()) throw new Error("Latest NAV could not be fetched. Enter the current value manually or try again.");
        }
      }
      if (!openingValue.trim() && !navRefreshedOnCreate) throw new Error("Enter an opening current value, or add valid mutual fund units so the latest NAV can calculate it.");
      const record: InvestmentHolding = {
        ...(existing ?? {}), id: editingId ?? makeId("holding"), name: name.trim(), type,
        details: Object.fromEntries(Object.entries(savedDetails).filter(([, value]) => value.trim())) ,
        openingInvestedPaise, openingValuePaise, openingValuationDate: effectiveOpeningDate || null,
        ...(effectiveOpeningDate ? { openingValuationCreatedAt: existing?.openingValuationCreatedAt ?? new Date().toISOString() } : { openingValuationCreatedAt: null }),
      };
      setSharedInvestmentRecords({ investmentHoldings: editingId ? data.investmentHoldings.map(item => item.id === editingId ? record : item) : [...data.investmentHoldings, record] }, editingId ? "Investment holding details updated." : "Investment holding created.");
      setSelectedId(record.id); resetHoldingForm(); setNotice(editingId ? "Holding updated." : navRefreshedOnCreate ? "Holding added using the latest published NAV and units." : "Holding added with your manual opening value.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save holding."); }    finally { setSavingHolding(false); }
  }
  function saveValuation(event: React.FormEvent) {
    event.preventDefault();
    if (!selected) return;
    try {
      const valuePaise = rupeesToMinorUnits(valuationValue);
      const next = upsertManualValuation(data.investmentValuations, {
        id: makeId("valuation"), holdingId: selected.id, effectiveDate: valuationDate,
        createdAt: new Date().toISOString(), valuePaise, ...(valuationNote.trim() ? { note: valuationNote.trim() } : {}),
      });
      setSharedInvestmentRecords({ investmentValuations: next }, `Manual valuation recorded for ${selected.name}.`);
      setValuationValue(""); setValuationNote(""); setNotice("Valuation saved. A same-day entry replaces the earlier valuation and is recorded in audit history."); setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save valuation."); }
  }
  function saveBasisCorrection(event: React.FormEvent) {
    event.preventDefault();
    if (!selected || !selectedPosition) return;
    try {
      const target = rupeesToMinorUnits(basisTarget);
      const adjustment = createBasisAdjustment(selected.id, selectedPosition.investedPaise, target, basisReason, makeId("basis"), today(), new Date().toISOString());
      setSharedInvestmentRecords({ investmentBasisAdjustments: [...data.investmentBasisAdjustments, adjustment] }, `Non-cash invested-basis correction for ${selected.name}.`);
      setBasisTarget(""); setBasisReason(""); setNotice("Invested basis corrected. No Activity transaction or account balance was changed."); setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not correct invested basis."); }
  }
  function saveContribution(event: React.FormEvent) {
    event.preventDefault();
    if (!selected || savingContribution) return;
    setSavingContribution(true);
    try {
      const amount = Number(contributionAmount);
      recordInvestmentContribution(selected.id, {
        amount, date: contributionDate, accountId: contributionAccountId,
      }, makeId("contribution"));
      setContributionAmount("");
      setContributionDate(today());
      setContributionAccountId("");
      setNotice(`Contribution recorded for ${selected.name}. One Investment transaction and one holding link were saved together.`);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not record this contribution.");
    } finally {
      setSavingContribution(false);
    }
  }

  function linkTransaction(event: React.FormEvent) {
    event.preventDefault();
    if (!selected || !transactionId) return;
    try {
      linkInvestmentContribution(selected.id, transactionId, makeId("contribution"));
      setTransactionId(""); setNotice("Existing Investment transaction linked. No duplicate transaction or account posting was created."); setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not link transaction."); }
  }

  return <section className="section-workspace investments-workspace">
    <div className="section-heading investments-heading">
      <p className="eyebrow">INVESTMENTS · MANUAL + NAV REFRESH</p>
      <h1>Investments</h1>
      <p className="welcome-copy">Track holdings and invested amounts. Refresh mutual fund NAVs, NSE stock quotes and indicative digital-gold values on demand; provider redemption quotes are not available.</p>
    </div>
    <div className="investment-summary-grid">
      <article className="investment-summary-card"><span>Current value</span><strong title={money(totals.value)}>{moneyCompact(totals.value)}</strong><small>{holdings.length} active {holdings.length === 1 ? "holding" : "holdings"}</small></article>
      <article className="investment-summary-card"><span>Invested amount</span><strong title={money(totals.invested)}>{moneyCompact(totals.invested)}</strong><small>Includes explicitly linked contributions and basis corrections</small></article>
      <article className="investment-summary-card"><span>Overall gain / loss</span><strong className={totals.value >= totals.invested ? "positive" : "negative"} title={money(totals.value - totals.invested)}>{moneyCompact(totals.value - totals.invested)}</strong><small>{returnLabel(totals.invested, totals.value)} return on invested amount · latest recorded valuations</small></article>
    </div>
    <div className="investment-toolbar"><div><h2>Your holdings</h2><p>Each holding keeps its own valuation and activity history.</p></div><div className="investment-toolbar-actions"><button type="button" className="investment-secondary" onClick={refreshMutualFundNavs} disabled={refreshing || !holdings.some(item => item.type === "Mutual Fund")}>{refreshing ? "Refreshing…" : "↻ Refresh NAVs"}</button><button type="button" className="investment-secondary" onClick={refreshNseStockValues} disabled={refreshingStocks || !holdings.some(item => item.type === "Stocks" && (item.details?.exchange ?? "NSE").trim().toUpperCase() === "NSE")}>{refreshingStocks ? "Refreshing…" : "↻ Refresh NSE stocks"}</button><button type="button" className="investment-secondary" onClick={refreshDigitalGoldValues} disabled={refreshingGold || !holdings.some(item => item.type === "Gold" && isDigitalGold(item))}>{refreshingGold ? "Refreshing…" : "↻ Refresh digital gold"}</button><button type="button" className="investment-primary" onClick={startCreate}>＋ Add holding</button></div></div>
    {showHoldingForm && <form className="investment-form-panel" onSubmit={saveHolding}>
      <div className="investment-panel-heading"><div><h3>{editingId ? "Edit holding" : "Add an investment holding"}</h3><p>For mutual funds, select the exact scheme, enter invested amount and units. The latest published NAV calculates the opening value automatically; manual value is a fallback.</p></div><button type="button" className="investment-text-button" onClick={resetHoldingForm}>Cancel</button></div>
      <div className="investment-form-grid">
        <div className="investment-scheme-field"><label>{holdingNameLabels[type]}<input value={name} onChange={e => { const value=e.target.value; const match=schemeSuggestions.find(item => item.schemeName.trim().toLocaleLowerCase("en-IN")===value.trim().toLocaleLowerCase("en-IN")); setSelectedSchemeCode(match?.schemeCode ?? null); setName(value); if(match){setSchemeSuggestions([match]);setSchemeSearchLoading(false);setSchemeSearchError("");prefetchMutualFundNavFeed();}else{setSchemeSuggestions([]);setSchemeSearchError("");setSchemeSearchLoading(type === "Mutual Fund" && value.trim().length >= 3);} }} placeholder={holdingNamePlaceholders[type]} list={type === "Mutual Fund" ? "mutual-fund-scheme-options" : undefined} autoComplete="off" required /></label>{type === "Mutual Fund" && <><datalist id="mutual-fund-scheme-options">{schemeSuggestions.map(item => <option key={item.schemeCode} value={item.schemeName} />)}</datalist><small className="investment-scheme-status">{schemeSearchLoading ? "Searching official AMFI scheme list…" : schemeSearchError || (schemeSuggestions.length ? `${schemeSuggestions.length} matching schemes available` : name.trim().length >= 3 ? "No matching schemes found; enter the exact full name to continue." : "Type at least 3 letters to search.")}</small></>}</div>
        <label>Investment type<select value={type} onChange={e => { const next = e.target.value as HoldingType; if (next !== type) { setHoldingDetails({}); setSelectedSchemeCode(null); setSchemeSuggestions([]); setSchemeSearchLoading(false); setSchemeSearchError(""); } setType(next); }}>{types.map(item => <option key={item}>{item}</option>)}</select></label>
        <label>Invested amount (₹)<input inputMode="decimal" type="number" min="0" step="0.01" value={invested} onChange={e => setInvested(e.target.value)} placeholder="0.00" required /></label>
        <label>Opening current value (₹)<input inputMode="decimal" type="number" min="0" step="0.01" value={openingValue} onChange={e => setOpeningValue(e.target.value)} placeholder={type === "Mutual Fund" ? "Auto-calculated from NAV when units are entered" : "0.00"} required={type !== "Mutual Fund" || !(Number(holdingDetails.units) > 0)} /></label>
        <label>Opening valuation date <span className="investment-optional">(optional if unknown)</span><input type="date" value={openingDate} onChange={e => setOpeningDate(e.target.value)} /></label>
        <details className="investment-category-fields">
          <summary>More {type} details <span>Optional</span></summary>
          <div className="investment-form-grid">
            {categoryFields[type].filter(field => field.key !== "scheme" && field.key !== "company").map(field => <label key={field.key}>{field.label}<input type="text" inputMode={field.numeric ? "decimal" : undefined} value={holdingDetails[field.key] ?? ""} onChange={e => setHoldingDetails(current => ({ ...current, [field.key]: e.target.value }))} placeholder={field.placeholder} /></label>)}
          </div>
        </details>
      </div>
      <p className="investment-form-note">Optional details only. Use masked references; never enter passwords, PINs or full account credentials. An unknown opening date stays undated.</p>
      <button type="submit" className="investment-primary" disabled={savingHolding || schemeSearchLoading}>{savingHolding ? "Fetching latest NAV…" : editingId ? "Save changes" : "Create holding"}</button>
    </form>}
    {holdings.length === 0 && !showHoldingForm && <div className="investment-empty"><strong>No holdings yet</strong><p>Add a mutual fund, stock, EPF/PPF, gold or another asset to start tracking it.</p><button type="button" className="investment-primary" onClick={startCreate}>Add your first holding</button></div>}
    <div className="investment-holdings-list">
      {positions.map(({ holding, position }) => {
        const active = selectedId === holding.id;
        const contributionCount = data.investmentContributions.filter(item => item.holdingId === holding.id).length;
        const latestDate = position.valuationDate ? new Date(`${position.valuationDate}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "Undated opening value";
        const latestValuation = data.investmentValuations.filter(item => item.holdingId === holding.id).sort((a,b) => a.effectiveDate.localeCompare(b.effectiveDate) || a.createdAt.localeCompare(b.createdAt)).at(-1);
        const valuationSource = latestValuation ? ({ amfi: "AMFI NAV", mfapi: "MFapi.in NAV", "nse-ltp": "NSE delayed LTP", "nse-close": "NSE close", nse: "NSE close", "gold-benchmark": "Indicative gold benchmark" } as Record<string,string>)[latestValuation.source ?? "manual"] ?? "Manual valuation" : "Opening value";
        return <article className={`investment-holding-card${active ? " selected" : ""}`} key={holding.id}>
          <button type="button" className="investment-holding-main" onClick={() => { setSelectedId(active ? null : holding.id); clearMessages(); }}>
            <span className="investment-holding-symbol">{holding.type === "Mutual Fund" ? "MF" : holding.type === "EPF/PPF" ? "PF" : holding.type === "Stocks" ? "ST" : holding.type.slice(0,2).toUpperCase()}</span>
            <span className="investment-holding-name"><strong>{holding.name}</strong><small>{holding.type} · {contributionCount} linked {contributionCount === 1 ? "contribution" : "contributions"}</small></span>
            <span className="investment-holding-value"><strong>{money(position.currentValuePaise)}</strong><small>Current value</small></span>
            <span className="investment-holding-chevron">{active ? "−" : "+"}</span>
          </button>
          {active && <div className="investment-detail">
            <div className="investment-detail-metrics"><div><span>Invested</span><strong title={money(position.investedPaise)}>{moneyCompact(position.investedPaise)}</strong></div><div><span>Gain / loss</span><strong className={position.currentValuePaise >= position.investedPaise ? "positive" : "negative"} title={money(position.currentValuePaise - position.investedPaise)}>{moneyCompact(position.currentValuePaise - position.investedPaise)}</strong></div><div><span>Return</span><strong className={position.currentValuePaise >= position.investedPaise ? "positive" : "negative"}>{returnLabel(position.investedPaise, position.currentValuePaise)}</strong></div><div><span>Latest valuation</span><strong>{latestDate}</strong><small>{valuationSource}</small></div></div>
            {position.valuationIsUndated && <p className="investment-note">This holding's opening value has no reliable date. Add a dated valuation when you have one.</p>}
            <div className="investment-detail-actions"><button type="button" className="investment-secondary" onClick={() => startEdit(holding)}>Edit details</button><button type="button" className="investment-secondary" onClick={() => archiveHolding(holding)}>Archive holding</button></div>
            {holding.details && Object.entries(holding.details).some(([, value]) => value) && <div className="investment-category-details">{categoryFields[holding.type].filter(field => holding.details?.[field.key]).map(field => <div key={field.key}><span>{field.label}</span><strong>{holding.details?.[field.key]}</strong></div>)}</div>}
            <div className="investment-detail-tabs" role="group" aria-label="Holding actions">
              <button type="button" className={detailPanel === "contribute" ? "active" : ""} onClick={() => setDetailPanel("contribute")}>Record contribution</button><button type="button" className={detailPanel === "valuation" ? "active" : ""} onClick={() => setDetailPanel("valuation")}>Valuation</button>
              <button type="button" className={detailPanel === "basis" ? "active" : ""} onClick={() => setDetailPanel("basis")}>Invested amount</button>
              <button type="button" className={detailPanel === "link" ? "active" : ""} onClick={() => setDetailPanel("link")}>Link activity</button>
              <button type="button" className={detailPanel === "history" ? "active" : ""} onClick={() => setDetailPanel("history")}>History</button>
            </div>
            <div className="investment-action-grid">
              {detailPanel === "contribute" && <form className="investment-inline-form investment-contribution-form" onSubmit={saveContribution}>
                <h4>Record a contribution</h4>
                <p className="investment-contribution-explainer">This creates one Investment transaction against the account you choose and links it to this holding in the same save. The account balance is checked first.</p>
                <label>Amount (₹)<input type="number" inputMode="decimal" min="0.01" step="0.01" value={contributionAmount} onChange={event => setContributionAmount(event.target.value)} placeholder="0.00" required /></label>
                <label>Contribution date<input type="date" max={today()} value={contributionDate} onChange={event => setContributionDate(event.target.value)} required /></label>
                <label>Paid from account<select value={contributionAccountId} onChange={event => setContributionAccountId(event.target.value)} required><option value="">Choose account</option>{contributionAccounts.map(account => <option key={account.id} value={account.id}>{account.name} · {account.type}</option>)}</select></label>
                <button type="submit" className="investment-secondary" disabled={savingContribution || !contributionAccountId}>{savingContribution ? "Saving…" : "Record contribution"}</button>
              </form>}
              {detailPanel === "valuation" && <form className="investment-inline-form" onSubmit={saveValuation}>
                <h4>Update valuation</h4><label>As of date<input type="date" value={valuationDate} max={today()} onChange={e => setValuationDate(e.target.value)} required /></label>
                <label>Current value (₹)<input type="number" inputMode="decimal" min="0" step="0.01" value={valuationValue} onChange={e => setValuationValue(e.target.value)} placeholder="0.00" required /></label>
                <label>Note <span className="investment-optional">(optional)</span><input value={valuationNote} onChange={e => setValuationNote(e.target.value)} placeholder="Statement / app value" /></label>
                <button type="submit" className="investment-secondary">Save valuation</button>
              </form>}
              {detailPanel === "basis" && <form className="investment-inline-form" onSubmit={saveBasisCorrection}>
                <h4>Correct invested amount</h4><label>Correct total invested (₹)<input type="number" inputMode="decimal" min="0" step="0.01" value={basisTarget} onChange={e => setBasisTarget(e.target.value)} placeholder={amountInput(position.investedPaise)} required /></label>
                <label>Reason for correction<input value={basisReason} onChange={e => setBasisReason(e.target.value)} placeholder="e.g. Corrected statement basis" required /></label>
                <button type="submit" className="investment-secondary">Save correction</button>
                <small>This is a non-cash adjustment; no transaction is created.</small>
              </form>}
              {detailPanel === "link" && <form className="investment-inline-form investment-link-form" onSubmit={linkTransaction}>
                <h4>Link an existing contribution</h4>
                <label>Unlinked Investment transaction<select value={transactionId} onChange={e => setTransactionId(e.target.value)} required><option value="">Choose a transaction</option>{eligibleTransactions.map(item => <option key={item.id} value={item.id}>{item.title} · {money(rupeesToMinorUnits(item.amount))} · {item.date}</option>)}</select></label>
                <button type="submit" className="investment-secondary" disabled={!transactionId}>Link transaction</button>
                <small>Links the existing Activity record only. It does not create a second transaction.</small>
              </form>}
            </div>
            {detailPanel === "history" && <div className="investment-history"><h4>Valuation history</h4>{data.investmentValuations.filter(item => item.holdingId === holding.id).sort((a,b) => b.effectiveDate.localeCompare(a.effectiveDate)).map(item => <div className="investment-history-row" key={item.id}><span><strong>{money(item.valuePaise)}</strong><small>{item.effectiveDate}{item.note ? ` · ${item.note}` : ""}</small></span><small>{item.source === "amfi" ? "AMFI · NAV" : item.source === "mfapi" ? "MFapi.in · NAV" : item.source === "nse-ltp" ? "NSE · Delayed LTP" : item.source === "nse-close" || item.source === "nse" ? "NSE · Close" : item.source === "gold-benchmark" ? "Gold · Indicative benchmark" : "Manual valuation"}</small></div>)}{data.investmentValuations.every(item => item.holdingId !== holding.id) && <p>No dated valuations recorded yet.</p>}</div>}
          </div>}
        </article>;
      })}
    </div>
    {archivedHoldings.length > 0 && <section className="investment-archived-section" aria-label="Archived holdings">
      <div className="investment-archived-heading"><h3>Archived holdings</h3><span>{archivedHoldings.length}</span></div>
      {archivedHoldings.map(holding => <div className="investment-archived-row" key={holding.id}>
        <div><strong>{holding.name}</strong><small>{holding.type} · History retained</small></div>
        <button type="button" className="investment-secondary" onClick={() => restoreHolding(holding)}>Restore</button>
      </div>)}
    </section>}
    {error && <p className="investment-message error" role="alert">{error}</p>}
    {notice && <p className="investment-message success" role="status">{notice}</p>}
    <p className="investment-footnote">Only explicitly linked Activity transactions affect a holding. Existing Investment records are never matched automatically. For mutual funds, enter the exact scheme name (including Direct/Regular and Growth/IDCW) and units held under More details. Refresh NAVs fetches the latest published AMFI NAV and multiplies it by those units. NSE stock values can be refreshed on demand; non-provider digital gold can be refreshed using Bhavflow’s indicative Indian gold rates (CC BY 4.0, https://bhavflow.com/data/); CRED/SafeGold holdings must use the provider-displayed sell-back value entered manually because benchmark rates do not represent their redemption price. Physical gold and other assets remain manual.</p>
  </section>;
}