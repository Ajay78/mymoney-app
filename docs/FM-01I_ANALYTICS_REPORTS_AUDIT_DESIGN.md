# FM-01I — Analytics & Reports legacy audit and design brief

**Date:** 27 December 2026  
**Status:** Read-only legacy/source audit and proposed design; no runtime implementation is included.  
**Legacy source:** `main` at `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`.  
**Next source:** `staging-next` at `1bb8b2186b3dfbb81099a93bffa6215f1747a2f4`.  
**Programme:** FM-01I — Analytics & Reports.  
**Governing rules:** DEC-036, DEC-047, DEC-048, DEC-049 and the current approved FM-01E–FM-01H source contracts.

## 1. Purpose and boundaries

FM-01I restores the legacy Reports and Spending Analysis experience in My Money Next and makes its reporting source trustworthy across the canonical modules already delivered on `staging-next`.

This is a **source audit and design proposal**, not implementation approval for any new financial formula or behaviour. The next implementation proposal must remain frontend-only, mock/synthetic-data-only, read-only with respect to source records, and deployed through the isolated `mymoney-next-staging` Pages project. No Worker, D1, API, OAuth, Google Drive, production `main`, production Pages, real financial records, data migration or cutover is in scope.

The module must preserve the intelligence of the legacy reports while improving hierarchy, readability, responsive charts, accessibility, and explanation of what each figure includes. Reports must never create, edit, delete, relabel, or repair financial records.

## 2. Verified implementation baseline

### 2.1 Legacy Reports and Spending Analysis

The legacy UI and logic live in the root `index.html` on `main` (not `src/index.js`, which is the Worker entry point).

Relevant source locations/functions in that file:

- Reports screen markup: the `<section id="reports" class="page reports-page">` block, including the monthly period selector, export actions, summary cards, smart report, monthly insights, spending breakdown, cash-flow summary, savings rates, category breakdown, uncategorised expenses, six-month trends, and savings-performance history.
- Spending Analysis markup: the `<div id="spending" ...>` block within the Reports page, including the period selector, total/daily-average/month-over-month summary, category list and transaction-level detail.
- `periodTransactions(key)`: selects transactions whose date begins with the selected `YYYY-MM` key. Undated records do not enter a monthly period.
- `sumKind(list, kind)`: totals a transaction kind using its recorded amount.
- `renderReports()`: calculates all monthly report cards, insights, cash-flow and savings summaries, category breakdowns, six-month trends and savings performance.
- `exportReportsCSV()`: exports selected-month transaction rows.
- `exportReportsPDF()`: creates a multi-page monthly transaction statement with first-page Income, Expenses, Investments and Free Surplus totals.
- `renderSpendingAnalysis()`: computes spending totals, daily average, previous-month comparison, category shares, category transaction counts and a transaction drill-down with Edit action.
- `renderSmartSpendingAlerts(currentRows, previousRows)`: emits a maximum of five threshold-based spending alerts and category Review actions.
- `updateSelectedMonth(value)`: accepts a valid `YYYY-MM` period and refreshes the view.

### 2.2 Current Next state

- More → Reports is present in navigation, but `frontend-next/src/App.tsx` currently routes it to the generic “Module not implemented” placeholder. There is no Reports workspace or report selector in the current Next frontend.
- More → Spending Analysis is not a separate navigation destination; it is a section of the legacy Reports experience. Keep it discoverable within Reports unless a later user-approved navigation decision says otherwise.
- The Next workspace already has canonical browser-local collections for accounts, transactions, Lending loans/Pool records, budgets, goals and goal entries, recurring templates/occurrences, payment commitments, investment holdings/valuations/contributions/basis adjustments, liabilities and manual assets. These are represented by `WorkspaceSnapshot` in `frontend-next/src/transactions/store.ts`.
- Relevant existing domain sources include `domain/records.ts`, `domain/planning-records.ts`, `domain/investments.ts`, `domain/liabilities.ts`, `domain/wealth.ts`, `transactions/lending-activity.ts`, `transactions/ledger.ts` and the account-balance projection modules.
- The Dashboard remains a separate experience. FM-01I must not quietly make the Dashboard’s synthetic/prototype widgets appear ledger-connected or replace its own roadmap scope.

## 3. Legacy capability inventory and classification

| Legacy capability | Classification | Verified legacy behaviour / preservation requirement |
|---|---|---|
| Selected-month reporting period | Preserve + Improve | One `YYYY-MM` month selector drives Reports and Spending Analysis. Empty periods show an honest empty state. |
| Monthly Income, Expenses, Investments and Free Surplus | Preserve | Income, Expense and Investment transactions are summed separately. Free Surplus = Income − Expenses − Investment contributions. Transfers are excluded from these totals. |
| Smart monthly review | Preserve + Improve | Describes positive/negative free surplus, missing income, savings rate, largest expense category and previous-month comparison; explicitly avoids unsupported comparison when no prior history exists. |
| Month-over-month insights | Preserve | Compares Income, Expenses, Investments and Free Surplus in absolute currency amounts; highlights the largest category movement. No forecast is implied. |
| Spending breakdown | Preserve + Improve | Top five expense categories and three largest recorded expenses; includes an estimated monthly equivalent for active recurring Expense templates, clearly separated from actual spending. |
| Cash-flow summary | Preserve | Income, Expenses, Investment contributions and Free Surplus, plus lifetime totals. Own-account transfers are excluded. |
| Savings rates | Preserve | Savings rate = (Income − Expenses) ÷ Income. Free Surplus rate = (Income − Expenses − Investments) ÷ Income. Investment contributions are not deducted from the first rate. |
| Expense category breakdown | Preserve | Category totals and share of selected-period expenses, sorted by amount. |
| Uncategorised expenses | Preserve + Improve | Shows amount and transaction count for missing or unrecognised expense categories; calls out that they are excluded from recognised-category breakdown. |
| Six-month trends | Preserve + Improve | Six months ending with the selected month; Income, Expenses and Investments are separate series. |
| Six-month savings performance | Preserve | Monthly savings rate and Free Surplus after investments; months without Income show no savings-rate percentage. |
| Spending daily average | Preserve | Current month uses elapsed calendar days; historical month uses all calendar days in that month. |
| Spending comparison alerts | Preserve | Overall alert threshold: increase of at least ₹1,000 and at least 20%. Category alert threshold: increase of at least ₹500 and at least 25%, or newly recorded category spend. Maximum five alerts. |
| Category drill-down | Preserve + Improve | Select a category to see its transactions, totals and Edit action. The user can navigate to the source transaction rather than edit a report copy. |
| Monthly CSV export | Preserve + Improve | Selected-month transaction rows with Date, Type, Description, Category, Account, Transfer to, Amount (INR), Notes. CSV quoting and UTF-8 BOM are present in legacy. |
| Monthly PDF export | Preserve + Improve | Multi-page statement with period, transaction count, generated date, first-page summary totals and transaction detail columns. |
| Forecasts and unsupported performance history | Deferred | No forecast, market-derived return, reconstructed historical net-worth chart or invented prior value. Only recorded/canonical data is eligible. |

No legacy Reports capability is approved for removal. Any intentional change to a calculation, period, threshold, export scope or included record family requires a Decision Log entry and explicit user approval before implementation.

## 4. Financial and reporting invariants

### 4.1 Source-of-truth rules

1. Reports are read-only projections of canonical source records. Do not maintain a second editable copy of any amount.
2. A source financial event must affect a report exactly once.
3. Use date-effective canonical projections where the report asks for a balance or as-of position; do not substitute current totals for historical values.
4. Preserve date-only semantics. Do not shift a transaction into an adjacent month through UTC/local-time conversion.
5. Preserve exact paise internally and use existing rupee-compatible adapters. Do not introduce floating-point aggregation or new rounding rules.
6. Invalid, missing or undated records must not silently be assigned to a month. Surface data-quality limitations where they materially affect report completeness.

### 4.2 Cross-module inclusion and exclusion

- **Accounts / Activity:** Income, Expense, Investment and Transfer remain distinct. Transfers between a user's own accounts are not income or expense. Ordinary monthly flow totals exclude transfers.
- **Split expenses:** Where a Next Expense has category allocations, the overall Expense amount is counted once. Category views distribute that amount across its allocations; never count both the parent category and its allocation rows.
- **Personal Lending:** Principal lent and principal repaid are balance movements, not Income or Expense. Linked interest is already represented by its linked Income transaction and must appear once, not again through repayment history. Lending Pool capital/funding is not income or expense. Lending analytics may be linked as a separate view only where its existing canonical calculations support it.
- **Payments & Recurring:** A paid commitment/occurrence is not a second transaction. Actual cash flow comes from its linked transaction. Active recurring Expense templates may support a clearly labelled *estimated monthly equivalent*; this is not actual spending, a due-date forecast or a liability.
- **Budgets:** Expense actuals can be compared with the relevant month's budget limits. Preserve existing budget category allocation semantics and statuses. A budget is a plan, not an expense.
- **Savings Goals:** Goal entries and saved balances are tracking-only. They are not additional Income, Expense, Transfer or Investment transactions. Do not add goal contributions to cash flow if the linked Activity transaction is already present.
- **Investments:** Investment contributions are shown separately from Expenses and are deducted only for Free Surplus. Holdings, manual valuations, invested-basis adjustments and current portfolio values are stock/position information, not monthly cash-flow events. A linked contribution must not be counted twice.
- **Loans & Liabilities / Wealth:** Liability outstanding balances, payoff estimates, manual assets and Wealth net worth are not monthly Income/Expense events. Any later balance/trend view must use actual dated snapshots or explicitly labelled estimates; never reconstruct missing history.
- **Upcoming commitments:** Planned/unpaid amounts are not transactions and must not be counted as actual spending or net-worth liabilities.

### 4.3 Definitions to preserve visibly

| Metric | Definition |
|---|---|
| Free Surplus | Income − Expenses − Investment contributions |
| Savings rate | (Income − Expenses) ÷ Income; unavailable when Income is zero |
| Free Surplus rate | Free Surplus ÷ Income; unavailable when Income is zero |
| Monthly expense daily average | Current month: selected-month expenses ÷ elapsed calendar days; historical month: expenses ÷ total calendar days |
| Recurring monthly equivalent | Sum of active Expense templates normalised by frequency; estimate only, not actual expense |
| Month-over-month change | Selected-month absolute amount minus previous-month absolute amount; no comparison claim if the prior month has no records |

The labels and helper copy must make clear that “Savings rate” includes recorded investment contributions in savings, while “Free Surplus” subtracts them.

## 5. Proposed user experience

The experience should feel like a modern financial product, not a dense spreadsheet or accounting report.

### 5.1 Reports overview

1. **Period control:** A compact month selector at the top. One selected period synchronises every report section and Spending Analysis.
2. **At-a-glance summary:** Four clear metrics — Income, Expenses, Investments and Free Surplus — with accessible semantic styling and short explanations.
3. **Monthly review:** A concise narrative with only evidence-supported observations. No generic AI copy or invented advice.
4. **Cash-flow and savings:** Clear separation between cash flow, investment contributions and the two savings-rate definitions.
5. **Spending insights:** Category share, largest transactions, uncategorised review and recurring-template estimate.
6. **Trends:** Readable six-month comparisons with labels/values available without relying on colour alone.
7. **Exports:** CSV and PDF actions remain easy to find, but should not dominate the first screen.

Use progressive disclosure for long category lists, transaction details and secondary lifetime figures. Keep the mobile layout one-column, with no cramped two-column cards at narrow widths. Dark mode must use semantic theme tokens and accessible contrast.

### 5.2 Spending Analysis

Keep it inside Reports as a distinct, clearly labelled section. Present:
- total spending, daily average and previous-month change;
- threshold-based review alerts;
- selectable category rows with amount, share and transaction count;
- a selected-category transaction list with contextual navigation/edit of the canonical source record.

Do not place edit/delete controls on a derived report object. Route actions through the same transaction editor and validation used by Activity.

### 5.3 Exports

Preserve selected-month scope and the legacy core columns. Improve layout and accessibility, not the financial content silently. Exports must:
- use the same selected period and totals as the on-screen report;
- identify the reporting period and currency;
- include transfer destination for Transfer records;
- preserve notes and safe CSV escaping;
- paginate PDF tables without clipping or dropping long text;
- handle empty periods with a clear message and no misleading empty statement;
- never mutate workspace records or source data.

Any proposed extra export columns, goal/holding/liability reports or cross-domain PDF sections must be separately classified and approved.

## 6. Proposed delivery sequence

### I0 — source audit and design (this document)

- Confirm legacy and Next baselines, current route and source contracts.
- Inventory every legacy report capability and linked-module effect.
- Record formulas, period boundaries, export scope and empty/invalid states.
- Obtain user review of the design and resolve open decisions before runtime implementation.

### I1 — pure report selectors and parity tests

- Add pure, deterministic selectors over `WorkspaceSnapshot`; no React or browser APIs in calculation modules.
- Keep transaction-flow, category-allocation, recurring-estimate and period aggregation helpers independently testable.
- Test all metric definitions, date boundaries, missing data, split allocations, linked Lending interest, linked payments, investments, and no-double-count rules.
- Add fixture coverage to the isolated synthetic test workspace without introducing any real data.

### I2 — Reports overview and Spending Analysis workspace

- Replace the generic Reports placeholder with a focused Reports workspace.
- Add the month selector, summary metrics, smart review, month comparison, spending/category views, cash-flow/savings metrics and six-month trends.
- Keep all derived views read-only; transaction editing navigates to the canonical Activity editor.
- Ensure mobile, desktop, narrow viewport, light and dark theme behaviour.

### I3 — CSV/PDF export parity

- Add selected-month CSV and PDF exports using tested pure row/summary builders.
- Verify multi-page PDF output, long descriptions/notes, special characters, currency formatting and no clipping.
- Ensure exports and visible totals share the same selectors.

### I4 — cross-module regression and closeout

- Reconcile all report values with source-module totals for synthetic scenarios.
- Run complete module and app regression suites.
- Complete documentation, exact-head CI, isolated Pages deployment and user iPhone staging acceptance.
- Keep FM-01I In Progress until the staging scope is accepted and all agreed core parity is verified. Production release remains a separate approval.

## 7. Required scenario matrix

| Scenario | Expected result |
|---|---|
| Income + Expense + Investment + Transfer in one month | Totals separate the three financial kinds; transfer excluded from Income/Expense/Investment/Free Surplus |
| Only transfers in selected month | No income/expense/investment totals; no false surplus inference |
| Income is zero | Savings-rate values show unavailable, not 0% |
| Expenses exceed Income | Negative savings and Free Surplus are shown with clear sign/tone |
| No records in previous month | Comparison is unavailable; no fabricated zero-baseline percentage |
| Previous-month records exist but one category is new | New category spend is identified; comparison uses absolute amounts |
| Expense with multiple allocations | Overall expense counted once; category shares sum to its allocation amounts |
| Missing/unrecognised category | Amount and count appear in uncategorised review; no category silently invented |
| Current month part-way through | Daily average denominator is elapsed calendar days |
| Historical month | Daily average denominator is full calendar days in month, including leap-year February |
| Six-month trend across year boundary | Correct month ordering and labels; no missing month or duplicate |
| Recurring weekly/monthly/quarterly/yearly Expense templates | Monthly equivalent uses legacy normalisation and is labelled estimate, separate from actual spend |
| Paused/non-Expense recurring template | Excluded from active recurring Expense outlook |
| Linked Lending repayment with principal and interest | Principal is not Income; linked interest Income appears once |
| Lending Pool funding/adjustment | Not counted as Income or Expense |
| Linked recurring/payment commitment | Actual linked transaction counted once; planning record not added again |
| Investment contribution linked to holding | Investment transaction counted once; holding valuation not treated as cash flow |
| Goal contribution linked to transaction | Activity transaction counted once; goal entry does not duplicate it |
| Undated or invalid-date record | Not silently assigned to selected month; review/completeness behaviour is explicit |
| No selected-month transactions | Clear empty state; exports do not create a misleading empty statement |
| CSV special characters, commas, quotes, newlines, ₹ | Correct quoting/encoding and readable values |
| PDF long text and many rows | Multi-page output, no clipped/lost transaction rows or page overlap |
| Edit from Spending Analysis | Opens canonical transaction editor and preserves all Activity validation/linked-record guards |
| Light/dark and iPhone narrow width | Contrast, chart labels, actions and period control remain usable without horizontal overflow |

## 8. Open decisions for user review

These are design questions, not approved changes:

1. **Report scope:** Preserve the legacy Reports page as the core and include only safe, source-backed cross-module views in this milestone; do not expand into a new net-worth performance report.
2. **Period control:** Keep the legacy single-month selector for I1–I3. Custom date ranges and annual reports can remain deferred unless the user explicitly reprioritises them.
3. **Recurring outlook:** Preserve the legacy monthly-equivalent estimate based on active Expense templates, with clear estimate-only wording. Do not mix it into actual expense totals.
4. **Split-expense presentation:** Use allocation-level categories for category breakdown while counting the parent transaction once overall. This follows the canonical Next split-expense source contract; it is an implementation mapping, not a change to account posting.
5. **Export format:** Preserve the current monthly transaction CSV/PDF scope and core columns first. Any richer analytics PDF, annual workbook or additional domain exports should be separately scoped.
6. **Threshold alerts:** Preserve legacy thresholds (overall +₹1,000 and +20%; category +₹500 and +25%) unless the user explicitly approves a change.
7. **Undated/malformed records:** Do not include them in a guessed month. Decide during implementation whether to show a concise “excluded from this period” data-quality cue or link to Data Health; never repair them from Reports.

## 9. Explicit deferrals and non-goals

- No paid AI/LLM-generated narrative, external analytics service or new infrastructure.
- No market prices, broker/bank sync, automatic valuation or investment return reconstruction.
- No tax calculations, capital-gains/tax-lot logic, XIRR, dividends or portfolio performance calculations absent separate approval.
- No automatic budget adjustments, goal transfers, transaction creation or changes to account balances.
- No new lending interest convention, forgiveness/write-off, or alternate principal accounting.
- No liability amortisation changes or lender-provided balance inference.
- No automatic correction, deletion, deduplication, relabelling or migration of malformed/legacy records.
- No real-data migration, backup/restore, Worker/D1/API integration or production release.
- Full Data Health/Audit/Corrections and backup/import parity remain FM-01J; they must not be pulled forward into Reports as ad-hoc repair tools.

## 10. Future assistant compatibility (DEC-047)

- **Navigation:** More → Reports; Spending Analysis remains a Reports subview.
- **Entities:** Transactions, accounts, category allocations, budgets, recurring templates/occurrences, payment commitments, lending loans/repayments, investment holdings/contributions/valuations, goals/goal entries, liabilities and manual assets.
- **Read operations:** Read-only report selectors by month, category, source record and report section.
- **Actions:** Export selected-period CSV/PDF; navigate to canonical source records for review/edit. No report-originated financial mutation.
- **Validation/calculations:** All report calculations use the same pure selectors and integer-paise contracts as the UI; formulas and period rules are documented above.
- **Linked effects:** Linked Lending interest, recurring payments, Investment contributions and Goal activity must never be double-counted.
- **Audit:** Report viewing/export is read-only; source-record edits remain audited by the owning module.
- **Assistant support status:** Read-only supported in principle; exports draftable; write-enabled is unsupported for Reports.

## 11. Source and implementation references

Legacy `main`:
- `index.html`: Reports/Spending Analysis markup, `periodTransactions`, `sumKind`, `renderReports`, `exportReportsCSV`, `exportReportsPDF`, `renderSpendingAnalysis`, `renderSmartSpendingAlerts`.

Next `staging-next`:
- `frontend-next/src/App.tsx`: Reports currently resolves to generic placeholder.
- `frontend-next/src/transactions/store.ts`: `WorkspaceSnapshot` canonical collections and local mock workspace.
- `frontend-next/src/domain/records.ts`: lossless transaction/account adapters and split-allocation-related source contract.
- `frontend-next/src/domain/planning-records.ts`: budget, goal, recurring and payment record adapters.
- `frontend-next/src/domain/investments.ts`, `liabilities.ts`, `wealth.ts`: canonical investment, liability and Wealth calculations.
- `frontend-next/src/transactions/lending-activity.ts`: derived Lending principal events; linked interest remains a normal Income transaction.
- `frontend-next/src/transactions/ledger.ts` and account projection modules: account and transaction source semantics.
- `frontend-next/src/transactions/test-fixtures.ts`: isolated synthetic test workspace.



## 12. Implementation status reconciliation — 30 December 2026

The original I0 design snapshot above is historical and its “Current Next state” description is no longer current. Source inspection of `main` on 30 December 2026 confirms:

- More → Reports is wired to `ReportsWorkspace` in `frontend-next/src/App.tsx`; it is not a generic placeholder.
- `frontend-next/src/transactions/reports.ts` contains pure selectors for month totals, category allocations, uncategorised spend, largest expenses, daily averages, recurring monthly estimates, threshold alerts, six-month trends, lifetime totals, category movements and CSV rows.
- `ReportsWorkspace.tsx` provides the month selector, Overview and Spending Analysis tabs, monthly summary, savings definitions, cash-flow/lifetime totals, category drill-down, recurring estimate, six-month trends, month comparison, review alerts, CSV export and printable PDF statement.
- Existing `reports.test.ts` covers core formula, period, split-allocation, future-date, recurring estimate, alert-threshold and CSV-row behaviour.
- The reports workspace is read-only. Transaction drill-down opens the canonical Activity transaction; it does not edit report copies.

### Current closeout status

I1 selector implementation and core unit coverage are present in source. I2 Reports and Spending Analysis workspace is present. I3 CSV and printable PDF/statement output are present. These are implementation findings, not a claim of complete legacy parity or production acceptance.

The remaining FM-01I work is I4 cross-module reconciliation and evidence:
- Verify linked Lending interest appears once while principal and Pool movements remain excluded from income/expense.
- Verify recurring/payment records do not duplicate linked actual transactions.
- Verify Investment and Goal contribution links do not double-count activity.
- Reconcile budget/category semantics and report totals against the same synthetic fixture used by source modules.
- Inspect PDF pagination and long text on an actual generated statement, plus CSV special-character handling.
- Complete responsive, light/dark and iPhone staging acceptance.

A focused `ReportsWorkspace.test.tsx` covers UI summary exclusion of future-dated transactions, split-expense category drill-down to the canonical Activity record, and unavailable savings rates when income is zero. The additions passed exact-head verification run #1660 (typecheck, lint, 645 unit tests and production build) and were merged with the Calendar boundary correction as `df18a26fccb00911bc61b1c3f93abad8024996b9` on 30 December 2026. This merge did not trigger a production deployment.

No new financial formula, threshold, data mutation, real-data migration, Worker/D1/auth/configuration change, production deployment or release approval is included in this closeout.


## 13. Calendar & Forecast boundary review — 30 December 2026

The existing Calendar & Forecast workspace was reviewed alongside Reports because both consume canonical transaction and planning records. Calendar keeps actual transactions distinct from one-time commitments and recurring occurrences; its forecast is explicitly a planning signal, not a guaranteed balance projection. Recurring placeholders are generated read-only and persisted occurrence history takes precedence, including partial-payment remaining amounts.

A boundary review found that the forecast end date was calculated as today plus the selected number of days and then included both endpoints. That made “Next 30 days” cover 31 calendar dates. The horizon now ends at today plus 29 days for a 30-day selection (and analogously for 60/90), so each label represents the exact inclusive number of calendar dates. A UI regression test covers the last included date and first excluded date.

This is a date-window correction only. It does not change payment status, due dates, recurrence generation, transactions, account balances, or saved records. Calendar's existing tests cover actual/scheduled separation, future-dated actual visibility, independent filters, recurrence projection, and persisted partial-occurrence precedence.

The shared staging acceptance remains consolidated: verify Calendar month boundaries, 30/60/90-day forecast edges, overdue/partial/paid/missed records, recurring end modes, and no duplicate scheduled items alongside Reports, Accounts, Activity, Payments & Recurring, Investments & Wealth, Budget and Goals.
