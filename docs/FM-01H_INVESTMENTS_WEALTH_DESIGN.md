# FM-01H Investments & Wealth — legacy parity audit and design brief

**Date:** 26 December 2026  
**Repository:** `Ajay78/mymoney-app`  
**Target branch:** `staging-next` (documentation/design only)  
**Audited staging baseline:** `3a9d1296dcfc5a619d6e16f1b641ed65f032b107`  
**Legacy comparison:** production-source branch `main` at `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`  
**Disposition:** Discovery and design brief only. No runtime implementation or financial-rule change is authorised by this document.

## 1. Executive finding

FM-01H is not implemented in the Next application yet. Investments and Wealth are present in navigation, but the destinations are placeholders. The staging workspace currently has ordinary Investment transactions and recurring SIP occurrence linking, but it has no canonical investment-holding, valuation-history, manual-asset or liability collections and no authoritative net-worth projection.

The legacy parity inventory requires more than a portfolio total: manually maintained investment holdings, independently editable invested amount and current valuation, SIP contribution posting, liability payoff planning and balance-history comparison, safe EMI recurring links, and a consolidated Wealth view with no duplicated assets.

**Recommended order:** (H1) investment holdings and SIP/contribution lifecycle; (H2) Loans & Liabilities and payoff/balance history; (H3) consolidated Wealth/Net Worth only after the source domains and Personal Lending projections reconcile. Keep manual valuations; do not introduce live-market data.

## 2. Legacy capability inventory

### 2.1 Investments

Preserve the legacy capabilities identified in `docs/LEGACY_FEATURE_PARITY_AUDIT_2026-12-24.md`:

- Manually maintained holdings and investment type, including mutual funds, stocks, EPF, PPF and gold.
- Invested amount and current valuation are separate values.
- Gain/loss amount and percentage are visible and derived from those values.
- SIP contribution recording increases invested amount and creates exactly one ordinary Investment Activity transaction.
- Existing invested-total and current-value edits remain independent operations; changing valuation must not create a cash transaction.
- No live-market dependency is required. The user remains the source of manual valuation updates.
- A holding is represented once in portfolio and Wealth totals.

### 2.2 Wealth

The legacy net-worth scope combines:
- bank and Cash Wallet balances;
- manually maintained non-investment assets;
- investment holdings at their current manual valuation;
- outstanding personal-lending principal receivables;
- less outstanding liabilities.

Each underlying asset or liability must have one authoritative source. Wealth is a read-only projection, not another editable ledger.

### 2.3 Loans & Liabilities

Preserve:
- liability name and type;
- outstanding balance, interest rate, EMI and remaining tenure;
- optional extra monthly and annual prepayment assumptions;
- estimated payoff time and interest saved under the stated assumptions;
- dated actual balance-history entries compared with the projected schedule, including progress baseline and variance;
- optional link to an Expense recurring template for EMI, with safe unlink/edit/delete behaviour and no duplicate EMI reminders.

The exact legacy payoff formula, rate convention, rounding, annual-extra timing and balance-history baseline rules must be documented from the legacy implementation and independently tested before any replacement calculation is accepted. This brief deliberately does not invent those details.

## 3. Current Next implementation audit

### Present on `staging-next`

- `WorkspaceSnapshot` contains accounts, transactions, Cash adjustments/reconciliations, Lending, budgets, goals, recurring templates/occurrences and payment commitments.
- `TransactionKind` includes `Investment`; the date-effective account ledger treats it as an outgoing posting from its source account.
- Activity save/edit/delete and DEC-050 assessment already cover ordinary Investment transactions.
- The recurring store can record a planned Investment payment and link an existing Investment transaction to an Investment SIP occurrence without creating a duplicate transaction.
- Investment is an account type in the current account model, but it is not a holding or a manual valuation record.

### Missing from Next

- Investment holdings and holding-level identifiers.
- Manual invested-total adjustment and manual valuation history.
- A holding-aware SIP/contribution command that safely links a contribution to its holding.
- Manual non-investment asset records.
- Liability records, actual balance history, payoff projections and EMI-template linkage.
- A consolidated Wealth/Net Worth read model.
- Investment/wealth/liability regression fixtures and user-facing module workspaces.

### Consequence

Do not treat an Investment transaction, an Investment-type account balance, a SIP occurrence, a holding's invested amount and a holding's current valuation as interchangeable. They represent different things. The module must define their relationships explicitly before totals or editing workflows are implemented.

## 4. Proposed domain model — review before coding

These are design proposals, not approved schema changes.

### 4.1 Investment holding

A holding should have a stable ID, display name, type, optional institution/identifier, invested amount, current manual valuation, valuation date, created/updated timestamps and optional notes. Type should support at least Mutual Fund, Stock/ETF, EPF, PPF and Gold, with a safe way to preserve unknown legacy types.

Keep invested amount and current valuation independent. Derive:
- absolute gain/loss = current valuation − invested amount;
- return percentage = gain/loss ÷ invested amount, with an explicit zero-invested/invalid state.

Do not infer units, NAV, market price, tax treatment or a live price when the user has not supplied it.

### 4.2 Contribution and Activity linkage

A contribution must create one ordinary Investment Activity transaction and update the chosen holding atomically. The transaction should carry a stable holding reference or a dedicated contribution record should own a unique transaction reference. Choose one canonical relationship after inspecting all legacy edit/delete semantics.

Required invariants:
- one contribution ↔ at most one Activity transaction;
- recording an existing SIP occurrence must not post a second transaction;
- linking an existing ordinary Investment transaction to a holding must not create a second transaction;
- linked transaction edit/delete must synchronise the holding contribution exactly once, or use a guarded reverse-and-rerecord flow;
- manual invested-total adjustment is explicit and audited, and does not silently create an Activity transaction;
- a valuation-only update never changes account balance, Activity or recurring payment state;
- source account balance and DEC-050 rules continue to be enforced by the existing ledger command.

The current recurring SIP occurrence link is a useful foundation, but it currently links to a transaction without a holding relationship. Do not silently reinterpret existing SIP links as holding contributions.

### 4.3 Valuation history

Store dated manual valuation observations, including the new value, date and optional note/source. A valuation update changes the current holding valuation and adds a history entry in one commit. It does not post cash. Editing/deleting a valuation observation must preserve an auditable history and a deterministic current-value rule; define whether only the latest dated observation or an explicitly selected current value is authoritative before coding.

### 4.4 Manual assets

Keep manual assets distinct from investment holdings. This collection is for non-investment property/valuables and other user-entered assets in the legacy scope. It needs a name, type, current estimated value, valuation date and notes. Do not copy a gold holding into manual assets as well. No asset valuation update should create an account transaction.

### 4.5 Liabilities and balance history

A liability record should preserve its identity, type, outstanding amount, balance-as-of date, interest-rate convention, EMI, remaining tenure and optional extra monthly/annual assumptions. Actual dated balance observations should be stored separately from the calculated projection. A progress baseline must remain stable when the user adds later actual observations.

Payoff projections should be pure/read-only calculations. First reproduce the legacy schedule semantics and test boundary cases (month length, payment date, rate period, annual extra timing, final partial EMI, early payoff, zero/invalid rate and insufficient inputs). Display estimates and assumptions; never label them as lender-confirmed figures.

### 4.6 EMI recurring-template relationship

A liability may reference one Expense recurring template. The relationship must be explicit and unique where required. Editing or deleting either side must show the impact and preserve referential integrity; do not silently create a second reminder. The recurring occurrence remains a planned event until an actual payment is recorded through the existing payment/Activity flow. No automatic bank deduction.

## 5. Wealth projection and anti-double-counting rules

Wealth must be a read-only projection assembled from owning modules. Proposed breakdown:

- liquid bank/Cash balances from the canonical account projection;
- manual assets from the manual-asset collection;
- investment assets from current holding valuations, not invested contributions;
- personal-lending receivables from outstanding borrower principal, not total historical lending or interest;
- liabilities from current outstanding balances.

Important exclusions/decisions:
- Do not add an Investment account's ledger balance and the same holding's valuation as if they were two assets. Define and test how Investment-type accounts are used before including them in liquid totals.
- Do not count a holding in both Investments and manual assets.
- Do not count Investment contributions as expenses or as a second asset on top of the current valuation.
- Do not count lending principal repayments as income; only outstanding receivable principal belongs in the asset projection.
- Keep Lending Pool available funds separate until its ownership and relationship to account-funded movements and borrower receivables can be reconciled without duplication. Do not add gross Pool funding movements as wealth.
- Reconciliation snapshots and projected loan schedules are not assets or liabilities in addition to their underlying records.
- Missing/invalid/stale manual valuations must be visibly labelled; do not fabricate net worth.

The final wealth formula and inclusion of any additional asset class must be signed off after the current Account, Lending Pool and liability source projections have been mapped together.

## 6. UX direction

Use a calm, compact mobile-first experience; keep detailed controls behind progressive disclosure rather than crowding the overview.

**Investments**
- Portfolio value, invested amount and gain/loss as separate figures.
- Allocation by holding type.
- Holding list with value date/status and clear manual-update affordance.
- Holding detail with contribution history, valuation history and edit history.
- Add/edit holding and manual valuation flows.
- SIP/contribution entry and safe linking of an existing Investment transaction.

**Loans & Liabilities**
- Outstanding balance, EMI, rate and remaining tenure at a glance.
- Separate actual balance history from projected payoff schedule.
- Scenario inputs for extra monthly/annual payments, with assumptions visible.
- Progress baseline and variance, clearly labelled as user-entered vs calculated.
- Recurring EMI link status and safe link/unlink flow.

**Wealth**
- One concise net-worth figure only when all required source projections are valid.
- Expandable breakdown with source and as-of dates.
- Explicit unavailable/review states for missing source domains; no placeholder totals.

## 7. Delivery slices and gates

1. **H1-A domain contracts and parity tests:** settle legacy schema, exact contribution/edit/delete semantics, manual valuation history and investment account treatment. No UI yet.
2. **H1-B Investments workspace:** holdings CRUD, manual valuation/history, invested-total adjustments, contribution/SIP lifecycle, safe Activity linkage and recurring SIP integration.
3. **H1-C Loans & Liabilities:** liability CRUD, legacy-matched payoff engine, actual balance history, progress baseline/variance and recurring EMI linkage.
4. **H1-D Wealth projection:** only after Account, Investments, Lending Pool/receivables and Liabilities projections pass anti-double-counting tests.
5. **H1-E acceptance:** exact-head TypeScript/ESLint/unit/build, isolated Pages preview, synthetic fixture coverage, iPhone and desktop/mobile/accessibility review, cross-surface regressions, docs/backlog reconciliation and explicit user acceptance.

Every slice is staging-first and uses synthetic test data. Do not merge to production `main`, deploy production Pages/Worker, modify D1/OAuth/Drive, or import real financial data without separate explicit authorisation.

## 8. Minimum regression matrix

- Create/edit/delete a holding; preserve identity and audit reason.
- Manual invested-total change is independent from manual current-value change.
- Valuation update/history changes no Activity transaction, account balance or recurring occurrence.
- Contribution posts one Investment transaction, increments one holding once, and respects source-account/DEC-050 rules.
- Link an existing Investment transaction and existing SIP occurrence without duplicate posting.
- Edit/delete/reverse a linked contribution without orphaning the holding or changing the account twice.
- Partial/full SIP payment and occurrence advancement remain consistent with FM-01F.
- Gain/loss and percentage handle zero invested amount and negative returns.
- Liability payoff schedule matches legacy oracle across ordinary, boundary and early-payoff cases.
- Actual balance-history entries compare with the fixed progress baseline and do not rewrite projections.
- EMI recurring link create/edit/unlink/delete preserves one reminder and one actual Activity payment.
- Wealth totals reconcile to source projections; test investment account/holding overlap, lending receivable vs Pool, manual asset overlap, and liability subtraction.
- Missing, invalid and stale manual values produce honest review states rather than guessed figures.

## 9. Open design questions before implementation

1. Confirm the exact legacy Investment holding fields and whether contribution edit/delete adjusts invested amount automatically or through a separate command.
2. Confirm how legacy manual valuation history is stored and which observation is authoritative.
3. Reproduce the legacy liability payoff formula exactly, including monthly rate conversion, EMI date convention, annual-extra timing and rounding.
4. Confirm whether an Investment-type Account represents a cash ledger balance, a container for holdings, or both in legacy usage; prevent double counting.
5. Confirm how the legacy Wealth screen includes Lending Pool cash and outstanding borrower principal.
6. Confirm whether legacy assets include any categories beyond those in the current audit inventory.

Until these are answered from source and recorded as decisions, keep the domain design provisional and do not implement irreversible schema or calculation choices.

## 10. Source references reviewed

- `docs/LEGACY_FEATURE_PARITY_AUDIT_2026-12-24.md`, section 8 (legacy investments, wealth, liabilities).
- `docs/PRODUCT_WIDE_MODERNISATION_PROGRAM.md`, Wealth & Investments capability row and FM-01H sequence.
- `docs/PRODUCT_ROADMAP.md`, financial terminology and wealth calculation consistency.
- `frontend-next/src/transactions/store.ts`, current WorkspaceSnapshot and persistence validation.
- `frontend-next/src/transactions/ledger.ts`, Investment transaction posting and DEC-050 balance assessment.
- `frontend-next/src/transactions/PlanningWorkspace.tsx` and `frontend-next/src/transactions/store.ts`, recurring SIP occurrence and existing-transaction linking.
- `frontend-next/src/App.tsx`, current Investments and Wealth navigation destinations.

