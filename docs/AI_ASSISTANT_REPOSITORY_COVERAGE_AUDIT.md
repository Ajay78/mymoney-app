# My Money AI Assistant — Repository Coverage Audit

**Audit status:** Phase 0 repository audit — initial complete code-level map  
**Repository:** `Ajay78/mymoney-app`  
**Audited baseline:** `main` after roadmap commit `b17fcdd0129591a22cc0fe0926c7dec5774d821e`  
**Scope:** Assistant app-help and consent-gated read-only financial intelligence  
**Data policy:** Source-code and synthetic-test audit only. No live owner financial records were accessed.

## 1. Executive findings

The repository has a meaningful read-only financial foundation, but it is not yet a general natural-language financial query system.

Verified architecture:
- `assistant-routes.js` authenticates a verified passkey session, checks same-origin, rate limits requests, blocks some explicit write requests, and gates financial reads behind per-message consent and a feature flag.
- With financial consent enabled, the Worker first tries the original user wording against `answerFinancialQuestion`. If that returns no answer, Gemma produces a structured intent plus a canonical query. The route then executes the canonical query through the same deterministic engine.
- `assistant-financial-read.js` resolves exactly one owner workspace and reads an authorised workspace snapshot. Raw records remain inside the Worker.
- `assistant-financial-query.js` owns deterministic calculations and specialised entity handlers.
- `assistant-query-planner.js` validates the outer structure of Gemma's plan.
- Existing tests cover a useful set of financial calculation and safety cases, but language-variation coverage is very small relative to the app's likely query space.

**Most important architectural gap:** the planner returns `module`, `entity`, `metric`, `period` and `operation`, but the route currently uses only `plan.query` for execution. The structured fields are validated but are not the actual Worker execution contract. This leaves the canonical-query bridge and phrase/keyword-based deterministic router as the operational bottleneck.

**Confirmed example gap:** investment holding detail resolution is implemented for an individual holding. It does not implement category/group aggregation such as “total invested across all small-cap funds”. The current token matcher can see several similarly matching holdings and return a clarification instead of calculating the requested group total. This aligns with the observed production failure and is a capability gap, not merely a missing synonym.

No code changes or implementation PRs are recommended until this map is reviewed and the capability contract is agreed.

## 2. Repository inventory and evidence

| Responsibility | Source | What is present |
|---|---|---|
| Request routing, auth, consent, feature gate | `worker-next/src/assistant-routes.js` | Same-origin, verified session, rate limits, per-message financial consent, write-request block, original-query attempt, planner fallback |
| Natural-language planner | `worker-next/src/assistant-query-planner.js` | Gemma structured intent JSON, allowed module/entity/operation checks, bounded previous-user-question context |
| Planner tests | `worker-next/src/assistant-query-planner.test.js` | Structured response, follow-up context minimisation, clarification, invalid output, unsupported operation/module/entity |
| Financial calculations and routing | `worker-next/src/assistant-financial-query.js` | Date/money helpers, module calculations, regex intent selection, targeted entity handlers, list handling |
| Financial query tests | `worker-next/src/assistant-financial-query.test.js` | 46 test cases at audit time, including one 11-example module paraphrase loop |
| Owner workspace read | `worker-next/src/assistant-financial-read.js` | Verified owner-only workspace resolution and authorised full snapshot; a separate current-month expense aggregate reader also exists |
| Workspace collections | `worker-next/src/workspace-read.js` | 24 registered record collections and workspace snapshot validation |
| Workspace relationship validation | `worker-next/src/workspace-domain.js` | Structural references and identity validation |
| Financial effect validation | `worker-next/src/workspace-financial-effects.js` | Financial consistency diagnostics |
| Financial aggregate allowlist | `worker-next/src/assistant-financial-intelligence.js` | Intent-to-collection registry and aggregate sanitizer/formatter |
| Aggregate registry tests | `worker-next/src/assistant-financial-intelligence.test.js` | Feature flag, registry, aggregate allowlist and sanitizer tests |
| Route tests | `worker-next/src/assistant-routes.test.js` | Auth/origin/limits, consent, no-record-to-model checks, write refusal and planner fallback |
| App-help knowledge | `worker-next/src/app-knowledge.js` | Canonical navigation and feature help content |
| App-help knowledge tests | `worker-next/src/app-knowledge.test.js` | Source-backed help knowledge checks |
| Assistant UI | `frontend-next/src/assistant/AssistantPanel.tsx` | Consent controls, screen context opt-in, chat, follow-up history and lending choice cards |
| Assistant UI tests | `frontend-next/src/assistant/AssistantPanel.test.tsx` | UI consent, request payload, follow-up and loan choice behaviour |

### Workspace record collections

`WORKSPACE_COLLECTIONS` currently registers:
- `accounts`, `transactions`, `cashAdjustments`, `reconciliations`
- `cashLegacyReviews`, `dataHealthReviews`, `duplicateReviews`
- `lendingLoans`, `lendingPoolFunds`, `lendingPoolAdjustments`, `lendingPoolReconciliations`
- `budgets`, `goals`, `goalEntries`
- `recurringTemplates`, `recurringOccurrences`, `paymentCommitments`
- `investmentHoldings`, `investmentValuations`, `investmentContributions`, `investmentBasisAdjustments`
- `liabilities`, `manualAssets`

A collection being present in the workspace does not mean the assistant can answer questions about it. The current calculation engine does not visibly query every collection for every intent. For example, reconciliation/review collections are not exposed as assistant query capabilities in the audited engine.

## 3. Current request path

1. Request reaches `POST /api/assistant/chat`.
2. Route validates environment, method/path, exact origin and client IP.
3. Per-IP minute limit is checked.
4. Verified passkey session is required.
5. Input is bounded; history is limited to the last two accepted turns.
6. Per-owner daily limit is checked.
7. A narrow leading-verb pattern blocks some explicit create/edit/delete requests.
8. When financial consent and feature flag are both enabled:
   - ordinal lending follow-up handling is attempted;
   - untouched user wording is sent to deterministic `answerFinancialQuestion`;
   - if unsupported, Gemma planner is called with current question and only the most recent prior user question;
   - if the planner returns a clarification, it is returned without another financial read;
   - otherwise only the canonical query string is sent to the deterministic engine.
9. Without financial consent, the route runs the app-help model path with the documented navigation knowledge and optional allowlisted section label.

### Important observations

- Structured planner fields are not passed to a typed Worker executor. They currently serve as validated metadata around a canonical query string.
- Deterministic matching is attempted before Gemma, which protects some named-entity cases from planner rewriting but also means current regex/token matching remains a first-class router.
- The route's explicit write blocker is a leading-verb pattern, not a general structured operation classifier. The planner's read-only operation validation occurs later. This needs a dedicated adversarial test audit; do not infer that every possible write paraphrase is blocked.
- The planner prompt says to resolve follow-ups using the immediately preceding user question. It does not receive the assistant's preceding clarification content. The UI sends two turns, but planner code selects only the most recent prior user turn.
- The ordinal lending follow-up path is separately handled by deterministic Worker logic using the two-turn history. Other modules do not yet have a general follow-up reference resolver.
- `assistant-financial-intelligence.js` defines an aggregate allowlist and formatter. The current financial route imports the registry's feature flag and collection list; the inspected route does not use the aggregate formatter as the response path. This registry should be reconciled with the live query execution architecture before it becomes the capability catalogue.

## 4. Current capability map by module

Status meanings:
- **Implemented:** a deterministic answer path exists and has focused tests.
- **Partial:** some intents or entity scopes exist, but material user-facing query families are missing.
- **Not verified:** collection/module exists but the assistant capability is not established by inspected code/tests.
- **Unsupported in current engine:** no matching general query path was found in the audited implementation.

| Module | Implemented capability | Missing / partial capability | Audit status |
|---|---|---|---|
| Activity / Transactions | Monthly expense total with top categories; monthly income/expense/net cash flow; split allocations handled for category actuals; transfers excluded from income/spend | Named transaction search/detail; transaction lists; filter by account/category/payment mode/amount/date; category-specific totals outside budget matching; merchant/payee search; multi-period reports; transaction explanation | **Partial** |
| Accounts | Aggregate reconstructed account balances; named account balance; duplicate-token clarification; opening balance and supported transaction/transfer/cash adjustment/lending/pool effects; data-quality warnings | Account list/detail beyond balance; account type/category filters; period-end historical balance; account-specific future projection; compare accounts; balance movement explanation; cash wallet-specific query families | **Partial** |
| Budgets | Monthly planned vs matching-category actual total; split allocations avoid double-counting | Named budget/category detail; list budgets; remaining/overspend per category; ranking; historical comparison; custom period; budget pacing/forecast | **Partial** |
| Goals | Aggregate saved amount, target and remaining gap using dated goal ledger | Named goal detail; goal list; individual contribution history; goal progress percentage/ranking; planned monthly contribution vs actual; goal-specific period comparisons | **Partial** |
| Payments | Upcoming commitments/occurrences/templates; due total/count; current/next/named month date window; next N upcoming items | Named payment detail; paid/partial/cancelled status queries; payment history; custom date range; separate one-time vs recurring breakdown; category/account grouping; exact payment count for arbitrary filters | **Partial** |
| Recurring | Active recurring income/expense schedules used for upcoming commitments and 30-day forecast; next due data | Named recurring reminder detail; schedule frequency/interval/end-date explanation; paused/active lists; next several occurrences; recurrence-specific history and comparisons | **Partial** |
| Personal Lending | Overall principal/interest position; named borrower outstanding; borrower multi-loan clarification and ordinal selection; named borrower principal lent/repayments received; person-specific interest received; interest by month; borrowers with outstanding principal; highest repayment ranking | Full loan detail and repayment list; borrower filters/grouping/ranking across more metrics; interest due per borrower/loan; pool balance/funding/adjustments/reconciliation; purpose/date filters; principal-only vs total cash repayment ranking options; general follow-up context | **Partial** |
| Loans & Liabilities | Aggregate recorded outstanding liability and monthly EMI; stale balance warning | Named liability detail; liability list and per-liability EMI; historical balance changes; due dates/payment history; lender/provider filters; liability categories; forecast integration at item level | **Partial** |
| Investments | Aggregate active portfolio invested basis/current stored value/gain-loss; individual holding matching/detail; valuation date and stale warning; no live market dependency | Category/group aggregation (e.g. all small-cap funds); named holding invested-only vs current-only metric selection; holdings list/breakdown; provider/type filters; top/bottom/ranking; contribution history; valuation history; date/as-of comparisons; return percentage and realised/unrealised distinction | **Partial — high-priority gap** |
| Wealth / Net Worth | Aggregate net worth from bank/cash, investments, principal lent, manual assets and liabilities; Lending Pool excluded as separate asset; investment accounts excluded from double count | Asset-group detail; individual manual asset; historical net-worth series; composition percentages; trends; user-selected inclusion rules; source reconciliation/explanations | **Partial** |
| Reports / Analytics | Monthly income, expenses and net cash flow; overview includes budget/goal/commitment/forecast metrics | General Reports tab semantics; spending-analysis drill-down; arbitrary period and comparisons; category/account trend; savings rate; investment/lending reporting by period; report export requests are not assistant actions | **Partial** |
| Forecast / Calendar | 30-day scheduled cash-flow forecast; aggregate bank/cash next-calendar-month estimate; recurring and one-time scheduled commitments | 60/90-day horizons; custom horizon; calendar date drill-down; itemised forecast; scenario assumptions; account-specific projected balance; handling and explanation of uncertain schedules | **Partial** |
| Dashboard / Overview | Combined financial overview and net worth snapshot | Dashboard widget-level questions, period selector semantics, recent activity, payment radar explanations, six-month chart queries | **Partial** |
| Data Health / Audit | Workspace diagnostics may be attached to financial answers as a general issue count; separate data-health collections exist | Querying specific health findings, duplicate reviews, audit history and reconciliation state through assistant | **Not verified / effectively unsupported** |
| Settings / Backups | App-help navigation knowledge only | No financial assistant data query capability; assistant should continue to guide rather than inspect backup contents or trigger restore/export | **App-help only** |

### Key implementation details behind the map

- `chooseIntent` is a priority-ordered regex classifier for a limited set of high-level intents: overview, net worth, projected balance, investments, lending, liabilities, budgets, goals, forecast, payments, accounts, income and spending.
- `chooseListIntent` supports names-only lists for borrowers, accounts, investments, liabilities, goals, budgets, payments, recurring items and manual assets. It deliberately rejects many metric words to avoid confusing list requests with numeric queries.
- Targeted helpers implement borrower outstanding, borrower summaries, borrower interest, lending rankings, individual investment holding matching, individual account balance and next-N payment list.
- Investment matching tokenises a query and candidate holding names, scores token coverage and clarifies on ties. There is no group/category aggregation step before this individual holding resolver.
- Period parsing in the general engine supports explicit `YYYY-MM`, last/previous/prior month, and otherwise defaults to the current month. Payment-specific end-date parsing supports this/current month, next month, named month-year and `YYYY-MM`. Arbitrary date ranges and financial-year parsing were not found in the inspected path.
- Forecast calculation defaults to 30 days; projected aggregate bank/cash balance uses the end of the next calendar month.
- Liability calculation reads stored outstanding and EMI amounts, and flags stale snapshots older than 90 days.
- Investment calculation uses stored valuations and flags valuations older than 90 days.
- Lending calculation applies the app's monthly/anniversary rules and separates principal, received interest, accrued interest and write-offs.

## 5. Existing test coverage — measured at audit time

| Test file | Observed coverage |
|---|---|
| `assistant-financial-query.test.js` | 46 `it(...)` cases. Includes monthly totals, balances, cash treatment, budgets, goals, payments, forecast, investment detail, lending, liabilities, net worth, lists, ambiguity and data quality. One paraphrase test contains 11 representative module phrases. |
| `assistant-query-planner.test.js` | 5 cases: structured intent, minimal prior-user-question context, clarification, invalid JSON, unsupported module/write/malformed entity. |
| `assistant-routes.test.js` | 17 cases: auth, origin, limits, screen context, consent, deterministic financial path, write blocker, production flag, planner fallback and preservation of selected original query scope. |
| `assistant-financial-intelligence.test.js` | 6 cases: flag, registry, aggregate sanitization and invalid/incomplete/raw-record rejection. |
| `assistant-financial-read.test.js` | Exists; owner-scoped read and aggregate reader require separate coverage review. |
| `app-knowledge.test.js` | Exists; app-help knowledge tests are separate from financial-query understanding. |
| `AssistantPanel.test.tsx` | UI-level consent, section context, chat payload, loan choice and follow-up tests; not a financial query language corpus. |

Counts above are source-level test declarations observed in the files, not a claim that every test was executed during this audit.

### Variation coverage conclusion

Current language coverage is not yet “dozens of variants per capability”. The financial query suite has one compact 11-phrase cross-module paraphrase table. Most other tests use one canonical phrase for a behaviour. The planner tests mostly validate schema and safety, not model semantic accuracy across held-out paraphrases.

The roadmap requirement therefore remains open: build at least 20–30 meaningful semantic variants per capability/intent family as a starting floor, and expand high-risk capabilities further. Each variant must be labelled by expected structured intent, not merely counted as a different string.

## 6. Architectural gaps and risks

### P0 — typed intent is not the execution contract
The planner's structured `module/entity/metric/period/operation` values are validated but discarded by the route after extracting `query`. The Worker re-runs regex and token heuristics on canonical text. This is the clearest mismatch between the intended architecture and the current implementation.

**Recommendation:** define a typed, versioned query-plan schema and a capability registry that maps each allowed tuple (module, metric, entity scope, aggregation, filters, period) to a deterministic executor. Validate all fields and reject unsupported combinations. Keep canonical query only as diagnostic/compatibility metadata, not the source of execution semantics.

### P0 — aggregation scope and metric are not first-class
The current investment resolver is entity-detail oriented. Group phrases such as “all small-cap funds” need a category filter followed by aggregation. Current planner metric is not used by the executor, so “invested amount” and “current value” are not reliably separated by typed execution.

**Recommendation:** implement reusable selection → filter → aggregate/group → verify primitives, with domain-specific metrics and explicit metric semantics. Do not infer group-vs-single entity from a tie in individual name matching.

### P1 — phrase-based intent routing remains brittle
Regex intent classification and specialist regex helpers overlap. A phrase may hit an earlier module rule or a specialised helper. New paraphrases can still fail even though the high-level intent contract has been added.

**Recommendation:** use model interpretation to produce typed intent; Worker validates and resolves canonical entities and runs a registered executor. Keep deterministic direct paths as safe fast paths only when their intent is unambiguous and they share the same capability contract.

### P1 — date model is narrow
General period resolution covers current month by default, explicit `YYYY-MM` and previous month. Arbitrary date ranges, financial year, rolling windows and many relative periods are not a general shared capability.

**Recommendation:** centralise date interpretation into validated `startDate/endDate/timezone/asOfDate` values and test month/year boundaries, financial year, leap years and India timezone.

### P1 — uneven entity and drill-down coverage
Lending has the richest named-person support. Account and investment have single-entity helpers. Budgets, goals, liabilities, payments and assets are largely aggregate/list-level. Follow-up ordinal selection is lending-specific.

**Recommendation:** shared entity-resolution and conversation-reference contracts with module-specific exact match rules, ambiguity thresholds and supported detail executors.

### P1 — broad full-snapshot read
The authorised reader loads all registered workspace collections for a supported financial query. This is owner-scoped and consent-gated, and records remain in the Worker, but it is broader than a minimum-data query plan.

**Recommendation:** after typed execution is established, make the executor declare required collections per capability and read only the required data. Preserve a consistent snapshot and existing owner/access validation.

### P1 — answer verification and provenance
Calculations use deterministic integer-paise arithmetic and several incomplete/stale warnings, but result provenance is not a uniform typed contract. Some targeted handlers return no warnings or only simple text. A common post-calculation verification layer is not evident.

**Recommendation:** return a typed result with metric, selected scope, period/as-of date, amount/unit, completeness, warnings, source collections and calculation version. Verify invariants and reconcile grouped subtotals before formatting.

### P1 — write-intent guard is lexical
The route's early write blocker covers a narrow leading-verb grammar. Planner operations are read-only, but planner is reached only after direct deterministic matching and is not a universal semantic write classifier.

**Recommendation:** test indirect write requests, polite/conditional phrasing, multilingual or colloquial wording, multi-action prompts and prompt injection. Ensure unsupported/write intents cannot cause financial reads before refusal.

### P2 — unused or partially integrated aggregate registry
The financial aggregate registry and sanitizer are not the actual typed executor contract in the inspected route. Its 12 intents are broad aggregate labels, while the query engine has additional specialised intents. The two catalogues can drift.

**Recommendation:** reconcile to one source-of-truth capability registry, or explicitly document distinct purposes and enforce parity tests.

### P2 — data-quality consistency
Some calculations surface incomplete/stale warnings; some targeted handlers return a plain clarification or result with no common completeness metadata. Diagnostics may be included as a generic count rather than mapped to the requested metric's affected records.

**Recommendation:** standardise completeness and exclusion reasons per result, without disclosing unrelated records.

## 7. Coverage gaps by shared capability

| Shared capability | Current state | Needed |
|---|---|---|
| Intent classification | Regex first, Gemma structured planner fallback | Typed plan as the execution contract |
| Entity resolution | Separate helper logic for borrower/account/holding | Shared canonical entity resolver with module adapters |
| Group/category selection | Limited; no investment category aggregation | Explicit entity group and filter semantics |
| Aggregation | Some module-specific totals/rankings | Shared sum/count/avg/min/max/group/rank/compare primitives |
| Metric semantics | Embedded in individual functions and phrases | Typed metric catalogue with definitions and units |
| Period/date parsing | Limited month handling and fixed forecast horizons | Shared validated date-range and timezone resolver |
| Sorting/limits | Specialised borrower ranking and next-N payments | General deterministic sort/top-N with tie policy |
| Follow-up context | Two-turn input; lending ordinal resolver | General safe entity/metric/period reference resolution |
| Completeness/provenance | Some warnings; non-uniform result | Typed result envelope and verification |
| Query collection minimisation | Full workspace snapshot | Capability-declared minimum collection reads |
| Natural-language variants | One 11-phrase cross-module table plus individual examples | 20–30+ semantic variants per capability family, held-out set |
| Privacy/write safety | Strong core consent/owner/read-only controls; lexical write blocker | Broader adversarial tests and no-read-before-refusal guarantee |

## 8. Priority order recommended from evidence

1. **P0: Capability inventory and typed intent/execution contract.** Close the gap between planner schema and Worker executor.
2. **P0: Generic entity-group and aggregation semantics.** Fix the observed small-cap group failure at capability level.
3. **P1: Shared period/filter/group/sort model.** Avoid each module reinventing partial parsing.
4. **P1: Shared result verification and completeness/provenance.**
5. **P1: Expand entity/detail and conversation follow-up coverage across modules.**
6. **P1: Minimum-data collection reads based on executor declarations.**
7. **P1: Build semantic language-variation corpus and held-out evaluation.**
8. **P2: Expand unsupported module capabilities only when supported by the app's actual data and user value.**

## 9. Proposed next audit/implementation artefacts

Before implementation:
- Review this map against the roadmap and agree capability definitions.
- Build a detailed capability catalogue at metric/operation/filter level (not only module level).
- For every supported capability, author 20–30+ meaningful paraphrases and contrastive cases; add more for Lending, Investments, Accounts and write/safety paths.
- Build synthetic data fixtures that cover duplicates, similar names, multiple loans, group categories, missing/stale values, future records, split allocations, linked records and invalid references.
- Add a test matrix that records expected structured intent, expected selected entity IDs/group, expected period, expected calculation, completeness and safety outcome.
- Keep held-out paraphrases separate from prompt tuning.
- Only then propose a coherent implementation PR addressing the shared architectural gaps.

## 10. Boundaries

This audit does not access production financial data, change Worker/Pages/D1 configuration, deploy anything, alter user records or author implementation code. It does not claim that untested functionality is absent from every possible UI flow; it reports what is evidenced in the audited assistant path and test files. Any uncertain capability is marked partial or not verified rather than assumed.

**Current decision:** roadmap documented; repository audit completed at code-path and test-inventory level; no implementation PR created.

## 11. Documentation consistency finding

Two existing assistant documents do not reflect the later production financial-intelligence rollout recorded in the current project history:
- `docs/AI_ASSISTANT_DEVELOPMENT_WORKFLOW.md` still describes Stage 2 as in implementation and the assistant as app-help-only in its current status section.
- `docs/AI_ASSISTANT_STAGE3_READ_ONLY_INTELLIGENCE.md` still describes the Stage 3 implementation as staging-only and says production financial access has not been activated.

The project history records that the production Stage 3 flag was enabled in PR #403 and the user subsequently tested production reconstructed account balances successfully. Treat these two documents as stale status documentation, not as evidence that production financial intelligence is disabled. Reconcile them as part of a later consolidated documentation update after this capability audit is reviewed; do not make production changes as part of that cleanup.
