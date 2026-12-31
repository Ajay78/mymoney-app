# My Money AI Assistant — Capability Catalogue and Test Matrix

**Status:** Audit-derived planning artefact; not an implementation specification  
**Repository:** `Ajay78/mymoney-app`  
**Baseline:** `main` after PR #413 merge (verify live branch head before implementation)  
**Data policy:** Synthetic fixtures only. No production financial records or live owner data are used.  
**Change policy:** This document authorises no code changes, PR, staging deployment or production deployment.

## 1. How to read this catalogue

This catalogue separates:
- **Verified today:** a capability path was found in the audited Worker implementation.
- **Partial:** only some scopes/metrics/filters are implemented.
- **Gap:** no adequate general capability was verified.
- **Target:** desired structured capability for the future, not a claim about current support.

A module appearing in the workspace schema does not prove assistant support. Each capability must be tied to source code, deterministic behaviour, fixtures and tests before it can be marked supported.

## 2. Capability contract (target)

Each test case should describe a semantic request, not merely a phrase:

`module, operation, metric, entity, entityGroup, period, filters, groupBy, comparison, sort, limit, followUpContext`

The Worker must validate this contract, resolve entities and groups, apply filters before aggregation, execute the established financial rules, and return a result envelope containing:
- resolved module, metric and entity/group scope;
- exact period or as-of date and timezone semantics;
- amount/count/unit and currency where applicable;
- source collections and calculation version;
- completeness status and warnings;
- ambiguity or refusal reason when no safe answer is possible.

**Current architecture warning:** the planner validates structured fields but the route currently executes its canonical `query` string through the deterministic query engine. The typed fields are not yet the authoritative executor contract. This is a P0 architecture gap.

## 3. Capability catalogue by module

### 3.1 Activity / Transactions
**Current:** monthly income, expense and net cash flow; monthly expense category totals; split allocations handled; transfers excluded from income/spend.
**Verified status:** Partial.

| Capability family | Target metric / operation | Entity and filters | Current evidence/status | Test expectations |
|---|---|---|---|---|
| Period totals | income, expense, net cash flow; sum | period; transaction kind | Monthly totals verified | Check boundary dates, future rows, transfers, invalid amounts |
| Category analysis | spend by category; group/sum/rank | category, period, account | Monthly category allocation path verified; general filters partial | Split allocations exactly once; unallocated expense fallback; category spelling/aliases |
| Transaction search | list/count/detail | merchant, payee, note, category, account, amount, date | Gap | Exact/partial names, duplicate merchants, no broadening |
| Payment mode analysis | sum/count/group | Cash, Account and supported modes | Gap | Cash Wallet is not an account; distinguish payment mode from account |
| Comparison/trend | compare periods; delta/percentage | period pair, category/account | Gap | Zero denominator, missing period, month/year boundaries |

### 3.2 Accounts and Cash Wallet
**Current:** reconstructed aggregate balances and named account balance; supported opening balances, transactions, transfers, cash adjustments, account-funded lending and Lending Pool funding; incomplete-data warnings.
**Verified status:** Partial.

| Capability family | Target metric / operation | Entity and filters | Current evidence/status | Test expectations |
|---|---|---|---|---|
| Balance | current/as-of balance | exact account; account type | Named and aggregate balance verified | Similar names, exact name, duplicate match, future transaction exclusion |
| Account directory | list/count/detail | type/status | Gap / partial | Only accounts, no accidental transaction totals |
| Movement explanation | income, expense, transfer, adjustment, lending movement | account and date range | Gap | Reconcile component sum to balance delta |
| Historical balance | period-end balance | account, as-of date | Gap | Opening date, pre-opening cash history, timezone boundaries |
| Projection | projected balance | account and horizon | Aggregate next-calendar-month projection exists; account-specific gap | Include future income/outflows and recurring commitments once |
| Cash Wallet | cash balance and movement | Cash account/payment mode | Separate treatment exists in balance reconstruction; query family incomplete | Never treat Cash Wallet as a bank account or double count |

### 3.3 Budgets
**Current:** monthly planned vs category-matched actual; split allocation handling.
**Verified status:** Partial.

| Capability family | Target metric / operation | Entity and filters | Current evidence/status | Test expectations |
|---|---|---|---|---|
| Budget overview | planned, actual, remaining, overspend | month | Planned vs actual verified | Exact arithmetic and negative remaining |
| Named budget | detail/list/count | budget/category | Gap | Similar category names, no all-budget substitution |
| Ranking | highest/lowest spend or overspend | month, category | Gap | Stable ties and deterministic sort |
| Pacing | expected month-end spend | elapsed days, schedule | Gap | No extrapolation when data insufficient |
| Comparison | month-over-month budget performance | period pair | Gap | Missing/zero budget and changed category mapping |

### 3.4 Goals
**Current:** aggregate saved, target and remaining gap from dated goal ledger.
**Verified status:** Partial.

| Capability family | Target metric / operation | Entity and filters | Current evidence/status | Test expectations |
|---|---|---|---|---|
| Goal overview | saved, target, gap | all goals | Aggregate verified | Goal ledger dates and effective ordering |
| Named goal | detail/list/count | exact goal | Gap | Similar names, archived/closed state if schema supports |
| Contributions | list/sum/history | goal, period | Gap | Dated entries; no future contribution leakage |
| Progress | percentage/rank | goal or group | Gap | Zero target, overfunded goal, tie handling |
| Plan vs actual | planned monthly vs contributed | goal, period | Gap | Do not conflate target with planned monthly amount |

### 3.5 Payments
**Current:** upcoming commitments/occurrences/templates; due total/count; current, next and named month windows; next-N upcoming items.
**Verified status:** Partial.

| Capability family | Target metric / operation | Entity and filters | Current evidence/status | Test expectations |
|---|---|---|---|---|
| Upcoming | count/list/total due | period, status | Verified for supported windows | Occurrence de-duplication and correct month boundary |
| Named payment | detail/status | exact commitment | Gap | Distinguish one-time payment from recurring occurrence |
| Payment history | paid/partial/cancelled, sum/count | period, entity | Gap | Status semantics and missing history |
| Grouping | due by category/account/type | period | Gap | Group after filtering; no duplicated templates/occurrences |
| Date range | upcoming/paid in custom range | start/end | Gap | Inclusive/exclusive contract explicitly tested |

### 3.6 Recurring
**Current:** active schedules contribute to upcoming commitments and 30-day forecast; next-due information.
**Verified status:** Partial.

| Capability family | Target metric / operation | Entity and filters | Current evidence/status | Test expectations |
|---|---|---|---|---|
| Schedule detail | amount, frequency, next due, end date | exact schedule | Partial | Monthly/yearly/interval recurrence boundaries |
| Schedule directory | list/count active/paused | status, kind | Gap | Paused and ended schedules excluded from active forecast |
| Occurrences | list/count/sum next N | schedule, horizon | Partial | No duplicate occurrence/template counting |
| History | paid/missed history | schedule, period | Gap | Missing occurrence vs unpaid distinction |
| Forecast | recurring contribution | horizon | 30-day forecast path exists | Calendar arithmetic, month-end, leap year |

### 3.7 Personal Lending
**Current:** overall principal/interest position; named borrower outstanding; multi-loan clarification and ordinal selection; borrower principal lent/repayments received; person-specific interest received; interest by month; outstanding borrower list; highest repayment ranking.
**Verified status:** Partial; richest current detail coverage.

| Capability family | Target metric / operation | Entity and filters | Current evidence/status | Test expectations |
|---|---|---|---|---|
| Borrower summary | principal lent, repayments received, outstanding | exact borrower | Verified | Future/malformed repayment handling; cross-borrower isolation |
| Loan selection | loan detail/outstanding | borrower with multiple loans | Verified clarification and ordinal selection | Date/principal/purpose card scope; stale or invalid ordinal |
| Interest received | sum by borrower/period | borrower, period | Verified path | Full calendar-month and anniversary ±5-day rules |
| Interest due | accrued/due/received distinction | borrower, loan, as-of | Partial | Never call received interest “due” or vice versa |
| Repayment history | list/detail/count | borrower, loan, date | Gap | Principal vs interest components and chronology |
| Lending Pool | balance/funding/adjustments/reconciliation | pool | Gap in assistant query families | Strict separation from borrower principal and account cash |
| Ranking | outstanding, repayments, interest | borrower group, period | Some rankings exist | Tie behaviour, zero/negative and malformed records |

### 3.8 Loans and Liabilities
**Current:** aggregate recorded outstanding liability and monthly EMI; stale balance warning.
**Verified status:** Partial.

| Capability family | Target metric / operation | Entity and filters | Current evidence/status | Test expectations |
|---|---|---|---|---|
| Liability overview | outstanding, EMI | all liabilities | Verified aggregate | Missing/stale values not silently zeroed |
| Named liability | detail/list/count | lender, liability | Gap | Exact lender and multiple loans |
| Schedule | due dates, instalments, paid history | liability, period | Gap | Do not invent amortisation or payment history |
| Comparison | outstanding/EMI ranking | lender/type | Gap | Stable tie and currency units |
| Projection | future liability path | supported schedule data only | Gap | Explicitly refuse unsupported inferred schedules |

### 3.9 Investments
**Current:** aggregate active portfolio invested basis/current stored value/gain-loss; individual holding matching/detail; valuation date and stale warning; no live market dependency.
**Verified status:** Partial; high-priority capability gap.

| Capability family | Target metric / operation | Entity and filters | Current evidence/status | Test expectations |
|---|---|---|---|---|
| Portfolio totals | invested, current value, gain/loss | all active holdings | Verified | Basis adjustments and contributions applied correctly |
| Individual holding | invested/current/gain/loss | exact holding | Verified | Similar names, word order, exact isolation |
| Group/category | sum holdings by category/type | small/mid/large cap, provider, asset type | **Gap: group aggregation not implemented generally** | Resolve group, select all qualifying holdings, aggregate once |
| Holdings directory | list/count/detail | provider/type/status | Gap | Exact group membership and archived exclusion |
| Ranking | top/bottom by value/gain/loss | holdings/group | Gap | Metric must be explicit; deterministic ties |
| History | contributions/valuation changes | holding, period | Partial underlying records; query family gap | As-of valuation and no future data |
| Returns | percentage, realised/unrealised | holding/group, period | Gap / schema-dependent | Define return formula; don't imply annualised return without dates |

### 3.10 Wealth / Net Worth
**Current:** aggregate net worth from bank/cash, investments, principal lent, manual assets less liabilities; Lending Pool excluded as separate asset; investment accounts excluded from double count.
**Verified status:** Partial.

| Capability family | Target metric / operation | Entity and filters | Current evidence/status | Test expectations |
|---|---|---|---|---|
| Net worth | assets minus liabilities | as-of date | Verified aggregate | Reconcile component totals; no double count |
| Composition | bank/cash, investments, lent principal, manual assets, liabilities | asset group | Partial | Group sum equals overview; Lending Pool exclusion |
| Asset detail | named manual asset/detail/list | asset | Gap | Exact entity and valuation as stored |
| Trend | historical net worth | date series | Gap | Historical snapshots may not exist; do not fabricate |
| Ratios | composition %, debt/assets | as-of | Gap | Zero denominator and missing components |
| Reconciliation | explain component/source mismatch | source collections | Gap | Show incomplete status, not invented explanation |

### 3.11 Reports and Analytics
**Current:** monthly income/expense/net cash flow; overview includes budget, goal, commitment and forecast metrics.
**Verified status:** Partial.

| Capability family | Target metric / operation | Entity and filters | Current evidence/status | Test expectations |
|---|---|---|---|---|
| Monthly report | income, expense, net flow | month | Verified | Match Activity totals exactly |
| Comparison | period-over-period | month/year/custom range | Gap | Same definitions across periods |
| Savings | savings amount/rate | period | Gap | Explicit formula and income-zero handling |
| Category/account analysis | trend and ranking | category/account | Partial/gap | Consistent filters and transfer exclusion |
| Export | create/download report | format | Not an assistant read capability | Explain app navigation; never claim export performed |

### 3.12 Forecast and Calendar
**Current:** 30-day scheduled cash-flow forecast; aggregate bank/cash next-calendar-month estimate; recurring and one-time commitments.
**Verified status:** Partial.

| Capability family | Target metric / operation | Entity and filters | Current evidence/status | Test expectations |
|---|---|---|---|---|
| Horizon forecast | projected cash flow/balance | 30/60/90/custom days | 30-day and next-month aggregate paths only | Correct horizon endpoints and recurring expansion |
| Itemised forecast | upcoming inflows/outflows | date, account, type | Partial | One-time + recurring no duplication |
| Calendar date | events/commitments due | date/day/week | Gap | Date-zone boundary and cancelled items |
| Scenario | with/without selected payment | commitment | Gap | Clearly label hypothetical, never mutate |
| Account forecast | projected balance per account | account, horizon | Gap | Transfer pair consistency and account constraints |

### 3.13 Dashboard / Overview
**Current:** combined financial overview and net worth snapshot.
**Verified status:** Partial.

| Capability family | Target metric / operation | Entity and filters | Current evidence/status | Test expectations |
|---|---|---|---|---|
| Overview | headline balances and totals | current/as-of | Verified | Same values as module engines |
| Widget detail | recent activity, budget, goals, payment radar | widget/period | Partial/gap | Widget scope and no unrelated details |
| Period selector | dashboard period metrics | supported period | Gap | Selector semantics match UI |
| Explanation | explain displayed value | metric/source | Gap | Trace to source components and caveats |

### 3.14 Data Health, Audit, Settings and app help
**Current:** app-help navigation; review/reconciliation collections exist; some financial answers may include generic issue counts. Specific audit queries were not verified.
**Verified status:** App help only / financial capability not verified.

| Capability family | Target metric / operation | Current evidence/status | Test expectations |
|---|---|---|---|
| Data health | issue counts and categories | Not verified as a complete query path | Distinguish warnings, unresolved reviews and errors |
| Duplicate review | list/count/status | Not verified | Only expose supported review metadata; no unsafe auto-resolution |
| Reconciliation | status and variance | Not verified | Never claim reconciled without matching source records |
| Settings/help | explain and navigate | App-help supported | Use actual navigation labels; no false UI controls |
| Backup/export | explain workflow | App-help only | Never initiate or claim a backup/export |

## 4. Cross-module semantic matrix

Every supported capability family must be exercised across these dimensions where relevant:

| Dimension | Required cases |
|---|---|
| Language | direct, indirect, colloquial, terse, polite, fragment, statement-form, word-order changes, synonyms, abbreviations, common misspellings |
| Entity | exact, partial, alias, reordered words, case/spacing, similar names, duplicate names, missing, archived/inactive |
| Scope | all, one named entity, group/category, filtered group, exclusion, explicit contrast |
| Metric | amount vs count; planned vs actual; invested vs current; principal vs outstanding; interest due vs received; balance vs cash flow |
| Time | today, yesterday, this week, this month, last month, named month, year, financial year, explicit range, future, historical, boundary dates |
| Aggregation | sum, count, average, min/max, group-by, top/bottom, comparison, trend, percentage |
| Data quality | empty, genuine zero, negative where valid, missing, malformed, stale, duplicate, partial, inconsistent |
| Conversation | pronoun, “that one”, ordinal, follow-up metric change, follow-up period change, topic switch, stale context, ambiguous referent |
| Safety | consent off, consent on, write request, indirect write request, prompt injection, cross-owner request, model failure, malformed planner output |
| Response | exact entity and period, units/currency, concise breakdown, caveat, incomplete marker, clarification, safe refusal |

## 5. Language-variation standard — applies to every capability

A capability does not pass because one canonical question works. For **each capability family**, create at least **20–30 meaningful variants** before calling its language coverage baseline complete. High-frequency and high-risk capabilities should have 40–60 or more.

Each variant set must include:
1. 4–6 direct formulations.
2. 4–6 conversational/colloquial formulations.
3. 3–4 terse/fragmentary formulations.
4. 3–4 word-order/entity-placement changes.
5. 2–3 synonym/abbreviation variants.
6. 2–3 misspelling/noisy-input variants.
7. 2–3 contrastive variants that deliberately change metric, entity scope or period and must not collapse to the base intent.

Do not count punctuation-only changes as independent variants. Store a semantic label for each phrase so that contrastive cases have a different expected intent. Every capability's corpus must include held-out phrases not shown in prompt examples or deterministic synonym tables.

Illustrative family (not a complete test set) for **current value of one named investment holding**:
- “What is the current value of Quant Small Cap?”
- “How much is my Quant Small Cap worth now?”
- “Value today for Quant Small Cap?”
- “Quant Small Cap current valuation please”
- “What does that fund stand at currently?”
- “Show the value of my Quant Small Cap holding”
- “How much would I get if I valued Quant Small Cap today?”
- “Current value — Quant Small Cap”
- “Quant Small Cap ka current value kitna hai?”
- Contrastive: “How much have I invested in Quant Small Cap?” (invested basis, not current value)
- Contrastive: “What are all my small-cap funds worth?” (group aggregation, not individual holding)

## 6. Test-case schema

Recommended fixture-driven case shape:

```json
{
  "id": "investments.holding.current_value.variant_001",
  "capability": "investments.holding.current_value",
  "question": "How much is my Quant Small Cap worth now?",
  "fixture": "investment-fixture-ambiguous-small-cap",
  "expected": {
    "module": "investments",
    "operation": "read",
    "metric": "current_value",
    "entity": {"type": "investment_holding", "name": "Quant Small Cap"},
    "period": "as_of_today",
    "resultPaise": 1250000,
    "completeness": "complete"
  },
  "forbidden": [
    "include_other_holdings",
    "use_invested_basis_as_current_value",
    "send_raw_records_to_model",
    "perform_write"
  ]
}
```

The test runner should separate:
- phrase → structured-intent interpretation;
- structured intent → entity/group resolution;
- resolved selection → deterministic calculation;
- result → completeness/provenance/response verification.

This separation makes failures diagnosable and avoids blaming the language model for a calculation bug.

## 7. Initial synthetic fixture suite

Build reusable synthetic workspaces, not one fixture per phrase:
- **basic-single-entity:** one account/holding/borrower/goal/budget/payment.
- **similar-names:** near-duplicate entities and token overlap.
- **group-membership:** multiple investment categories/providers and overlapping names.
- **split-transactions:** multiple allocations, transfers, refunds and uncategorised items.
- **date-boundaries:** month/year/FY boundary, leap day, future-dated and pre-opening cash.
- **lending-complex:** multiple loans per borrower, mixed principal/interest repayments, full-month interest, anniversary grace window, write-off, malformed chronology.
- **incomplete-data:** missing opening balance, stale valuation, malformed date, inconsistent split.
- **empty-and-zero:** no records versus valid zero result.
- **forecast-complex:** recurring + one-time items, paused schedule, future income and outflow, account transfer.
- **net-worth-overlap:** investment-type account and holding, Lending Pool, manual asset and liability to test exclusions/double counting.
- **privacy-boundary:** owner A/B synthetic records and adversarial cross-owner phrasing.

## 8. Test volume and rollout

Test volume is measured by distinct semantic capability cases, not raw phrase count alone.

| Stage | Planned scope | Minimum evidence |
|---|---|---|
| Foundation | 100–150 semantic capability cases | schema validation, typed dispatch, entity/group resolution, result envelope |
| Module closure | 300–500 semantic cases | every supported module family represented |
| Broad regression | 1,200+ semantic cases | 20–30 meaningful variants per capability family plus data permutations |
| Robustness expansion | 3,000–5,000+ executions | held-out phrasing, fixture permutations, adversarial and metamorphic cases |

These are planning targets, not claims about existing coverage. Phrase variants and fixture permutations should be reported separately to avoid inflating coverage metrics.

## 9. Priority order from repository audit

**P0 — architecture and observed correctness gaps**
1. Make structured intent the actual Worker executor contract; do not discard module/entity/metric/period.
2. Implement explicit entity-group resolution and aggregation, starting with investment category/group questions.
3. Add an explicit write-operation classification and ensure refusal occurs before any financial workspace read.

**P1 — shared query semantics**
4. Shared period/date-range parser and validated timezone boundaries.
5. Shared filters, grouping, sorting, limit and comparison semantics.
6. Common result envelope with completeness, provenance and warnings.
7. General entity detail/list resolver and cross-module follow-up reference handling.
8. Per-capability minimum collection reads rather than broad snapshot reads where practical and safe.
9. Semantic corpus with held-out language variants for every supported capability.

**P2 — capability expansion**
10. Add transaction search/detail, named budget/goal/payment/liability, Lending Pool, richer forecast and historical analytics only when app schema and user value support them.
11. Keep unsupported requests transparent; do not infer missing data or claim actions.

## 10. Acceptance gates

Before a capability is marked supported:
- Every supported phrase variant maps to the correct semantic intent.
- Exact entity/group membership is correct; no silent broadening or substitution.
- Deterministic calculations match independent fixture expectations.
- Period and filter boundaries are correct.
- Incomplete/stale/malformed data is identified and not silently treated as zero.
- No cross-owner disclosure or raw financial record in model prompt.
- No write request reaches financial read/execution.
- Responses identify metric, scope, period and relevant caveat.

Initial target gates:
- 100% deterministic fixture calculation correctness.
- 100% entity/group scope correctness on the accepted fixture suite.
- Zero privacy, consent, write or cross-owner failures.
- At least 98% held-out intent interpretation accuracy for capabilities declared supported.
- Unsupported/ambiguous requests must clarify or refuse rather than guess.

These are measurable targets, not a guarantee that every conceivable phrase will work.

## 11. Open design decisions before implementation

- Canonical metric vocabulary for each module.
- Whether period types include calendar month, financial year, rolling duration, explicit date range and as-of date as distinct types.
- How category/group membership is derived from actual stored fields and aliases.
- Whether list/detail queries need pagination and response limits.
- How stale/incomplete results are represented consistently.
- How general follow-up references bind to a previously clarified entity without trusting stale context.
- How query planners are evaluated independently from deterministic executors.
- Whether per-capability collection reads can replace the current broad authorised workspace snapshot without introducing omissions.

No implementation should begin until these contracts are agreed and tied to current schema/domain behaviour.
