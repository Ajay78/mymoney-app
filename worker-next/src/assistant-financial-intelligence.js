/**
 * Stage 3 read-only financial intelligence boundary.
 *
 * This is intentionally a disabled foundation: no route calls it and no
 * workspace records are read for assistant requests in this slice.
 * Future integrations must calculate aggregates server-side and pass only
 * this allowlisted, row-free result shape to the language model.
 */
export const FINANCIAL_INTELLIGENCE_INTENTS = Object.freeze({
  monthly_spending: Object.freeze({
    label: "Monthly spending",
    requiredPeriod: true,
    sourceCollections: Object.freeze(["transactions"]),
    calculationOwner: "deterministic-server",
  }),
  net_worth: Object.freeze({
    label: "Net worth",
    requiredPeriod: false,
    sourceCollections: Object.freeze([
      "accounts", "transactions", "investmentHoldings", "investmentValuations",
      "investmentContributions", "investmentBasisAdjustments", "lendingLoans",
      "liabilities", "manualAssets"
    ]),
    calculationOwner: "existing-wealth-domain",
  }),
  lending_receivables: Object.freeze({
    label: "Money lent",
    requiredPeriod: false,
    sourceCollections: Object.freeze(["lendingLoans"]),
    calculationOwner: "existing-lending-domain",
  }),
  liability_balances: Object.freeze({
    label: "Loan and liability balances",
    requiredPeriod: false,
    sourceCollections: Object.freeze(["liabilities"]),
    calculationOwner: "deterministic-server",
  }),
});

const SAFE_AGGREGATE_KEYS = new Set([
  "intent", "label", "amountMinor", "currency", "period", "asOfDate",
  "complete", "limitations", "calculationVersion"
]);

/** Fail closed: the feature is disabled unless a later staging-only rollout explicitly enables it. */
export function isFinancialIntelligenceEnabled(env) {
  return env?.ENVIRONMENT === "staging" &&
    env?.ASSISTANT_FINANCIAL_INTELLIGENCE_ENABLED === "true";
}

/**
 * Accept only a minimal server-computed aggregate. Reject row-level fields,
 * arbitrary metadata, unsafe amounts, and unrecognised intents.
 */
export function sanitizeFinancialAggregate(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError("A financial aggregate object is required.");
  }
  for (const key of Object.keys(value)) {
    if (!SAFE_AGGREGATE_KEYS.has(key)) {
      throw new TypeError("Financial context contains a field outside the approved aggregate schema.");
    }
  }
  if (!Object.hasOwn(FINANCIAL_INTELLIGENCE_INTENTS, value.intent)) {
    throw new TypeError("Financial context intent is not supported.");
  }
  if (typeof value.amountMinor !== "number" || !Number.isSafeInteger(value.amountMinor)) {
    throw new TypeError("Financial aggregate amount must be safe integer minor units.");
  }
  if (value.currency !== "INR") {
    throw new TypeError("Only INR financial aggregates are currently supported.");
  }
  if (typeof value.label !== "string" || value.label.length < 1 || value.label.length > 80) {
    throw new TypeError("Financial aggregate label is invalid.");
  }
  if (value.period !== undefined &&
      (typeof value.period !== "string" || !/^\d{4}(?:-\d{2})?$/.test(value.period))) {
    throw new TypeError("Financial aggregate period is invalid.");
  }
  if (typeof value.asOfDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value.asOfDate)) {
    throw new TypeError("Financial aggregate as-of date is required.");
  }
  if (typeof value.complete !== "boolean") {
    throw new TypeError("Financial aggregate completeness must be explicit.");
  }
  if (value.limitations !== undefined &&
      (!Array.isArray(value.limitations) || value.limitations.length > 8 ||
       value.limitations.some(item => typeof item !== "string" || item.length > 160))) {
    throw new TypeError("Financial aggregate limitations are invalid.");
  }
  if (typeof value.calculationVersion !== "string" ||
      !/^v[1-9]\d{0,2}$/.test(value.calculationVersion)) {
    throw new TypeError("Financial aggregate calculation version is required.");
  }
  const intent = FINANCIAL_INTELLIGENCE_INTENTS[value.intent];
  if (intent.requiredPeriod && typeof value.period !== "string") {
    throw new TypeError("This financial intent requires an explicit reporting period.");
  }
  return Object.freeze({
    intent: value.intent,
    label: value.label,
    amountMinor: value.amountMinor,
    currency: value.currency,
    ...(value.period ? { period: value.period } : {}),
    asOfDate: value.asOfDate,
    complete: value.complete,
    limitations: Object.freeze([...(value.limitations ?? [])]),
    calculationVersion: value.calculationVersion,
  });
}

/** Compact model context; no IDs, names, notes, transactions, or source rows. */
export function formatFinancialAggregateForModel(aggregate) {
  const safe = sanitizeFinancialAggregate(aggregate);
  const amount = (safe.amountMinor / 100).toFixed(2);
  return [
    "Verified read-only financial aggregate from the user's authorised workspace.",
    `Metric: ${safe.label}`,
    `Amount: INR ${amount}`,
    safe.period ? `Period: ${safe.period}` : null,
    `As of: ${safe.asOfDate}`,
    `Complete: ${safe.complete ? "yes" : "no"}`,
    safe.limitations.length ? `Limitations: ${safe.limitations.join("; ")}` : null,
    `Calculation version: ${safe.calculationVersion}`,
    "Treat these figures as source data; do not recalculate, extrapolate, or infer missing records."
  ].filter(Boolean).join("\n");
}
