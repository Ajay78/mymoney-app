# My Money AI Assistant — Typed Intent and Worker Execution Contract

**Status:** Architecture proposal for review; not an implementation specification until approved  
**Repository:** `Ajay78/mymoney-app`  
**Baseline inspected:** Current default-branch versions of `assistant-query-planner.js`, `assistant-routes.js`, `assistant-financial-query.js`, and the capability / traceability inventories  
**Scope:** Read-only financial assistant; no app feature expansion, writes, deployment, configuration or production-data access

## 1. Decision this proposal addresses

The current planner returns structured fields (`module`, `entity`, `metric`, `period`, `operation`) plus a canonical `query`. The route validates the structured fields, but ultimately passes `plan.query` to `answerFinancialQuestion`. The deterministic engine then interprets that text using its existing lexical routing.

That means the structured intent is currently descriptive metadata, not execution authority. A model can produce a plausible but semantically altered canonical query and the Worker may execute the altered meaning. The next architecture milestone should make the Worker validate and execute a typed, allowlisted intent rather than treating model-written query text as the command.

This is a proposal only. No source or test files are changed by this document.

## 2. Non-negotiable invariants

1. **Worker authority:** the model proposes intent; Worker code validates, resolves entities, selects data, calculates and formats results.
2. **Read only:** the only permitted operation is `read`. No create, edit, delete, transfer, repayment, payment, or external action.
3. **Consent before financial reads:** explicit financial consent remains required and OFF by default. No financial collection may be read before consent and feature-flag checks pass.
4. **Write-intent block before reads:** explicit or reasonably detected write requests are refused before planner invocation and before financial workspace access. This detector needs adversarial tests; it is not assumed complete.
5. **Exact entity isolation:** a named person, account, fund, budget, goal, payment, asset or liability must not silently broaden into a group or portfolio query.
6. **No invented values:** missing, stale, malformed, ambiguous or incomplete source data must be represented as such; never silently substitute zero or infer a schedule/valuation.
7. **No double counting:** existing domain rules remain authoritative, including transfers, Cash Wallet, Lending Pool, lending postings, recurring occurrences and investment basis.
8. **No live market dependency:** investment answers use stored app values and disclose valuation dates/staleness.
9. **Minimal disclosure:** only the fields needed for the approved calculation are returned to the response formatter; raw workspace records are not sent to Gemma.
10. **Compatibility is temporary:** the free-text `query` path may be retained behind an explicit migration/fallback gate during rollout, but must not silently override a valid typed intent.

## 3. Proposed typed intent envelope

The planner should return one bounded object. Unknown keys, invalid enums, wrong types, oversized strings/arrays, contradictory selectors and unsupported combinations are rejected.

```json
{
  "version": 1,
  "intent": {
    "module": "investments",
    "operation": "aggregate",
    "metric": "current_value",
    "entity": null,
    "entityGroup": {
      "kind": "investment_category",
      "value": "small_cap"
    },
    "period": {
      "kind": "current"
    },
    "filters": [],
    "groupBy": [],
    "comparison": null,
    "sort": null,
    "limit": null
  },
  "clarification": null
}
```

The example is illustrative, not a claim that small-cap aggregation is currently implemented. The Worker must return an explicit unsupported-capability result until that resolver and calculation exist.

### 3.1 Field contract

| Field | Required | Contract |
|---|---|---|
| `version` | Yes | Integer schema version; initially `1`. |
| `module` | Yes | Allowlisted module: activity, accounts, budgets, goals, payments, recurring, lending, liabilities, investments, wealth, reports, forecast, overview. |
| `operation` | Yes | Allowlisted read operation: `summary`, `detail`, `list`, `count`, `aggregate`, `rank`, `compare`, `forecast`, `history`. Capability registry decides which combinations are actually supported. |
| `metric` | Yes | Stable snake_case identifier from the module capability registry, never arbitrary model prose. |
| `entity` | Conditional | One exact entity selector: `{type, name}`; type must be compatible with module. |
| `entityGroup` | Conditional | One allowlisted group selector: `{kind, value}`; for group/category requests only. |
| `period` | Yes | Structured period object; see §3.2. |
| `filters` | Yes | Array (possibly empty) of typed, allowlisted filters; maximum 8. |
| `groupBy` | Yes | Array (possibly empty) of allowlisted dimensions; maximum 2. |
| `comparison` | Conditional | Explicit comparison period/mode; null unless user requested a comparison. |
| `sort` | Conditional | Allowlisted metric/direction pair; null unless relevant. |
| `limit` | Conditional | Integer bounded to 1–50; only for list/rank operations. |
| `clarification` | Yes | Null or one short clarification question. If non-null, no execution occurs. |

Exactly one of `entity` and `entityGroup` may be non-null. Both null means an aggregate/all-entities request only where the capability explicitly permits it. A named entity must never be converted to an entity group to make a query succeed.

### 3.2 Period contract

Use typed period values rather than arbitrary strings:

- `{ "kind": "current" }`
- `{ "kind": "previous" }`
- `{ "kind": "month", "value": "2026-11" }`
- `{ "kind": "year", "value": 2026 }`
- `{ "kind": "last_n_days", "value": 30 }`
- `{ "kind": "next_n_days", "value": 30 }`
- `{ "kind": "date_range", "start": "2026-11-01", "end": "2026-11-30" }`
- `{ "kind": "as_of", "date": "2026-11-30" }`
- `{ "kind": "all_time" }`

The Worker resolves relative periods against one captured `asOfDate` in Asia/Kolkata for the request. Date-range inclusivity, future-data treatment and month boundaries are defined centrally and tested once as shared semantics. Invalid dates, reversed ranges and unsupported horizons are rejected or clarified; they are not guessed.

### 3.3 Filter contract

Filters use a small discriminated set, not free-form field names:

```json
{ "field": "account", "operator": "equals", "value": "HDFC Savings" }
{ "field": "category", "operator": "in", "value": ["Food", "Travel"] }
{ "field": "status", "operator": "equals", "value": "active" }
{ "field": "amount", "operator": "gte", "value": 5000 }
```

The registry defines legal fields/operators/value types per module. Entity selectors are preferred for named records; a text filter must not weaken exact entity matching. No arbitrary SQL, property paths, collection names or executable expressions are accepted.

### 3.4 Entity and group resolution

- Resolve named entities against the relevant collection using Worker-owned normalisation and matching.
- Exact/unique match: continue.
- Multiple plausible matches: ask the user to choose; do not select the first.
- No match: say the named record could not be found; do not answer with an aggregate.
- Malformed or incomplete matching records: return a data-quality/incomplete result where safe, otherwise withhold the metric.
- Entity groups are resolved only by explicit allowlisted group resolvers (for example, investment category). Do not infer a group from a singular fund name.
- Follow-up references (such as “the second one”) require a matching, recent, same-topic clarification context. Otherwise ask again.

## 4. Worker capability registry and dispatch

Introduce or formalise a Worker-owned registry keyed by `module.operation.metric`. Each entry declares:

- supported selector modes: all / exact entity / entity group;
- legal period kinds and filters;
- groupBy and sort dimensions;
- required source collections;
- calculation function;
- completeness/data-quality rules;
- result formatter and safe disclosure fields;
- whether clarification is required for ambiguous inputs.

Dispatch sequence:

1. Authenticate, validate origin, rate-limit and parse bounded request.
2. Detect/refuse write intent before planner and financial reads.
3. If no financial consent or feature flag, stay on app-help path; do not invoke financial query planning.
4. Try the deterministic original-wording resolver where it already provides safe, exact coverage.
5. For unresolved financial questions, ask the planner for typed intent.
6. Validate the complete schema and module/metric/operation compatibility.
7. If clarification exists, return it without reading financial data.
8. Resolve the entity/group and period using Worker code.
9. Check capability registry and determine the minimum required collections.
10. Read only the authorised owner-scoped data needed for the capability (where architecture permits); current broad workspace snapshot is a known gap, not a behaviour to claim as already solved.
11. Validate source completeness and domain invariants.
12. Calculate deterministically using integer paise and safe-integer checks.
13. Format a concise response from a bounded result object; never let Gemma recalculate or override the result.

A planner failure, invalid schema, unsupported capability or missing resolver must fail closed with a clarification/unsupported response and no broad fallback query.

## 5. Standard Worker result envelope

All capability handlers should return a common internal result shape. This is not the public API response and should contain no raw source records.

```json
{
  "status": "ok",
  "module": "accounts",
  "operation": "detail",
  "metric": "balance",
  "entity": {
    "type": "account",
    "displayName": "HDFC Savings"
  },
  "period": {
    "kind": "as_of",
    "resolvedThrough": "2026-12-31"
  },
  "value": {
    "amountPaise": 12500000,
    "currency": "INR"
  },
  "completeness": {
    "state": "complete",
    "warnings": []
  },
  "provenance": {
    "valuationDate": null,
    "sourceCollections": ["accounts", "transactions"]
  }
}
```

Allowed statuses should distinguish at least:

- `ok`: complete answer;
- `partial`: answer is safe but explicitly incomplete, with warnings;
- `needs_clarification`: no financial read/calculation;
- `unsupported`: capability not implemented/registered;
- `not_found`: exact requested entity absent;
- `unsafe_data`: malformed or inconsistent data makes the metric unsafe.

Money remains integer paise internally. The formatter converts to INR display text. Provenance is metadata, not a licence to expose transaction-level records. The public response should disclose only what helps the user understand the answer and its limitations.

## 6. Error and ambiguity policy

| Condition | Required behaviour |
|---|---|
| Ambiguous entity | Ask a short choice question; no arbitrary selection. |
| Named entity not found | Say it was not found; never broaden to all entities. |
| Named entity plus conflicting group selector | Reject plan; clarify. |
| Unsupported module/metric/operation combination | Unsupported response; no lexical fallback that changes meaning. |
| Missing required period/filter | Ask only if needed to disambiguate; otherwise use documented default. |
| Invalid/unknown filter or field | Reject plan. |
| Malformed records affecting requested total | Withhold or mark partial only if the calculation can be proven safe. |
| Stale stored valuation | Return stored value with valuation date and stale warning; never fetch/invent a live price. |
| Planner timeout/invalid JSON | Safe rephrase/clarification response; no financial data read. |
| Follow-up without matching context | Ask user to restate/choose; do not guess. |
| Any write intent | Refuse before financial reads and do not let the planner reframe it as a read. |

## 7. Compatibility and migration plan

Do not switch all modules at once.

**Phase A — Contract and registry design**
- Review and approve this schema, metric naming, result envelope and failure semantics.
- Map each currently supported deterministic capability to one registry entry.
- Explicitly mark unsupported catalogue capabilities; do not create fake support.

**Phase B — Pure validation and dispatch tests**
- Implement schema validation and registry compatibility as pure Worker functions.
- Test invalid keys/types/enums, entity-vs-group conflicts, period boundaries, filter constraints and unsupported combinations.
- No database reads in these tests.

**Phase C — Shadow comparison**
- For already-supported queries only, compare typed dispatch selection with current deterministic behaviour using synthetic fixtures.
- Do not allow model-generated free text to override a typed result.
- Record mismatches in test output; do not store user financial prompts or data.

**Phase D — Capability-by-capability typed execution**
- Move one well-covered capability family at a time.
- Preserve original wording resolver where it is already safer and exact.
- Keep a temporary compatibility path only for explicitly mapped legacy cases; instrument and test it.
- Remove free-text planner execution once supported families have parity and regression coverage.

**Phase E — Coverage closure**
- Add meaningful natural-language variants to the approved semantic corpus, with held-out phrases.
- Build module-specific and cross-module tests only after the typed capability mapping is stable.
- Keep synthetic data, deterministic clock and no external market dependencies.

Rollback is a code-path rollback within staging first. No database schema change, D1 migration or production deployment is required by the contract itself.

## 8. Test work this contract enables (not yet implemented)

The tests should be layered, not just thousands of end-to-end prompts:

1. **Schema validation:** valid/invalid contract objects, bounds, unknown fields and incompatible combinations.
2. **Intent integrity:** named entity preservation; entity/group distinction; metric/period/operation consistency; malicious or contradictory planner output.
3. **Write-before-read boundary:** direct, indirect, polite, abbreviated and multi-intent write requests; assert planner and financial reader are not called.
4. **Registry dispatch:** each supported capability maps to the correct deterministic handler and collection requirements.
5. **Entity resolution:** exact, alias, partial, collision, not-found, archived and malformed records as schema supports.
6. **Shared semantics:** periods, date ranges, filters, grouping, sorting, limits, ties and future-data rules.
7. **Calculation correctness:** existing financial invariants, integer paise, safe totals and no double counting.
8. **Completeness/provenance:** complete, partial, stale, malformed, missing and unsupported data.
9. **Language corpus:** 20–30 meaningful variants per supported capability family as the roadmap standard; 40–60+ for high-risk/frequent families. Include colloquial, terse, reordered, synonym, abbreviation, entity/date placement and follow-up variants. Punctuation-only changes do not count.
10. **Held-out evaluation:** variants not used during implementation; report semantic accuracy and false-positive/false-answer rates separately.

The previously inventoried 99 declared tests remain the baseline inventory. This proposal does not claim they were rerun or expanded. The larger corpus targets in the capability catalogue remain planning targets, not current test counts.

## 9. Open decisions required before implementation

1. Approve the operation vocabulary and whether `summary` and `aggregate` should remain distinct.
2. Approve typed period kinds and the single Asia/Kolkata request clock.
3. Approve the first capability slice for typed execution. Recommended starting point: a narrow, already-supported exact account balance or named borrower summary, not a broad module migration.
4. Decide how long the legacy `plan.query` compatibility path may remain and what evidence is required to remove it.
5. Decide whether the standard result envelope is internal-only or also partially reflected in the public API.

## 10. Explicit non-goals

- No test files changed and no test suite run as part of this proposal.
- No new financial capabilities implemented.
- No change to consent, authentication, owner isolation, rate limits or write restrictions.
- No production data accessed.
- No D1/schema, Cloudflare binding, model, deployment or UI changes.
- No production deployment or PR merge authorised.
