# FM-01E — Transactions & Accounts Modernisation Brief

**Status:** Discovery complete; isolated Activity + Accounts concept prototype under user review in PR #189. No implementation or financial-rule change is approved.  
**Target branch:** `staging-next`  
**Legacy baseline:** `main`, `index.html` at `c63bcd0cebf38544ae50e2ac38f7edeae6a7240f`  
**Next baseline inspected:** `staging-next` after PR #188 at `db250631673ee3fd3081cfa214ae6f90e5b6cef4`  
**Dashboard dependency:** PRs #184, #187 and #188 are merged to `staging-next`; the workspace-backed Dashboard is the accepted current baseline.  
**Purpose:** Product-wide modernisation of the Transactions & Accounts module while preserving all established financial behaviour, linked-record semantics and feature parity.

---

## 1. Executive direction

FM-01E is not a fresh transaction screen and it is not a simplified ledger. It is the modern replacement for the legacy Activity, Accounts, Cash Wallet, account detail, cash-adjustment and reconciliation experience.

The work must achieve both outcomes:

1. **Product quality:** a coherent, premium, mobile-first experience with fast entry, readable activity, clear account balances, safe actions and progressive disclosure.
2. **Functional parity:** every legacy capability and financial effect is inventoried, classified, implemented or explicitly deferred with a reason and revisit milestone. No capability disappears because it was not visible in a prototype.

The module should feel calm and immediate, not like an accounting spreadsheet squeezed onto an iPhone. Use a strong visual hierarchy, compact summary surfaces, useful search/filter controls and clear transaction details. Keep advanced filters, reconciliation history and technical audit detail out of the primary reading path until requested.

The isolated Activity + Accounts concept prototype is available for user review in PR #189. Implementation follows only after the user accepts the design and the acceptance matrix is testable.

## 2. Scope and classification

### Included in FM-01E

- Global Activity timeline and account-specific activity.
- Income, Expense, Investment and Transfer entry, details, edit and delete safeguards.
- Search, month/custom-date selection and all existing Activity filters.
- Account list, account creation/editing, account identity and bank/institution display.
- Account detail, date-effective balances, balance breakdown and linked activity.
- Cash Wallet as a distinct account, physical-cash adjustments and historical Cash treatment.
- Statement-date account reconciliation and reconciliation history.
- Cross-module read-only Lending principal/repayment events and their account effects.
- Lending Pool funding effects on the source account and separate Pool projection.
- Linked-record protection and account deletion dependency checks.
- Readable audit events and preservation of linked metadata.
- Responsive, accessible, Light/Dark-compatible UX using the shared design system.
- Existing export and backup boundaries; no new import or cloud integration is implied.

### Explicitly outside this module

- Full Personal Lending borrower/repayment/Pool management UI (FM-01G), although linked Lending events and balance effects must be represented safely here.
- Recurring template/occurrence management and one-time commitment management (FM-01F), although linked transaction metadata and safe edit/delete effects must be preserved.
- Budgets and Savings Goals (FM-01F).
- Investment holdings, Wealth and Liabilities (FM-01H).
- Full Data Health, duplicate review and correction centre (FM-01J / platform work); FM-01E must still surface relevant validation/review states and avoid unsafe actions.
- Reports and analytics redesign (FM-01I).
- Backend, Worker, D1, OAuth, Google Drive, bank connections, real-data migration, production persistence or cutover.

A deferral is not deletion. The feature register must identify the owner workstream and revisit point.

## 3. Legacy source map — verified at the stated baseline

The following locations were rechecked against the exact legacy source SHA in the header. Line numbers refer to that exact `index.html` file.

| Legacy capability | Source symbol | Line |
|---|---|---:|
| Account balance calculation and breakdown | `accountBalance`, `accountBalanceBreakdown` | 2481–2513 |
| Statement-date balance | `accountBalanceAsOf` | 2514 |
| Lending Pool movement effects | `lendingPoolMovementBalanceAsOf`, `lendingPoolBalanceAsOf` | 2516 onward |
| Lending events in unified Activity | `lendingActivityEvents`, `lendingEventHTML` | 2686 onward |
| Activity search, filters, date range and merged timeline | `renderActivity` | 2698 |
| Transaction details and edit | `showTransactionDetails`, `openEditTransaction` | 3000, 3036 |
| Transaction create/update and linked recurring rules | `saveTransaction` | 3038 |
| Account detail and linked activity | `accountDetailEvents`, `viewAccount` | 3056–3057 |
| Physical Cash adjustment | `saveCashAdjustment` | 3059 |
| Account reconciliation | `openAccountReconciliation`, `saveAccountReconciliation` | 3060, 3072 |
| Account edit and creation | `editAccount`, `saveAccountDetails`, `saveAccount` | 3080–3082 |
| Generic deletion and account reference guard | `deleteItem` | 3399 |
| Duplicate transaction review | `buildTransactionDuplicateCandidates` | 3518 |
| Historical Cash review/linking | `openCashLegacyReview`, `linkCashLegacyEntry` | 3580–3584 |
| Data Health findings | `renderDataHealth` | 3586 |
| Full local data export/import | `exportData`, `importData` | 3690–3691 |

Important legacy semantics confirmed in source:

- Account balance is a composite, date-aware calculation: opening balance + income − outflows + transfer-in − transfer-out − principal lent + principal repaid − account-funded Lending Pool transfers + Cash adjustments.
- Linked interest is a normal Income transaction; principal remains a separate lending event. Do not double-count interest or classify principal as income.
- Activity merges ordinary transactions with Lending principal events and applies the same period, account, category, amount and text filters to both.
- Account detail includes its balance, identity, Cash adjustment controls/history where relevant, reconciliation history and account-linked activity.
- Account deletion is blocked while transaction or lending loan/repayment references remain.
- Historical Cash records distinguish link-only from link-and-include treatment. The choice must never be guessed or silently applied.
- Recurring-linked transaction edits preserve original type/account constraints and update the related occurrence safely.

## 4. Current Next implementation — source inspection

Inspected current paths:

- `frontend-next/src/transactions/TransactionsWorkspace.tsx`
- `frontend-next/src/transactions/ledger.ts`
- `frontend-next/src/transactions/store.ts`
- `frontend-next/src/transactions/LendingWorkspace.tsx`
- `frontend-next/src/transactions/AuditHistory.tsx`
- `frontend-next/src/domain/records.ts`
- `frontend-next/src/domain/account-postings.ts`
- `frontend-next/src/domain/balance-assessment.ts`
- `frontend-next/src/domain/lending-pool-postings.ts`

Current test inventory includes:

- 36 focused TransactionsWorkspace UI tests.
- 15 ledger tests.
- 6 workspace-store persistence/audit tests.
- 9 legacy domain-oracle tests.
- 9 account-posting projection tests.
- 11 date-effective balance-assessment tests.
- 9 Lending/Pool projection tests.

These are valuable foundations, not proof of complete legacy parity. The remaining gaps below must be addressed explicitly.

### 4.1 Verified current strengths

- Accounts and Activity have working staging routes.
- Account creation, account detail, name/purpose/notes editing and basic account deletion exist.
- Bank/institution marks, Cash Wallet distinction and opening-date handling exist.
- Income, Expense, Investment and Transfer entry exist.
- Transfer source/destination handling and combined-balance invariants have tests.
- Activity has free-text search, type/account/category/amount filters and month/custom-date range.
- Transaction detail, ordinary edit/delete, linked-record restrictions and confirmation flows exist.
- Cash physical adjustments and dated reconciliation snapshots exist.
- DEC-050 warning/confirmation is integrated for Expense, Investment and Transfer through PR #171; user previously confirmed the staging warning flow.
- The D2 typed domain boundary, D3 account-posting projection and pure DEC-050 assessment exist.
- PR #175 added a partial staging Personal Lending/Lending Pool workspace; it uses the composite Lending/Pool projection and shared workspace store.
- Browser-local storage is approved for synthetic staging data only; the store preserves data on malformed storage/write failure and records bounded audit snapshots.

### 4.2 Critical parity gaps and risks

| ID | Gap | Evidence in current Next source | Required FM-01E treatment |
|---|---|---|---|
| E-01 | Activity/Accounts balance display still uses transaction-only arithmetic plus separate Cash adjustments; it does not use the full composite Lending/Pool projection. | `TransactionsWorkspace.balanceOn` calls `ledger.accountBalance` and adds Cash adjustments. `ledger.accountBalance` covers opening + ordinary transactions/transfers only. | Replace duplicated balance formulas with one shared, date-effective workspace projection. Reconcile account list, detail, Activity, Dashboard and Lending views to the same projection. |
| E-02 | DEC-050 assessment uses the D3 account-only projection and does not yet incorporate Lending principal/repayment and account-funded Pool movements. | `assessDraftBalance` calls `assessOutgoingTransactionBalance`; that calls `deriveAccountPostings`, whose documented scope excludes Lending/Pool. | Extend the assessment input/read model to the approved composite projection without changing DEC-050 policy. Add tests where lending/pool events alter available funds. |
| E-03 | Activity does not merge Lending principal events into the ordinary timeline. | `TransactionsWorkspace` filters only `transactions`; legacy `renderActivity` merges `lendingActivityEvents()`. | Add read-only linked Lending events to Activity, account filters, category filters, amount filters, date filters and search. Never create a duplicate editable transaction for principal. |
| E-04 | Account deletion protection is narrower than legacy. | `removeAccount` checks only transaction source/destination references. Legacy also checks loans and repayments. | Build a central reference registry covering transaction source/destination, cash adjustments, reconciliations, lending loans/repayments, Pool funding/adjustments/opening/reconciliation and linked references. Block deletion with a readable explanation. |
| E-05 | Activity/Accounts do not subscribe to shared workspace changes. | `TransactionsWorkspace` initialises local `useState` from `getShared*`; `LendingWorkspace` uses `useSyncExternalStore`. | Use a consistent workspace subscription/read model so a Lending edit, linked interest update or Pool funding is reflected without stale state or reload. |
| E-06 | Historical Cash review/linking workflow is not implemented in Next UI. | Legacy `openCashLegacyReview` / `linkCashLegacyEntry`; current UI supports Cash Wallet but not the full historical review decision. | Preserve both Link only and Link and include choices; explicit per-record confirmation; no auto-link or inferred treatment. |
| E-07 | Account detail parity is incomplete. | Next account workspace is focused on account management, Cash adjustment and reconciliation; it does not yet show the full legacy linked-event timeline. | Account detail must show the same date-effective linked transaction/Lending events and reconciliation history as legacy, with clear source/type labels. |
| E-08 | Transaction type metadata must round-trip linked Lending/Recurring references. | The current staging Transaction type has not historically modelled every legacy linked field; PR #184 adds optional Lending link references on its open branch. | Preserve unknown/optional fields through adapters and edits. Add round-trip tests for lendingLoanId, lendingRepaymentId, recurringTemplateId and recurringDueDate. |
| E-09 | Reconciliation and cash-adjustment previews use the local transaction-only `balanceOn` calculation. | `TransactionsWorkspace.balanceOn` uses `accountBalance` plus Cash adjustments. | Use the same full projection as account balances and DEC-050; reconciliation remains a snapshot and never posts a balance change. |
| E-10 | Audit/Data Health/duplicate review are partial or deferred. | Next AuditHistory is a bounded event timeline; legacy has broader Data Health, duplicate review and review-state actions. | Preserve references and expose relevant warnings; full Data Health/duplicate workflow remains a separately owned, explicitly tracked later workstream. |

No gap above authorises changing a financial rule. The implementation must preserve DEC-036, DEC-048, DEC-049, DEC-050, DEC-055, DEC-056 and DEC-057.

## 5. Financial and data invariants

These are non-negotiable acceptance rules:

1. One financial event has one canonical source record and one balance effect per affected account/Pool.
2. Transfers create exactly one source debit and one destination credit; they are not income or expenses.
3. Income increases the selected account once.
4. Expense and Investment contributions reduce the selected account once.
5. Lending principal lent from an account reduces that account; principal repaid to an account credits it.
6. Lending Pool-funded principal reduces Pool only; repayment to Pool credits Pool with principal plus interest.
7. Linked interest Income is recognised once through its linked Income transaction. Do not add a second interest posting from the repayment.
8. Account-funded Pool funding reduces the source account and increases Pool; it is an internal movement, not an expense.
9. Cash is a distinct wallet. Physical Cash adjustments are separate balance events, not income/expenses.
10. Historical Cash Link only does not change the wallet balance; Link and include is explicit and date/opening constrained.
11. Account balances are as-of-date projections. Future records are included only in a projection whose as-of date reaches them.
12. Reconciliation snapshots compare actual and projected balances; they never mutate the ledger.
13. DEC-050: outgoing Expense, Investment and Transfer are assessed on the effective date; a negative result requires explicit confirmation; malformed relevant history routes to review; transfer legs are atomic; editing excludes the prior candidate version.
14. Editing/deleting a linked record must update dependent records atomically or fail without partial mutation.
15. Account deletion cannot orphan any source or linked record.
16. Integer minor units remain internal to domain calculations; UI and legacy adapters preserve existing INR rounding semantics.
17. No invented zero, date, account, link or balance when source data is missing or malformed. Surface review/unavailable states.

## 6. Proposed modern experience

### 6.1 Navigation and page hierarchy

Keep the established small navigation shell: Home, Activity, Accounts and More (More remains last). Do not add separate bottom tabs for Cash, Transfers, Reconciliation or Lending. Those belong inside Accounts/Activity and their contextual flows.

Within FM-01E:

- **Activity** is the unified event timeline and default place to find, add and manage ordinary transactions.
- **Accounts** is the account hub, with a separate Cash Wallet treatment and account-specific detail.
- The same transaction and account details should open in a consistent sheet/page pattern rather than unrelated modal styles.

### 6.2 Activity screen

Recommended hierarchy:

1. Compact page title and period selector.
2. Search field with clear button and helpful suggestions.
3. Small horizontally scrollable quick-filter chips for type, account and category.
4. One advanced-filter sheet for custom date range and minimum/maximum amount.
5. A compact summary of the current filtered result count and, where useful, selected total.
6. Grouped chronological activity with date separators and clear inflow/outflow/transfer/Lending distinctions.
7. A single prominent Add transaction action; Quick Add routes into the existing validated form.

Transaction row should show:

- A recognisable icon/shape for Income, Expense, Investment, Transfer or Lending event.
- Title/payee, category and source account (destination for transfers).
- Date and a small linked/system-managed marker when applicable.
- Right-aligned amount with semantic sign and type.
- No raw IDs or technical metadata in the primary list.

Transaction detail should progressively reveal:

- Full amount, date, category, notes and payment mode.
- Source/destination account and balance-effect explanation.
- Linked Lending/Recurring context and a clear “managed by” state.
- Audit/change history where available.
- Only actions that are safe for the record; linked/system-managed records are read-only from generic Activity controls.

### 6.3 Accounts hub

Recommended hierarchy:

1. Compact total tracked account balance with an explicit as-of date; never call it net worth.
2. Optional concise bank/current/savings summary.
3. Bank/Other accounts grouped in a calm card list.
4. Cash Wallet presented as a distinct wallet, not another bank account or payment-mode chip.
5. Investment-type accounts visibly distinguished from spendable bank/cash, without implying portfolio valuation.
6. Add account action with a progressive, uncluttered form.

Account card should show institution mark, account name, type/purpose, projected balance and a clear route to detail. Avoid duplicating large summary cards on the Activity page.

### 6.4 Account detail

The account detail experience should include:

- Current projected balance and selectable “as of” date where useful.
- A compact breakdown: opening, income, outflows, transfers, lending principal/repayments, Pool funding and Cash adjustments.
- Unified account activity, including read-only Lending events.
- Reconciliation history and a clear Reconcile action.
- Cash Wallet-specific physical adjustment history and controls.
- Edit account identity fields without silently changing opening balance or rewriting historical records.
- Safe deletion state that explains every blocking reference.

### 6.5 Entry and safety

Use a guided form with transaction kind first, amount/date/title, category, payment mode, account and notes. Only reveal destination account for Transfer. Cash payment mode must select the Cash Wallet. Keep DEC-050's available-balance assessment visible in context and make confirmation/review states clear. Do not add a second Quick Add save path.

### 6.6 Mobile interaction

- Mobile-first iPhone Safari and Home Screen shortcut.
- Bottom-sheet actions with internal scroll, safe-area padding and no clipped footer buttons.
- Search and filter controls remain reachable while the activity list scrolls.
- No horizontal page overflow at 320px; long account names and categories wrap safely.
- Respect text scaling, keyboard focus, reduced motion and visible focus states.
- Desktop may use a wider split/detail layout but must preserve the same hierarchy and actions.

## 7. Competitive UX research and what to adapt

Research is used as inspiration, not as a mandate to copy another product.

| Reference | Publicly documented pattern | My Money adaptation |
|---|---|---|
| YNAB transaction search | Search within an account register or across all accounts; multi-criteria search across amounts, payees, categories, dates and memos; selected totals; sorting and reconcile visibility. | One Activity search across all accounts plus account-scoped search, progressive filter chips, advanced criteria and an optional selected total. Keep My Money's own data fields and terminology. |
| YNAB reconciliation | Reconcile is an explicit account-register workflow that compares recorded and actual balances and supports review of uncleared activity. | A clear account-detail reconciliation journey with a dated balance breakdown and saved history; never let reconciliation mutate source transactions. |
| Monarch Reports | Filter by timeframe, category, merchant, account, tag and amount; click charts/periods to drill into underlying transactions. | Make account balances and Activity summaries navigable to the exact filtered source records. Preserve drill-down without building the full Reports module inside FM-01E. |
| Monarch dashboard customisation | Widgets can be shown/hidden and reordered; web/mobile preferences may differ. | Keep section visibility/order as a progressive enhancement, but use one coherent preference model and avoid making a cluttered customiser the primary experience. |
| Revolut analytics | Brings spending, income, cashflow and wealth summaries together with a selected period preference. | Keep a compact Activity summary and consistent period controls; avoid combining unavailable wealth data with account balances. |
| Monzo search | Unified search and tolerant/fuzzy transaction search. | Improve search discoverability and matching over title, notes, category and account names; never silently reinterpret a query as a financial action. |

Research sources (official help/product documentation):

- YNAB, [Searching, Sorting, and Filtering Transactions](https://support.ynab.com/en_us/searching-transactions-a-guide-r1gxyQryj).
- YNAB, [Reconciling Accounts](https://support.ynab.com/en_us/reconciling-accounts-a-guide-BJFE3fHys).
- Monarch, [Using Reports](https://help.monarch.com/hc/en-us/articles/21846787088916-Using-Reports).
- Monarch, [Customizing Your Dashboard](https://help.monarch.com/hc/en-us/articles/360058127551-Customizing-Your-Dashboard).
- Revolut India, [Analytics dashboard](https://help.revolut.com/en-IN/help/accounts/budgeting-and-analytics/what-is-the-analytics-dashboard/).
- Monzo, [Unified search changes](https://monzo.com/help/app-help/unified-search-changes-web).

## 8. Work packages and delivery order

Do not implement all screens at once. Keep each slice reviewable and parity-testable.

| Order | Work package | Deliverable | Gate |
|---|---|---|---|
| E0 | Discovery and parity closure | Capability matrix, exact source map, edge-case inventory, open questions | User review of audit |
| E1 | Shared workspace read model | One composite account/Pool projection, subscription model, linked-reference registry | Pure tests and parity oracle |
| E2 | Activity prototype | High-fidelity Activity feed, search/filter hierarchy, detail sheet and Quick Add handoff | User design review |
| E3 | Accounts prototype | Accounts hub, Cash Wallet grouping, account detail and reconciliation layout | User design review |
| E4 | Activity implementation | Existing create/edit/delete workflows in modern UI; linked events and filters | Exact-head tests and preview |
| E5 | Accounts/Cash implementation | Account forms/details, composite balances, Cash adjustment and historical Cash treatment | Exact-head tests and preview |
| E6 | Reconciliation and dependency safety | Date-effective reconciliation, full deletion registry, readable blocked states | Cross-module tests |
| E7 | Regression and acceptance | Full parity scenarios, mobile/desktop/accessibility/theme checks, docs audit | Explicit staging acceptance |

### E1 technical foundation requirements

- Use the canonical WorkspaceSnapshot as the only source of source records.
- Reuse `deriveLendingPoolProjection` and approved D3 projection logic; do not create a second account formula.
- Extend the date-effective assessment read model so DEC-050 evaluates all relevant account effects, including Lending and account-funded Pool movements, without changing the approved warning/confirmation policy.
- Subscribe Activity, Accounts, Lending and Dashboard to the same workspace changes; avoid stale local copies.
- Centralise account dependency detection and return a structured list of references blocking deletion.
- Preserve optional and unknown legacy fields through edit round trips.
- Keep audit and reconciliation records as observations; neither creates balance postings.

## 9. Required regression matrix

### Accounts and balances

- Opening balance + income + expense + investment + transfer-in/out.
- Transfer source/destination atomicity and combined balance preservation.
- Lending principal lent and repaid from bank and Cash.
- Lending Pool bank funding, Pool-funded loan, Pool repayment and Pool adjustment.
- Linked interest Income included once; principal never treated as income.
- Cash Wallet opening date, pre-opening history and explicit include/exclude treatment.
- Cash adjustments by date/direction/reason.
- As-of-date projection before, on and after each relevant event.
- Account list, account detail, Dashboard and Lending view show the same account balance.

### Transactions and Activity

- Create/edit/delete all four transaction kinds.
- Edit excludes old candidate from DEC-050 assessment.
- Today/past/future insufficient-balance warnings; previously recorded future income/outflows; same-day event bucket.
- Historical corrections/imports route to warning/review, not silent rejection or guessed balances.
- Search and every filter independently and combined, including Lending event filters.
- Custom date range inclusive and validated.
- Transfer appears once in Activity while both account legs are reflected in balances.
- Linked Lending/Recurring transactions cannot be edited/deleted through unsafe generic actions.
- Editing/deleting a linked record updates dependants atomically or leaves all records unchanged.

### Account lifecycle and reconciliation

- Delete blocked by transaction source/destination, lending loan, repayment, Pool funding, cash adjustment, reconciliation and linked reference.
- Delete permitted only when no dependency remains, with explicit confirmation.
- Cash adjustment requires a reason and valid Cash Wallet.
- Reconciliation at current and historical statement dates; positive/negative/zero difference; no balance mutation.
- Malformed, missing, invalid and undated records show review states without invented zero/date.

### Platform and UX

- Cross-module store update appears without reload.
- Audit events are human-readable and do not duplicate linked rows.
- iPhone Safari/Home Screen shortcut, 320px, 393px and desktop layouts.
- Keyboard navigation, visible focus, screen-reader labels, text scaling, reduced motion and WCAG 2.2 AA target.
- Light/Dark; System preference only when global theme architecture is approved.
- Loading, empty, partial, error, storage-unavailable and review-required states.
- Exact-head typecheck, lint, full tests, build, Pages deployment and browser review.

## 10. Explicit decisions and approval boundaries

- Preserve DEC-036: modernise presentation without reducing existing functionality.
- Preserve DEC-048: one canonical source record; derived postings/balances are deterministic.
- Preserve DEC-049: integer minor units internally, rupee adapters externally, existing rounding semantics.
- Preserve DEC-050: date-effective warning + explicit confirmation for ordinary outgoing transactions; same-day bucket; future-dated projection; historical correction/review path; strict Lending Pool safeguards.
- Preserve DEC-055: pure non-mutating assessment with ready / confirmation-required / review-required / invalid outcomes and atomic transfers.
- Preserve DEC-056 and DEC-057 scope boundaries; any expanded UI/store integration must remain within the user's currently approved staging scope.
- No new financial rule, balance meaning, rounding policy, date policy, automatic correction, data migration or schema change without a separate explicit proposal and approval.
- Synthetic/browser-local staging data only. No production main, backend, Worker, D1, OAuth, Drive, Cloudflare infrastructure, real personal data or release/cutover.
- Prototype review, implementation PR review, merge approval, staging acceptance and production approval are distinct gates.

## 11. Definition of module completion

FM-01E is complete only when:

1. Every legacy capability is classified Preserve / Improve / New / Change / Deferred with evidence and an owner/revisit milestone.
2. No unapproved financial rule or source-of-truth change is introduced.
3. Every included feature has a working implementation, explicit empty/error/review state and tests.
4. Account balances, transaction Activity, Cash, Lending and Pool views reconcile to the same date-effective projection.
5. Every dependency-aware edit/delete and reconciliation flow is safe and auditable.
6. Mobile/desktop/accessibility/theme regression passes.
7. Exact-head Pages preview is reviewed and accepted by the user.
8. All earlier relevant PR documentation is reconciled before merge.
9. User explicitly approves the staging merge.

Until all nine conditions are satisfied, keep FM-01E **In Progress**.


## 12. Activity + Accounts concept prototype checkpoint — 24 December 2026

PR #186 adds the isolated `?showcase=transactions-accounts` design prototype. It contains a unified Activity timeline with search, kind chips, account/category/amount/date filters, transaction detail sheets that distinguish linked interest from Lending principal, and Quick Capture handoff to the existing Activity route. The Accounts concept includes tracked-balance/not-net-worth messaging, bank/savings cards, a distinct Cash Wallet, account detail breakdown, linked recent activity, reconciliation history, account edit form preview, deletion dependency guidance, Cash adjustment/reconciliation previews and responsive Light/Dark presentation.

The prototype uses synthetic fixtures only. No record writes, local persistence, financial rules or backend integrations exist in the concept route. Browser verification on exact preview `https://45e65fb8.mymoney-next-staging.pages.dev/?showcase=transactions-accounts` (code head `67eb167c9bf53360b85f8b4d616b623a535d9522`) confirmed summary values, search, filters, linked-event details, account breakdown, Cash flows, theme and Activity/Accounts handoff. No financial record was created, edited, deleted or reconciled. Exact-head Actions run `51543701386` passed TypeScript, ESLint, all unit tests and production build; Pages deployment `45e65fb8-5b68-4b42-8602-9dda23a5a6c2` succeeded. PR #186 remains open/unmerged pending user design review. This prototype is not implementation or proof of module parity.

PR #185 was closed unmerged as superseded by PR #186; this single PR carries the audit/design brief and prototype. PR #184 Dashboard integration is separate and must be accepted/merged before the FM-01E branch is rebased onto the updated staging baseline.


### FM-01E prototype reconciliation — 24 December 2026

PR #186 was audited against the accepted Dashboard baseline before any merge. Its branch was based on `ba73b1085c1a4dbb2cab9f6e2c44e4e94571b24e`; comparison with current `staging-next` (`db250631673ee3fd3081cfa214ae6f90e5b6cef4`) showed 33 commits ahead / 117 behind and a diverged history. The old PR's `App.tsx` and `App.test.tsx` retain the legacy sample Dashboard and must not be merged because they would regress the workspace-backed Home delivered by #187/#188.

A clean replacement branch, `feat/fm01e-prototype-staging-reconciled`, was created directly from current `staging-next`; PR #189 carries only the isolated `?showcase=transactions-accounts` component, styles, focused component tests and the showcase route in `main.tsx`. The current app shell and canonical Dashboard remain unchanged. The prototype is synthetic and preview-only, not an implementation or parity-completion claim. User design review and explicit acceptance are still required. PR #186 was closed unmerged as superseded by PR #189; do not merge it. No production `main` changes.


### PR #189 exact-head verification — 24 December 2026

Clean replacement PR #189 head `6e1da7aaa91db008d6f845bb3671d14f53476171` passed GitHub Actions run `51563466021`: TypeScript typecheck, ESLint, unit tests and production build all succeeded. The authoritative modern Cloudflare Pages project `mymoney-next-staging` deployed that exact commit successfully as deployment `c6aca9fa-debb-44b9-85e2-3eef2835db8a`; preview URL: https://feat-fm01e-prototype-staging.mymoney-next-staging.pages.dev/?showcase=transactions-accounts. The route was fetched after deployment and rendered the Activity prototype with its period controls, search, filters, summary and sample timeline. This is synthetic concept content only; full iPhone visual/design acceptance remains with the user. The legacy `mymoney-staging` preview also built, but is not the authoritative Next preview. PR #186 was closed unmerged as superseded; PR #189 remains open for review. No production `main` changes.


### Activity / Accounts hierarchy decision — 24 December 2026

User-approved layout: Activity contains the Income, Expenses and Invested summary cards above search, filters and the transaction timeline. These activity summaries are not repeated on Accounts. Accounts presents the tracked account-balance overview tile first, then the primary **Add account** action immediately below it, then account filters/search and the account list. The Add account action is not placed in the page heading above the balance tile. This is a presentation-only refinement; account balances, Cash Wallet separation, source records, persistence and financial rules are unchanged. Component tests assert that the Add account row immediately follows the balance overview. This preview remains synthetic and unintegrated; the change does not constitute module parity or user visual acceptance.
