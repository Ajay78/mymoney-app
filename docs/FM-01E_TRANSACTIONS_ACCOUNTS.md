# FM-01E — Transactions & Accounts

**Status:** In progress on `staging-next`. PRs #141–#151 have delivered the first mock-only workspace slices; latest merge is PR #151, commit `f43688e871a260ecfc77b5c6e7da30dae0d20f4e`. The user reported the audit-history preview passed and the matching merged staging deployment succeeded. Production `main` remains untouched. Full legacy parity and cross-module acceptance remain open. See [FM-01 PR history and documentation audit](FM-01_PR_HISTORY_AUDIT.md) for the full delivery ledger.  

**Target integration branch:** `staging-next`  
**Production impact:** None permitted.  
**Data mode:** Synthetic/mock-only fixtures.  
**Source of truth:** Existing `main` implementation, inspected at `index.html` commit `c63bcd0cebf38544ae50e2ac38f7edeae6a7240f`.

## 1. Purpose

Migrate the existing transaction and account experience into My Money Next without changing its established financial meaning. This is the next canonical module after the Dashboard, design system and navigation shell. It must provide the core record-entry and account-balance foundation needed by later modules.

## 2. Legacy behaviour inspected

The current `main` implementation stores account and transaction records in its existing application data model and calculates balances from those records. Relevant implementation areas in `index.html` include:

- `accountBalance`, `accountBalanceBreakdown` and `accountBalanceAsOf` (around lines 2481–2515): opening balances, income, outflows, transfers, lending principal/repayments, Lending Pool funding and cash adjustments.
- `renderActivity`, `lendingActivityEvents` and `txHTML` (around lines 2680–2710 and 2999 onward): unified activity timeline, search and filters, including lending events.
- `showTransactionDetails`, `openEditTransaction` and `saveTransaction` (around lines 3000–3048): transaction detail, edit and validation paths.
- `viewAccount`, `accountDetailEvents`, `saveCashAdjustment` and reconciliation functions (around lines 3056–3080): account detail, linked activity, physical-cash adjustments and dated reconciliation.
- `saveAccountDetails`, `saveAccount` and `deleteItem` (around lines 3081–3085 and 3398 onward): account creation/editing and deletion guards.
- `updateBankFields` and transaction payment-mode controls (around lines 2361 and 3034 onward): account-type and Cash-specific form behaviour.

This is a source map, not permission to reuse legacy code wholesale. The current implementation rechecked `main` at the source SHA above before starting this slice.

## 3. Included scope

### A. Transactions

- Create, view, edit and delete ordinary transactions.
- Support the existing transaction kinds: Income, Expense, Transfer and Investment. Keep the established classification rules; do not invent new types.
- Capture and validate amount, date, description/title, category, source account, destination account for transfers, payment mode where applicable, and optional notes.
- Support transaction details and a searchable Activity view.
- Activity filters must preserve the existing dimensions: transaction kind, account, category, amount range and date/month range, plus free-text search across description, notes, category, kind and relevant account names.
- Include lending-originated activity as read-only linked events where the legacy Activity view does so; do not create duplicate editable transaction records for principal movements.
- Preserve restrictions on editing/deleting system-linked records (for example, lending-managed interest and recurring-linked transactions) and make the reason clear to the user.
- Preserve recurring-template linkage metadata when displaying/editing existing sample records, but do not implement recurring schedule management in this milestone.

### B. Accounts

- List accounts and show account type, institution/name, purpose, opening balance and calculated current balance.
- Support account creation and the legacy account types, including bank accounts and Cash accounts.
- Support editing account name/nickname, purpose and notes. Do not silently rewrite account type, opening balance or transaction history through the ordinary edit form.
- Account details show the account balance, linked transaction/lending activity, cash-wallet controls where applicable, and reconciliation history.
- Prevent deletion of an account while transaction or lending history still references it; require reassignment/removal through an explicit safe workflow rather than orphaning references.

### C. Cash Wallet

- Treat Cash as an account/wallet with its own balance, not merely a payment-mode label.
- Support dated opening balance for a Cash account.
- Support physical-cash adjustment with direction, amount, date and mandatory reason; it is a separate balance adjustment, not income or expense.
- Preserve the historical Cash-entry review concept. Never auto-link historical unlinked Cash transactions or infer a wallet from them. If this is not included in the first implementation slice, keep the UI explicitly out of scope and document the deferral.
- Keep Cash Wallet separate from the Personal Lending Pool.

### D. Balance and reconciliation

- Balance calculation must be derived from the ledger records and remain consistent across account list, account detail, Dashboard and Activity.
- Transfers are balance movements between two accounts, not income or expenses.
- Income increases the selected account; expenses and investment contributions reduce it once.
- Lending principal and repayments affect the account only through their linked lending records and must not be duplicated by Activity display rows.
- Lending Pool funding from an account and physical-cash adjustments must be represented as distinct balance effects.
- Support historical balance calculation as of a valid date, including dated Cash opening-balance semantics.
- Support statement/physical balance reconciliation with a transparent breakdown and history. Reconciliation records must not themselves change the account balance.
- Invalid/undated records must not be silently assigned a date; disclose their exclusion from historical calculations.

## 4. Explicit non-goals

- No backend/API, Worker, D1, OAuth, Google Drive, cloud backup, production data or external bank connection.
- **Superseded 23 December 2026:** Browser-local localStorage persistence is approved and implemented for synthetic FM-01E staging data only. No backend or production persistence is included.
- No automatic migration, import, deletion, deduplication, relinking or mutation of historical records.
- No redesign or implementation of Budgets, Savings Goals, Recurring Payments, Personal Lending, Investments, Wealth, Reports, Data Health or Settings.
- No live market data or automatic bank feeds.
- No change to legacy `main`, production Pages/GitHub Pages, Worker/D1, secrets, bindings, service worker, backups or production URLs.
- No merge to `main`, production deployment or cutover.

## 5. Financial invariants

1. One financial event has one balance effect.
2. A transfer has exactly one source decrease and one destination increase; it is not income or expense.
3. Income increases one selected account once.
4. Expense and investment contributions reduce the selected account once.
5. Cash is an account type; payment mode alone must not silently create a second cash balance.
6. Cash opening balances are effective from their selected date.
7. Cash adjustments require a reason and are neither income nor expense.
8. Reconciliation is an observation/history record and never changes the ledger balance.
9. Lending principal/repayment activity shown in Activity must not duplicate the balance effects already represented by lending records.
10. Account deletion cannot orphan transaction or lending references.
11. Legacy/missing optional fields retain safe, explicit behaviour; do not invent values.

## 6. Acceptance criteria

- All included routes are reachable from the established navigation and work on iPhone Safari.
- Create/edit/detail/delete flows validate required fields and show clear confirmation/error feedback.
- Income, expense, investment and transfer scenarios produce the expected account balances.
- Transfers preserve the sum of balances across the two involved accounts.
- Cash opening-date, cash adjustment and historical balance scenarios are tested.
- Reconciliation preview explains the calculation and does not change balances.
- Activity search and each filter dimension work independently and in combination.
- Lending-originated activity is visible where expected without duplicate financial effects.
- Linked/system-managed records cannot be edited or deleted through unsafe generic actions.
- Accounts with linked transaction/lending history cannot be deleted.
- Tests cover empty states, invalid amounts/dates, missing account references, historical Cash entries and narrow mobile widths.
- TypeScript, ESLint, unit tests and production build pass; Pages Preview is verified against the exact PR head.
- Manual iPhone Safari testing passes; desktop and 320px checks are recorded separately.
- All displayed records remain synthetic/mock-only; no network or persistent storage is introduced.

## 7. Current implementation slice and explicit deferrals

Merged to `staging-next` via PR #143 (merge commit `910305f1aa994b9b9323f515a789b15b423865b8`), in addition to the earlier PR #141/#142 slices:
- Typed mock-only account and transaction models with derived account balances.
- Sample Bank and Cash Wallet accounts with separate balances.
- Account list, account creation, account details summary and opening-date handling.
- Transaction entry for Income, Expense, Investment and Transfer.
- Transfers validate distinct source/destination accounts and preserve combined account balances.
- Activity list with free-text search and transaction-kind filter.
- Transaction creation, detail inspection, editing and confirmed deletion are available from Activity only; Accounts is limited to account management.
- Editing preserves the transaction ID and revalidates account, date, amount, transfer and payment-mode rules.
- Deletion requires explicit confirmation and recalculates derived balances from the remaining ledger records.
- Generic edit/delete controls are disabled for records marked as system-managed or linked to lending, recurring or liability records; ledger operations independently reject those actions.
- Open account/transaction forms are dismissed when navigating between Accounts and Activity.
- The last opened More module remains available as a contextual tab while visiting Home, Activity or Accounts, and can be reopened without returning to the More hub.
- Unit tests for Cash separation, opening balance calculation, transfer invariants, invalid amounts, account creation, Activity filtering and account details.

Still deferred / not implemented in the merged PR #143 slice:
- Account deletion protection against lending references, account edit/delete audit history and account-level linked lending activity remain open.

### Account management follow-up — merged to staging via PR #146

PR #146 (`1b7f5d9173b72df6e8c99e9df48e0287d5c80f79`) restores the legacy account edit workflow: only account name/nickname, purpose and notes are editable; institution/bank, account type, opening balance and opening date remain unchanged so transaction history and balance calculations are not silently rewritten. Account creation now exposes purpose and optional notes rather than hardcoding the purpose. Purpose is an unrestricted text field on both create and edit, with non-restrictive suggestions based on common legacy values; existing/custom purpose strings remain unchanged unless the user edits them. Account deletion is blocked when any transaction uses the account as source or transfer destination; an unused account requires explicit confirmation before deletion. Automated tests cover edit preservation, transaction-reference protection and deletion of an unused account.

**Known parity limits:** The Next mock model does not yet include Personal Lending records, so the legacy lending-loan/repayment reference guard cannot yet be reproduced. Account edit/delete audit history is also not implemented because the Next workspace has no audit-event model. Both remain explicit gaps; do not mark account CRUD fully complete until they are addressed through the approved cross-module/audit scope and validated.
- Full activity filters (account, category, amount range, date/month), transaction edit/delete audit history, and detailed account-level transaction navigation.
- Cash physical adjustments, historical unlinked Cash-entry review, reconciliation preview/history and historical as-of balance reports.
- Lending-linked activity and duplicate-effect protection; integration with lending is not present.
- Dashboard totals are still existing illustrative fixtures and are not yet derived from the new ledger.
- Advanced Activity filters (account, category, amount range, date/month), audit history, and detailed account-level transaction navigation.

These are explicit gaps, not accepted or completed requirements. Keep the milestone open until every acceptance criterion is implemented, tested and reviewed.

## 8. Implementation approach

1. Inspect current `staging-next` navigation/design-system components and current `main` transaction/account workflows. (Completed for this first slice; repeat for any newly discovered legacy behaviour.)
2. Map legacy record fields and balance rules to typed frontend-only domain fixtures. Do not connect the production storage model. (Initial typed ledger and balance invariants implemented; expand tests as scope advances.)
3. Implement account list/detail and transaction entry/detail/edit workflows in small slices with tests.
4. Implement Activity search/filtering and cross-check all views against the same synthetic ledger.
5. Add cash-wallet and reconciliation interactions only within the mock-only boundary.
6. Update the Feature Register, Roadmap, Decision Log and this scope document in the implementation PR before requesting merge approval.
7. Deploy an isolated Pages Preview, have the user test it, fix issues, then request explicit merge approval for that specific PR.

**Completion is not claimed by rendering the screens.** The financial invariants, linked-record safeguards, tests, responsive behaviour, documentation and user staging review must all pass.


## 9. Mandatory legacy-reference and parity review

For every migrated feature, `main` is the functional reference unless a documented product decision explicitly changes the behaviour. Before implementation, inspect the complete relevant legacy flow—not isolated snippets—including form markup, save/update handlers, validation, account/record selectors, rendering helpers, CSS, and referenced assets. Record the exact source commit and relevant paths/areas.

For each behaviour, document one of: **carried forward**, **intentionally changed** (with a decision and rationale), or **deferred** (with an owner/next milestone). Do not treat a visually similar screen as feature parity. Add regression tests for carried-forward behaviours and verify the exact Pages Preview before asking for user review. Repeat this review when a user reports a missing legacy behaviour; do not guess from memory or assume the existing React slice already covers it.

### Account and bank parity review — newly reported gap

The current `main` account-entry flow at source commit `c63bcd0cebf38544ae50e2ac38f7edeae6a7240f` defines the bank list AU, Axis, HDFC, Federal Bank, SBI, Bank of Maharashtra, Kotak, ICICI, and Other. It provides a custom bank-name field for Other, a live bank-logo preview, account nickname, account type (Savings, Current, Cash, Investment), purpose, opening balance, Cash-only opening-balance date, and notes. The source maps supported logos through `BANK_LOGOS` and `bankLogoHTML` to `bank-logos/*.svg`.

The legacy transaction-entry flow builds account choices from the current account collection and includes account payment mode, Cash payment mode, source account, and transfer destination. The Next implementation must preserve a single current account collection across navigation between Accounts and Activity; newly created accounts must be available immediately in every relevant selector without a reload. Native selectors may show bank/institution and account type in their option labels; logo presentation should be provided in adjacent account summaries/selection UI where native option rendering cannot reliably display images. Cash remains a separate wallet and must not be assigned a bank logo.

| Behaviour | Current Next slice | Required disposition |
|---|---|---|
| Supported bank dropdown and Other/custom bank | Missing; currently free-text institution | Carry forward |
| Bank logo preview and supported-bank logos | Missing | Carry forward; verify all referenced assets exist in the Next public asset path |
| Legacy account types Savings, Current, Cash, Investment | Simplified to Bank, Cash, Other | Restore legacy choices or document an explicit product decision |
| Cash-only opening date and Cash wallet treatment | Opening date currently required for every account | Match legacy conditional behaviour and test |
| Account selectors use latest account list after navigation | Shared session-scoped mock store; covered by round-trip navigation test | Carry forward; continue cross-module tests |
| Edit account name/nickname, free-text purpose and notes | Implemented on the current follow-up branch; bank/type/opening balance/date remain immutable | Preserve existing values; allow arbitrary purpose text and offer suggestions only |
| Delete account with transaction history | Current branch blocks deletion when source/destination transactions reference the account; unused accounts require confirmation | Carry forward; lending references and audit history remain unimplemented until those models exist |
| Transaction account/payment mode and transfer selectors | Simplified account selectors; Cash payment-mode behaviour absent | Compare against full legacy transaction flow and carry forward applicable behaviour |

This table is an open parity checklist, not a claim that these gaps are fixed. Keep the milestone open until implementation, automated tests, build and exact-preview checks verify the carried-forward behaviours.

### Implementation update — bank/account parity work in progress

The feature branch now contains the legacy bank options, custom Other bank name, eight SVG logo assets copied from `main`, logo preview/account-list marks, legacy account-type choices, Cash-only opening-date field, and a session-scoped mock ledger store so Accounts and Activity can share newly created accounts after navigation. Transaction account selectors now label choices with account name, institution and type and show the selected institution mark.

Automated tests were added for supported-bank logo rendering, custom-bank entry, Cash treatment and account-selector continuity after workspace unmount/remount. **These changes are not yet validated**: the latest Pages deployment/build is still in progress, and the test suite has not yet been confirmed passing. The legacy payment-mode selector (Account/Cash) is implemented in this follow-up slice: Income and Expense can target only non-Cash accounts in Account mode or the Cash Wallet in Cash mode; Investment and Transfer retain their legacy account-selection behaviour. Full account selector behaviour across all other modules and complete account-form validation parity remain open review items. Do not treat the checklist above as accepted until CI/build and preview verification complete.


## 10. Transaction management slice — edit, details and safe deletion

**Implementation branch:** `fm01e-transaction-edit-delete-2026-12-23`  
**Merged PR:** [#143](https://github.com/Ajay78/mymoney-app/pull/143)  
**Merge commit:** `910305f1aa994b9b9323f515a789b15b423865b8`  
**Target:** `staging-next` only  
**Data boundary:** Synthetic in-memory fixtures only; no persistence or backend.

Implemented in this slice:
- Activity rows expose Details, Edit and Delete actions.
- Details disclose transaction kind, account(s), payment mode and notes.
- Edit pre-fills the existing record, retains its ID, and routes the changed values through the same ledger validation used by creation.
- Optional notes are captured and retained when editing.
- Delete requires a confirmation prompt that explains the balance effect and irreversibility.
- Derived account balances update from the changed ledger collection; no separate balance mutation is applied.
- Transactions marked `systemManaged` or carrying a `linkedRecordType` are not editable/deletable through these generic controls. Ledger functions enforce the restriction as well as the UI.
- Unit coverage includes identity-preserving edit, balance recalculation after edit/delete, and linked-record rejection; workspace tests cover the edit and confirmation flows.

Important limitation:
- This mock slice introduces explicit metadata flags for future linked records, but the current sample fixtures do not yet integrate actual lending, recurring or liability records. This is a forward safety guard, not proof of cross-module integration. Do not mark linked-record integration complete until the actual record sources are mapped and tested.
- Account edit/delete and account-history protection remain deferred.
- Browser confirmation is a temporary lightweight confirmation mechanism; a reusable accessible in-app confirmation/dialog pattern may replace it in a later UI refinement without changing the ledger guard.

Validation and review:
- TypeScript, ESLint, unit tests and production build passed on the exact synchronised PR head `698d8b1f27684608e1b86a267333bd5b6f6f30d3`.
- Exact PR-head Pages Preview succeeded at https://06d7778c.mymoney-next-staging.pages.dev; merged `staging-next` deployment succeeded at https://9c0a7caf.mymoney-next-staging.pages.dev.
- The user confirmed transaction details/edit/delete, category dropdowns, insufficient-balance rejection and same-account transfer validation scenarios on the PR preview.
- A separate manual iPhone Safari retest of the post-merge deployment and desktop/320px checks are not recorded.
- PR #143 was squash-merged to `staging-next` as `910305f1aa994b9b9323f515a789b15b423865b8`; this does not authorise production `main` changes or cutover.


## 11. Legacy transaction category dropdown parity

**Reference:** `main` `index.html`, source commit `c63bcd0cebf38544ae50e2ac38f7edeae6a7240f`, `transactionCategories` and `updateTransactionCategories` near the transaction form implementation.

The Next transaction form now carries forward the exact legacy category catalogue and type-dependent behaviour:

- **Expense:** Home & Rent; Groceries; Food & Dining; Transport & Fuel; Utilities & Bills; Mobile & Internet; Shopping; Healthcare & Medicines; Insurance; EMI & Loan Payments; Education; Personal Care; Entertainment; Travel; Family & Gifts; Home Maintenance; Subscriptions; Taxes & Fees; Other Expenses.
- **Income:** Salary; Bonus / Incentive; Business Income; Freelance / Consulting; Interest Received; Dividend; Rental Income; Cashback / Rewards; Refund; Gift; Other Income.
- **Investment:** Mutual Funds / SIP; Stocks / ETFs; Fixed Deposit / RD; PPF / EPF / NPS; Bonds; Gold; Real Estate; Other Investment.
- **Transfer:** Category selector is hidden because transfers are not categorised as income/expense/investment.

Changing transaction type updates the available options and chooses the first valid category for the new type. When editing a historical transaction whose category is no longer in the current catalogue, its saved value is retained as an explicit `(existing)` option rather than silently replacing it. This preserves legacy records while keeping new entries within the recognised catalogue.

Automated workspace coverage checks Expense, Income and Investment option sets and verifies that Transfer hides the category selector. The user confirmed the category dropdown behaviour passed on the PR preview. PR #143 is merged to `staging-next`; this remains mock-only and is not production-ready.


### Preview review checkpoint

PR #143 was synchronised with the latest `staging-next` and merged as `910305f1aa994b9b9323f515a789b15b423865b8`. The exact synchronised PR head `698d8b1f27684608e1b86a267333bd5b6f6f30d3` deployed successfully at https://06d7778c.mymoney-next-staging.pages.dev. The merged `staging-next` commit deployed successfully at https://9c0a7caf.mymoney-next-staging.pages.dev. The user had already confirmed the relevant scenarios on the PR preview before merge; a separate manual retest of the post-merge deployment is not recorded. These are staging previews only, not production deployments.


### Financial safety fix — insufficient-balance guard

A staging review found that an outgoing Cash Wallet expense or transfer could exceed the wallet balance and produce a negative balance. The ledger now rejects any outgoing Expense, Investment or Transfer when the source account's available balance as of the transaction date is insufficient. This applies to Cash Wallet and all other account types.

- The error identifies the source account and displays available versus required amounts.
- A rejected transaction is not added to the ledger, so neither source nor destination balance changes.
- Editing an existing transaction validates against the ledger with that transaction's previous value excluded, preventing both false rejection and accidental overdraw.
- Income remains allowed because it increases the selected account.
- Regression tests cover insufficient Cash expense, Cash → bank transfer, bank → Cash transfer, bank expense, investment contribution and edited expense.
- Transfer destination validation runs before source-balance validation. Selecting the same account as both source and destination (including Cash Wallet → Cash Wallet) produces the clear “Choose a different destination account” error rather than a misleading insufficient-balance error.
- Same-account transfer regression coverage includes both a bank account and Cash Wallet.

This guard is a ledger-level invariant, not only a disabled button or form hint. The user tested and confirmed the insufficient-balance and same-account scenarios passed on the PR preview. Automated ledger regression tests, typecheck, ESLint, unit tests and production build passed on the exact synchronised PR head. The merged staging deployment also completed successfully; a separate manual retest of that merged URL remains unrecorded.

## 12. Mandatory product-preservation and parity gate (DEC-036)

This module is an upgrade of the existing Transactions and Accounts product, not a reduced replacement. Current `main` remains the functional reference. The existing scope and known gaps above must be interpreted as outstanding work to investigate and deliver, not permission to discard legacy functionality.

Before expanding implementation:
1. Re-inspect the complete current `main` transactions/accounts workflows at an exact commit, including all account types, bank/institution options and logos, account purpose/notes, opening-balance dates, validation, account edit/delete safeguards, transaction categories, payment modes, Activity filters, Cash Wallet, reconciliation, audit history, lending/recurring linked records, exports and cross-module balance effects.
2. Create and maintain a module parity inventory using [`MODULE_PARITY_TEMPLATE.md`](MODULE_PARITY_TEMPLATE.md). Record legacy paths and source commit, and classify every capability as Preserve, Improve, New, Change (explicit user approval required) or Deferred (reason and revisit milestone required).
3. Distinguish visual improvements (layout, styling, navigation, interaction, responsive behaviour) from changes to transaction meaning, account behaviour, calculations, data semantics or financial effects.
4. Do not mark a capability complete because a similar-looking screen exists. Compare the legacy and Next outcomes using scenario tests and verify all affected screens/modules.
5. Keep mock-only boundaries intact. Any data-model change needs field-level mapping, legacy compatibility and loss-prevention tests; no real-data migration is in scope or authorised here.

### Current implementation slice classification (to be refreshed against the exact PR head)

| Capability | Classification | Current known position |
|---|---|---|
| Existing transaction kinds, category catalogues and type-dependent category selection | Preserve | Implemented and merged via PR #143; user confirmed the category dropdown scenarios passed on the PR preview. Mock-only. |
| Account/Cash payment mode and eligible account selectors | Preserve | Added in earlier staging slices; continue parity testing against every relevant legacy flow. |
| Bank list, custom Other institution, bank logos and legacy account types | Preserve | Added in prior staging slices; verify complete account-form and asset parity. |
| Transaction detail, edit and safe delete | Improve | Implemented and merged via PR #143; user confirmed the tested scenarios passed on the PR preview. Linked/system-managed records remain protected by generic guards; actual linked-source integration remains open. |
| Account edit/delete, full account details and account-linked history | Preserve / Improve | Still open; inspect legacy behaviour before implementation. |
| Full Activity filters and audit/history presentation | Preserve / Improve | Still open; current basic search/type filter is not full parity. |
| Cash adjustment, historical Cash review and dated reconciliation | Preserve | Requirements are documented; verify each against main and implement without duplicate financial effects. |
| Lending/recurring-linked activity and Dashboard totals from the shared ledger | Preserve | Still open; integration and duplicate-effect safeguards are required. |

This table is a handoff snapshot, not a substitute for the full inventory. Re-check the exact source and branch before relying on any status. All Deferred items must retain an explicit reason and revisit milestone; none is implicitly dropped by this implementation slice.



## 13. Activity legacy parity audit — 23 December 2026

**Audit source:** production `main` at commit `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`, `index.html`. The current Activity markup, filter state/handlers, `renderActivity`, `lendingActivityEvents`, `lendingEventHTML`, `txHTML`, `showTransactionDetails`, `openEditTransaction`, `saveTransaction`, and `deleteItem` were inspected. The earlier source map in Section 2 points to the same legacy feature areas but this audit records the exact current branch SHA.

### Legacy Activity behaviour inventory

| Capability | Legacy `main` behaviour | Current Next status | Classification / required action |
|---|---|---|---|
| Period selector | All activity, individual month, and custom date range; custom range requires valid From and To with From ≤ To | Missing | **Preserve** — implement all-period/month/custom-range selection and validation |
| Search | Case-insensitive search over title, notes, category, kind, source/destination account names; lending events also include borrower | Partial — title, notes, category and account names only; transaction kind and borrower are not searched | **Preserve** — complete the searchable fields and include lending events when integrated |
| Kind filter | Income, Expense, Investment, Transfer and Personal Lending | Partial — four transaction kinds only; no Lending events | **Preserve** — add Lending when real linked records are integrated; do not fabricate financial records |
| Account filter | Filters transaction source OR destination; lending event source account | Missing | **Preserve** — include both sides of transfers |
| Category filter | Dynamic distinct categories from transactions plus Personal Lending when lending loans exist | Missing | **Preserve** — derive options from the actual filtered data domain, preserving historical/custom categories |
| Amount range | Inclusive minimum and maximum amount filters | Missing | **Preserve** — validate and apply both bounds consistently to transaction and lending events |
| Clear filters | Resets search, kind, account, category, amount bounds, period and custom dates | Missing | **Preserve** — one clear action resets every filter dimension |
| Result count | Displays filtered item count and selected custom date range | Missing | **Improve** — provide a clear result count and active-range context |
| Ordering | Newest date first; stable secondary ordering by descending record ID | Partial — newest date only, no explicit deterministic tie-break | **Preserve** — deterministic ordering for equal dates |
| Activity row | Description, category, date, account/destination context, amount and kind visual | Partial — basic description/category/date/account/amount | **Improve** — retain existing information with clearer mobile hierarchy |
| Transaction details | Dedicated details view: type, amount, title, category, date, payment mode, account, transfer destination and optional notes | Partial — inline expandable detail; key fields present | **Improve** — ensure complete, readable detail presentation and transfer/legacy-account edge cases |
| Ordinary transaction edit | Edit existing record without changing its identity; preserve existing custom category values | Implemented in mock workspace | **Preserve** — extend tests for all transaction kinds, dates, account/payment mode and custom categories |
| Linked recurring transaction edit | Type, account, payment mode and transfer destination are immutable; amount/date/title can be changed subject to scheduled-occurrence amount ceiling; linked occurrence is synchronised | Missing linkage metadata and occurrence model | **Preserve / Deferred** — implement with recurring integration; no pretend link in mock data |
| Lending-managed interest edit/delete | Lending interest entries carrying a lending loan reference are blocked from generic edit/delete | Generic linked/system-managed guard only; no lending model | **Preserve / Deferred** — integrate actual lending records and prove the guard against linked IDs |
| Lending Activity events | Read-only “Money lent” and principal-repayment events derived from loan and repayment records; interest is described separately and is not duplicated as principal | Missing | **Preserve / Deferred** — integrate actual Personal Lending records; render read-only linked events, never create duplicate transactions or balance effects |
| Transaction audit | Create/update/delete writes before/after audit snapshots; delete/edit keeps recurring occurrence state consistent; failed save rolls back data and audit event | Missing audit-event model in Next mock workspace | **Preserve / Deferred** — add audit model and rollback tests in the appropriate shared audit scope |
| Legacy unlinked Cash entries | Legacy Cash transaction with no wallet account can remain unlinked when edited; user is explicitly offered a “keep legacy Cash entry unlinked” choice | Current Next Transaction requires an account reference | **Preserve / Deferred** — model compatibility explicitly before supporting historical Cash entries; never auto-link or infer a wallet |

### Current Next implementation verified

At `staging-next` commit `1b7f5d9173b72df6e8c99e9df48e0287d5c80f79`, the Activity UI in `frontend-next/src/transactions/TransactionsWorkspace.tsx` has only free-text search and a four-value transaction-kind filter. Search covers title, category, notes, source account name and destination account name, but not transaction kind. The list contains only `transactions` from the mock store. It sorts by date descending without an explicit tie-break. It has inline details and ordinary edit/delete controls. `ledger.ts` provides account-balance and transaction create/update/delete rules, but no period/filter domain model, lending event type, recurring linkage metadata, audit-event model or legacy unlinked-Cash compatibility. The Activity test suite currently verifies basic search and kind filtering plus ordinary transaction details/edit/delete; it does not cover the legacy filter dimensions or linked event behaviour.

### Delivery sequence and scope boundary

1. **Mock-only Activity parity (implementation in PR #147):** all-time/month/custom range selector, account/category/min/max filters, complete search fields including transaction kind, clear-all, result count, deterministic date/ID ordering, and responsive filter presentation. Automated tests have been added for account/category, inclusive amount bounds, month/custom range and invalid dates, search by kind, clear-all, and transfer source/destination filtering. Exact-head CI and preview validation are pending; do not claim this slice passed until the exact latest PR head is verified.
2. **Cross-module integration (deferred, not silently dropped):** read-only Lending events, Personal Lending source-of-truth links, recurring occurrence metadata and safeguards, audit-event history/rollback, and historical unlinked Cash compatibility. These require their actual domain models and must be planned with the relevant module owners rather than simulated as ordinary transactions.
3. **Acceptance gate:** compare every Activity scenario against `main`; verify all filters independently and together on iPhone Safari; test linked-event non-duplication when integration exists; run typecheck, ESLint, unit tests, production build and exact-head Pages Preview. User tests the exact preview before a separate merge approval. FM-01E remains open until these capabilities are implemented or explicitly deferred with an accepted reason.

No production `main`, Worker, D1, OAuth, backup, Cloudflare configuration, persistent storage or real financial data was changed by this audit.


### Activity parity implementation update — PR #147

The initial mock-only Activity filter slice is now implemented on the same branch as the parity audit. `TransactionsWorkspace.tsx` adds all-time/month/custom-date period selection, validated custom date ranges, type/account/category/minimum/maximum filters, search across description/notes/category/type/source/destination account, clear-all and live result count. Equal-date ordering now uses a descending ID tie-break. The UI uses responsive stacked controls on narrow screens. Tests cover each newly added filter dimension, custom-range validation, search by kind, clear-all and transfers filtered by destination account. The implementation continues to render only actual mock ledger transactions; it does not fabricate Lending events or linked recurring/audit records. Exact-head automated checks and Pages Preview must pass, followed by the user's iPhone review, before merge is requested.


### Activity filter and edit-form UX refinement

Following staging UX feedback, Activity filters now start collapsed behind a compact icon/chevron control; the result count remains visible while collapsed. Expanding reveals the full filter set, and the control toggles back to the compact state. The Activity layout keeps the filter section first. When a transaction is edited, the edit form is rendered directly below the filters and above the transaction list; it is no longer layered over the filter panel. Component tests now expand the panel before exercising filter controls. This is a presentation improvement only; filter semantics and transaction data behaviour are unchanged.


### Activity page account-summary visibility correction

The bank/other-account, Cash Wallet and combined balance summary is an Accounts-page overview, not Activity content. Render the summary only when `mode === "accounts"`; Activity begins with its own transaction toolbar and filters. Keep the underlying balance calculations unchanged because Accounts still uses them. This is a presentation-only correction and does not change ledger data, calculations or filter behaviour.
### Account details, physical-cash adjustments and reconciliation — implementation slice

This mock-only slice restores the account-detail workflows observed in current `main` and keeps the account ledger as the source of truth:

- **Account details:** expanded account view shows opening date, purpose, notes, current derived balance, recent linked transactions, physical-cash adjustment history (Cash Wallet only), and saved reconciliation comparisons.
- **Physical-cash adjustment:** only available for a Cash Wallet. Requires direction, positive amount, date within the wallet's opening-date/current-date range, and a non-empty reason. A decrease is rejected if it would make the wallet balance negative on that date. Adjustments are separate balance movements; they are not Income or Expense transactions and do not appear as ordinary Activity entries.
- **Reconciliation:** compares the account's derived balance on a selected valid date with a non-negative actual statement/count balance. Shows the difference and saves an immutable comparison record. Saving a reconciliation never changes transactions, adjustments or account balance.
- **Historical calculation:** account balance is opening balance plus dated transactions and dated cash adjustments through the selected date; transactions before account opening are excluded by the existing ledger calculation. The current mock account model has only an opening date and does not model statement imports, bank pending items, or historical lending-pool movements.
- **Scope/limitations:** state is in-memory for the preview session only. There is no durable persistence, audit-event/rollback integration, lending references, adjustment editing/deletion, reconciliation deletion, or export in this slice. These are not claimed as complete legacy parity and remain explicit follow-up work. The account balance cards and account list use the same adjustment-aware derived balance.

Automated component tests cover a reasoned Cash Wallet increase and a saved reconciliation that leaves the bank balance unchanged. Exact-head typecheck, lint, unit tests, production build and the matching staging Pages Preview must pass before user review. FM-01E remains In progress.


## 15. Post-PR #148 checkpoint and persistence/audit design

PR #148 was squash-merged to `staging-next` on 23 December 2026 as `d716900588acf488de0a56913e442dc642957db7`. Exact-head TypeScript, ESLint, unit tests (57/57) and production build passed; the matching `mymoney-next-staging` Pages deployment succeeded. Production `main` remains untouched.

The implementation is still preview-session memory only. The next work is split deliberately: first agree the isolated browser-storage and audit design, then implement persistence, then add audit capture/presentation in focused slices. The proposed architecture and detailed acceptance checklist are in [FM-01E Browser Persistence and Audit Foundation](FM-01E_STORAGE_AUDIT_DESIGN.md).

The design proposal is based on current `main` HEAD `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`. It recommends browser-local storage only on the stable `https://staging-next.mymoney-next-staging.pages.dev` origin, with a versioned envelope and atomic record-plus-audit commits. It explicitly excludes production data, the legacy storage key, Worker, D1, OAuth, Google Drive and Cloudflare configuration. The Pages preview remains public; synthetic data only. This is a proposal, not implementation approval.

Until the design is reviewed and approved, the current in-memory behaviour remains unchanged. FM-01E remains In progress.

## 14. Browser-local persistence and audit capture — implementation in progress

**Design approval:** User approved the browser-local, staging-only design in chat on 23 December 2026. Documentation proposal PR #149 was merged to `staging-next`; implementation is on `fm01e-persistence-audit-implementation-2026-12-23`.

Implemented in the current implementation branch:
- A dedicated namespaced key, `mymoney-next:fm01e:workspace:v1`, stores one schema-versioned envelope containing Accounts, Transactions, Cash adjustments, Reconciliations and Audit events.
- First-run synthetic fixtures are seeded only when the key is absent. Existing empty collections remain empty.
- The envelope and record collections are validated on load. Malformed/unsupported data is left untouched; the UI reports a storage issue and writes are blocked rather than replacing the original value.
- Account, transaction, cash-adjustment and reconciliation mutations use one commit path. The next record state and audit events are serialized together; React state is published only after localStorage accepts the write.
- Audit snapshots include create/update/delete action, entity type, entity ID, label, timestamp, before/after snapshots and optional reason. Cash-adjustment reasons are included in the full after snapshot. Retention is capped at 250 events.
- Storage write failure leaves the in-memory committed snapshot unchanged and surfaces an error.
- Synthetic data only. The key is isolated by browser origin and is not shared with the legacy application.

Automated tests added for module-reload restoration, intentionally empty collections, malformed-data preservation, failed-write atomicity and 250-event retention. Existing FM-01E transaction/account tests remain in scope and must pass on the exact PR head.

**Not yet included:** Audit-history presentation, readable field-level change summaries, expandable snapshots, reason-focused history UI and CSV export parity. These are the next separately reviewable audit-presentation slice. Cross-module lending/recurring linked-record integration remains deferred until the real domain models are implemented. Historical unlinked Cash review and account deletion protection against lending references also remain open.

**Safety and acceptance limits:** This is browser-local storage on the staging origin, not encrypted, backed up or synced. The Pages preview is public; never enter private financial information. For pre-merge testing, use the stable branch preview alias `https://fm01e-persistence-audit-impl.mymoney-next-staging.pages.dev`; it is origin-isolated from the `staging-next` alias. The user must test refresh persistence on this branch alias, confirm a different origin does not share its records, and complete storage-failure and existing financial regression scenarios before merge. No Worker, D1, OAuth, Google Drive, Cloudflare settings, production data, `main` or production deployment is changed.

### Account edit interaction correction — 23 December 2026

Selecting **Edit** on an account must open the account edit form without also expanding the read-only account details panel. The edit handler clears the selected-details state and closes any Cash-adjustment or reconciliation subform before showing the edit form. The **Details** control remains the only action that expands the read-only details panel. Validate both actions independently on the staging preview.


## 16. Audit history presentation — implementation in progress (23 December 2026)

The legacy `main` audit-history behaviour is being carried into the existing **More → Data Health** destination; no new navigation tab is added. The current slice reads the persisted `auditLog` from the shared workspace store and displays account, transaction, Cash-adjustment and reconciliation events newest-first. It shows action, record type/label, timestamp, optional reason, readable top-level field changes, and expandable technical before/after snapshots. The initial view shows 30 events and allows loading more from the retained 250-event window. CSV export covers all retained events, uses one row per changed field, includes record context and display account names, and excludes internal IDs and raw snapshots. Spreadsheet-formula-leading values are escaped.

Automated component tests cover readable update changes, expandable snapshots, empty state, back navigation and CSV export invocation. This is not a claim that the whole legacy Data Health module has parity: duplicate detection, data-quality checks, safe correction/review workflows, account-level linked lending audit, recurring-linked event views, audit rollback/restore and full cross-module event coverage remain unimplemented or deferred pending the real domain models. Audit history is read-only and does not affect balances. The public Pages preview remains synthetic-data-only. Exact-head typecheck, lint, unit tests, production build, deployment and user iPhone testing must pass before merge approval.


### 16.1 Audit CSV export formats — 23 December 2026

The audit toolbar provides two separate downloads:

- **Export summary CSV:** one row per audit event. The Event summary contains the action and a readable list of created, updated or deleted field values. This is the recommended everyday/shareable view.
- **Export detailed CSV:** one row per changed field, preserving the original audit detail. Every field row from one action shares an export-local Event ID. A readable export-local Record reference remains the same across events for the same underlying record, including create followed by update or delete. Raw internal record IDs are never exported.

Both files cover all retained events (not only the 30 currently displayed), retain event and record context, use display account names, and escape spreadsheet-formula-leading values. Export-local references are intentionally scoped to one downloaded file; they are not permanent application identifiers. The summary is optimised for readability; the detailed export is for field-level audit analysis.


## 17. Consolidated delivery checkpoint — 23 December 2026

PRs #141–#151 are merged to `staging-next`; the complete historical record for PRs #132–#151, including closed-unmerged #134 and #136, is in [FM-01 PR history and documentation audit](FM-01_PR_HISTORY_AUDIT.md).

Current delivered slices include:
- Account/transaction workspace and typed ledger rules (#141).
- Account/Cash payment-mode parity (#142).
- Transaction details, edit/delete safeguards and category parity (#143).
- Account editing, free-text purpose and transaction-reference deletion protection (#146).
- Activity filter/search parity (#147).
- Account details, Cash Wallet physical adjustments and non-mutating reconciliation (#148).
- Isolated browser-local persistence design (#149), followed by implementation of versioned localStorage persistence and atomic audit capture (#150).
- Readable audit history, snapshots, pagination and Summary/Detailed CSV export (#151).

**Latest verified staging checkpoint:** PR #151 merge commit `f43688e871a260ecfc77b5c6e7da30dae0d20f4e`; matching Pages deployment succeeded; user reported “Preview passed”. Stable alias: `https://staging-next.mymoney-next-staging.pages.dev`. Production `main`, Worker/D1, OAuth, Drive backup and Cloudflare settings were not changed by these FM-01E slices.

**Remaining parity and release gaps:** real Personal Lending/Recurring linked-record models and read-only Activity/audit events; lending-reference account deletion protection; historical unlinked Cash handling; full legacy Data Health checks and safe review/correction workflows; audit rollback/restore; any remaining legacy export/report behaviours; Dashboard-ledger integration; broader cross-module regression and any unconfirmed desktop/320px/Home Screen shortcut checks. The parity inventory must be completed and all deferrals explicitly reasoned and accepted before FM-01E can exit. Earlier sections that describe PR #147–#151 as pending are historical snapshots and are superseded by this checkpoint.
