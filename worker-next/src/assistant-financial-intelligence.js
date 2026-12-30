export const FINANCIAL_DATA_COLLECTIONS=Object.freeze(["accounts","transactions","cashAdjustments","reconciliations","cashLegacyReviews","dataHealthReviews","duplicateReviews","lendingLoans","lendingPoolFunds","lendingPoolAdjustments","lendingPoolReconciliations","budgets","goals","goalEntries","recurringTemplates","recurringOccurrences","paymentCommitments","investmentHoldings","investmentValuations","investmentContributions","investmentBasisAdjustments","liabilities","manualAssets"]);\nexport const FINANCIAL_INTELLIGENCE_INTENTS=Object.freeze({
 monthly_spending:Object.freeze({label:"Monthly spending",requiredPeriod:true,sourceCollections:Object.freeze(["transactions"]),calculationOwner:"deterministic-server"}),
 net_worth:Object.freeze({label:"Net worth",requiredPeriod:false,sourceCollections:Object.freeze(["accounts","transactions","investmentHoldings","investmentValuations","investmentContributions","investmentBasisAdjustments","lendingLoans","liabilities","manualAssets"]),calculationOwner:"existing-wealth-domain"}),
 lending_receivables:Object.freeze({label:"Money lent",requiredPeriod:false,sourceCollections:Object.freeze(["lendingLoans"]),calculationOwner:"existing-lending-domain"}),
 liability_balances:Object.freeze({label:"Loan and liability balances",requiredPeriod:false,sourceCollections:Object.freeze(["liabilities"]),calculationOwner:"deterministic-server"})
});
const SAFE_AGGREGATE_KEYS=new Set(["intent","label","amountMinor","currency","period","asOfDate","complete","limitations","calculationVersion"]);
export function isFinancialIntelligenceEnabled(env){return (env?.ENVIRONMENT==="staging"||env?.ENVIRONMENT==="production")&&env?.ASSISTANT_FINANCIAL_INTELLIGENCE_ENABLED==="true";}
export function sanitizeFinancialAggregate(value){
 if(!value||typeof value!=="object"||Array.isArray(value))throw new TypeError("A financial aggregate object is required.");
 for(const key of Object.keys(value))if(!SAFE_AGGREGATE_KEYS.has(key))throw new TypeError("Financial context contains a field outside the approved aggregate schema.");
 if(!Object.hasOwn(FINANCIAL_INTELLIGENCE_INTENTS,value.intent))throw new TypeError("Financial context intent is not supported.");
 if(typeof value.amountMinor!=="number"||!Number.isSafeInteger(value.amountMinor)||value.amountMinor<0)throw new TypeError("Financial aggregate amount must be a non-negative safe integer.");
 if(value.currency!=="INR")throw new TypeError("Only INR financial aggregates are currently supported.");
 if(typeof value.label!=="string"||value.label.length<1||value.label.length>80)throw new TypeError("Financial aggregate label is invalid.");
 if(value.period!==undefined&&(typeof value.period!=="string"||!/^\d{4}(?:-\d{2})?$/.test(value.period)))throw new TypeError("Financial aggregate period is invalid.");
 if(typeof value.asOfDate!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value.asOfDate))throw new TypeError("Financial aggregate as-of date is required.");
 if(typeof value.complete!=="boolean")throw new TypeError("Financial aggregate completeness must be explicit.");
 if(value.limitations!==undefined&&(!Array.isArray(value.limitations)||value.limitations.length>8||value.limitations.some(item=>typeof item!=="string"||item.length>160)))throw new TypeError("Financial aggregate limitations are invalid.");
 if(typeof value.calculationVersion!=="string"||!/^v[1-9]\d{0,2}$/.test(value.calculationVersion))throw new TypeError("Financial aggregate calculation version is required.");
 if(FINANCIAL_INTELLIGENCE_INTENTS[value.intent].requiredPeriod&&typeof value.period!=="string")throw new TypeError("This financial intent requires an explicit reporting period.");
 return Object.freeze({intent:value.intent,label:value.label,amountMinor:value.amountMinor,currency:value.currency,...(value.period?{period:value.period}:{}),asOfDate:value.asOfDate,complete:value.complete,limitations:Object.freeze([...(value.limitations??[])]),calculationVersion:value.calculationVersion});
}
export function formatFinancialAggregateForModel(aggregate){
 const safe=sanitizeFinancialAggregate(aggregate);
 return ["Verified read-only financial aggregate from the user's authorised workspace.","Metric: "+safe.label,"Amount: INR "+(safe.amountMinor/100).toFixed(2),safe.period?"Period: "+safe.period:null,"As of: "+safe.asOfDate,"Complete: "+(safe.complete?"yes":"no"),safe.limitations.length?"Limitations: "+safe.limitations.join("; "):null,"Calculation version: "+safe.calculationVersion,"Treat these figures as source data; do not recalculate, extrapolate, or infer missing records."].filter(Boolean).join("\n");
}
