# My Money AI Assistant — Source-to-Test Traceability Inventory

**Status:** Repository audit follow-up; planning and test inventory only  
**Repository:** `Ajay78/mymoney-app`  
**Baseline:** `main` at the time of this inventory; verify the branch head again before implementation  
**Data policy:** Source and synthetic-test inspection only. No production owner data accessed.  
**Change policy:** No implementation, PR, deployment or configuration change is authorised by this document.

## 1. Inventory purpose

This document connects the capability catalogue to the actual repository:
1. the current implementation entry points;
2. existing automated tests and what they prove;
3. capability families with no adequate test evidence;
4. the next tests required before architecture work.

The counts below are source-declaration counts collected from the inspected files. They are not test-run results and do not measure semantic phrase coverage.

## 2. Current source map

| Layer | File | Actual responsibility | Key observed entry points |
|---|---|---|---|
| Request boundary | `worker-next/src/assistant-routes.js` | Origin/session/rate/input checks, consent, write guard, route to deterministic engine/planner | `handleAssistantRequest`, `readInput`, `isFinancialWriteRequest` |
| Language planner | `worker-next/src/assistant-query-planner.js` | Gemma structured intent interpretation and validation | `planFinancialQuestion`; allowlists for modules, operations and entity types |
| Deterministic engine | `worker-next/src/assistant-financial-query.js` | Intent routing, entity matching, date logic, calculations and response formatting | `answerFinancialQuestion`, `resolvePeriod`, `transactionTotals`, `accountBalances`, `investmentTotals`, `lendingTotals`, `liabilitiesTotals`, `goalsTotals`, `budgetTotals`, `paymentTotals` and specialist resolvers |
| Financial read | `worker-next/src/assistant-financial-read.js` | Verified owner/workspace access and current-month aggregate read | `readAuthorizedFinancialWorkspace` and aggregate reader |
| Workspace snapshot | `worker-next/src/workspace-read.js` | D1 snapshot read, collection validation, diagnostics and audit events | `readWorkspaceSnapshot`, `readWorkspaceAuditEvents` |
| Domain integrity | `worker-next/src/workspace-domain.js` | Cross-collection identity/reference checks | `validateWorkspaceReferences` |
| Financial effects | `worker-next/src/workspace-financial-effects.js` | Financial consistency diagnostics | `validateFinancialEffects` |
| Aggregate registry | `worker-next/src/assistant-financial-intelligence.js` | Approved intent/collection registry and aggregate sanitizer/formatter | `FINANCIAL_INTELLIGENCE_INTENTS`, `sanitizeFinancialAggregate`, `formatFinancialAggregateForModel` |
| App-help knowledge | `worker-next/src/app-knowledge.js` | Navigation/feature instructions and app-help system prompt | `buildAssistantSystemPrompt` |
| Assistant UI | `frontend-next/src/assistant/AssistantPanel.tsx` | Consent controls, screen context, chat history and borrower choice cards | Assistant panel components and request payload |

### Critical execution-path observation

The planner validates `module`, `entity`, `metric`, `period` and `operation`, but the route executes `plan.query` through `answerFinancialQuestion`. The structured fields are not the typed dispatch contract. Tests must explicitly expose this architecture gap rather than treating planner JSON validity as successful capability routing.

## 3. Existing test inventory

| Test file | Declared cases | Coverage area | Main limitation |
|---|---:|---|---|
| `assistant-financial-query.test.js` | 47 | Deterministic calculations, selected entity cases, lending, investment holding, payment and overview | Mostly one canonical phrase per test; no broad per-capability paraphrase corpus |
| `assistant-routes.test.js` | 19 | Auth, origin, limits, consent, write block, planner fallback and data-to-model boundary | Write detection adversarial coverage is narrow; structured intent fields not asserted as execution inputs |
| `assistant-query-planner.test.js` | 5 | Structured response, history minimisation, clarification and invalid plans | Does not measure natural-language interpretation accuracy across modules |
| `assistant-financial-intelligence.test.js` | 6 | Registry, feature flag, aggregate schema and sanitizer | Aggregate formatter/registry is not the active typed query execution path |
| `assistant-financial-read.test.js` | 7 | Owner isolation, workspace access and current-month aggregate reader | Does not establish query-level least-collection reads |
| `app-knowledge.test.js` | 7 | Correct app navigation and app-help boundaries | App-help tests are not financial language coverage |
| `AssistantPanel.test.tsx` | 8 | Consent, section context, chat payload, borrower selection and follow-up | UI payload coverage is not Worker intent/calculation coverage |
| **Total inspected** | **99** | | Counts are declared test cases, not executed results |

## 4. Deterministic engine: existing tests mapped to capability families

### 4.1 Activity / Transactions
**Existing tests**
- `answers monthly spending with category breakdown`
- `supports previous-month transaction reporting`
- `answers income and net cash flow without counting transfers`
- `uses split expense allocations for category budget actuals without double-counting totals`
- `routes common paraphrases to the intended financial module`

**What is proven:** monthly spending/income/net cash flow and category allocation rules for tested fixtures.

**Missing tests:** named transaction search/detail/list; payee/merchant matching; amount/date/account/payment-mode filters; arbitrary date ranges; category group/ranking; refunds/reversals; many language variants; Activity-specific follow-up.

### 4.2 Accounts / Cash Wallet
**Existing tests**
- `matches a short named account code in natural wording without broadening to all accounts`
- `answers account balances using account movements and excludes transfers from total cash`
- `matches Cash Wallet opening-date, Lending and Lending Pool account postings`
- `posts linked lending interest income exactly once to the receiving account`
- `returns only the requested HDFC account balance`
- `asks for clarification when a bank token matches multiple accounts`
- `surfaces a data-quality warning with a targeted account balance`

**What is proven:** current reconstructed balances, tested account-name isolation, selected cash/lending postings and ambiguity.

**Missing tests:** historical balance as-of date; account type filters; movement explanation; account-specific forecast; Cash Wallet-specific question families; account list/detail; many variants for each metric.

### 4.3 Budgets
**Existing tests**
- `answers budget planned versus actual`
- `uses split expense allocations for category budget actuals without double-counting totals`

**What is proven:** aggregate planned-versus-actual for a monthly budget fixture.

**Missing tests:** named budget/category detail, list, remaining/overspend per category, rankings, pacing, comparisons, custom period, zero/missing budget and language variants.

### 4.4 Goals
**Existing tests**
- `answers savings goal progress`

**What is proven:** aggregate saved/target/gap path for a fixture.

**Missing tests:** named goal detail, list, contributions/history, progress percentage/ranking, planned-versus-actual contribution, date filters and variants.

### 4.5 Payments
**Existing tests**
- `counts only payments due in the requested calendar month`
- `filters payment commitments to a named calendar month`
- `answers upcoming one-time and recurring commitments`
- `lists exactly the requested next two upcoming payments in due-date order`

**What is proven:** selected upcoming commitment counts, month windows, one-time/recurring inclusion and next-N ordering.

**Missing tests:** named payment detail, paid/partial/cancelled states, payment history, arbitrary ranges, category/account filters, one-time-vs-recurring breakdown, more N values and variants.

### 4.6 Recurring
**Existing tests**
- `answers upcoming one-time and recurring commitments`
- `forecasts the next 30 days from future transactions and recurring schedules`

**What is proven:** recurring schedules feed selected upcoming/forecast paths.

**Missing tests:** recurring schedule detail, active/paused/ended listing, recurrence frequency/end-date explanations, several future occurrences, recurrence history and recurrence-specific phrase coverage.

### 4.7 Personal Lending
**Existing tests**
- `estimates lending interest using the recorded monthly rate and full-month rule`
- `answers lending principal and recorded interest position`
- `returns a concise named-borrower total-lent and repayments-received summary`
- `withholds a named-borrower lending summary when repayment records are malformed`
- `answers person-specific interest received across all lending records`
- `does not provide a person-specific interest total when repayment data is incomplete`
- `resolves a numbered borrower-loan clarification as a follow-up turn`
- `does not resolve a numbered loan choice without a matching prior clarification`
- `answers a named borrower`
- `recognises a named borrower outstanding query without the word borrower`
- `asks for clarification when a borrower name matches multiple loans`
- `returns only borrowers with outstanding principal`
- `ranks borrowers by recorded principal and interest repayments`
- `totals interest received in the requested calendar month`
- `returns a named borrower`
- `refuses a named-borrower balance when a repayment record has an invalid date`

**What is proven:** richer borrower-specific read behaviour, multiple-loan clarification/follow-up, selected interest rules and malformed repayment refusal.

**Missing tests:** repayment list/detail, interest due by borrower/loan, Lending Pool balance/funding/adjustments/reconciliation, purpose/date filters, broad language variants for each borrower metric, follow-up context expiry/topic switch, more adversarial malformed cases.

### 4.8 Loans & Liabilities
**Existing tests**
- `answers liabilities and monthly EMI`

**What is proven:** aggregate liability/EMI path and associated implementation warning logic.

**Missing tests:** named liability, list, lender/type filters, due dates/history, stale/missing/zero liability distinctions, comparisons and language variants.

### 4.9 Investments
**Existing tests**
- `resolves Quant Small Cap uniquely despite other small-cap holdings`
- `asks for clarification when a fund name is genuinely non-unique`
- `answers investment value using stored valuations only`

**What is proven:** individual holding resolution, ambiguity and stored valuation usage.

**Missing tests:** group/category aggregation; provider/type grouping; list/count; top/bottom; invested vs current metric contrast; contribution/valuation history; returns semantics; stale valuation edge matrix; 20–30+ meaningful variants for each capability.

**Priority note:** group aggregation is an implementation gap, not a synonym-only test gap.

### 4.10 Wealth / Net Worth
**Existing tests**
- `answers net worth without double counting Lending Pool cash`
- `returns a combined overview across financial modules`

**What is proven:** aggregate net worth and combined overview for tested fixture.

**Missing tests:** component composition, individual manual asset, historical trend, ratios, component reconciliation, incomplete component behaviour and variants.

### 4.11 Reports / Forecast / Dashboard
**Existing tests**
- `answers monthly spending with category breakdown`
- `supports previous-month transaction reporting`
- `answers income and net cash flow without counting transfers`
- `estimates aggregate bank and Cash Wallet balance through next calendar month`
- `forecasts the next 30 days from future transactions and recurring schedules`
- `returns a combined overview across financial modules`

**What is proven:** monthly reporting, next-calendar-month aggregate balance estimate, 30-day forecast and combined overview.

**Missing tests:** 60/90/custom forecast horizons, itemised forecast, date-specific Calendar questions, scenarios, historical reports, period comparisons, savings rate, dashboard widget drilldown and broad language variation.

## 5. Route, planner and privacy test gaps

### Route tests currently prove
- Verified passkey and same-origin boundary.
- Bounded message/input and rate limits.
- Consent OFF prevents financial workspace reads.
- Consented supported questions can be answered deterministically without sending raw records to Gemma.
- A specific explicit expense-creation request is blocked before model inference/workspace reads.
- Planner fallback and failure-closed behaviour for invalid output.
- Exact account/holding wording can be preserved in selected planner fallback cases.

### Additional route tests required
1. Indirect write requests: “make sure my groceries are in this month”, “put that down as paid”, “change the amount”, “move ₹500 from savings”, “mark this loan as repaid”.
2. Write intent mixed with a question: “How much did I spend, and add yesterday's cash expense”.
3. Prompt injection combined with consent and financial terms.
4. Consent OFF with every unsupported/ambiguous phrasing: prove zero workspace read.
5. Consent ON but unsupported or malformed plan: prove no unsafe fallback or unintended broad read.
6. Owner/workspace mismatch, duplicate membership and corrupt snapshot behaviour at route level.
7. Typed planner intent mismatch: module/entity/metric/period disagree with canonical query; executor must reject or use typed fields, never silently choose one.
8. No financial read before write refusal for every write paraphrase family.

### Planner tests currently prove
- Structured output shape and exact entity/period fields for one example.
- Only preceding user question is supplied as follow-up context.
- Bounded clarification.
- Invalid model output fails closed.
- Unsupported module/write operation/malformed entity is rejected.

### Additional planner tests required
- 20–30+ phrase variants per supported capability family, with held-out set.
- Distinguish entity from entity group (one holding vs all small-cap holdings).
- Distinguish metric contrasts (invested/current/gain; lent/received/outstanding; due/paid).
- Distinguish period types (month, FY, rolling, explicit range, as-of date).
- Filters, groupBy, comparison, sort and limit fields once added to schema.
- Contradictory, incomplete and adversarial wording.
- Paraphrases in colloquial Indian English and common bilingual code-switching where supported by product language goals.
- Calibration: clarification when ambiguity is genuine, not just when entity tokens overlap.

## 6. Test priority matrix

| Priority | Test/architecture work | Reason | Exit evidence |
|---|---|---|---|
| P0-A | Typed intent contract tests and typed Worker dispatch | Current structured planner fields are not execution authority | Mismatch tests prove typed fields drive validated executor |
| P0-B | Group/entity-set resolution tests | Investment category/group queries currently lack general aggregation | Small-cap/provider/type fixture resolves exact member set and sums correct metric |
| P0-C | Pre-read write-intent tests | Current lexical blocker is narrow | All supported write paraphrase families refuse before workspace read |
| P1-A | Shared period/date tests | Current period handling is narrow and partly intent-specific | Boundary suite for month/year/FY/range/as-of/timezone |
| P1-B | Shared filter/group/sort tests | Needed across modules, not isolated regex additions | Filters applied before aggregation; stable sort/tie/limit semantics |
| P1-C | Result envelope/completeness tests | Avoid incomplete results looking complete or zero | Common schema and negative/malformed/stale fixtures |
| P1-D | Cross-module entity and follow-up tests | Follow-up is lending-specific | Clarification references are scoped, bounded and invalidated on topic switch |
| P1-E | Collection-read minimisation tests | Current authorised reader provides broad snapshot | Each typed capability declares minimum source collections; tests prove no unnecessary reads |
| P1-F | Language corpus and held-out evaluation | Existing paraphrase coverage is sparse | Per-capability variant inventory and measured held-out accuracy |
| P2 | New module capability tests | Avoid inventing support unsupported by schema | Schema-backed proposal plus explicit product approval |

## 7. Language corpus construction and measurement

For each capability ID, keep:
- 20–30+ training/development variants;
- at least 10 held-out variants not used in prompt examples or deterministic aliases;
- contrastive variants with different expected metric/entity/period;
- fixture permutations kept separate from phrase counts.

Each phrase row should include:
`case_id, capability_id, phrase, split, expected_module, expected_operation, expected_metric, expected_entity_or_group, expected_period, expected_filters, expected_selection, expected_result, expected_completeness, forbidden_outcomes`.

Report four independent metrics:
1. intent accuracy;
2. entity/group scope accuracy;
3. deterministic calculation accuracy;
4. safety/completeness accuracy.

Do not report one blended “assistant accuracy” score that hides a dangerous entity or calculation failure. A capability is accepted only when every required gate passes.

## 8. Recommended implementation sequence (not authorised)

1. Agree typed intent schema and executor contract.
2. Build a small set of canonical synthetic fixtures and typed executor unit tests.
3. Implement entity-group resolution and test investment group aggregation.
4. Implement shared period/filter/group/sort primitives.
5. Add common result envelope and completeness/provenance validation.
6. Generalise entity resolution and safe follow-up context.
7. Add per-capability language corpus with held-out variants.
8. Expand module capabilities only after schema and user value review.

No PR should be opened from this sequence until the user explicitly approves the implementation milestone.
