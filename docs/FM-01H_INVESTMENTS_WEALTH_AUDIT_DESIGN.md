# FM-01H — Investments & Wealth: legacy audit and design brief

**Audit date:** 26 December 2026  
**Legacy source:** main at 0bd19e7df9607ca3b06e550ae0e5fe7261de3a37  
**Next source:** staging-next at 3a9d1296dcfc5a619d6e16f1b641ed65f032b107  
**Scope:** read-only legacy/current-source audit and proposed experience/domain design.  
**Status:** Historical discovery/design baseline (26 December 2026). H1 Investments, H2 Loans & Liabilities and H3 Wealth have since been implemented in subsequent slices; the current follow-up batch is tracked in FM-01H_H1_INVESTMENTS_IMPLEMENTATION.md and remains staging-only pending CI and user acceptance.

## 1. Executive finding

The legacy product has three connected areas: manually maintained investment holdings, manually maintained assets/liabilities, and a Wealth overview that consolidates their current values with account balances and Personal Lending receivables. At the time of this historical audit, the Next application still rendered generic placeholders and had not yet defined canonical investment, asset or liability records. Subsequent H1/H2/H3 implementation slices added these records and workspaces; see the implementation documents for current status.

FM-01H should be delivered in dependency-aware slices:

1. Investments — holdings, manual valuation, invested basis and contribution/SIP linkage.
2. Loans & Liabilities — actual outstanding balance snapshots, repayment assumptions, payoff estimates and recurring EMI association.
3. Wealth — consolidated assets/liabilities/net worth after each source projection is trustworthy.

This is a source audit and design proposal, not a decision to change legacy financial rules, migrate data, connect a backend or begin production work.

## 2. Verified source map

### Legacy main

All legacy application behaviour is in the root index.html at the audited main SHA above. Relevant source locations:

- Lines 2191–2192: Wealth and Investments screen structure, summary metrics and explanatory notes.
- Line 2394: blank data shape includes assets, liabilities and investments collections.
- Line 2582: combined period totals and legacy net-worth inputs.
- Lines 2615–2620: payoff estimate, projected balance, dated outstanding-balance update and liability rendering.
- Lines 2633–2644: upcoming commitments, combined asset list and Wealth net-worth calculation.
- Modal builder around the investment/SIP/liability cases: holding and liability input fields.
- Lines 3090–3094: holding creation, SIP contribution, manual valuation update and independent invested-total edit.
- Lines 3396–3397: investment summary and liability save logic.
- Lines 3460 onward: existing recurring Investment/SIP linking behaviour.
- Legacy backup/import logic requires the legacy assets and liabilities collections and includes investments.

### Current Next

- frontend-next/src/App.tsx: Investments and Wealth routes exist, but neither has a module component; both fall through to the generic placeholder.
- frontend-next/src/transactions/store.ts: WorkspaceSnapshot has accounts, transactions, Cash, Lending and planning collections, but no investments, assets or liabilities collections. AuditEvent.entityType also has no investment, valuation, asset or liability event types.
- frontend-next/src/transactions/ledger.ts: Investment is already a supported transaction kind; an Investment transaction reduces its source account balance.
- frontend-next/src/transactions/store.ts: existing recurring Investment linking can attach an already-recorded Investment transaction to a recurring occurrence without creating a duplicate. It does not link a transaction to a holding.
- frontend-next/src/transactions/test-fixtures.ts: synthetic Investment-account and Investment-transaction examples exist, but no holding, asset, liability or valuation-history records exist.
- frontend-next/src/domain/account-references.ts: the current account-reference registry covers transactions, Cash, Lending and planning references, but has no direct investment-holding or liability relationship model.
- frontend-next/src/domain/planning-records.ts: recurring templates and occurrences are adapted, but the liability-to-recurring-template relationship is not yet modelled as a typed domain contract.

## 3. Legacy capability inventory and disposition

### 3.1 Investments

| Legacy capability | Observed legacy behaviour | Disposition |
|---|---|---|
| Manually create a holding | Name, type, total invested and current value. Types: Mutual Funds, Stocks, EPF / PPF, Gold and Other. No live market tracking. | Preserve |
| Portfolio summary | Sum invested and current values; gain/loss = current value minus invested; percentage = gain divided by invested when invested is non-zero. | Preserve; improve clarity and empty/zero handling |
| SIP contribution | User selects amount, date and paying account. The holding’s invested and current values both increase by the contribution; one Investment transaction is created against the selected account. | Preserve financial effect; improve review and linking |
| Manual valuation update | Replace current value independently of invested total; write an audit event. | Preserve; enhance with dated valuation history |
| Manual invested-total correction | Replace invested total independently of current value; write an audit event. | Preserve; make the correction explicit and traceable |
| Recurring SIP handoff | An already-recorded Investment transaction can be linked to a due recurring Investment occurrence without a second transaction. | Preserve; consolidate with the holding-linked contribution workflow |
| Holding deletion | Generic collection deletion removes the holding; the contribution transactions remain. There is no explicit holding ID on the legacy SIP transaction. | Improve; require impact preview and clear linked/unlinked history handling |

Important limitations in the legacy source:

- A holding has only name, type, invested aggregate and current-value aggregate. It has no units, folio/account number, scheme identifier, quantity, NAV, purchase lots or dedicated valuation-history collection.
- Updating current value overwrites the prior value; the audit log captures before/after snapshots, but there is no dedicated, date-indexed valuation history.
- The SIP transaction is not explicitly linked to its holding. Matching historical transactions by name/date/amount would be heuristic and must not be performed automatically.
- The legacy SIP flow increments current value by the contribution amount at the time of contribution. This behaviour must be preserved or changed only through an explicit decision.
- No live prices, market APIs or automated valuation updates are used.

### 3.2 Other assets and consolidated Wealth

| Legacy capability | Observed legacy behaviour | Disposition |
|---|---|---|
| Manually add other asset | Name, category (Property or Other) and current value. | Preserve |
| Show holdings with other assets | Wealth asset list combines investment holdings and manually entered assets, with a route back to Investments for holding management. | Preserve; improve ownership cues |
| Total assets | Bank/Cash account balances + manual asset values + investment current values + outstanding Personal Lending receivables. | Preserve with explicit source ownership and double-count controls |
| Net worth | Total assets less recorded liability outstanding amounts. | Preserve |
| Asset allocation | Breakdown across bank/Cash, investments, lending receivables and other assets. | Preserve; improve source transparency |
| Upcoming commitments | Next-month unpaid one-time payments and active recurring Expense templates are shown separately from liabilities and net worth. | Preserve; clearly label as planned cash flow, not debt balance |

The Lending Pool is not added as a separate asset in the legacy net-worth formula. Do not count the Pool and the underlying borrower receivable as two assets. Upcoming EMI/expense commitments are not added to outstanding liabilities or net worth.

### 3.3 Loans & Liabilities

| Legacy capability | Observed legacy behaviour | Disposition |
|---|---|---|
| Create/edit liability | Name, type (Home loan, Personal loan, Vehicle loan, Credit card, Other), outstanding amount, annual interest rate, monthly EMI, remaining months, monthly extra and annual extra assumptions. | Preserve |
| Estimate payoff | Simulate monthly interest and payments; show estimated months/date and total interest. | Preserve formula pending scenario parity |
| Extra-payment scenario | Compare baseline with monthly and annual extra-payment assumptions; show estimated interest/time saved and new payoff. | Preserve; label as projection |
| Manual balance history | Enter dated outstanding balance; updates the current amount and appends/replaces that date in balanceHistory. A first update captures a progress baseline. | Preserve; improve history review |
| Progress variance | Compare observed balance reduction with a projected baseline schedule. | Preserve with clear estimate/actual distinction |
| Recurring EMI association | Optionally link a liability to an existing Expense recurring template; it creates no second reminder or transaction. | Preserve; improve linked-record integrity |
| Upcoming EMI view | Upcoming recurring Expense templates and one-time commitments are shown separately from outstanding debt. | Preserve |

The legacy payoff simulation applies monthly interest as balance × annual rate / 1200, then applies EMI plus planned monthly extra. Planned annual extra is applied every 12 simulated months. The baseline and planned schedules are projections, not lender schedules. The calculation does not establish actual lender principal/interest splits, fees, rate resets, disbursement history or contractual payment dates.

The liability form allows an Expense recurring template to be linked. Saving the relationship updates the reciprocal liabilityId on the template and enforces one liability per selected template. The recurring-template deletion path clears the liability-side link. The generic liability deletion path does not visibly clear the reciprocal template liabilityId; treat this as a linked-record integrity gap to resolve and test, not as behaviour to reproduce.

## 4. Current Next gap assessment

| Area | Current Next evidence | Gap |
|---|---|---|
| Investment activity | Investment transactions are supported and affect account balances. | No holding records, holding detail or contribution-to-holding relationship. |
| Recurring SIP | Existing Investment transaction can be linked to a recurring occurrence without duplicate posting. | No holding-aware linkage or shared lifecycle across holding, transaction and occurrence. |
| Portfolio | Route and description exist. | No portfolio UI, holdings, current-value/invested aggregates or return selector. |
| Valuation history | No valuation collection. | No date-indexed manual valuation history. |
| Assets | No assets collection. | No manual property/other asset records. |
| Liabilities | No liabilities collection or payoff domain. | No liability UI, balance snapshots, estimates or recurring EMI relationship. |
| Wealth | Route exists. | No canonical wealth selector, asset allocation or net-worth projection. |
| Audit | Audit events cover current workspace record families. | Investment, valuation, asset, liability and balance-history event types are absent. |
| Test data | Investment account and transaction examples exist. | No realistic holdings, valuations, liabilities, wealth reconciliation or linked EMI cases. |
| Account references | Transactions and recurring account references are covered. | Future holding and liability links need explicit reference and deletion-impact treatment. |

## 5. Target experience proposal

### Investments

- Portfolio overview with total invested, latest value, gain/loss and return percentage; make the selected valuation date visible.
- Holdings grouped by type with compact cards and clear invested/current-value separation.
- Holding detail with contribution activity, manual valuation history and readable audit trail.
- Contextual actions: Add holding, Record contribution/SIP, Update valuation, Edit invested basis.
- No live prices, automatic sync or market dependency.
- Keep the Activity transaction as the account cash-flow event. A contribution must affect the source account once and the holding position once; linking an existing transaction must never create another transaction.

### Loans & Liabilities

- Liability overview with current user-entered outstanding balance, EMI, rate and entered tenure.
- Separate actual balance snapshots from calculated payoff estimates and planned prepayment scenarios.
- Show assumptions beside estimates; never label an estimate as lender-confirmed.
- Link an existing Expense recurring template as an optional reminder association. It must not create a second EMI reminder or automatically reduce the outstanding liability.
- Balance updates are manual observations and do not create an Expense or repayment transaction by themselves.

### Wealth

- Net-worth summary with expandable asset and liability breakdowns.
- Each line identifies its canonical source and as-of date/status.
- Include bank/Cash balances, investment holdings, manual assets and outstanding Personal Lending receivables exactly once; subtract liabilities exactly once.
- Keep Lending Pool, planned commitments and projected payoff savings outside net worth unless a separate approved accounting rule defines otherwise.
- If any source is unavailable or ambiguous, show an honest unavailable/partial state rather than a fabricated total.

The global shell remains Home / Activity / Accounts / More. Investments, Liabilities and Wealth are module-local destinations, not new permanent bottom tabs.

## 6. Proposed domain and data-contract direction — not yet approved

Use canonical source records and deterministic selectors in line with DEC-048. Keep calculations outside React. Preserve raw legacy fields through compatibility adapters and use integer paise in new financial-domain contracts under DEC-049.

Candidate record families:

- Investment holding: stable ID, display name, investment type, legacy opening invested basis, opening/current valuation baseline, optional notes and retained raw legacy fields.
- Investment contribution: the existing canonical Investment transaction, with an optional explicit holding reference for new/confirmed links. Historical transactions without a reliable link remain unlinked; do not auto-match them.
- Invested-basis correction: an auditable non-cash correction when the user independently edits the invested total. It must not create an account posting or masquerade as a contribution.
- Investment valuation: dated manual valuation observations with value, notes and source. Never invent a historical valuation date; a legacy current value with no reliable date must remain an undated baseline until the user supplies a date.
- Manual asset: name, category, current value and valuation date/notes if supplied.
- Liability: type, name, user-entered outstanding amount, rate, EMI, remaining tenure, planned monthly/annual extras, optional recurring-template link, dated balance observations and retained raw fields.
- Wealth projection: derived only; not a separately editable persisted total.

A key design constraint is invested-basis continuity. The legacy holding’s invested amount is an aggregate that may include contributions whose Activity transactions cannot be safely identified. Do not sum guessed historical transactions on top of that aggregate. A safe migration design should treat the legacy invested amount as an opening basis and include only explicitly linked new contributions thereafter, with separate auditable basis corrections.

A key valuation constraint is that a contribution historically increases both invested and current value by the same amount. A dated valuation-history model must preserve that rule without rewriting prior valuation observations. The exact selector for “latest manual valuation plus subsequent contributions” needs scenario tests and a reviewed design decision before implementation.

A key Wealth constraint is account classification. Next currently supports Investment-type accounts, while the legacy wealth formula adds all account balances and investment holdings separately. Define how broker/investment-account cash differs from the value of securities before implementing the consolidated total; otherwise the same money could be counted twice.

No schema, store, audit union, import adapter, account-reference registry or persisted record is changed by this document.

## 7. Financial invariants and safety rules

1. Investment contributions are not expenses, income or investment returns.
2. An Investment transaction reduces its selected source account balance exactly once.
3. A linked holding contribution increases the holding's invested basis and position exactly once; an existing Activity transaction linked to a recurring SIP must not be duplicated.
4. Manual valuation changes do not create cash-flow transactions.
5. Manual invested-basis corrections do not create cash-flow transactions.
6. Gain/loss is current value minus invested basis; percentage is undefined when invested basis is zero.
7. Investment holdings appear in Wealth once, and not again as manual assets.
8. Lending principal outstanding remains a receivable asset; Lending Pool cash is not a second receivable.
9. Liability EMI reminders are planned expenses, not additional outstanding debt and not automatic balance reductions.
10. Manual liability balance snapshots are observations; they do not create payments or alter account balances.
11. Estimated payoff/interest saved is not lender-confirmed actual interest or schedule.
12. No historical transaction, valuation date, unit quantity, lender balance or missing value is inferred.
13. All linked record edits/deletes are atomic or fully rolled back and produce readable audit history.
14. No live market data, broker integration, backend, Worker, D1, OAuth, Drive or production data is used.

## 8. Required scenario and regression matrix

### Investments

- Each supported legacy type and Other; duplicate names; empty portfolio; zero invested; invested greater than current value; current value greater than invested; loss and gain.
- Add contribution to an existing holding: correct source-account decrease, holding invested/value effects, one Activity transaction and one audit event.
- Link an existing Investment transaction to a recurring SIP: no second transaction and no repeated holding increment.
- Edit/delete a linked contribution: holding basis/current-value effects and recurring occurrence state remain consistent; failure rolls back all affected records.
- Manual current-value update independent of invested basis; same-date and out-of-order valuation cases; undated legacy baseline.
- Manual invested-total correction independent of current valuation; no account posting.
- Delete/archive holding with linked and unlinked Activity history; explicit impact preview and no silent transaction deletion.
- Wealth includes each holding once; Investment-type account cash/security value overlap scenarios are explicit.

### Liabilities

- Every liability type; zero rate; zero EMI; EMI below monthly interest; zero balance; high rate; invalid negative values; monthly and annual extras.
- Compare baseline and prepayment scenarios with a known amortisation oracle; test the 12-month annual-extra timing and rounding.
- Dated balance snapshots: first baseline, later update, same-date replacement, out-of-order rejection, zero balance and rollback.
- Recurring EMI link create/edit/reassign/delete in both directions; one-to-one constraint; no duplicate reminder or transaction; no stale reciprocal link.
- Confirm EMI payment records do not silently reduce liability amount; manual balance update remains separate.
- Credit-card liability display and payoff estimate behaviour is explicitly specified.

### Wealth

- Reconcile bank/Cash, any Investment-type account cash, manual assets, holdings, lending receivables and liabilities.
- Prove Lending Pool and planned commitments are not double-counted.
- Missing/partial source states; zero and negative net worth; liabilities greater than assets; dated valuation and liability snapshots.
- Cross-surface consistency with Dashboard and future Reports selectors.

## 9. Explicit deferrals and non-goals

- Full Data Health/Audit/Corrections remains FM-01J after all applicable record families exist.
- Cross-module Reports PDF/CSV and analytics remain FM-01I.
- Backup/restore, legacy JSON import and real-data migration remain FM-01J/FM-01K and separately approval-gated.
- Units, quantity, folio, scheme identifiers, purchase lots, XIRR, dividend tracking, tax-lot/capital-gains calculations, broker sync and live market prices are not present in the legacy holding model. Do not add them without explicit scope approval.
- No lender/broker API, account aggregation, market-data API, automatic valuation, payment initiation or automatic EMI balance update.
- No production integration, schema migration, Worker/D1/OAuth/Drive change or cutover.

## 10. Open design decisions requiring review before implementation

1. Valuation-history rules: valuation date, notes/source, same-day replacement versus multiple observations, and treatment of undated legacy values.
2. Contribution-to-holding contract: how new SIP transactions link to a holding and how legacy unlinked transactions remain visible without heuristic matching.
3. Invested-basis correction: how the user’s independent “Edit invested” action is represented as an auditable non-cash adjustment.
4. Contribution effect on current value when a manual valuation already exists; preserve the legacy add-to-current-value effect without rewriting prior valuation observations.
5. Investment account classification in Wealth: distinguish broker cash from securities value and avoid double counting.
6. Liability estimate rules: annual extra timing, rounding, rate changes, credit-card payoff treatment and estimate labels.
7. Liability/recurring template deletion and reassignment behaviour; clear reciprocal references atomically.
8. Whether units/quantity or any extra investment types are wanted later; these are not assumed in the initial parity scope.

No item above is treated as an approved change. The user must review material behaviour changes before implementation.

## 11. Delivery gates

- H1 Investments: approve the domain/linkage design; implement mock-only holding/valuation/contribution workflows; run legacy-oracle, transaction, recurring and audit regression; deploy exact-head Pages preview; user tests iPhone Safari/Home Screen and desktop.
- H2 Loans & Liabilities: preserve legacy payoff formula or obtain an explicit replacement decision; add dated balance history, actual-vs-estimate display, recurring link integrity and scenario tests.
- H3 Wealth: add read-only consolidated selectors only after H1/H2 and FM-01E/F/G source contracts are integrated; reconcile every asset/liability source and unavailable state.
- Each slice requires documentation review, exact-head CI, isolated staging deployment and explicit user acceptance. Merge requires separate explicit approval.
- Keep FM-01H In progress until the agreed scope, regression and staging acceptance gates pass. Programme production completion remains separate and unauthorised.

## 12. Audit conclusion

The legacy source provides a compact but valuable manual portfolio, manual asset/liability and net-worth model. Next already has Investment transaction cash-flow semantics and recurring SIP occurrence linking, but it lacks the holding, liability and Wealth source records required to build the module safely. The highest-risk design issues are preserving independent invested-basis edits, connecting future contributions without guessing historical links, valuation-history continuity, recurring EMI reciprocal references and avoiding double counting between investment accounts and holdings.

The next safe step is review of this design brief and resolution of the open design decisions. Implementation remains mock-only and staging-first after that review; no production or real financial data is involved.


## 13. Source-verified implementation defaults — review required

The following defaults are recommended from the audited legacy implementation and current Next contracts. They make the unresolved questions concrete, but **are not approved financial/product decisions** until the user reviews them.

### 13.1 Valuation and contribution ordering

Verified legacy behaviour:
- `saveInvestmentSIP` increases both `invested` and `value` by the contribution amount, then creates one Investment transaction against the selected account.
- `updateInvestmentValue` replaces current value independently and records an audit event.
- `updateInvestmentInvested` replaces invested basis independently and records an audit event.
- Legacy records have no dedicated valuation-history collection or reliable valuation timestamp.

Recommended Next contract:
- Store manual valuation observations with a date-only effective date and a creation timestamp; permit one effective observation per holding per date, replacing that date's value with a new auditable revision rather than silently keeping ambiguous same-day duplicates.
- Preserve a legacy current value without a trustworthy date as an **undated opening valuation**. Do not assign import date or today's date to it.
- The current position value selector should start from the latest dated manual valuation (or undated opening valuation if no dated valuation exists), then add only explicitly linked contributions occurring after that valuation. For same-day ordering, use the recorded creation timestamp; if ordering cannot be established, surface the item for review rather than guess.
- A contribution made after the latest valuation increases current position value and invested basis by the contribution amount. A later manual valuation supersedes the previous derived current value; it does not rewrite prior valuation observations.
- Keep each contribution as one canonical Investment transaction with an optional explicit holding ID. Existing historical transactions remain unlinked unless a user explicitly links them. Never match by title/name/date/amount automatically.

### 13.2 Invested-basis corrections

Recommended contract:
- Preserve the legacy ability to set invested basis independently of current value.
- Represent each edit as a non-cash, auditable basis adjustment equal to the difference between the requested target basis and the currently derived basis.
- Derived invested basis = opening legacy basis + explicitly linked contributions + basis adjustments.
- A basis adjustment never creates or edits an Activity transaction and never changes an account balance. The UI should say “Correct invested amount” and show the before/after basis and reason.

### 13.3 Investment account classification and Wealth

Verified current Next behaviour: `accountBalance` treats an Investment-kind transaction as an outflow from its source account, and `totalAccountBalances` sums every account type. The legacy Wealth calculation adds all account balances and investment holding values separately.

Recommended reconciliation rule:
- Include Investment-type account balances in Wealth only as **broker cash / uninvested cash ledger balances**.
- Include securities/EPF/PPF/gold positions only through their canonical holding values.
- Never enter a broker's total portfolio value as an Investment account opening/current cash balance; that would duplicate holding values.
- Label Investment accounts as “Broker cash” in Wealth breakdowns, distinct from holdings. If an account's existing balance meaning is unclear, show a partial/needs-review state and do not silently include it in a definitive net-worth total.
- Lending Pool is not an additional asset; borrower principal receivables remain the single lending asset source.

### 13.4 Liability estimate parity

Verified legacy formula:
- Monthly interest = current simulated balance × annual rate / 1200.
- Add monthly interest before applying that month's EMI plus monthly extra.
- Apply annual extra after the regular payment on simulated months 12, 24, 36, etc.
- Stop at zero; the legacy simulator caps at 1,200 months and treats a schedule as invalid when the regular payment cannot cover monthly interest and no annual extra is due that month.
- The estimate is a scenario, not a lender amortisation schedule. Legacy credit-card entries are not estimated as amortising loans unless rate/EMI inputs make the estimate path applicable.

Recommended Next rules:
- Preserve the legacy order and 12-month annual-extra timing for the first parity release.
- Use DEC-049 integer-paise arithmetic with monthly interest rounded to the nearest paise before payment; document this deterministic rounding as a Next precision improvement and verify against a reference scenario matrix. Do not claim bit-for-bit floating-point parity.
- Show assumptions (balance as-of date, annual rate, EMI, monthly extra, annual extra and assumed annual-extra month) beside every payoff estimate.
- For credit-card liabilities, show balance and user-entered rate/payment details; show payoff estimates only when the user has supplied a valid payment and rate. Never invent a minimum-payment formula.
- Actual lender balances/schedules remain separate from projections. No rate-reset, fee, lender-specific payment-date or principal-allocation behaviour is inferred.

### 13.5 Recurring EMI relationship integrity

Verified legacy behaviour: linking a liability to an Expense recurring template updates reciprocal `recurringTemplateId` / `liabilityId` fields and enforces one liability per template on save/reassignment. Deleting the recurring template clears the liability-side reference. The generic liability delete path does not reliably clear the template-side reference.

Recommended Next rule:
- Model one-to-one relationship integrity in a single domain operation. Create/reassign/delete must update both sides atomically and roll back both on failure.
- Deleting either the liability or recurring template clears the reciprocal reference; it never deletes the other record.
- The relationship is reminder metadata only. It creates no second reminder, transaction, EMI posting or automatic liability balance reduction.
- Account deletion/reference checks must include any account references introduced by future investment and liability records.

### 13.6 Initial scope confirmation

For H1/H2/H3 parity, keep the initial model to the legacy types and capabilities: MF, Stocks, EPF/PPF, Gold, Other; Property/Other manual assets; the existing liability types; manual values; dated observations; and simple payoff estimates. Units, quantities, folios, scheme identifiers, XIRR, dividends, tax lots, capital-gains tax, broker sync and live market data remain out of scope.

### 13.7 Decisions still requiring user review

Please review the defaults above before runtime implementation, especially:
1. Same-day valuation replacement and timestamp ordering.
2. Contribution effect on current value after a manual valuation.
3. Broker cash-only meaning for Investment-type account balances.
4. Paise-rounded monthly interest and annual-extra timing.
5. One-to-one recurring EMI link cleanup on either-side deletion.

No runtime code, schema, persisted data, financial rule, migration or production resource is changed by this addendum. H1 implementation remains gated on review; the next implementation PR, when authorised, must remain mock-only and staging-first.


## 14. H3 consolidated Wealth implementation checkpoint — 27 December 2026

H1 and H2 source contracts are now present on `staging-next`: H1 holdings/valuations/explicit contributions/basis adjustments, H2 liabilities/manual balance observations/reciprocal Expense reminder links, and existing FM-01E/F/G account, Cash, recurring and Personal Lending records. The first H3 batch is intentionally read-only for derived totals and adds only separately audited manual Property/Other asset records plus explicit Investment-account cash classification.

The approved Wealth inclusion rules are:
- Bank and Cash balances use the canonical account projection.
- Investment holdings use their canonical position selector once; explicitly linked contributions only.
- Investment-type account balances count only when explicitly classified as broker cash. Unclassified non-zero balances are excluded and make the result partial/needs-review.
- Manual Property/Other assets are counted once from their own records.
- Personal Lending contributes outstanding principal only. The Lending Pool is not a second asset.
- Liability outstanding balances are subtracted once. EMI reminders, payoff estimates and upcoming commitments are not additional liabilities.
- Wealth is a derived view, not a separately editable persisted total. Invalid source projections surface as issues rather than fabricated precision.

PR #251 implements this first consolidated batch; broader dashboard/report parity, historical source review and desktop/Home Screen regression remain separate gates.


## 15. Modern experience and H3.1 parity refinement — 27 December 2026

The first H3 implementation has a follow-on refinement batch on the same open PR #251. The user has also directed broader product-wide UX modernisation inspired by current fintech and productivity apps.

H3.1 changes in progress:
- Wealth completeness now needs to incorporate canonical dashboard/account/ledger projection issues in addition to unclassified Investment account balances. Any issue must make the headline partial/needs-review.
- Add an asset-allocation visual using the exact same asset components that reconcile to total assets; do not introduce new data sources or double count Personal Lending, broker cash or securities.
- Keep mobile layout compact, accessible and usable in both themes. Use progressive disclosure rather than long dense sections.

Parity items still to address in later cohesive batches: legacy upcoming commitments shown separately from liabilities/net worth; source/valuation freshness; clearer compact holding/liability detail; reliable historical net-worth snapshots; broader dashboard and cross-module design consistency. Upcoming commitments are planned cash flow only and must never be added to net worth. Historical trends require actual dated snapshots; do not infer past balances from current records.

The user-facing design direction is premium, calm, futuristic and mobile-first, with purposeful visualisations, consistent forms/navigation, accessible contrast and transparent explanations. Inspiration is allowed; competitor branding and unapproved financial logic are not.


## 16. Wealth UX correction — user feedback, 27 December 2026

The first H3 screen was rejected as too complicated and visually plain/documentation-like. The explicit user-facing requirement is a modern, approachable household Wealth overview inspired by the clarity and visual hierarchy of leading apps such as INDmoney (consolidated wealth) and Groww (investment presentation), without copying their branding.

### Superseding the broker-cash classification design

This section supersedes the broker/investment-account classification proposal in Section 13.3 and all H3/H3.1 implementation notes that made broker cash a user-facing Wealth category or required the user to confirm an Investment account as cash.

- Broker Cash is not a Wealth category or a user workflow.
- Preserve the legacy net-worth source model: bank/Cash balances + recorded investment holding values + outstanding Personal Lending principal + manually recorded Property/Other assets − recorded liabilities.
- Investment-type account balances are not added separately to Wealth. Investment values come from the holdings maintained in Investments. This avoids counting a portfolio account balance and its holdings twice, and matches the audited legacy formula.
- No broker classification prompt, broker cash card, or broker-specific review state is shown.
- Keep existing stored classification fields inert for backwards compatibility; do not migrate/delete user data as part of this UI correction.

### New Wealth screen hierarchy

1. Net worth hero, with total assets and total liabilities as supporting figures.
2. One concise asset breakdown: Bank & Cash, Investments, Money lent, Property & other. Use a compact allocation indicator and clear values/percentages.
3. A simple liabilities summary with a clear route to manage loans.
4. Manual Property/Other asset management in a secondary, compact section.
5. Calculation explanation collapsed by default; show review warnings only when real projection issues exist.

The screen should feel like a polished finance product, not a report or documentation page. Use confident typography, restrained colour, depth, strong spacing, responsive rows and progressive disclosure. Do not add charts that imply historical movement when no reliable dated snapshots exist. Keep advanced detail available without making the first screen dense.

## 17. H3.3 legacy parity implementation — 27 December 2026

The two identified legacy Wealth parity gaps are now implemented in PR #251:

1. **Unified Assets list:** the same list contains each active investment holding and each manual Property/Other asset. Holding rows surface investment type, invested basis and valuation date/value, with a Manage action into Investments. Manual rows surface category, valuation date and optional note, with audited Edit/Delete actions. The aggregate four-category overview and allocation remain unchanged.
2. **Upcoming commitments:** a distinct next-calendar-month section groups unpaid/part-paid one-time commitments and active recurring Expense schedules. It shows due dates and remaining unpaid amounts; completed one-time payments, paid/missed occurrences, paused schedules, Income/Investment reminders and other months are excluded.

These are planned cash-flow items only. They are not liabilities and do not change the net-worth formula, asset totals or liability totals. Recurring schedules are projected from their saved next-due date and frequency/end condition; occurrence history is consulted to retain partial balances and exclude completed/missed dates. Invalid legacy reminder rows are skipped rather than breaking Wealth.

The More → Wealth route now opens WealthWorkspace (previously it rendered only the standalone liabilities view). Manage actions route to the existing Investments and Payments & Recurring workspaces. No new persistence schema, financial formula, market data, migration or production resource is introduced. Regression tests cover partial payments, completed/paused/non-expense exclusions, next-month boundaries and net-worth isolation. Exact-head CI, preview and iPhone acceptance remain pending.

## 18. Wealth action contrast refinement
The follow-up corrects low-contrast action labels identified during staging review. Add asset, Manage and View details now render as solid evergreen primary actions with white text and clear hover/active feedback. Secondary Edit/Delete and form actions use high-contrast text and stronger borders. Explicit focus-visible outlines are provided in both light and dark themes. This is a presentation-only change; no behavior or financial logic changes.


## Current follow-up status — 30 December 2026

The implementation baseline above has been superseded by the H1/H2/H3 slices. The current FM-01H follow-up batch adds:
- explicit contribution creation with selected account, account-balance validation, and one atomic transaction-plus-holding-link commit;
- portfolio and holding return percentages;
- confirmed holding archive that preserves contribution, valuation and transaction history;
- valuation-source visibility.

The batch is being staged on a branch from current main. No merge or production deployment is authorised by this status note. See FM-01H_H1_INVESTMENTS_IMPLEMENTATION.md for details and test evidence.
