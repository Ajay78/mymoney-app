# FM-01E — Transactions & Accounts

**Status:** In progress on `staging-next`. D1/D2/D3 foundations and DEC-050 command/UI integration are merged through PR #171. The Activity + Accounts hierarchy is now being integrated into the real workspace component on a separate staging-only branch/PR; the isolated PR #189 showcase remains a synthetic design prototype and is not final-device acceptance. Full legacy parity and cross-module acceptance remain open. Production `main` remains untouched. See [FM-01 PR history and documentation audit](FM-01_PR_HISTORY_AUDIT.md) for the full delivery ledger.  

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
- Preserve the historical Cash-entry review concept. Never auto-link historical unlinked Cash transactions or infer a wallet from them. FM-01E-04 implements explicit Link only / Link and include / Leave unlinked decisions in draft PR #197; merge and user acceptance remain pending.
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
- No automatic migration, import, deletion, deduplication, relinking or mutation of historical records. The only included historical relink path is the explicit user-selected Cash review workflow in FM-01E-04; it never infers a wallet or treatment.
- No full Data Health suite or broad Data Health redesign in this module slice. The historical Cash review workflow is an explicit FM-01E-04 parity exception; duplicate/reference/date/amount findings and broader correction tools remain deferred. Other listed modules remain outside this scope.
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

At `staging-next` commit `1b7f5d9173b72df6e8c99e9df48e0287d5c80f79`, the Activity UI in `frontend-next/src/transactions/TransactionsWorkspace.tsx` has only free-text search and a four-value transaction-kind filter. Search covers title, category, notes, source account name and destination account name, but not transaction kind. The list contains only `transactions` from the mock store. It sorts by date descending without an explicit tie-break. It has inline details and ordinary edit/delete controls. `ledger.ts` provides account-balance and transaction create/update/delete rules, but no period/filter domain model, lending event type, recurring linkage metadata, audit-event model or legacy unlinked-Cash compatibility. The Activity test suite at that historical snapshot verified basic search and kind filtering plus ordinary transaction details/edit/delete; it did not cover the legacy filter dimensions or linked event behaviour. PR #147 subsequently implemented the mock-only filter dimensions described below; real linked Lending/Recurring events remain deferred.

### Delivery sequence and scope boundary

1. **Mock-only Activity parity (implementation in PR #147):** all-time/month/custom range selector, account/category/min/max filters, complete search fields including transaction kind, clear-all, result count, deterministic date/ID ordering, and responsive filter presentation. Automated tests have been added for account/category, inclusive amount bounds, month/custom range and invalid dates, search by kind, clear-all, and transfer source/destination filtering. PR #147 merged to `staging-next` as `f6cb0d0cf5481c77c772472fe119585c6bad84d7`. Its implementation and automated tests are part of the current staging baseline; the later integrated preview acceptance is recorded in the consolidated checkpoint and PR history ledger.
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


## 14. Browser-local persistence and audit capture — merged via PR #150

The browser-local synthetic-only design was documented in PR #149 and implemented in PR #150. The dedicated key is `mymoney-next:fm01e:workspace:v1`; one schema-versioned envelope stores Accounts, Transactions, Cash adjustments, Reconciliations and Audit events. First-run fixtures are seeded only when the key is absent; intentionally empty collections remain empty. Envelope/record validation preserves malformed or unsupported data and blocks writes rather than silently reseeding. Supported record mutations and audit events are committed atomically; React state is published only after the storage write succeeds. Create/update/delete snapshots are retained up to 250 events.

PR #150 merged to `staging-next` as `6cdf624c87974ca162aca4c4dd13222aacc92660`. Automated tests cover module-reload restoration, empty collections, malformed-data preservation, failed-write atomicity and retention. PR #151 subsequently added the user-facing audit timeline and CSV exports; see Section 16.

**Boundary:** this is origin-scoped, unencrypted, unsynchronised browser storage for synthetic staging data only. It is not a production persistence or backup solution. No backend, Worker, D1, OAuth, Google Drive, production data or Cloudflare settings are included.



### Account edit interaction correction — 23 December 2026

Selecting **Edit** on an account must open the account edit form without also expanding the read-only account details panel. The edit handler clears the selected-details state and closes any Cash-adjustment or reconciliation subform before showing the edit form. The **Details** control remains the only action that expands the read-only details panel. Validate both actions independently on the staging preview.


## 15. Post-PR #148 and persistence/audit delivery checkpoint

PR #148 merged to `staging-next` on 23 December 2026 as `d716900588acf488de0a56913e442dc642957db7`. Exact-head TypeScript, ESLint, 57/57 unit tests and production build passed; the matching Pages deployment succeeded. PR #149 then documented the browser-local persistence/audit design, PR #150 implemented the approved persistence and atomic audit capture, and PR #151 added the audit presentation and CSV exports. These later slices supersede the earlier in-memory-only and design-proposal descriptions in the historical sections of this document.

Production `main` remains untouched. The public staging preview must contain synthetic data only. The storage design and detailed boundaries are in [FM-01E Browser Persistence and Audit Foundation](FM-01E_STORAGE_AUDIT_DESIGN.md).



## 16. Audit history presentation — merged via PR #151

PR #151 adds the read-only audit timeline in the existing **More → Data Health** destination. It displays Account, Transaction, Cash-adjustment and Reconciliation events newest-first, with readable field-level changes, optional reasons, expandable technical before/after snapshots and 30-event initial pagination with load-more. The UI reads the retained 250-event audit log. Audit history is read-only and does not affect balances.

PR #151 merged to `staging-next` as `f43688e871a260ecfc77b5c6e7da30dae0d20f4e`. Automated tests cover readable update changes, snapshots, empty state, back navigation and CSV export. The user reported “Preview passed”; the matching merged staging deployment succeeded.

This is not full legacy Data Health parity. Duplicate detection, data-quality checks, safe correction/review workflows, account-level linked lending audit, recurring-linked event views, audit rollback/restore and full cross-module event coverage remain unimplemented or deferred pending the real domain models. Synthetic staging data only; no production or backend integration.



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


## Cross-module legacy parity findings — 24 December 2026

The source-level legacy inventory is consolidated in [Legacy Feature Parity Audit](LEGACY_FEATURE_PARITY_AUDIT_2026-12-24.md). For FM-01E, the key additional findings are:

1. Account balances must include lending principal outflows/repayments, Lending Pool bank funding, Cash adjustments, historical Cash include/exclude treatment and linked interest income—not just transaction rows.
2. Account deletion must protect every dependent reference, including lending loans and repayments, not only Activity transactions.
3. Activity must eventually present Lending principal events and linked recurring events without double-counting linked interest income or duplicating recurring transactions.
4. Editing/deleting a linked recurring transaction must recalculate its occurrence and template pointer atomically, with rollback on save failure.
5. Data Health must restore legacy account/transaction/lending/recurring integrity checks, duplicate review and historical Cash review; the current AuditHistory slice is not a substitute.
6. Revised DEC-050 requires date-effective insufficient-balance warnings and explicit confirmation, with future transactions evaluated against projected balances including previously recorded future activity. Implementation and parity tests remain outstanding.

FM-01E is not complete until the ledger/domain model, linked effects, full parity matrix, safe correction workflows, regression suite and user staging acceptance satisfy DEC-036. No implementation or data migration is authorised by this audit.


## 10. Financial Domain & Ledger Foundation proposal — 24 December 2026

A documentation-only architecture proposal is available in [FM-01E Financial Domain & Ledger Foundation](FM-01E_FINANCIAL_DOMAIN_LEDGER_DESIGN.md). It defines proposed source-record ownership, deterministic derived balance effects, account/pool projections, atomic commands, date/money handling, compatibility boundaries and a staged implementation sequence.

**Status:** Proposed for review only. It does not authorise implementation, schema changes, a new stored ledger, product behaviour changes or roadmap reordering. FM-01E remains In progress. Resolve the proposal's open decisions and source mappings before implementation.


## 11. Architecture decision update — 24 December 2026

DEC-048 approves canonical business/source records as the sole persisted source of truth, with deterministic derived postings and balances for Accounts, Cash Wallet and Lending Pool. A cached projection is acceptable only if disposable and fully rebuildable; it must never become an independent authority. See [DEC-048 in the Decision Log](DECISION_LOG.md) and Section 15 of the [Financial Domain & Ledger Foundation design](FM-01E_FINANCIAL_DOMAIN_LEDGER_DESIGN.md).

This resolves the architecture choice only. Money precision is resolved by DEC-049 and insufficient-balance handling by revised DEC-050. Date rules, historical Cash mapping, Lending Pool/interest linkage, reference registry, schema evolution and migration remain open. FM-01E remains In progress; no implementation or migration is authorised by this decision.
## Money representation decision — DEC-049 (24 December 2026)

The approved target for the FM-01E financial-domain layer is integer minor units (paise for INR), with explicit decimal-safe adapters at rupee-based UI, export and legacy persistence boundaries. Existing persisted rupee-number records remain unchanged unless a separately reviewed migration is approved. Preserve existing calculation and rounding semantics; do not infer new rounding rules from the integer representation. See the detailed requirements in FM-01E_FINANCIAL_DOMAIN_LEDGER_DESIGN.md and the approval record in DECISION_LOG.md (DEC-049).
## Initial DEC-050 wording — superseded on 24 December 2026

The initial DEC-050 approval preserved legacy ordinary-transaction save flexibility, including the possibility of negative balances. After further discussion, the user explicitly revised that decision. The current approved rule is the date-effective warning-and-confirmation behaviour below; the initial wording is retained here only as decision history and must not guide implementation.


## Revised insufficient-balance rule — DEC-050 (24 December 2026)

The user revised DEC-050 after discussing real-world account availability. Ordinary outgoing transactions must be evaluated against the account balance on the transaction's effective date. If an Expense, Investment contribution or Transfer would make that date-effective balance negative, show a clear warning and require explicit confirmation before saving. Future-dated transactions use the projected balance on that date, including already-recorded future income, expenses and transfer legs; a future expense is acceptable without warning when sufficient funds are projected by then. Past-dated corrections/imports remain recordable through an explicit warning/confirmation path. Keep Lending Pool over-lending/over-withdrawal protection strict. See the detailed acceptance evidence in [FM-01E Financial Domain & Ledger Foundation](FM-01E_FINANCIAL_DOMAIN_LEDGER_DESIGN.md), Section 14. This is an approved product rule, not implementation evidence.


## D1 legacy-to-domain mapping checkpoint — 24 December 2026

See [FM-01E D1 Legacy-to-Domain Source Mapping](FM-01E_D1_LEGACY_DOMAIN_MAPPING.md) for the source-level mapping of account balances, ordinary transaction validation, transfers, Cash historical treatment, Lending/Pool balance effects and current Next parity gaps. The legacy balance is an as-of-date projection over multiple record families, not a transaction-only sum. Ordinary legacy transaction save accepts valid future dates; the current Next fixed cutoff and hard insufficient-balance rejection conflict with the approved DEC-050 behaviour. Cash adjustment arithmetic must move into the shared projection. D1 does not certify full parity or authorise implementation; its listed follow-up gates must be resolved and represented as fixtures first.


## D1 follow-up mapping — 24 December 2026

The second read-only source trace is recorded in [FM-01E D1 Follow-up — Historical Cash, Adjustments, Reconciliation and Lending Links](FM-01E_D1_CASH_LENDING_RECONCILIATION_MAPPING.md). It confirms:
- Historical Cash entries have explicit Link only (`exclude`) and Link and include (`include`) treatments; a linked Lending repayment and its linked interest Income transaction must retain the same treatment.
- Cash adjustments are separate Cash-only balance records; account and Lending Pool reconciliations are comparison snapshots and never change balances.
- Lending repayment principal and linked interest are separate cash effects and must be updated/deleted atomically. Account/Cash receipts credit their actual destination; Pool receipts affect only Pool.
- Pool funding, Pool-funded principal, Pool repayments and Pool adjustments belong to a separate Pool projection.
- Date-only same-day events are treated as one effective-date bucket for DEC-050; the candidate check includes all other already-recorded events on/before that date and excludes the prior candidate when editing.

This completes source-level tracing for the named Cash, reconciliation and Lending/Pool paths, not full FM-01E parity. Complete account deletion references, optional-field/schema inventory, import/export, timezone and malformed legacy value handling remain final D1 gates. The fixture inventory is documented but not executed. FM-01E remains In progress; no implementation or migration is authorised.


## D1 schema and compatibility audit — 24 December 2026

The additional source audit is in [FM-01E D1 Schema, References, Import/Export and Date Audit](FM-01E_D1_SCHEMA_IMPORT_DATE_AUDIT.md). It records legacy Account/Transaction fields, Next type omissions and renames, linked Cash/Recurring/Lending metadata, account deletion dependencies, full JSON backup/import semantics, CSV export contracts, date-only versus UTC timestamp handling and numeric compatibility observations.

Do not treat the current Next TypeScript interfaces as a complete legacy schema. In particular, historical Cash treatment and Recurring/Lending transaction links are absent from the Next Transaction type, and a typed edit that reconstructs a record can drop fields it does not model. Preserve unknown/optional fields through explicit adapters and round-trip fixtures. The legacy account-deletion guard is partial; Next's guard is narrower still. Neither is a complete safe-deletion registry.

D1 is ready for closure review: source mapping is complete, the 17-case fixture matrix is classified and the nine-test reference oracle passes CI. Closure awaits PR #162 merge and user sign-off. No D2 implementation or migration is authorised by this audit.


## D1 closure and D2 foundation hand-off — 24 December 2026

PR #162 closed D1 source discovery by merging the complete schema/reference/import-export/date audit and test-only reference oracle into staging-next. The broader FM-01E parity gaps remain open.

The user authorised the initial D2 implementation under DEC-051. D2 starts with pure integer-paise money primitives, explicit adapters for existing rupee-number records, date-only Gregorian utilities and explicit timezone conversion. The first slice does not change the transaction workspace, current balance calculation, UI, storage/schema or existing financial behaviour. D3 account-posting projection work remains separate and is not included in this approval.

## D2 domain contract checkpoint — 24 December 2026

PR #163 merged to `staging-next` and introduced standalone money/date primitives. PR #164 subsequently merged as `e888dbab9808fa216267bbe73fd36417890e5d74`, adding the typed domain compatibility boundary for Accounts, Transactions, Cash Adjustments and Reconciliation snapshots. The adapters preserve blank optional opening dates, Cash/Recurring/Lending metadata, unlinked historical Cash records and unknown/malformed raw fields. Reconciliation remains an observation only. PR #165 merged to `staging-next` as `7984786991147a310ddb1be3e9f626f298c21e78`, adding pure structural validation; the existing workspace store, UI, ledger calculations and balance validation remain intentionally untouched.


## D2 typed contracts and validation checkpoint — 24 December 2026

PR #164 merged to `staging-next` as `e888dbab9808fa216267bbe73fd36417890e5d74`; its typed adapters preserve legacy Account/Transaction/Cash Adjustment/Reconciliation fields and source snapshots. The next D2 slice adds pure structural validation only. It does not change transaction save behaviour, balance selectors, DEC-050 warning/confirmation, workspace persistence or UI. Workspace-aware account existence/opening-date checks and date-effective balance projection are not part of this slice; account-posting projection remains D3.


## D3 domain implementation status — 24 December 2026

The first pure D3 account-posting projection merged via PR #168. It derives opening, ordinary transaction, transfer and Cash adjustment effects from typed D2 records, with as-of filtering, historical Cash treatment and review issues for malformed/undated records. It does not replace the existing workspace balance selector, alter store persistence or UI, or implement Lending/Pool/Recurring. See [FM-01E D3 account-posting projection](FM-01E_D3_ACCOUNT_POSTINGS.md). DEC-050 remains approved but not runtime-enforced.


## D3 DEC-050 pure assessment checkpoint — 24 December 2026

PR #170 adds a pure date-effective balance assessment over the D3 account-posting projection. It evaluates Expense, Investment and Transfer candidates as of their effective date; includes already-recorded future activity through that date; excludes the prior candidate ID during edits; uses the D1 date-bucket rule for same-day events; and assesses transfer legs atomically. The assessment returns ready, confirmation-required, review-required or invalid without saving or mutating records. PR #170 merged as `bb580c4ef2f7d7064095b06262d57b6485a59cbc`. The pure assessment itself is not a save command and does not change the workspace store or current account balance selector. DEC-056 authorises the separate command/UI integration proposed in PR #171; DEC-050 runtime behaviour and full FM-01E parity remain incomplete until that flow and the remaining historical correction/import scenarios are validated.


## DEC-050 transaction command/UI integration checkpoint — 24 December 2026

PR #170 merged as bb580c4ef2f7d7064095b06262d57b6485a59cbc, delivering the pure date-effective assessment; it did not yet enforce DEC-050 at save time. DEC-056 authorises the staging-only command/UI integration proposed in PR #171. The proposed flow assesses Expense, Investment and Transfer records before save, displays the available balance and projected result for negative outcomes, and requires an explicit second confirmation. It re-assesses immediately before saving, excludes the old record on edits, and routes malformed relevant history to review rather than guessing.

PR #171 also removes the future-date restriction for valid transaction entries so the assessment can include previously recorded future activity only through the candidate date. Existing account-opening-date, payment-mode, transfer, linked-record and audit-store behaviour must remain intact. The existing account summary remains a current/today balance view and is not replaced by the future projection. PR #171 was subsequently merged to `staging-next` as `7f673e87bd97aead7a70c5338bc31e50776792e3`; exact-head Actions run #199 passed, and the user confirmed the staging warning behaviour works. DEC-050 is therefore integrated into the staging Activity save flow for Expense, Investment and Transfer. This does not close historical correction/import parity or full FM-01E parity.


## Dashboard read-model consumer — PR #184 — 24 December 2026

The Dashboard is a read-only consumer of the FM-01E workspace and approved pure account/Lending/Pool projections. It must not create a parallel balance formula, mutate source records, or persist derived postings. Period flow is a separate classification view over dated source transactions (Income, Expense and Investment); transfers are excluded and Lending principal is not reclassified as income/expense. Future-dated entries are excluded from actual period totals, while account balances use the projection as-of date. Dashboard display does not complete FM-01E parity: Accounts/Transactions workflows, legacy correction/import paths, delete/reference guards, recurring links, audit coverage and all remaining acceptance scenarios remain governed by this module's parity checklist.



## Dashboard dependency and current handoff — 24 December 2026

PR #184's workspace-backed Dashboard integration is merged to `staging-next` at `72f1043732d67707a38334427b1c30fe7a236471`; PR #187 promotes it to the normal staging Home route and remains open pending actual iPhone review and user acceptance. This does not change the canonical sequence: FM-01E Transactions & Accounts remains the next module-wide modernisation milestone. Existing PR #186 is still an unmerged prototype and its base predates PR #184; reconcile/rebase it onto the latest accepted `staging-next` after Dashboard acceptance, then refresh its documentation and exact-head checks. Do not merge PR #186 or treat its synthetic prototype as implementation/parity proof.


### Dashboard control refinement dependency — 24 December 2026

The Dashboard now exposes balance masking contextually on its Financial Position card and layout customisation beside its introduction. Theme persistence is not part of FM-01E; it is an app-wide preference reserved for FM-01J Settings & Platform. Activity and Accounts should consume the eventual shared appearance preference rather than create module-local theme state.


## Integrated Activity / Accounts hierarchy — 24 December 2026

The user approved proceeding beyond the isolated FM-01E prototype to the actual Activity and Accounts workspace. The approved presentation hierarchy is:

- **Activity:** show Income, Expenses and Invested summary cards inside Activity, above the existing transaction toolbar, filters and timeline. Values are derived from the workspace's existing transaction records for the selected Activity period; text/type/account/category filters do not silently change the summary. Future-dated records are excluded from actual-period totals. Transfers are excluded from all three measures. No sample fixture totals are introduced.
- **Accounts:** show one prominent Total account balance tile first, with Bank & other accounts and Cash Wallet as a supporting breakdown. Place the primary Add account action immediately after that tile, then the account heading and existing account list. Cash Wallet remains distinct from bank/other accounts.
- **Preservation:** existing transaction/account forms, DEC-050 assessment and confirmation, account balance calculations, Cash adjustments, reconciliation, account details, persistence and audit behaviour are not intentionally changed by this layout slice.

Implementation is in a new staging-only integration PR, separate from PR #189's synthetic `?showcase=transactions-accounts` concept. The prototype is not the real module and cannot be used as final iPhone visual acceptance. The integrated normal Activity and Accounts routes must be deployed and reviewed on iPhone Safari/Home Screen before user acceptance. Automated tests must verify canonical summary values, transfer exclusion, period selection, future-date exclusion, summary independence from filters, total-tile-first order, Add account adjacency and Cash Wallet breakdown. Full FM-01E parity remains In Progress; this layout slice does not close the module.


### PR #190 exact-head implementation checkpoint — 24 December 2026

The integrated Activity/Accounts hierarchy is implemented on the real `TransactionsWorkspace` and is available on the exact-head staging preview. Final head `be8915fff07e6fffecd01ff5e3c488fd6437cc96` passed Actions run `51568810595` (typecheck, ESLint, all unit tests and production build). Cloudflare Pages deployment `a5813313-d51c-4c55-befb-1dd1e66d3d80` succeeded; stable alias: https://feat-fm01e-activity-accounts-ryzn.mymoney-next-staging.pages.dev.

Normal-route semantic DOM/content checks confirm Activity summary order and values, and Accounts total-tile → Add account → account list order with separate Bank & other accounts / Cash Wallet values. This was a content/DOM check only, not rendered visual or iPhone device validation. The browser visual QA attempt was blocked because the exposed TinyFish browser tool rejects the installed `website-qa` skill identifier; do not claim desktop visual, responsive or iPhone verification. The user must review the normal Activity and Accounts routes on iPhone Safari/Home Screen and explicitly accept before merge. PR #190 remains open/unmerged; PR #189 remains prototype-only. All displayed values in this staging environment are synthetic and browser-local. Full FM-01E parity remains In Progress.


### Home design-language alignment — PR #190 — 24 December 2026

Following the user's iPhone screenshot review, Activity and Accounts received a presentation-only visual alignment pass against the current Home Dashboard reference. The pass aligns the module's warm canvas, navy primary surface/ink, restrained lime accent, white card surfaces, compact radii, border/elevation, typography scale and button/input treatments. Shared mobile navigation now uses SVG line icons matching Home; shell branding and active states are aligned. The approved content hierarchy is preserved: Activity summaries above the Activity controls; Accounts total balance → Add account → account list; Cash Wallet remains distinct. No financial rules, calculations, canonical records, storage or backend behaviour changed. Exact-head checks and a fresh staging deployment are required before asking the user to review the updated iPhone rendering.


### Shared shell and navigation root-cause fix — PR #190 — 24 December 2026

The initial styling pass alone could not resolve the perceived inconsistency because the Dashboard and other modules were rendered by separate app shells. DashboardPrototype owned a second header and bottom navigation and bypassed the App shell; Activity/Accounts used the shared App shell. PR #190 now removes Dashboard-owned global header/navigation and renders its content inside the same App shell as Activity/Accounts. The four primary mobile destinations are stable across routes: Home, Activity, Accounts, More. Global brand header, desktop sidebar and bottom tabs now have a single owner in App.tsx. Module-specific content layouts remain independent.


## Activity & Accounts source parity audit — 24 December 2026

See [FM-01E Activity & Accounts Parity Audit](FM-01E_ACTIVITY_ACCOUNTS_PARITY_AUDIT.md) for the full legacy-to-Next comparison, exact source baseline, gap classifications and acceptance matrix.

The current integrated PR #190 slice does not close FM-01E. Confirmed blockers include: (1) Next account deletion checks ordinary transaction links but not Lending loan/repayment references; (2) account balance/reconciliation UI currently composes ordinary ledger plus Cash adjustments rather than the complete approved D3 projection with historical Cash and Lending/Pool effects; (3) historical unlinked Cash review and Link only / Link and include workflow is absent; (4) Next store contracts require transaction accountId and account openingDate strings even though the lossless legacy adapters support null/blank historical cases; (5) Activity/account detail omit legacy Lending principal events; and (6) recurring-linked transaction lifecycle is not integrated with the absent recurring template/occurrence store.

The D2 adapters and D3 projections are foundations, not proof of runtime integration. Integrate them without changing source semantics or creating a second ledger. Keep synthetic-only staging, no real-data import, and explicit approval gates.


## FM-01E-01 implementation checkpoint

The initial lossless contract/reference-registry implementation is on `feat/fm01e-01-lossless-contracts-reference-registry`. It now permits a null/absent legacy account opening date and transaction account link in the version-1 synthetic workspace envelope, retains unknown record fields/types, and prevents unknown transaction kinds from being interpreted as income or expense. New transaction commands reject unsupported historical kinds and accounts with missing/invalid opening dates rather than guessing.

A pure reference registry covers transaction source/destination, Cash adjustments, reconciliation snapshots, Lending loan/repayment, Account-funded Lending Pool, Recurring templates, payment commitments and historical Cash review wallet references. The current account deletion UI uses all corresponding collections presently held in the workspace; future Recurring/commitment/Cash-review collections are registered but not yet integrated.

This is a compatibility foundation only, not legacy backup import or real-data migration. Existing schema version remains 1 and no local data is rewritten by validation. See the parity audit for full scope and remaining limitations.

 
**Exact-head verification update:** PR #192 head `dce16283c5b764e71f98044323a92c9822e663eb` passed the GitHub Actions “Frontend Next verification” workflow (run `51576644618`) on 24 December 2026: TypeScript typecheck, ESLint, unit tests and production build all passed. This confirms automated checks only; it is not a mobile visual acceptance or a merge.

## FM-01E-02 — unified workspace balance integration checkpoint — 24 December 2026

PR #194 (`feat/fm01e-02-unified-account-balance`) is a draft stacked on the current PR #192 lossless-contract branch. It adds `deriveWorkspaceAccountBalances`, a read-only workspace selector that adapts the current rupee-denominated synthetic records through D2 and composes the D3 account-posting and Lending/Pool projections. Account overview totals and the existing date-specific reconciliation calculation now call this shared selector. Reconciliation snapshots remain observations, never posting inputs.

Focused tests cover ordinary transactions plus Lending principal, exactly-once linked interest, Account-funded Pool movement, future-dated exclusion, source immutability and invalid dates; a workspace-level account overview regression covers Lending/Pool effects. Exact-head CI and the correct `mymoney-next-staging` deployment are not yet verified. No merge or user acceptance is claimed.

**Open review blocker:** PR #192 describes unknown historical transaction kinds as retained but non-posting; the existing D3 account-postings code applies a legacy non-Income/non-Transfer outflow treatment. This is a documented code/spec conflict. Do not treat unknown-kind balance behaviour as accepted until the source mapping, decision log and tests are reconciled. No silent financial classification change is authorised.

PR #194 does not complete FM-01E-02. Remaining work includes reviewable projection issues, parity/differential tests for the full legacy balance breakdown, performance/memoisation and reactive updates across Lending/Pool mutations, full iPhone/desktop acceptance, and confirmation that every account/reconciliation surface uses the same read model. No source record, schema, backend, Worker, D1, OAuth, Drive, Cloudflare configuration or production resource is changed.


**Exact-head verification update — 24 December 2026:** PR #194 head `936b56c6ab16a065ac9554638d3c13e314d2f69d` passed GitHub Actions run `51582864514`: TypeScript, ESLint, unit tests and production build all succeeded. Cloudflare Pages project `mymoney-next-staging` deployed the same exact head successfully at `https://b3024a35.mymoney-next-staging.pages.dev` (deployment `b3024a35-fc52-41d4-ba99-91e06bbd403c`). The separate legacy `mymoney-staging` preview is not the review target. Worker build checks are unrelated to this frontend-only change and no Worker deployment is part of the PR. Manual iPhone review and user acceptance remain pending; PR #194 remains draft/open/unmerged.


**Final source-head verification update — 24 December 2026:** The latest source/test head is `ab94987b872589672bca7e08729bcd040a602473`. GitHub Actions run `51583496268` passed TypeScript, ESLint, unit tests and production build. Cloudflare Pages project `mymoney-next-staging` deployed that exact head successfully as deployment `7367c59e-9a11-4f2a-b4d1-9ae82e5743f1`, preview `https://7367c59e.mymoney-next-staging.pages.dev`; the deployment's build and deploy stages both report success. A read-only page fetch confirmed the app shell loads. Manual iPhone review and user acceptance remain pending; PR #194 remains draft/open/unmerged.


## Unknown historical transaction-kind compatibility correction — 24 December 2026

**Resolved against the legacy oracle; no new financial rule is introduced.** The exact legacy `main:index.html` implementation (`accountBalance` and `accountBalanceBreakdown`) treats every transaction kind other than `Income` and `Transfer` as an account outflow. The legacy breakdown explicitly adds the amount to `outflows` for every non-Income, non-Transfer kind. The current D3 `account-postings.ts` implementation already follows that same rule: unknown kinds are retained, posted as outflows, and surfaced with an `unknown-transaction-kind` review issue. This is the compatibility behaviour to preserve.

Correction to PR #192 wording: “unknown kinds are not interpreted as income or expense postings” was too broad and contradicted the legacy oracle. The accurate contract is: unknown kinds are preserved losslessly; they are not treated as Income or Transfer; for account-balance compatibility they follow the legacy non-Income/non-Transfer outflow treatment and are flagged for review. New transaction creation continues to reject unsupported kinds. Do not relabel the historical source record or silently map it to a supported kind.

Regression coverage must assert the outflow amount and review issue together. This resolves the acceptance blocker for this classification question only; it does not close the remaining FM-01E parity work or imply PR merge/user acceptance.


## Isolated synthetic test workspace

The FM-01E synthetic fixture is documented in [FM-01E Test Workspace](FM-01E_TEST_WORKSPACE.md). It is enabled only with `?testData=1` on allowlisted local/staging hosts and uses `mymoney-next:fm01e:test-workspace:v1`, separate from the normal workspace key. Load/reset are confirmation-gated. It is a testing aid only; never use it as a substitute for backup/import, real-data migration or parity acceptance.


## Consolidated verification update — 24 December 2026

Exact source/test head `bf577bd5bff4aa18942e347c42b771abaeb34dd7` passed GitHub Actions run `51600517102`: TypeScript, ESLint, all unit tests and production build. This includes the account-balance projection, legacy unknown-kind compatibility test and isolated synthetic workspace. The code remains staging-only; manual visual review and acceptance are still required.


## 8. FM-01E-04 — historical Cash review workflow (draft PR #197)

The Next Data Health page identifies these pending historical entries:
- Activity transactions where paymentMode is Cash, the account link is absent/null, and the kind is Income or Expense.
- Personal Lending repayments where paymentMode is Cash and the account link is absent/null.

The user must select a Cash Wallet before linking. The available decisions are:
- **Link only:** attach the wallet and set cashBalanceTreatment to exclude; today's wallet balance is preserved.
- **Link and include:** attach the wallet and set cashBalanceTreatment to include; the existing date-effective Cash projection applies the historical event, including the legacy opening-date rule.
- **Leave unlinked:** retain the original source record and persist an explicit reviewed decision; no wallet is inferred.

For Lending repayments, the same command updates the repayment and its linked interest Income transaction with the same wallet/treatment in one storage write. It never creates a second interest transaction. The transaction/repayment changes, review decision and audit events commit atomically; storage failure leaves the prior workspace snapshot intact. A repayment explicitly marked balanceAffecting=false remains non-balance-affecting even if its Cash treatment is set to include; the UI discloses that distinction rather than silently changing the financial flag.

The additive cashLegacyReviews workspace collection stores stable review keys, decision status, wallet/treatment where linked and review timestamp. Older version-1 workspace envelopes without this collection normalize to an empty array. The collection is included in account-reference checks so a retained linked decision cannot orphan a wallet reference. This is staging-only synthetic functionality; no legacy import, production data migration or backend persistence is included. PR #197 remains draft pending final exact-head verification and user review.


## Superseding status checkpoint — 25 December 2026

PR #197 (historical Cash review, FM-01E-04) and PR #198 (Lending principal Activity/account-detail events and Cash Wallet Pool funding correction, FM-01E-05) are merged into `staging-next`. The user confirmed the post-merge staging check passed. Latest merge commit: `0499a759128066e3898c3b29b49dd09356d2d2aa`; isolated Pages preview: `https://0e132c7a.mymoney-next-staging.pages.dev` (build and deploy succeeded). Production `main` and production services remain untouched.

The exact PR #198 implementation head `3d6fcc44af7380c000123adbad0195c4b808c6f7` passed GitHub Actions run `51717180480` (TypeScript, ESLint, unit tests and production build). The post-merge deployment is verified separately. User “Passed” is recorded as post-merge staging confirmation, not as evidence that every fixture, device, accessibility or differential-oracle scenario has been executed.

Current follow-up: FM-01E-02 projection diagnostics on `feat/fm01e-02-projection-issue-visibility`. The read model now retains issue code, field and linked account context; Account Details will show warnings for source records that could not be fully included in the balance. This is a read-only diagnostic/presentation improvement and does not change financial calculations or record handling. Exact-head CI and staging acceptance remain pending.

FM-01E remains In Progress. Remaining requirements include full differential legacy balance/reconciliation breakdown coverage, broader Data Health findings/correction navigation, complete audit/export parity, and Recurring-linked lifecycle only after its canonical FM-01F records are integrated. Full JSON backup/import remains FM-01J and reports remain FM-01I. Do not advance the canonical module sequence or alter production without explicit approval.


## PR #199 exact-head verification checkpoint — 25 December 2026

PR #199 code/documentation head `739828d6b1d29cc12508051bad307f00f48aa116` passed GitHub Actions run `51758767754`: TypeScript typecheck, ESLint, all unit tests and production build succeeded. The exact head deployed successfully to the isolated `mymoney-next-staging` Pages project as deployment `d8c909a8-f001-4a44-8231-f440828344d9`, preview `https://d8c909a8.mymoney-next-staging.pages.dev`. A read-only fetch of the synthetic Accounts route confirmed the app and Accounts page render. This did not expand an account's detail panel or exercise a projection warning with malformed fixture data; no sample data was loaded and no records were changed by the check. User iPhone/device acceptance remains pending.

PR #199 remains open and unmerged to `staging-next`. Its scope is diagnostic/presentation-only: issue code, field and account context are retained and account-associated projection warnings are displayed in Account Details. No balance formula, date treatment, source record, financial rule, production service or real financial data is changed. Keep FM-01E In Progress; full differential legacy balance/reconciliation breakdown coverage and the other recorded parity gates remain open.


## PR #199 merge and next FM-01E-02 parity slice — 25 December 2026

PR #199 (`FM-01E-02: surface account balance projection review issues`) is merged into `staging-next` as `aaccbb32531c0f16cdf02c95bad671fbecd87496`. The exact latest PR head `64772b84ae52397da5e7cd8b6e66ded5e387a5aa` passed Actions run `51759759700` (TypeScript, ESLint, unit tests and production build). The merged commit deployed successfully to the isolated `mymoney-next-staging` Pages preview `https://22545617.mymoney-next-staging.pages.dev`. The user reported staging acceptance. Production `main` remains untouched.

The next required slice is underway on `feat/fm01e-02-balance-breakdown-parity`: restore the legacy `accountBalanceBreakdown` visibility contract in the modern Accounts UI and date-specific reconciliation preview. The unified projection already composes ordinary Account postings and Lending/Pool postings into the calculated balance, but its workspace-facing read model previously exposed only the final balance. This slice adds component-level breakdown values (opening, income, outflows, transfers, principal lent/repaid, Pool funding, Cash adjustments, undated records and calculated total) derived from canonical projections, then exposes them in expandable Account Details and reconciliation preview. It does not alter posting signs, balance formulas, reconciliation snapshot semantics, or any financial rule.

Regression coverage includes a differential fixture with the same expected component totals as legacy `main:index.html` `accountBalanceBreakdown`, plus date-specific exclusion of future movements. Exact-head CI, Pages preview, manual/device acceptance and remaining edge-case oracle coverage are pending. FM-01E remains In Progress. No FM-01F start, production `main`, Worker, D1, OAuth, Drive, API or real-data change is authorised.


## PR #200 exact-head verification checkpoint — 25 December 2026

PR #200 code head `03a22a0d8e0eeb5b86ba874ee81d2856a806251d` passed GitHub Actions run `51760523355`: TypeScript typecheck, ESLint, all unit tests and production build succeeded. Exact-head deployment `8764a41d-6f63-4e73-b3e0-1fe67fccfe94` built and deployed successfully to the isolated `mymoney-next-staging` Pages project at `https://8764a41d.mymoney-next-staging.pages.dev`. A read-only fetch confirmed the Accounts route renders; no sample fixture was loaded and no workspace records were changed by the smoke check. User iPhone/device acceptance remains pending.

PR #200 adds read-only component breakdowns to Account Details and date-specific reconciliation preview, preserving canonical posting sources and reconciliation snapshot semantics. It includes legacy-oracle expected totals for mixed ordinary/Lending/Pool events, future-dated exclusion and undated counts. It does not change posting formulas or financial rules. PR #200 remains open pending user review and explicit merge approval. Production `main` remains untouched.

PR #199 is merged into `staging-next` as `aaccbb32531c0f16cdf02c95bad671fbecd87496`; exact-head Actions run `51759759700` passed and merge preview `https://22545617.mymoney-next-staging.pages.dev` deployed successfully. FM-01E remains In Progress: broader differential coverage and other parity gates are still outstanding.


## PR #200 staging acceptance — 25 December 2026

The user confirmed **Passed** for the PR #200 iPhone staging review. Record this as user acceptance of the Account Details balance breakdown and date-specific reconciliation breakdown slice. Exact implementation-head Actions run `51760523355` passed TypeScript, ESLint, unit tests and production build; latest documentation-head Actions run `51760741779` also passed. Exact implementation-head Pages preview: `https://8764a41d.mymoney-next-staging.pages.dev`. PR #200 remains open pending explicit merge approval; user staging acceptance is not merge authorization. Production `main` remains untouched.



## PR #200 merge reconciliation — 25 December 2026

PR #200 (FM-01E-02 account balance breakdown parity) was merged into `staging-next` after the user confirmed iPhone staging acceptance. GitHub confirms PR #200 is closed/merged; merge commit: `4fc96f717b291619f83d927b07da214f918a4387`. Merged staging Pages deployment completed successfully for that exact commit: `https://7de34dcd.mymoney-next-staging.pages.dev` (deployment `7de34dcd-e5b8-474e-819e-c7357c0923b9`). The pre-merge PR head `fda485ac330ddca4d22001ac0eb6eb2bd64ff715` passed GitHub Actions run `51761799284`. User acceptance covers the expandable Account Details component breakdown and date-specific reconciliation calculation breakdown.

This supersedes earlier entries in this document stating that PR #200 was open, awaiting user review/merge approval, or that device acceptance was pending. PR #200 is complete for its scoped UI/read-model parity slice; it does not close FM-01E. Broader differential legacy-oracle coverage, Data Health duplicate/reference/date/amount findings and safe correction navigation, cross-surface/device regression, and audit/export parity remain open. FM-01E remains In Progress; FM-01F is not authorised to start until the remaining FM-01E gates are closed or explicitly deferred/accepted.

The next recommended FM-01E work slice is a source-level audit and implementation plan for broader Data Health findings and safe correction navigation, preserving source records and avoiding silent repair. This is a scope direction only; no financial rule or data-correction behaviour is approved by this note. Production `main`, Worker, D1, OAuth, Drive, API and real financial data remain untouched.


## FM-01E-06 — Data Health review and correction navigation (PR in progress)

Scope: introduce a read-only analyzer for malformed transaction amounts/dates, unavailable transaction/transfer account references, malformed Lending principal/date/due-date and repayment values/dates/IDs, repayments predating the loan, principal over-repayment, unavailable Lending account references, and inconsistent linked interest-income entries. Add legacy-threshold candidate matching for possible duplicate ordinary transactions; exclude Lending-linked interest transactions from ordinary duplicate matching. Review decisions (expected/dismissed findings and intentional duplicate pairs) are persisted in the staging workspace with backward-compatible defaults for older envelopes.

User-facing workflow: findings identify the source record and provide direct navigation into Activity transaction editing or the exact Personal Lending loan/repayment editor. Users may mark a finding expected, dismiss it, restore it to active checks, or mark a duplicate pair “Keep both”. Those review actions do not alter the underlying transaction, loan or repayment. No automatic repair, merge, deletion, posting, balance recalculation or financial-rule change is introduced. The screen explicitly identifies checks that remain deferred because canonical payment-commitment/recurring collections are not yet available in this modernisation slice.

Implementation is on `feat/fm01e-06-data-health-parity`, targeting `staging-next`; this is not merged and has not yet passed CI or user staging acceptance. Automated analyzer, persistence, and UI tests have been added, but their results must be verified in CI before the slice can be called complete. Required follow-up before merge: validate TypeScript/ESLint/unit/build, reconcile any type or runtime issues, compare duplicate scoring and all finding predicates against the legacy oracle, test record navigation and persistence on desktop/iPhone, and verify the exact merged staging deployment. Do not advance to FM-01F while FM-01E gates remain open.

This is a partial Data Health slice, not a claim of complete Data Health parity. In particular, safe correction UX still requires review of every legacy finding class, cross-surface/device regression, and audit/export parity. No source record is silently corrected. Production `main`, Worker, D1, OAuth, Drive, API and real financial data remain untouched.


## FM-01E-06 verification checkpoint — 25 December 2026

Latest implementation commit before this documentation-only reconciliation: `7674dcef5353c6afe2bf0419b78580d9d98d3261`. GitHub Actions run `51763370724` completed successfully: TypeScript typecheck, ESLint, unit tests and production build all passed. The earlier run `51763174780` exposed one ESLint unused-parameter error; it was corrected before the successful run. Cloudflare Pages deployment for the exact implementation commit completed successfully in the isolated `mymoney-next-staging` project: `https://83d186a3.mymoney-next-staging.pages.dev`, deployment ID `83d186a3-1190-4879-9b22-f29625bdce41`. A read-only rendered-page smoke check returned the My Money Next application and synthetic staging dashboard. This does not replace user interaction testing of Data Health, Activity/Lending record navigation, review persistence or mobile layout.

PR #201 remains open as a draft and is not merged. The user must review the exact preview on desktop/iPhone and report acceptance before merge is requested. The successful CI and preview correspond to implementation commit `7674dcef5353c6afe2bf0419b78580d9d98d3261`; this commit appends only this documentation checkpoint, so rerun CI and confirm a fresh preview for the final docs-updated head before asking for acceptance. Production remains untouched. FM-01E remains In Progress.


## PR #201 verification checkpoint — 25 December 2026

Latest implementation commit at this checkpoint: `8cd9a1d420a43c6d37dd0da1213e92333b9fce2e`. The isolated Cloudflare Pages preview for that exact commit deployed successfully at `https://53cbc7ae.mymoney-next-staging.pages.dev` (deployment `53cbc7ae-1254-4923-9263-e3cdfa55ec08`). A prior code checkpoint `7674dcef5353c6afe2bf0419b78580d9d98d3261` passed TypeScript, ESLint, unit tests and production build; subsequent changes add missing-account correction safeguards, direct nested-repayment navigation tests, and avoid account preselection for broken Lending references, so that earlier CI pass is not treated as verification of the latest head. The latest GitHub Actions run remains pending behind an older run that has stayed in progress without publishing job steps/logs. Cloudflare's successful Pages deployment confirms the build/deploy path only; latest-head lint and unit-test status remain unverified.

Static text smoke inspection of the Data Health route succeeded on the earlier `7674dcef` preview, but it is not visual or interactive QA. The installed TinyFish website-qa instructions require a `website-qa` skill argument, while the available automation tool schema rejects that value; interactive browser QA is therefore blocked by the connector contract, not claimed as passed. No user desktop/iPhone acceptance has been received. PR #201 remains a draft, open and unmerged; do not request acceptance or merge until latest-head CI is complete and a valid interactive QA path or user review covers the actual preview. Production remains untouched. FM-01E remains In Progress.


## PR #201 final pre-merge verification — 25 December 2026

This checkpoint supersedes the earlier pending-verification and pending-user-acceptance notes above. PR #201 head `80ec624987a59e65c52b2adc82030244c4abaf6f` passed GitHub Actions run `51764281870`: TypeScript typecheck, ESLint, unit tests and production build all completed successfully. The Cloudflare Pages PR preview for the same head deployed successfully at `https://054c8312.mymoney-staging.pages.dev` (deployment `054c8312-a36a-497e-a0a4-41a1a7b8afde`). The user has now confirmed the staging review passed. Browser automation was unavailable because the TinyFish wallet was below zero; this limitation is not represented as a passed automated browser test. User staging acceptance is recorded separately from that unavailable automation.

PR #201 is ready for its approved merge into `staging-next` only. No production `main`, Worker, D1, OAuth, Drive, API, Cloudflare production configuration or real financial data is changed. FM-01E remains In Progress: this PR closes only its scoped Data Health slice. Remaining full legacy differential coverage, cross-surface/device regression, audit/export parity and other explicitly deferred items remain tracked; FM-01F is not authorised by this merge.


## PR #201 merge and FM-01E remaining-parity audit — 25 December 2026

PR #201 (FM-01E-06 broader Data Health review and correction navigation) was merged into `staging-next` as `b9c11f14bf22da518d20723abca713686609dfeb`. Final PR head: `53f706130b1c4b39203e2223abda2bdcdf778bb3`. GitHub confirms closed/merged. The final docs-updated head deployed successfully to isolated Pages preview `https://9f159fa9.mymoney-staging.pages.dev` (deployment `9f159fa9-69ea-4a51-b1f0-c1cd31f29f23`). The user confirmed staging acceptance. The code head `80ec624987a59e65c52b2adc82030244c4abaf6f` passed Actions run `51764281870`: TypeScript, ESLint, unit tests and production build. Browser automation remained unavailable due to the TinyFish wallet balance; it is not claimed as passed. This supersedes all earlier PR #201 draft/open/pending-acceptance statements. Production `main`, Worker, D1, OAuth, Drive, API, production Cloudflare configuration and real financial data remain untouched.

### Remaining FM-01E parity gates confirmed by source audit
- **Data Health payment/recurring findings:** Legacy `index.html` has one-time payment checks (amount, due date, account, paid transaction linkage/mismatch, overdue reminder) and recurring checks (amount, next due, frequency, account, paused and past-due reminders). Next Data Health currently covers Transactions and Personal Lending only. These findings/navigation are explicitly deferred until canonical Next payment-commitment and recurring collections/modules exist; do not invent substitute records or silently mark this complete.
- **Duplicate review controls:** Legacy offers direct Edit A/B, Delete A/B and Keep both. Next offers Open A/B and Keep both; record editing/deletion remains available through Activity. Track direct delete affordance as a UX parity decision, preserving confirmation and no automatic deletion.
- **Account deletion integration tests:** The pure reference registry covers transactions, both transfer legs, Cash adjustments, reconciliation snapshots, Lending loan and nested repayment references, Account-funded Pool funds, and historical Cash review wallet references. Workspace deletion integration tests currently explicitly cover transaction and historical Cash-review references; add end-to-end guard tests for the other live reference families before closing the safety gate.
- **Legacy-oracle coverage:** Current account-balance tests cover mixed transactions, Lending/Pool movements, future-dated exclusions, undated records and Cash opening dates, but the full legacy behaviour matrix is not yet exhaustively differential-tested. Expand fixtures for edge cases and cross-surface rendering; do not treat a handful of oracle fixtures as full parity proof.
- **Activity/account history:** canonical Lending principal events are integrated into Activity and tested for Account/Cash-only movements, historical non-balance-affecting flags and as-of dates. Continue cross-surface regression for search, filters, period selection, account details and no double-counting of linked interest.
- **Audit export:** Next Audit History already provides summary and detailed CSV exports with tests, readable before/after history and a 250-event retention cap. This is not equivalent to full Reports PDF/CSV parity (FM-01I) or complete legacy JSON backup/import (FM-01J).
- **Device regression:** user acceptance is recorded for individual PR slices, but complete cross-surface/device regression remains a closeout gate.

FM-01E remains **In Progress**. Do not start FM-01F until the remaining FM-01E gates are closed or explicitly deferred/accepted. Preserve all existing financial rules and the staging-only boundary.


## PR #202 — FM-01E-07 checkpoint (2026-12-25)

- PR: https://github.com/Ajay78/mymoney-app/pull/202
- Scope remains test-only: workspace-level account deletion guard coverage now includes Lending loan funding, nested repayment destination, Account-funded Lending Pool, physical Cash adjustment, and reconciliation snapshot references. Data Health regression tests cover legacy duplicate amount/date boundaries, normalized title/token/category scoring, transfer destination matching, and the 100-candidate cap.
- Corrected a test expectation to reflect the legacy score cap of 100; no application implementation or financial rule was changed.
- Exact head `8bd93069b8ce0b26f04ee629be19f68509218e7f`: TypeScript typecheck, ESLint, unit tests, and production build all passed (Actions run 51765441790). Exact-head Cloudflare Pages preview deployed successfully: https://3e745886.mymoney-staging.pages.dev.
- Staging preview is awaiting the user's iPhone/device acceptance. PR remains draft/open and unmerged.
- Cloudflare Worker build notifications for unrelated Worker services were failures and are not frontend CI evidence; no Worker deployment was part of this test-only change.
- Remaining FM-01E gates are unchanged: broader legacy-oracle and cross-surface/device regression; payment commitment and recurring Data Health checks await canonical Next modules; Reports PDF/CSV remains FM-01I; legacy JSON backup/import remains FM-01J.
- FM-01E remains **In Progress**. FM-01F is not authorized by this checkpoint. Production `main`, production Worker/D1/OAuth/Drive/API, production configuration, and real financial data remain untouched.


## FM-01E-08 — broader legacy account-balance oracle matrix (25 December 2026)

Draft PR #203: https://github.com/Ajay78/mymoney-app/pull/203. This test-only slice compares the workspace account-balance read model against the D1 legacy `accountBalanceBreakdown` oracle across mixed Income/Expense/Investment/unknown-kind activity, ordinary-account transfer legs, Lending principal/repayments, non-balance-affecting records, Account-funded Pool contributions, Cash opening dates, historical include/exclude, Cash adjustments, future activity and undated references. The test oracle now counts linked invalid-date transaction references before applying valid-date Cash exclusion, matching the exact legacy breakdown order.

**Approved exceptions are not mislabelled as parity:** DEC-054 explicitly requires atomic historical Cash-opening transfer treatment, which differs from the legacy breakdown's per-account treatment when one endpoint is a not-yet-open Cash Wallet. PR #198 also approved explicit Cash Wallet-funded Pool contributions as a two-sided Cash Wallet/Pool movement, while legacy account breakdown only counted Account-source Pool funds. Preserve both documented contracts; do not silently change financial behaviour.

PR #203 changes tests only; no application source, financial formula, source record, UI, schema, Worker, D1, OAuth, Drive, production configuration or production `main` is changed. Exact-head CI, Pages deployment and device acceptance are pending. FM-01E remains **In Progress**; FM-01F remains blocked pending remaining FM-01E gates or explicit deferral/acceptance.


## PR #203 exact-head verification checkpoint — 25 December 2026

The final PR head `08b10fcefff2eb8f86c5a4289a96af2edd33bad4` passed GitHub Actions run `51767907587`: TypeScript typecheck, ESLint, full unit tests and production build all succeeded. The exact same commit deployed successfully to the isolated `mymoney-staging` Pages project at https://13756230.mymoney-staging.pages.dev (deployment `13756230-7723-4375-bca6-7535422e45aa`). The earlier failed run exposed incorrect test expectations/fixture setup; these were corrected in the final head. No application source or financial behaviour changed. User iPhone/device review remains pending; PR #203 remains draft/open/unmerged. Browser automation has not been claimed as passed. Production `main`, Worker, D1, OAuth, Drive, API, production configuration and real financial data remain untouched.


## PR #203 merge reconciliation — 25 December 2026

This checkpoint supersedes earlier PR #203 draft/open/unmerged and pending-user-acceptance statements in this document. The user explicitly accepted the exact final docs-updated preview and then authorized merge. PR #203 is no longer draft: it was merged into `staging-next` only. Merge commit: `d8c8e4229f7b2a277e0edb9b36c81f287f104579`; final PR head: `608eb92766bc4b0c14f7bc53ce1db9d116bdecdb`. GitHub confirms the `staging-next` branch now points to the merge commit. Final exact-head CI (TypeScript, ESLint, unit tests, production build) passed, and the same final docs-updated head deployed successfully to isolated Pages preview `https://50e13ce8.mymoney-staging.pages.dev`; user staging acceptance: Passed. The PR changes tests only; no application behaviour or financial rules changed. The unrelated Cloudflare Worker build notification failures are not frontend CI failures and no Worker deployment was part of this PR. No production `main`, production Worker/D1/OAuth/Drive/API, production configuration, or real financial data was changed.

FM-01E remains **In Progress**. PR #203 closes only its broader legacy account-balance oracle test slice; it does not close complete cross-surface/device regression, remaining Data Health parity decisions, or full audit/export parity. Payment-commitment and recurring Data Health checks remain deferred until their canonical Next modules/collections exist. FM-01F remains blocked until all remaining FM-01E gates are closed or explicitly deferred/accepted. Preserve DEC-054 atomic historical Cash-opening transfer treatment and PR #198 explicit Cash Wallet-funded Pool movement as approved contracts/extensions, not strict legacy-oracle mismatches.

## FM-01E-09 — account deletion reference-safety regression — 25 December 2026

Workspace-level deletion tests now exercise every currently live Next reference family supplied to `removeAccount`: ordinary transaction source and transfer destination (existing coverage plus the new destination case), Cash adjustments, reconciliation snapshots, Lending loan funding, nested Lending repayment destination, Account-funded Pool funding and retained historical Cash review wallet references. A negative test protects the existing conditional rule that Cash-sourced Pool funding is not a bank/Cash Wallet account reference. Blocked deletion must not invoke confirmation or remove the referenced account; an unused account still requires confirmation.

The recurring-template and payment-commitment reference adapters are present in the pure registry but their collections are not part of the current Next workspace snapshot. The legacy deletion guard also does not check those two legacy collections. They remain explicit gaps for future canonical module integration, not covered or accepted by this test-only slice. No runtime financial or data behaviour is changed. FM-01E remains In Progress.

## PR #205 exact-head verification — 25 December 2026

PR #205 is open as a draft against `staging-next`; no merge or production release is implied. Final head: `3ce241c30a4ca5aac50a00233e44b0294827da22`. GitHub Actions run #560 (ID `51771072665`) passed TypeScript typecheck, ESLint, all unit tests and production build. The exact same head deployed successfully to isolated Pages previews: `https://b901a8db.mymoney-staging.pages.dev` (deployment `b901a8db-d594-4cf7-a4b1-a79619df7062`) and `https://8e5700e5.mymoney-next-staging.pages.dev` (deployment `8e5700e5-5c3b-4e89-ae2b-1cd951d5c877`). The initial test attempts exposed test-selector ambiguity only; selectors were corrected and the final exact-head run is green. Two automatic Cloudflare Workers Builds checks for unrelated Worker services failed; they are separate from the frontend Actions workflow and Pages deployments. PR #205 changes only tests and documentation; no Worker source/configuration, D1, OAuth, Drive, production service, real data, app runtime or financial rule is changed. User staging acceptance and explicit merge approval remain pending.

## PR #205 staging acceptance — 25 December 2026

The user reviewed the exact-head isolated staging previews `https://3f1f73aa.mymoney-staging.pages.dev` and `https://a06dc675.mymoney-next-staging.pages.dev` and explicitly confirmed **Passed**. This closes the user staging/device acceptance gate for PR #205 head `718e1c64980fa06b0be2a21856faa514ff463089`. GitHub Actions run #564 passed typecheck, lint, unit tests and build; both Pages previews succeeded. The two unrelated Cloudflare Workers Builds checks failed and are not frontend or Pages failures. PR #205 remains open and unmerged; explicit merge authorization is still required. Production remains untouched. FM-01E remains In Progress; recurring-template and payment-commitment deletion-reference gaps remain open, and FM-01F remains blocked.


## PR #205 merge reconciliation — 25 December 2026

This entry supersedes the earlier PR #205 checkpoints above that describe the PR as draft/open/unmerged, staging acceptance pending, or explicit merge approval pending. The user reviewed the isolated staging previews and explicitly accepted them (**Passed**), then authorized merge. PR #205 was successfully merged into `staging-next` only. Final PR head: `08e76e3206fcf4ac01814fc30b5a1c51df860303`; merge commit: `2c88af501c81743c2b9efdaf1e48de5505cda1af`. GitHub confirms `staging-next` points to that merge commit. The PR adds workspace-level regression coverage for live account-deletion reference families and is test-only; it changes no runtime behaviour, financial rule, schema, persisted data, Worker, D1, OAuth, Drive, production service, or production `main`. The four GitHub Actions checks (TypeScript typecheck, ESLint, unit tests, production build) passed on the exact PR head. The two automatic Cloudflare Workers Builds failures were for separate Worker services and are not frontend Actions or Pages test failures. The accepted previews were `https://3f1f73aa.mymoney-staging.pages.dev` and `https://a06dc675.mymoney-next-staging.pages.dev`. The final documentation-updated head was separately deployed to the two Pages projects; its deployment state is tracked in the PR conversation and must not be conflated with the earlier accepted code preview.

Recurring-template and payment-commitment references remain unresolved until their canonical Next collections and linked workflows are integrated. FM-01E remains **In Progress**; FM-01F remains blocked. No production release is implied.


## PR #208 / #209 merge checkpoint — 25 December 2026

- PR #208 documentation reconciliation merged to `staging-next`: head `ad7b3c5efaff89fd5f21be4748f3bcf98c2e5e01`, merge commit `aab3963687bc313be5d7848f03acc7818bbb1839`.
- PR #209 FM-01E-10 merged to `staging-next`: head `db34c998bf3e69cbc5f6fc5be22d0d432a9dc7a6`, merge commit `50ab6c27f2ddfb8720b281d83443c74a9e3dc448`.
- PR #209 adds a synthetic rendered-workspace regression for Lending principal in Activity, linked interest shown once as ordinary Income, source details, and Lending type/account/minimum-amount filters. Test-only; no runtime or financial behaviour changed.
- Exact-head frontend CI passed TypeScript, ESLint, unit tests and production build. Exact-head Pages previews succeeded: `https://1441dfe5.mymoney-next-staging.pages.dev` and `https://4588da29.mymoney-staging.pages.dev`.
- Separate Worker build failures are not frontend CI/Pages failures; no Worker code was changed.
- The user explicitly instructed both PRs to merge. Do not record a separate PR #209 “Passed” acceptance that was not stated.
- FM-01E remains **In Progress**. Continue full cross-surface/device regression; FM-01F remains gated. Production remains untouched.

## PR #210–#211 merge reconciliation — 25 December 2026

- PR #210 (`docs: reconcile PR #208 and #209 merge status`) merged into `staging-next`; merge commit `197be075924e3ebf49c968b3064c50999054f41b`.
- PR #211 (`test: cover Lending account detail integration`) merged into `staging-next`; final test head `1a3bb18cb6f7a23e5a40d22acddcd6f75d7f1511`; merge commit `fe92180d20f65f285d99e28402fb12cda5f09a88`.
- PR #211 adds test-only Account Details coverage: linked interest remains in ordinary linked transactions exactly once; Lending principal lent/repaid appears in the separate principal history. No runtime code, financial calculations/rules, schema, persisted data, Worker, D1, OAuth, Drive, production config or production `main` changes.
- The initial test failed because the matcher did not account for the date/type text in the same rendered span. The assertion was corrected to identify the span containing the linked-interest description and assert exactly one match. Exact final-head GitHub Actions run `51780914039` passed TypeScript, ESLint, unit tests and production build.
- Exact final PR-head Pages previews deployed successfully: Next `https://30f9f78f.mymoney-next-staging.pages.dev`; legacy `https://414fad2a.mymoney-staging.pages.dev`. The merge-commit Pages deployments are separately running; do not report them complete until verified.
- PR #210 and #211 target `staging-next` only. Production remains untouched. FM-01E remains In Progress; full cross-surface/device regression and other previously tracked closeout gates remain open; FM-01F remains gated.


## PR #212 merge and post-merge staging reconciliation — 25 December 2026

PR #212 (documentation reconciliation for PRs #210 and #211) was merged into `staging-next` at merge commit `6af80c7458622bac478ce30d44e20a457a2ed56d`; its final PR head was `61e2feef3cd2c38ea561065b60a183165ca67fff`. GitHub confirms that `staging-next` points to the merge commit.

Both post-merge Pages deployments for the exact merge commit completed successfully: Next staging `https://b790aae0.mymoney-next-staging.pages.dev` (deployment `b790aae0-f24e-4fca-b810-ace41e2bef9f`) and legacy staging `https://0af9596d.mymoney-staging.pages.dev` (deployment `0af9596d-099f-45b9-a0e4-24fa86556f60`). Cloudflare reports successful queued, initialize, clone, build and deploy stages for both projects. These are isolated staging deployments, not production releases. No GitHub Actions run was associated with the merge commit; do not describe an Actions run as passed for this docs-only merge.

PR #212 changed documentation only (seven files); no runtime implementation, financial rule, schema, persisted data, Worker, D1, OAuth, Drive, production configuration or production `main` changed. This reconciliation supersedes any earlier note that the merge-commit Pages deployments were still running. FM-01E remains **In Progress**; remaining cross-surface/device regression and accepted/deferred closeout gates remain to be addressed. FM-01F remains gated. Production remains untouched.


## PR #211 post-merge deployment reconciliation — 25 December 2026

The earlier PR #210–#211 checkpoint said the PR #211 merge-commit Pages deployments were still running. That status is superseded: the exact PR #211 merge commit `fe92180d20f65f285d99e28402fb12cda5f09a88` completed successful isolated Pages deployments to Next staging `https://df74b0c2.mymoney-next-staging.pages.dev` (deployment `df74b0c2-4cc2-4b73-be56-6b825a92deb9`) and legacy staging `https://57be7e42.mymoney-staging.pages.dev` (deployment `57be7e42-b943-42a2-aa31-ad185097919a`). No production deployment occurred.

## PR #213 merge reconciliation — 25 December 2026

PR #213 (`docs: reconcile PR #212 merge and staging deployments`) was merged into `staging-next` at `76a60357bf5c192b639f22982062e81835665b65`; its final PR head was `7b86ea616c806f74f9c9619d7d5f76f9c5de7a72`. It reconciled seven documents to record PR #212's merge and exact merge-commit staging deployment results. PR #213 was documentation-only. Its exact-head previews succeeded at Next `https://cc0a0ba6.mymoney-next-staging.pages.dev` and legacy `https://759c25d1.mymoney-staging.pages.dev`; the exact merge commit then deployed successfully to Next `https://f23ab291.mymoney-next-staging.pages.dev` (deployment `f23ab291-502b-4a9e-9639-f2c0b9e9c9ed`) and legacy `https://6aed4070.mymoney-staging.pages.dev` (deployment `6aed4070-55ee-4669-9a8d-3729876d56dc`). Production remains untouched.

## PR #214 — FM-01E-12 Lending Activity filter regression — 25 December 2026

PR #214 was merged into `staging-next` at merge commit `7f6debe6a495177b2ad26376997f37c67cf60c07`; its final PR head was `b997f205f022dabdeb4e75c4f34d6d543cca7cfc`. The synthetic rendered-workspace test covers Lending principal Activity search, Lending category filtering, inclusive custom date-range filtering and maximum-amount filtering. The user reviewed the exact-head Next staging preview and explicitly accepted it before merge. The earlier initial-head CI/Pages evidence is historical; the final-head verification and acceptance were completed before merge. This test-only slice made no runtime or financial-rule changes. Production remains untouched; FM-01E remains **In Progress** and FM-01F remains gated.

## PR #215 — Activity timeline date grouping — 25 December 2026

PR #215 was merged into `staging-next` at `09dac0741ee307e82d20ee98c42165e81c0f1f53` after explicit user staging acceptance. Activity transactions and Lending events are grouped by date in newest-first order, with per-day entry counts. The unified event stream, filters, summaries and financial calculations are unchanged. The exact merge-commit Next Pages deployment succeeded at `https://f922697c.mymoney-next-staging.pages.dev`; the legacy comparison Pages deployment was still active at last check. Production remains untouched.

## Transaction entry UX improvement — current PR

The current feature branch `feat/transaction-form-hierarchy` reorganises Add/Edit Transaction into a clear essentials section (type, amount, description, date), a category/account section (conditional payment mode, category and source/destination account fields), and optional notes. All existing inputs, account/Cash distinctions, transfer conditions, validation, balance assessment/confirmation, and save/cancel behaviour are retained. A rendered-workspace regression test verifies the field groups and conditional Transfer fields. Exact-head CI and staging previews are pending; this PR is not yet accepted or merged.


## Activity filter visibility improvement — 25 December 2026

The Activity filter toolbar now keeps the active-filter count visible while its filter panel is collapsed and offers a compact Clear action without requiring the panel to be reopened. This is a presentation and usability improvement only: existing search, period, type, account, category and amount filter predicates, Activity summaries, event ordering and financial calculations remain unchanged. Rendered-workspace coverage verifies the active count and reset behaviour.


## PR #216 and #218 merge reconciliation — 25 December 2026

PR #216's Add/Edit Transaction hierarchy improvement was accepted on staging and merged into `staging-next`; the earlier note above describing it as pending is superseded. Its Essentials, Category & account details, and Optional notes sections retain the existing fields, Cash/account distinctions, validation, balance confirmation and save behaviour.

PR #218 was accepted on staging and merged into `staging-next` at `8a584ae6b1471c0858d0b03fc7e014d78d2263c0`. The collapsed Activity toolbar retains the active-filter count and offers a quick Clear action. Search/filter predicates and financial calculations are unchanged. Production remains untouched.

## Accounts list search and sorting — current PR

The current feature branch `feat/accounts-search-and-sort` adds account search across account name, institution, type and purpose, plus sorting by current balance (highest/lowest) or account name. It includes a visible result count and a clear-search empty state. Sorting is derived from the existing date-effective account balance projection and refreshes when shared workspace records change. No account records, balances, financial rules or persistence contracts are modified. Exact-head automated checks and staging acceptance are pending.


## PR #219 merge reconciliation — 25 December 2026

PR #219 was accepted on staging and merged into `staging-next` at `e9332a7c4413cf5d023ac414d9f21b0991b6c635`. Accounts now supports search by name, institution, type and purpose, and sorting by current projected balance or name. Filter count and empty-state recovery are included. This is a view-only improvement: account records, balance calculations, financial rules and persistence are unchanged. Production remains untouched.

## Account creation form hierarchy — current PR

The current branch `feat/account-form-hierarchy` groups new-account entry into Account essentials, Opening balance, and Purpose & notes. Bank/custom-bank selection and logo preview remain conditional; Cash Wallet still has its own opening-balance date and remains a separate payment wallet. Existing validation, save behaviour and data fields are preserved. Automated checks and staging acceptance are pending.


## Account purpose dropdown — 25 December 2026

The Purpose field is a controlled dropdown using the existing standard purpose choices plus `Other`; optional Notes remain free text. The stored purpose remains a string, so this is a form-level usability change and does not alter the account data contract.


## Purpose dropdown with custom option — 25 December 2026

The New Account form uses a standard Purpose dropdown, including General and an Other option. Selecting Other reveals a required Custom purpose field, preserving support for user-defined purpose text; the stored account purpose remains a string. Existing account editing remains free text for compatibility. No financial calculations or account data contracts changed.


## Unified account activity — current PR

Account Details now presents ordinary transactions and Lending principal movements in one newest-first Recent account activity list, showing the latest five and a combined movement count. Incoming/outgoing direction is visible, and linked interest remains represented only by its existing transaction record; Lending principal events remain distinct. This consolidates the detail view without changing balance calculations, source records, or financial rules.


## PR #221 merge reconciliation — 25 December 2026

PR #221 (Unified Recent Account Activity) was accepted on staging and merged into `staging-next` at `15a37678ef3eb9d8086c0a4c481d255f3eb01362`. Account Details now combines ordinary transaction records and Lending principal movements in one newest-first Recent account activity list, with incoming/outgoing direction and linked interest represented only by its existing transaction record. The exact merge-commit Next Pages deployment succeeded at `https://0c4773f5.mymoney-next-staging.pages.dev`. No financial calculations, source records or financial rules changed. Production remains untouched.

## Account activity history expansion — current PR

The current feature branch `feat/account-activity-show-all` keeps the Account Details activity panel compact by default (latest five movements) and provides a Show all activity / Show latest 5 toggle when more than five movements exist. The full list retains the same newest-first ordering, incoming/outgoing direction and one-time linked-interest representation. This is a presentation-only improvement; balances and financial rules are unchanged. Exact-head automated checks and staging acceptance are pending. FM-01E remains **In Progress**; FM-01F remains gated. Production remains untouched.


## PR #222 merge reconciliation — 25 December 2026

PR #222 (Account activity history expansion) was accepted on staging and merged into `staging-next` at `b22745bb0220e532e5451a26509fcff34706db0d`. Account Details keeps the latest five combined transaction and Lending principal movements visible by default, with Show all activity / Show latest 5 controls for longer histories. The exact merge-commit Next Pages deployment is being verified. No financial calculations, source records or financial rules changed. Production remains untouched.

## Account activity search — current PR

Account Details adds a compact search field when an account has more than five combined transaction and Lending principal movements. Search matches description, date and movement type, shows the matching count, and supports clearing the query. The existing latest-five / Show all behaviour applies to the matching results. This is presentation-only; event data, ordering, linked-interest de-duplication, balances and financial rules are unchanged. Exact-head CI and staging acceptance are pending. FM-01E remains **In Progress**; FM-01F remains gated. Production remains untouched.


## Account movement details — current PR

Account Details now allows an individual transaction or Lending principal movement to expand inline and inspect its supporting context. Ordinary transactions show category, payment mode and available notes; Lending movements identify the principal event and source record type. Details remain in the account history and do not create duplicate events or alter balances, ordering, source records or financial rules. Exact-head CI and staging acceptance are pending. FM-01E remains **In Progress**; FM-01F remains gated. Production remains untouched.


## Account activity date grouping — 25 December 2026

Account Details groups the currently displayed matching movements into newest-first date sections, with a per-day movement count. The grouping is applied after the existing search and latest-five / Show-all selection, so search, expansion, ordering, linked-interest de-duplication and history limits remain intact. This is a presentation-only change; no balances, financial calculations, source records or financial rules change.


## Account activity direction filter — 25 December 2026

Account Details includes an All movements / Money in / Money out filter alongside the existing activity search. Search and direction filtering compose before the latest-five / Show-all limit and date grouping. The selection resets when switching accounts. This is a presentation-only filter over existing movement direction; it does not alter balances, source records, or financial rules.


## Optional split expense allocation — PR #232 delivery — 26 December 2026

PR #232 is merged to `staging-next` as `14992d67c3fa1b55e24417e33e3bce87645a6076`. It adds optional receipt-oriented allocations to a single Expense transaction, with exact paise-level total validation and one parent balance posting. Edit/duplicate, Activity details/search/category filtering, Account Details and selected CSV export preserve or expose the allocation breakdown. Ordinary expenses remain unchanged; budget/report aggregation remains deferred to FM-01F/FM-01I. Exact-head CI and staging passed, the user accepted the iPhone preview, and the exact merge commit Pages deployment succeeded.

PR #233 adds focused cross-surface regression for split expense edit/duplicate lifecycle, Activity and Account Details breakdowns, and parent-only balance posting. This is test-only unless a defect is discovered. FM-01E remains In Progress.

## FM-01E-14 — dated account-balance differential matrix

The synthetic D1 oracle regression now evaluates the complete account breakdown at 15 effective-date boundaries across Bank and Cash Wallet accounts. This supplements the existing mixed-event, Cash-opening, Lending repayment and undated-reference fixtures. It is test-only and does not change the canonical account balance selector, DEC-050, Cash treatment, Lending or Pool rules. PR #234 is pending exact-head CI, staging deployment and user acceptance.


**Approved exceptions retained:** this matrix compares the independent D1 oracle only for scenarios where exact legacy equality is the contract. The DEC-054 atomic treatment of pre-opening Cash transfers and PR #198 Cash Wallet-funded Lending Pool contribution debit/credit are intentionally covered by their dedicated tests and are not redefined by this matrix.


## PR #234 exact-head verification checkpoint — 26 December 2026

PR #234 head `90779493f45499c824fc865b8eddd496aeb66740` adds the synthetic 15-date × 2-account D1 legacy differential matrix. GitHub Actions run `51894324743` passed TypeScript typecheck, ESLint, all unit tests and production build. The exact-head isolated Next Pages preview deployed successfully at https://a76dd9e1.mymoney-next-staging.pages.dev (deployment `a76dd9e1-c9a3-466c-b490-43fdf1fb4ef6`). The test-only matrix deliberately leaves the separately approved DEC-054 atomic pre-opening transfer and PR #198 Cash Wallet-funded Pool exceptions to their dedicated tests; no financial rules or runtime code changed. User iPhone/staging acceptance remains pending. PR #234 remains open and unmerged; production remains untouched.

### FM-01E-15 — mixed-ledger cross-surface regression (26 December 2026)

A synthetic integration test now exercises one combined ledger scenario through Account Overview, Account Details, reconciliation preview/history and Activity. It covers an ordinary expense, Lending principal lent and repaid, linked interest Income, account-funded Lending Pool contribution, and a separate Cash Wallet adjustment. The expected bank and Cash balances are checked independently; linked interest must appear once, Lending principal and Pool funding remain read-only Activity events, and reconciliation must remain observational.

This is test coverage only. No financial rule, posting calculation, record contract, runtime UI, DEC-050/DEC-054 behaviour, or production resource is changed. FM-01E remains In Progress pending exact-head CI, staging deployment and user device acceptance, plus the other recorded parity gates. Full Data Health remains deferred until dependent modules are deployed; PR #235 is parked and excluded from this work.


## FM-01E status update — PR #236 and reconciliation snapshot integrity — 26 December 2026

PR #236 is merged to `staging-next` at `706141f4172475264412970a0dc420a35b9c99eb` after exact-head CI, isolated staging deployment and user iPhone acceptance. The mixed-ledger regression covers Account Overview, Account Details, dated reconciliation preview/history and Activity across ordinary transactions, Lending principal, linked interest, Lending Pool funding and a separate Cash Wallet adjustment. Exact merge-commit Next Pages deployment succeeded at `https://d4d6f1b0.mymoney-next-staging.pages.dev`.

The next test-only extension protects reconciliation snapshot immutability: after a reconciliation is saved, subsequent ledger activity may change the live balance but must not rewrite the saved actual balance, app balance or difference. Reconciliation remains observational and does not post money. No runtime or financial-rule change is included.

Status corrections: PR #197 historical Cash review was integrated through PR #198 and follow-on staging work; PR #234's dated differential matrix is merged; PR #235 was closed unmerged by agreement; PR #236 is merged. Full Data Health remains deliberately deferred. Recurring-linked lifecycle waits for FM-01F canonical records, allocation aggregation for FM-01F/FM-01I, reports for FM-01I, and full backup/import for FM-01J. FM-01E remains In Progress; FM-01F remains gated. Production remains untouched.
