# FM-01E — Transactions & Accounts

**Status:** First mock-only implementation slice in progress on `fm01e-transactions-accounts-2026-12-23`; full milestone acceptance is not yet met.  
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
- No persistence or localStorage/IndexedDB integration in the first mock-only milestone.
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

Implemented on the feature branch so far (not yet merged):
- Typed mock-only account and transaction models with derived account balances.
- Sample Bank and Cash Wallet accounts with separate balances.
- Account list, account creation, account details summary and opening-date handling.
- Transaction entry for Income, Expense, Investment and Transfer.
- Transfers validate distinct source/destination accounts and preserve combined account balances.
- Activity list with free-text search and transaction-kind filter.
- Transaction creation is available from Activity only; Accounts is limited to account management.
- Open account/transaction forms are dismissed when navigating between Accounts and Activity.
- The last opened More module remains available as a contextual tab while visiting Home, Activity or Accounts, and can be reopened without returning to the More hub.
- Unit tests for Cash separation, opening balance calculation, transfer invariants, invalid amounts, account creation, Activity filtering and account details.

Still deferred / not implemented in this slice:
- Edit/delete transactions and accounts, confirmation flows and system-linked record safeguards.
- Full activity filters (account, category, amount range, date/month), notes editing and detailed transaction view.
- Cash physical adjustments, historical unlinked Cash-entry review, reconciliation preview/history and historical as-of balance reports.
- Lending-linked activity and duplicate-effect protection; integration with lending is not present.
- Dashboard totals are still existing illustrative fixtures and are not yet derived from the new ledger.
- Payment-mode selector and legacy category catalogue parity.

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
