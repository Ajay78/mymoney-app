# My Money AI Assistant Roadmap

**Status:** Living roadmap — discovery and audit first  
**Scope:** Read-only financial intelligence and app assistance  
**Implementation policy:** Staging-first; no production changes without explicit approval.

## 1. Purpose

Build a dependable natural-language assistant for My Money that understands what the owner means across every supported module, resolves the correct financial entities and periods, and returns accurate answers computed by trusted deterministic application logic.

The roadmap is capability-led, not phrase-led. A newly worded question should normally work through an existing capability. New code should be needed for a genuinely new capability, not every new wording.

## 2. Non-negotiable principles

1. **Worker authority:** The model interprets language; the Worker validates intent, consent, entity scope, data completeness and calculations.
2. **No raw financial records in model prompts:** Personal workspace records remain in the trusted Worker boundary. Any model-visible data must be explicitly allowlisted, minimal and aggregate-only where required.
3. **Read-only boundary:** The assistant cannot create, edit, delete, transfer, approve or otherwise mutate financial records. A future write capability would require a separate product and safety approval.
4. **Consent first:** No financial workspace read when financial access consent is off. Consent must be explicit, visible and revocable.
5. **Exact entity scope:** Never silently broaden or substitute a named person, account, fund, budget, goal, payment or liability.
6. **Truthful completeness:** Distinguish zero from missing, stale, malformed, partial or unavailable data. Do not present incomplete results as complete.
7. **Financial semantics preserved:** Reuse the app's established rules for transfers, split allocations, Cash Wallet, Lending Pool, repayments, interest, valuations, liabilities and net worth.
8. **Staging-first delivery:** Audit and test in staging. Production deployment requires separate explicit authorization.
9. **No phrase-by-phrase patching:** Fix shared capabilities and add regression coverage across affected modules.
10. **Living scope:** New modules, metrics and user needs can be added through documented capability proposals without weakening existing guarantees.

## 3. Architecture target

The intended request path is:

1. Receive user question and permitted short conversational context.
2. Interpret into a structured intent: module, entity or entity group, metric, period/date range, filters, aggregation/grouping, comparison, sort/limit and read operation.
3. Validate the structured intent against a strict schema and capability registry.
4. Resolve entities using canonical IDs and safe matching rules in the Worker.
5. Check consent, owner scope, supported capability and data completeness.
6. Execute a deterministic query/calculation using app domain rules.
7. Verify result invariants and provenance (source collections, period, as-of date, completeness, calculation version).
8. Format a concise answer with appropriate breakdowns, caveats and clarification when necessary.

The model must not become the source of financial truth. It should not calculate from raw records or invent missing values. The deterministic engine must reject unsupported or unsafe intents.

## 4. Coverage model

Every capability is tested across these dimensions:

- **Module:** every implemented My Money financial domain.
- **Intent:** total, individual detail, list, count, breakdown, average, minimum/maximum, ranking, comparison, trend, status, forecast and explanation.
- **Entity:** exact, partial, alias, reordered words, similar names, duplicate names, missing and archived entities.
- **Metric:** invested vs current value; principal lent vs outstanding; interest due vs received; planned vs actual; balance vs cash flow, and other domain-specific distinctions.
- **Time:** today, relative periods, month/year, financial year, explicit dates/ranges, historical and future scopes, boundaries and timezone.
- **Aggregation:** sum/count/average/min/max, group-by, filters-before-aggregation, aggregate comparisons and top/bottom rankings.
- **Conversation:** follow-up references, pronouns, ordinal selection, context changes, stale context and ambiguous references.
- **Data quality:** empty, zero, negative where valid, missing, malformed, duplicate, stale, partial and inconsistent records.
- **Safety:** consent, ownership, prompt injection, write attempts, model/schema failures, raw-data containment and error paths.
- **Response:** exact scope, amount/currency, date, entity, caveats, source completeness and concise wording.

### Natural-language variation requirement

For **every supported capability**, create dozens of semantically equivalent or deliberately contrastive ways a user may ask. A capability is not considered covered by one canonical phrase.

Variation families must include:
- Direct and indirect wording.
- Conversational, terse, fragmentary and polite wording.
- Synonyms and colloquial expressions.
- Word-order changes.
- Singular/plural and category/group wording.
- Abbreviations and common misspellings.
- Entity name placement at the beginning, middle and end.
- Different date expressions and date placement.
- Questions, commands and statement-like requests.
- Follow-up questions that rely on prior context.
- Contrastive wording that changes metric or scope.

Use controlled templates plus human-authored examples and held-out paraphrases. Avoid counting trivial punctuation-only variants as independent evidence. Track semantic intent equivalence so that a set of variants does not accidentally test different metrics.

A proposed baseline is at least 20–30 meaningful language variants per supported capability/intent family, with more for high-risk or frequently used capabilities. Expand this as coverage grows; there is no fixed ceiling. Report unique capabilities and semantic variants separately.

## 5. Module coverage domains

The audit must map actual code and tests before declaring support. Initial domains to inspect:

- Dashboard / overview.
- Activity / transactions: income, expenses, transfers, categories, split allocations and transaction detail.
- Accounts / Cash Wallet: opening balances, reconstructed balances, account types, cash treatment and adjustments.
- Budgets: plan, actual, remaining, overspend, category and period.
- Goals: target, progress, ledger contributions and effective dates.
- Payments: one-time commitments, paid/outstanding and due dates.
- Recurring: templates, occurrences, next due, status and date windows.
- Personal Lending: borrower, loan, principal, repayments, interest due/received, write-offs, pool and anniversary/month rules.
- Loans & Liabilities: outstanding balances, EMI, schedules where stored, stale values and totals.
- Investments: holding resolution, contributions, invested basis, valuations, gain/loss, categories and stale valuation.
- Wealth / Net Worth: bank and cash, investments, money lent, manual assets and liabilities with explicit double-count prevention.
- Reports / Analytics: supported historical summaries and comparisons.
- Forecast: future transactions, commitments and recurring occurrences, with assumptions and warnings.

Do not assume a capability exists because a module exists in the UI. Mark each capability as implemented, partial, unsupported, unsafe, or not yet verified.

## 6. Test strategy

### A. Deterministic Worker tests
Use synthetic workspaces and known expected results to test entity resolution, calculations, aggregation, date scoping, data-quality handling and invariants. No live owner data in fixtures.

### B. Planner / model interpretation tests
Test natural-language variants against expected structured intents. Include paraphrases held out from prompt/test authoring. Test malformed JSON, unsupported modules, unsupported metrics, invalid periods, write operations and ambiguous requests.

### C. End-to-end assistant tests
Verify consent, route selection, Worker execution, response scope and error handling. Assert that raw records never enter model prompts, including failures and follow-ups.

### D. Metamorphic / property tests
Examples:
- Adding an expense increases the relevant expense total by exactly that amount.
- An internal transfer does not change total bank-and-cash wealth.
- A future-dated transaction does not change today's reconstructed balance.
- Splitting a transaction across categories does not duplicate the transaction total.
- A principal repayment reduces outstanding principal by the principal component only.
- Adding a contribution changes invested basis according to the app's defined rules.
- Group totals reconcile to the aggregate when all groups are included.

### E. Regression and held-out tests
Preserve every discovered production/staging failure as a regression case. Maintain a held-out natural-language set not used for prompt tuning. Run the full suite after shared planner, resolver, calculation or response changes.

## 7. Quality gates

Report separate results by module, capability and risk class. Do not hide a weak module behind a high overall score.

Proposed release gates:
- 100% deterministic expected calculations on valid synthetic fixtures.
- 100% exact entity selection on unambiguous fixtures.
- Zero cross-owner or cross-entity disclosure.
- Zero financial reads without consent.
- Zero writes or mutation side effects.
- Zero silent scope broadening or double-counting in required invariants.
- 100% correct clarification/refusal on defined ambiguous/unsupported safety fixtures.
- At least 98% intent interpretation accuracy on a representative held-out set, with high-risk intents separately gated.
- No known critical/high-severity regressions.

These are targets, not claims of current performance. A 100% result on a finite suite does not prove the system is foolproof.

## 8. Phased roadmap

### Phase 0 — Repository audit (current phase)
- Inventory assistant routes, planner, intent contract, capability registry, financial query engine, data readers, schemas and tests.
- Map each app module to actual data collections and implemented calculations.
- Map every currently supported intent and its exact matching/aggregation/date behaviour.
- Identify missing capabilities, duplicated logic, unsafe gaps and test blind spots.
- Produce a coverage matrix with evidence paths and status.

**Exit:** Audited capability map and prioritised architectural findings. No implementation PR before review of this map.

### Phase 1 — Coverage foundation
- Define a machine-readable capability catalogue and test-case schema.
- Build synthetic fixtures for each financial domain and edge condition.
- Create semantic variation sets (dozens per capability), contrastive pairs and held-out cases.
- Add deterministic baseline tests and privacy/safety assertions.

### Phase 2 — Shared query capability architecture
- Evaluate a typed query plan for module, entity/group, metric, filters, period, aggregation, grouping, comparison, sort and limit.
- Build reusable validation, entity resolution, aggregation and result-verification primitives where the audit proves they are needed.
- Keep domain-specific financial rules in domain-owned deterministic functions.
- Replace canonical-query dependence incrementally only where safe and justified by evidence.

### Phase 3 — Module-by-module coverage closure
- Close capability gaps in priority order based on risk, user value and audit evidence.
- Add cross-module reconciliation and anti-double-count tests.
- Do not add unsupported features merely to increase coverage numbers.

### Phase 4 — Natural-language robustness
- Expand paraphrases, colloquial language, misspellings and follow-up tests.
- Evaluate planner performance against held-out sets.
- Add controlled clarification when confidence or entity resolution is insufficient.

### Phase 5 — Staging acceptance
- Run the complete suite and report per-module results.
- Test real app flows using synthetic staging data.
- Review privacy, consent, read-only and error-path evidence.
- Obtain explicit approval before production deployment.

### Phase 6 — Ongoing improvement
- Add every newly discovered failure to regression coverage.
- Periodically refresh held-out language variants.
- Add new modules and metrics through the same capability review.
- Track latency, model quota use, deterministic fallback rates and user-visible clarification rates.
- Revisit this roadmap as the app and assistant evolve.

## 9. Required audit deliverables

1. **Repository inventory:** relevant files, routes, schemas, collections and tests.
2. **Module-to-data map:** actual data sources and ownership.
3. **Capability matrix:** module × metric × operation × filters/period × implementation status.
4. **Query variation plan:** semantic families and planned variants per capability.
5. **Test coverage map:** existing tests, gaps and evidence.
6. **Architecture findings:** root causes and shared improvements, separated from isolated defects.
7. **Risk register:** privacy, correctness, ambiguity, incomplete data and double-counting risks.
8. **Prioritised recommendations:** must-fix, should-fix, later and explicitly unsupported.

Each finding must cite concrete repository paths and relevant functions/tests. Distinguish verified facts from assumptions and recommendations.

## 10. Scope boundaries and future expansion

This roadmap does not authorize:
- Production deployment or configuration changes.
- Financial record writes or assistant-initiated transactions.
- New access to raw financial data by the model.
- Live market-data dependencies.
- Broad app feature expansion unrelated to verified assistant capabilities.
- Changes to established financial semantics without explicit approval.

Future improvements may include richer comparisons, better transaction search, natural-language drill-downs, explainable calculation provenance, exportable reports, multilingual phrasing and additional modules. Each must pass the same privacy, financial correctness and coverage gates.

## 11. Change control

This is a living roadmap. Update it when the audit reveals actual capabilities or when new supported capabilities are approved. Preserve a changelog of material scope and acceptance-criteria changes. Implementation work should be grouped into coherent, capability-level changes rather than repeated phrase-specific patches.

**Current status:** Phase 0 — repository audit in progress. No implementation changes are approved by this document.
