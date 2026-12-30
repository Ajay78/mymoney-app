import { WORKSPACE_COLLECTIONS } from "./workspace-read.js";

export const FINANCIAL_DATA_COLLECTIONS = Object.freeze([...WORKSPACE_COLLECTIONS]);
export const FINANCIAL_INTELLIGENCE_INTENTS=Object.freeze({
 monthly_spending:Object.freeze({label:"Monthly spending",requiredPeriod:true,sourceCollections:Object.freeze(["transactions"]),calculationOwner:"deterministic-worker"}),
 income_summary:Object.freeze({label:"Income and cash flow",requiredPeriod:true,sourceCollections:Object.freeze(["transactions"]),calculationOwner:"deterministic-worker"}),
 account_balances:Object.freeze({label:"Account balances",requiredPeriod:false,sourceCollections:Object.freeze(["accounts","transactions","cashAdjustments","lendingLoans","lendingPoolFunds"]),calculationOwner:"deterministic-worker"}),
 budget_status:Object.freeze({label:"Budget status",requiredPeriod:true,sourceCollections:Object.freeze(["budgets","transactions"]),calculationOwner:"deterministic-worker"}),
 goal_progress:Object.freeze({label:"Savings goal progress",requiredPeriod:false,sourceCollections:Object.freeze(["goals","goalEntries"]),calculationOwner:"deterministic-worker"}),
 upcoming_commitments:Object.freeze({label:"Upcoming payments",requiredPeriod:false,sourceCollections:Object.freeze(["paymentCommitments","recurringTemplates","recurringOccurrences"]),calculationOwner:"deterministic-worker"}),
 cash_flow_forecast:Object.freeze({label:"30-day cash-flow forecast",requiredPeriod:false,sourceCollections:Object.freeze(["transactions","paymentCommitments","recurringTemplates","recurringOccurrences"]),calculationOwner:"deterministic-worker"}),
 lending_position:Object.freeze({label:"Personal lending",requiredPeriod:false,sourceCollections:Object.freeze(["lendingLoans"]),calculationOwner:"deterministic-worker"}),
 liability_balances:Object.freeze({label:"Loan and liability balances",requiredPeriod:false,sourceCollections:Object.freeze(["liabilities"]),calculationOwner:"deterministic-worker"}),
 investment_position:Object.freeze({label:"Investment position",requiredPeriod:false,sourceCollections:Object.freeze(["investmentHoldings","investmentValuations","investmentContributions","investmentBasisAdjustments"]),calculationOwner:"deterministic-worker"}),
 net_worth:Object.freeze({label:"Net worth",requiredPeriod:false,sourceCollections:Object.freeze(["accounts","transactions","cashAdjustments","lendingLoans","lendingPoolFunds","investmentHoldings","investmentValuations","investmentContributions","investmentBasisAdjustments","liabilities","manualAssets"]),calculationOwner:"deterministic-worker"}),
 financial_overview:Object.freeze({label:"Financial overview",requiredPeriod:false,sourceCollections:FINANCIAL_DATA_COLLECTIONS,calculationOwner:"deterministic-worker"})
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
