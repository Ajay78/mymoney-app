# FM-01E D1 — Legacy-to-domain source mapping

**Status:** Read-only discovery completed for the account, Cash Wallet, ordinary transaction, and balance-projection slice. No implementation is authorised by this document.  
**Date:** 24 December 2026  
**Integration baseline:** `staging-next` after PR #159 (DEC-049 / revised DEC-050)  
**Legacy reference:** `main`, source file `index.html` (read-only inspection)  
**Current Next reference:** `frontend-next/src/transactions/ledger.ts`, `store.ts`, and `TransactionsWorkspace.tsx`  
**Scope:** FM-01E D1 source mapping for Accounts & Transactions. This is not a complete mapping of every future module.

## 1. Outcome and boundaries

This discovery maps the legacy account-balance inputs and ordinary transaction save path to the current Next model and the approved FM-01E architecture.

- Canonical business records remain the only persisted source of truth (DEC-048).
- Internal domain money uses integer minor units with explicit adapters around existing rupee-number records (DEC-049); no stored data is converted by this discovery.
- Ordinary outgoing transactions use the date-effective warning-and-confirmation rule (revised DEC-050).
- Future-dated ordinary transactions remain valid when their date is valid; legacy ordinary transaction save does not impose a future-date cutoff.
- This is source-level evidence, not runtime parity certification.
- No application code, schema, data, deployment, production `main`, Worker, D1, OAuth, Drive backup or Cloudflare configuration was changed.

## 2. Legacy source map

| Concern | Legacy source location | Observed behaviour | Domain mapping requirement |
|---|---|---|---|
| Account balance breakdown | `index.html`, `accountBalanceBreakdown(a, asOfDate)`, lines 2482–2512 | Calculates opening, income, outflows, transfer legs, lending principal/repayments, pool funding, Cash adjustments and undated-record count through an as-of date. | One pure balance projection must reproduce each component and expose a traceable breakdown. |
| Account balance selector | `index.html`, `accountBalanceAsOf(a, asOfDate)`, line 2514 | Returns the calculated amount from the breakdown. | All consumers use the same as-of selector; no UI-specific arithmetic. |
| Lending Pool projection | `index.html`, `lendingPoolMovementBalanceAsOf` and `lendingPoolBalanceAsOf`, lines 2516 onward | Separately derives pool funds, pool-funded principal lent, pool repayments (principal + interest), adjustments and optional opening balance. | Separate Pool projection; do not fold Pool into a bank account or Cash Wallet. Full linked mapping remains a later cross-module gate. |
| Ordinary transaction save | `index.html`, `saveTransaction(e)`, lines 3038–3054 | Validates account/payment-mode compatibility, distinct transfer destination, positive finite amount and non-empty date. It does not reject a transaction merely because the account balance would become negative and does not impose a future-date cutoff. | Preserve other validations; add DEC-050 date-effective warning/confirmation. Do not impose an invented ordinary-transaction future-date ban. |
| Account creation | `index.html`, `saveAccount(e)`, line 3082 | Creates account with opening amount; Cash Wallet requires a valid opening date not in the future. | Preserve type-specific opening-date rules. Do not generalise Cash's restriction to ordinary transactions. |

Line numbers are anchors in the inspected `main/index.html` snapshot and may move in later commits. Re-run the source trace against the exact main commit before implementation.

## 3. Legacy balance calculation — complete observed component map

The legacy breakdown starts with an opening amount (for Cash, only when the as-of date has reached its valid opening date) and applies these signed effects:

| Component | Inclusion / sign | Key conditions |
|---|---|---|
| Opening balance | Positive | Cash opening balance is inactive before its valid opening date; non-Cash accounts use the opening amount without a separate opening date in this function. |
| Income | Positive | Transaction belongs to account, has valid date on/before as-of date, and is not excluded by historical Cash treatment. |
| Expense and Investment | Negative | Legacy groups every non-Income, non-Transfer ordinary transaction under outflows. Preserve the source classification separately even though both reduce cash. |
| Transfer out | Negative | Transfer source account matches. |
| Transfer in | Positive | Transfer destination account matches. |
| Lending principal lent | Negative | Loan is balance-affecting, not funded from Lending Pool, and account matches. |
| Principal repaid | Positive | Repayment is balance-affecting, not received into Lending Pool, account matches, and its Cash historical treatment is not excluded. |
| Lending Pool funding from account | Negative | Funding source mode is Account, funding is balance-affecting, account matches. |
| Cash adjustments | Signed | Increase adds; decrease subtracts. |
| Undated references | No amount inferred | Invalid/missing dates referencing the account increment an undated count for review; they are not silently assigned a date. |

The formula is:

`opening + income - outflows + transferIn - transferOut - lentPrincipal + repaidPrincipal - poolFunding + cashAdjustments`

### 3.1 Date and historical treatment

- The projection is as-of-date based: valid events after the requested date do not affect that date's balance.
- For Cash accounts with a valid opening date, ordinary transactions before opening are ignored unless `cashBalanceTreatment === 'include'`.
- Transactions explicitly marked `cashBalanceTreatment === 'exclude'` do not affect the balance.
- Lending repayments have their own historical treatment check; repayments before Cash opening may be included only when explicitly marked `include`.
- Invalid dates are surfaced in the undated count when the record references the account. No date is guessed.
- Historical link-only vs link-and-include semantics must remain explicit. Do not infer a historical flag from the date, amount or account.

### 3.2 Transfer invariant

A transfer is one canonical source record but yields two account effects: debit the source and credit the destination for the same amount and effective date. It is not income or expense. The projection must not count a transfer twice within either account, and combined account cash must remain unchanged.

## 4. Ordinary transaction save path and validation mapping

The legacy save handler performs these checks before mutation:

1. Resolve transaction kind and payment mode. Expense and Income may use Account or Cash; other kinds use Account.
2. Resolve source account, with a narrow compatibility exception for an explicitly preserved unlinked historical Cash entry.
3. Enforce Cash Wallet vs bank/other account compatibility.
4. For Transfer, require a destination and require it to differ from the source.
5. Require a finite amount greater than zero and a non-empty date.
6. For an existing recurring-linked transaction, retain its original kind/account/payment mode/destination and prevent the edit from exceeding the scheduled occurrence amount.
7. Save canonical transaction and synchronise the linked recurring occurrence; on persistence failure, restore prior records.

No general balance sufficiency test or future-date rejection appears in this legacy ordinary save handler. Revised DEC-050 adds a confirmation gate without changing the underlying transaction validity rules.

### 4.1 DEC-050 balance check interpretation

For an outgoing ordinary transaction (Expense, Investment contribution, or Transfer), calculate the source account balance immediately before applying that transaction on its effective date. If the resulting source balance would be negative, present available amount, transaction amount and resulting amount, then require explicit confirmation.

The projection must account for all already-recorded valid events effective on or before the transaction date, including future-dated income and outflows when evaluating a future transaction. When editing, exclude the old version of the edited transaction before evaluating the candidate. For transfers, evaluate source and destination legs together and preserve equal-and-opposite effects.

The confirmation path is an exception to the balance warning, not a bypass for invalid amount/date/account, same-account transfer, recurring overpayment, or Lending Pool domain protections. Historical corrections remain recordable with explicit warning and confirmation.

## 5. Current Next mapping and parity gaps

| Capability | Current Next source | Current state | Required FM-01E treatment |
|---|---|---|---|
| Account record | `ledger.ts` Account | Holds type, opening balance/date, purpose and notes; lacks several legacy institution/account identity details. | Preserve/extend through explicit field mapping; do not drop legacy optional fields. |
| Transaction record | `ledger.ts` Transaction | Income, Expense, Investment, Transfer; one source account and optional destination; basic title/category/date/payment mode. | Map all legacy fields, IDs and linked-record metadata, including historical Cash flags and system-managed ownership. |
| Basic balance | `accountBalance` | Opening balance plus basic transactions after opening date; no as-of argument in public selector; no Cash adjustment, lending or Pool effects. | Replace with shared deterministic date-effective projection; maintain breakdown. |
| Date validation | `createTransaction` | Hard-coded cutoff at 2026-12-23; rejects future dates. | Remove this fixed cutoff in the approved ordinary transaction path; validate real calendar dates and preserve other date rules. |
| Insufficient balance | `createTransaction` | Throws on outgoing transaction when balance is insufficient. | Replace rejection with DEC-050 warning/confirmation flow using candidate date-effective balance. |
| Opening date | `createTransaction` | Rejects source/destination transaction before account opening date. | Reconcile with legacy Cash historical include/exclude behaviour before deciding whether this guard is valid for every account type. Do not silently discard explicit historical treatment. |
| Cash adjustments | `store.ts`, `TransactionsWorkspace.tsx` | Separate adjustment records added to displayed balance in UI helper. | Move into shared domain projection; retain dated direction, amount, reason, history and audit. |
| Persistence | `store.ts` | Version-1 synthetic-only browser-local envelope for accounts, transactions, cash adjustments, reconciliations and audit. | Keep synthetic isolation; no real-data migration. Preserve unknown fields/records through any later reviewed schema evolution. |
| Account deletion | `TransactionsWorkspace.tsx` | Blocks only linked transaction references. | Expand to every dependent record family before parity acceptance, including Cash adjustments, reconciliation and later Lending/Pool/Recurring links. |

The current Next workspace's date filter for the Activity custom range also disallows future dates. That is a browsing/filter choice, not evidence that future-dated ordinary transactions are invalid. The transaction form's hard-coded date cutoff is the actual save-path parity issue.

## 6. Proposed source-record-to-projection mapping

This is a domain mapping proposal, not a new persisted ledger schema.

| Canonical source record | Projection effects | Required provenance |
|---|---|---|
| Account | Opening position from opening date | Account ID, opening date, opening amount, account type |
| Ordinary Income | +amount to source/receiving account | Transaction ID, date, kind, account, payment mode |
| Ordinary Expense | −amount to paying account | Transaction ID, date, kind, account, payment mode |
| Investment contribution | −amount to paying account | Transaction ID, date, kind, account |
| Transfer | −amount source; +amount destination | One transaction ID, two deterministic posting legs |
| Cash adjustment | Signed Cash Wallet effect | Adjustment ID, date, direction, amount, reason |
| Lending loan | −principal from account/Cash, or −principal from Pool according to funding mode | Loan ID, date, payment mode, account/pool source, balanceAffecting |
| Lending repayment | +principal to actual receipt destination; Pool receipt uses Pool projection | Loan ID + repayment ID, date, payment mode, destination, historical flags |
| Lending Pool funding | −amount from source account when source mode is Account; +amount to Pool | Funding ID, date, source mode, source account, balanceAffecting |
| Lending Pool adjustment | Signed Pool effect | Adjustment ID, date, direction, amount |
| Reconciliation | No posting; comparison snapshot only | Reconciliation ID, account, statement date, observed amount |

Interest income must be traced against the linked repayment destination before implementation. A repayment received into Pool must not also create an account cash increase; a linked Income record must not duplicate a cash receipt. The exact source mapping and atomic edit/delete behaviour for Lending remains a D1 follow-up gate for the Lending domain slice, not an assumption made here.

## 7. Known unknowns and explicit follow-up gates

**Status reconciliation after the D1 follow-up:** items 2, 3, 4, 6 and 8 below have now been source-traced in [FM-01E D1 Follow-up — Historical Cash, Adjustments, Reconciliation and Lending Links](FM-01E_D1_CASH_LENDING_RECONCILIATION_MAPPING.md). Their source-level behaviour is documented there; this does not mean the fixtures have run or that runtime parity is certified. The follow-up mapping and D1 compatibility audit now document the optional-field/schema inventory, account deletion reference registry, import/export and timezone/date-only compatibility, account-type opening-date differences, and malformed legacy numeric/rounding behaviour. Some scenarios remain future executable acceptance tests because their Next adapters/commands do not yet exist. The follow-up also records where no dedicated edit/delete handler was found rather than inventing one.

The original mapping-time list is retained below as historical context; use the status reconciliation above and the linked follow-up as the current source of truth before implementation:

1. Complete schema inventory for all account and transaction optional fields, including historical unlinked Cash records and payment-mode edge cases.
2. Exact historical Cash link-only vs link-and-include creation/edit/delete lifecycle and how it interacts with account opening dates.
3. Full Cash adjustment validation, opening-date constraints, edit/delete semantics and audit lifecycle.
4. Reconciliation record schema, statement-date rules, stale reconciliation handling and whether account edits affect prior snapshots.
5. Complete account deletion reference registry across every record family.
6. Lending loan/repayment and interest-income linked record lifecycle, especially repayment destination and Pool receipt.
7. Date-only parsing and timezone behaviour across UI, exports, import and persisted records.
8. Tie-breaking/order semantics when multiple events share the same effective date. DEC-050 needs a deterministic “balance immediately before candidate” rule that excludes the candidate and includes all other already-recorded events on that date; user confirmation handles any negative outcome.
9. Whether account opening-date constraints differ by account type beyond the observed Cash rule.
10. Legacy handling of malformed numeric values and rounding boundaries for each record family.

No unresolved item should be filled by guesswork or hidden default. Record its evidence, test vector, and approved disposition before implementation.

## 8. Required D1 test-vector inventory

These are required fixtures to create during implementation planning; they are not tests run by this documentation task.

- Opening balance and same-day Income/Expense.
- As-of date before and after each transaction date.
- Future income before future expense; future expense before future income.
- Multiple future incomes/outflows and same-date transfer legs.
- Transfer source and destination balance equality.
- Investment contribution as cash outflow, not expense classification.
- Cash Wallet opening date and transaction before opening.
- Historical Cash excluded, link-only, and explicitly included.
- Invalid/undated account references surfaced without guessed dates.
- Cash adjustment increase/decrease and date filtering.
- Account-funded Lending loan and repayment; Pool-funded loan and Pool repayment.
- Pool funding from bank account and Pool adjustment.
- Interest receipt linked to account vs Pool repayment, with no duplicate cash.
- Editing/deleting an earlier event recomputes every later as-of balance.
- Editing a transaction excludes its old version from the candidate sufficiency check.
- Confirmed negative-balance exception vs unconfirmed cancellation.
- Invalid amount/date/account, invalid transfer destination and same-account transfer remain rejected.
- Recurring-linked transaction constraints remain enforced.
- Account deletion blocked by each dependent record family.

## 9. D1 conclusion and implementation gate

D1 establishes the key architectural fact: legacy account balance is not a sum of ordinary transactions alone. It is a date-effective projection over opening positions, ordinary transaction legs, Cash historical treatment, Lending principal/repayments, Pool funding and Cash adjustments, with invalid-date references surfaced for review.

Current Next is only a partial implementation of that model. It has no full legacy field mapping and its public balance function is not date-parameterised. Its fixed date cutoff and hard insufficient-balance rejection conflict with the approved product decisions. Its opening-date guard and separate UI Cash adjustment arithmetic also require deliberate reconciliation with legacy semantics.

**D1 source mapping for the ordinary Accounts/Transactions balance path is complete at source-review level, with the explicit follow-up gates above.** This does not certify full FM-01E mapping, close cross-module parity, authorise D2/D3 coding, or authorise real data migration. The next step is to review/resolve the listed unknowns and convert the accepted mapping into executable fixtures before any domain implementation.

## 10. Change log

- 24 December 2026 — Initial D1 source mapping from legacy `main` and current synthetic Next sources. Read-only; no application changes.


## 11. D1 follow-up source trace — 24 December 2026

The follow-up source trace is documented in [FM-01E D1 Follow-up — Historical Cash, Adjustments, Reconciliation and Lending Links](FM-01E_D1_CASH_LENDING_RECONCILIATION_MAPPING.md). It resolves the source-level behaviour for historical Cash link-only vs link-and-include, Cash adjustment validation, account and Lending Pool reconciliation snapshots, Lending repayment principal/linked interest, Pool movement destinations and date-only same-day DEC-050 candidate checks.

Key confirmed requirements:
- Historical Cash treatment is explicit persisted metadata. A repayment's treatment and its linked interest Income transaction must stay aligned.
- Cash adjustments are separate dated Cash-only balance records; reconciliation records are immutable comparison snapshots and never postings.
- Lending repayment principal and linked interest have separate balance effects and must be updated/deleted atomically.
- Pool-funded lending/repayment affects the Pool, not an account; Account/Cash repayment credits principal to its actual destination and linked interest as Income.
- Legacy ordinary transaction records are date-only. DEC-050 candidate checks include all other already-recorded events on/before the candidate date and exclude the old version when editing; no unsupported intra-day ordering is invented.

This closes source-level tracing for these named paths at the inspected source snapshot, not full repository parity or runtime certification. Account deletion registry, complete optional-field/schema inventory, import/export, timezone and malformed legacy value handling remain final D1 review gates. The follow-up fixture inventory is specified in the linked document; no tests were executed and no implementation is authorised.


## 12. D1 schema/reference/date audit update — 24 December 2026

The additional read-only compatibility audit is recorded in [FM-01E D1 Schema, References, Import/Export and Date Audit](FM-01E_D1_SCHEMA_IMPORT_DATE_AUDIT.md). It maps the legacy Account and ordinary Transaction fields against the current Next interfaces, records linked metadata that must survive typed edits, traces the JSON backup/import and CSV export contracts, and separates date-only effective dates from UTC audit timestamps.

**Account deletion clarification:** a generic legacy `deleteItem('accounts', id)` handler does exist. Its current guard covers ordinary transaction source/destination references and Lending loan/nested repayment references, but not every discovered dependency. Current Next `removeAccount` checks only ordinary transactions and misses its own Cash adjustment and reconciliation references. The complete observed dependency families and required guard gaps are now documented in the new audit. This supersedes any reading that no legacy account-deletion handler exists.

D1 source discovery is closed following PR #162 merge (49839e7f9a58627fc91c9125429f294e58818571). The source-level Lending/Pool precision semantics, field/reference inventory and fixture disposition are documented in the compatibility audit; its nine-test reference oracle passed CI. The user authorised the initial D2 money/date utility slice under DEC-051. No UI integration, account postings, storage migration or production integration is included.
