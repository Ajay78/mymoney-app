# FM-01E D1 follow-up — Historical Cash, adjustments, reconciliation and Lending links

**Status:** Read-only legacy source trace completed for the listed lifecycle paths. This is discovery evidence, not runtime parity certification or implementation approval.  
**Date:** 24 December 2026  
**Target:** `staging-next`  
**Legacy source:** `main/index.html` (read-only; source anchors below refer to the inspected snapshot)  
**Related decisions:** DEC-036, DEC-048, DEC-049, revised DEC-050  
**Parent mapping:** [FM-01E D1 Legacy-to-Domain Source Mapping](FM-01E_D1_LEGACY_DOMAIN_MAPPING.md)

## 1. Scope and outcome

This follow-up traces four remaining areas from the initial Accounts/Transactions mapping:

1. Historical Cash Wallet linking and inclusion/exclusion.
2. Cash adjustment and account/Lending Pool reconciliation lifecycles.
3. Lending principal, repayment, linked interest-income and Lending Pool movements.
4. Date-only and same-day ordering implications for the approved DEC-050 balance warning.

The trace confirms that balances must be derived from multiple canonical record families. Historical Cash treatment is explicit record metadata; reconciliations are snapshots, not postings; and a Lending repayment can create a linked Income transaction for interest while principal is represented by the repayment record itself.

No application code, schema, data, tests, deployment, production `main`, Worker, D1, OAuth, Google Drive backup or Cloudflare configuration was changed. No D2/D3 implementation or real-data migration is authorised.

## 2. Historical Cash linking — source behaviour

### 2.1 Eligible legacy records

The Data Health review identifies unlinked historical records:

- Ordinary transactions where `paymentMode === 'Cash'`, `accountId` is absent, and kind is Income or Expense.
- Lending repayments where payment mode is Cash and no Cash Wallet account is linked.

Review state is kept separately in `cashLegacyReviews`. The review key identifies the source transaction or repayment; decisions are recorded as `linked` or `left_unlinked`, with wallet ID and treatment for linked records.

### 2.2 User's two explicit link treatments

The review flow offers:

| Choice | Persisted treatment | Balance effect |
|---|---|---|
| Link only | Set the Cash Wallet `accountId`; set `cashBalanceTreatment: 'exclude'` | The record is linked and auditable but does not change the wallet balance. |
| Link and include | Set the Cash Wallet `accountId`; set `cashBalanceTreatment: 'include'` | Apply the record's historical balance effect. |
| Leave unlinked | Keep the source record unlinked; save a `left_unlinked` review decision | No wallet balance effect. |

The selection is not inferred from the record date or amount. It must survive editing, storage compatibility and audit rendering/export.

For an ordinary historical transaction, Income adds and Expense subtracts. The balance projection allows an explicitly included transaction dated before a Cash Wallet's opening date to affect the wallet once the wallet is active; a link-only record remains excluded. Before the wallet opening date, the Cash Wallet projection is inactive and returns zero.

For a historical Lending repayment, the same treatment is stored on the repayment and copied to its linked interest Income transaction, if one exists. The repayment's principal and linked interest must therefore be treated consistently; do not link only one side or count either side twice.

### 2.3 Edit and failure handling

The ordinary transaction editor preserves an unlinked legacy Cash record when the user keeps it unlinked. The legacy review-link operation snapshots the source record, updates the repayment and linked interest transaction together where applicable, writes the review decision and audit event, then persists. If persistence fails, it restores the original source record(s), removes the review decision and removes the audit event.

**Domain requirement:** model historical linking as an explicit command over the canonical source record(s) plus review metadata and audit. It is not a new cash movement and must not create a compensating transaction. Preserve unknown historical records and existing review decisions.

## 3. Cash adjustments

The legacy Cash adjustment form is available only for an account whose type is Cash. It records a separate physical-cash correction, not Income or Expense.

Observed save validation and record shape:

- Account must exist and be type Cash.
- Amount must be finite and greater than zero.
- Date is required and cannot be after today.
- If the wallet has an opening date, adjustment date cannot precede it.
- Reason is required.
- Direction is either `increase` or `decrease`.
- Canonical record fields: `id`, `accountId`, `amount`, `date`, `direction`, `reason`, `createdAt`.
- Increase adds to the wallet; decrease subtracts.
- The adjustment is included in the account's as-of balance only when its date is on/before the requested date and on/after the Cash opening date.
- Create is accompanied by an Audit History event. A failed save removes both the new adjustment and its audit event.

The inspected account-detail flow exposes recent adjustments but no dedicated adjustment edit/delete handler was found in the traced path. Treat the original record and audit history as preserved; do not invent edit/delete semantics. Confirm the full account/reference registry before any deletion implementation.

**Domain requirement:** Cash adjustments are their own canonical source records and must be included in the shared account projection, not added by UI-only arithmetic. They are not ordinary transactions, not income/expense reports and not reconciliation snapshots.

## 4. Account reconciliation

The legacy account reconciliation workflow is a comparison snapshot:

- Requires an existing account, a statement/count date and a finite entered actual closing balance.
- Statement date cannot be in the future.
- The app balance is calculated by the legacy date-effective account projection on that date.
- The stored record is `{ id, accountId, statementDate, actualBalance, appBalance, difference, createdAt }`, where `difference = actualBalance - appBalance`.
- The calculation preview exposes the opening amount, Income, Expenses & Investments, transfer in/out, principal lent/repaid and Lending Pool funding; undated references are explicitly reported as excluded from historical calculation.
- Saving records an Audit History create event. If persistence fails, the reconciliation and audit event are rolled back.
- Reconciliation does not alter transactions, account balances, opening balances or Lending records.

The account detail view displays the most recent reconciliation snapshots. No dedicated edit/delete workflow was found in the traced account reconciliation path. The saved app balance and difference are historical snapshots; they should not silently change when later transactions are edited. A new reconciliation creates a new snapshot.

**Domain requirement:** reconciliation is a read/compare/snapshot operation, never a posting or balance adjustment. Keep the original calculated amount and difference as saved evidence. If a future UI offers correction/removal, that requires an explicit audited product decision rather than silently rewriting history.

## 5. Lending and Lending Pool linked cash effects

### 5.1 Loan principal

A Lending loan record stores borrower, principal, lending date, monthly rate, payment mode, optional account, `balanceAffecting`, borrower details, notes and repayments.

- Account/Cash-funded principal reduces the selected account/Cash Wallet when `balanceAffecting !== false`.
- Lending Pool-funded principal reduces the Lending Pool, not a bank account or Cash Wallet.
- A historical loan with `balanceAffecting === false` remains in borrower/receivable history but does not reduce the account or Pool balance.
- Pool over-lending is strictly blocked when a balance-affecting Pool-funded loan exceeds the current calculated Pool balance. This is not an ordinary transaction warning and must not be bypassed by DEC-050 confirmation.

### 5.2 Repayment principal and interest

A repayment is nested under its loan and stores principal received, interest received, calculated/saved interest due, date, payment mode, receiving account, `balanceAffecting` and optional historical Cash treatment.

- Account/Cash repayment principal increases the actual receiving account/Cash Wallet when balance-affecting.
- Lending Pool repayment increases the Pool by principal plus interest when balance-affecting.
- Repayment principal is not Income. It reduces the receivable and increases the recorded cash destination.
- If interest received is greater than zero, the save handler creates or updates one linked Income transaction with category `Interest Received`, linked by `lendingLoanId` and `lendingRepaymentId`.
- For Account/Cash receipts, that linked Income transaction uses the actual receiving account when balance-affecting, so the account projection adds principal from the repayment record and interest from the Income transaction.
- For Lending Pool receipts, the linked Income transaction has no account destination; Pool projection adds both principal and interest from the repayment record. This avoids counting Pool interest as bank-account income.
- If a repayment is historical/non-balance-affecting, the linked interest Income record is not assigned an account destination.
- Editing a repayment updates its nested repayment record and linked Income transaction as one operation. Removing interest removes the linked Income transaction; deleting a repayment also deletes its linked interest transaction. Audit snapshots include both sides, and failed persistence restores the prior repayment and linked transaction records.
- Repayment validation preserves principal not exceeding outstanding principal, non-negative principal/interest, positive combined receipt, valid date on/after lending date and not after today, valid receiving account, and interest month increments in half-month steps where required.

**Domain requirement:** one repayment command must atomically update the repayment and its linked interest Income transaction. Principal and interest have distinct meanings and destinations; never create a second cash receipt or classify principal as income. Editing/deleting must restore or remove every linked record together.

### 5.3 Lending Pool movements

The Pool projection is separate from account/Cash projection:

`Pool = opening balance + funds + Pool repayment principal + Pool repayment interest - Pool-funded principal lent + Pool adjustments`

Observed movement semantics:

- Pool funding from an Account reduces that account and increases Pool; it is an internal transfer, not Income or Expense.
- Funding from own Cash increases Pool without changing a bank account balance.
- Legacy opening-balance entries are excluded when a dedicated Pool opening balance is configured, preventing double counting.
- Pool adjustment increases or decreases Pool only; it does not affect bank accounts, Cash Wallet, borrower loans, repayments or ordinary transaction reports.
- A Pool decrease is rejected if it exceeds the calculated Pool balance on the selected date.
- Pool reconciliation stores a snapshot of counted balance, calculated Pool balance, difference, date, note and creation time. It does not alter Pool movements.
- Pool funding validates a positive amount and source; for Account source, the legacy handler checks the amount against the account's current `accountBalance`. The traced handler does not apply the ordinary transaction DEC-050 confirmation rule. Preserve the strict Pool safeguard; do not silently reinterpret this source-specific check without a separately reviewed rule.
- Pool movement dates and opening-balance boundary handling must use validated date-only values in the new domain layer; the legacy code contains weaker validation in some Pool handlers, which is a robustness gap to record rather than reproduce as unsafe parsing.

### 5.4 Duplicate-effect guardrails

For each receipt or movement, prove the correct destination and exactly-once effect:

| Scenario | Account/Cash projection | Lending Pool projection | Linked Income |
|---|---|---|---|
| Account-funded loan | Principal decreases once | No effect | None |
| Pool-funded loan | No effect | Principal decreases once | None |
| Account/Cash repayment | Principal increases once | No effect | Interest only, to actual account when balance-affecting |
| Pool repayment | No effect | Principal + interest increase once | No account destination |
| Account-to-Pool funding | Source account decreases once | Pool increases once | None |
| Own-Cash-to-Pool funding | No bank/Cash Wallet effect | Pool increases once | None |
| Pool adjustment | No effect | Signed adjustment once | None |

## 6. Reconciliation and audit invariants

- Account and Pool reconciliation snapshots never create balance effects.
- Cash and Pool adjustments are explicit balance-affecting source records, not reconciliation records.
- Lending repayment principal and linked interest are different source effects with a single shared repayment identity.
- Audit history must capture before/after state for linked record groups, not only the visible repayment row.
- Persistence failure must leave the source records, derived projections and audit history in the pre-command state.
- Account deletion/reference checks must include Cash adjustments, account reconciliations, loans, repayments and Pool funding, as well as ordinary transactions and all later module references.

## 7. Same-day ordering and DEC-050

The legacy financial records use date-only effective dates in the traced balance paths; the ordinary transaction model does not provide a durable time-of-day or sequence number for ordering multiple transactions within one date. The balance projection aggregates all valid events effective on/before the requested date.

For DEC-050 implementation, the deterministic candidate check should therefore:

1. Build the date-effective projection from all valid, already-recorded source events on or before the candidate date.
2. When editing, exclude the existing version of the candidate source record before evaluating the replacement.
3. Evaluate the candidate outgoing amount against that projected balance and show the warning/confirmation if the resulting balance is negative.
4. For a Transfer, evaluate the source debit and destination credit as one balanced command.
5. Recompute future projections from canonical records after create/edit/delete; never persist a second authoritative running balance.

This is a date-bucket model, not an assertion about intra-day chronology. A transaction recorded later but carrying the same effective date is still part of the current projection for that date. The candidate is evaluated against the then-current set of other saved events; the model must not invent a timestamp ordering that the legacy records do not contain. If a future requirement needs intra-day ordering, it requires an explicit product decision and a compatible data model.

This interpretation is consistent with DEC-050's requirement to include already-recorded future income and outflows on the candidate's effective date. It does not permit today's account summary to use future projections.

## 8. Current Next gaps confirmed by this trace

The current Next workspace remains a partial synthetic-only implementation. The D1 follow-up confirms the following requirements are not yet implemented there:

- Historical Cash review state and link-only/link-and-include choices for ordinary transactions and Lending repayments.
- Shared projection support for Cash adjustments; they must not be added by a screen-specific helper.
- Account and Pool reconciliation snapshots with immutable historical calculated values and audit evidence.
- Lending source records, repayment records and linked interest Income transactions as one atomic domain command.
- Separate Lending Pool projection for funding, lending, repayments, opening balance, adjustments and reconciliation.
- Full reference registry for safe account deletion.
- Date-only same-day candidate projection and DEC-050 confirmation behaviour.

These are parity requirements and implementation gates, not permission to implement all modules ahead of the approved FM-01E sequence.

## 9. D1 fixture inventory — required, not yet executed

Add deterministic fixtures for at least:

1. Historical Cash Income and Expense linked with `exclude`: wallet balance unchanged.
2. Same records linked with `include`: historical effects included once after wallet activation.
3. Historical Cash record before opening date: excluded by default, included only by explicit flag.
4. Historical unlinked Cash record intentionally left unlinked; review decision persists.
5. Historical Cash repayment linked to a wallet: repayment and linked interest transaction receive matching treatment.
6. Failed historical-link persistence restores repayment, linked Income transaction, review metadata and audit.
7. Cash adjustment positive/negative direction, valid opening-date boundary, future-date rejection and required reason.
8. Account reconciliation with matching and differing actual balance; stored snapshot unchanged after later transaction edits.
9. Invalid/undated events surfaced in account reconciliation breakdown without guessed dates.
10. Account reconciliation rejects future statement date and never posts a balance movement.
11. Account-funded and Pool-funded loan principal affect only their correct source projection.
12. Account/Cash repayment credits principal once and linked interest Income once.
13. Pool repayment credits principal plus interest once and creates no account cash effect.
14. Repayment edit/delete atomically updates/removes its linked Income record and audit snapshot.
15. Historical/non-balance-affecting loan and repayment do not change account or Pool balances.
16. Pool funding from Account is a balanced internal movement; own-Cash funding does not alter bank/Cash Wallet.
17. Pool opening balance excludes legacy opening entries exactly once.
18. Pool adjustment cannot reduce the Pool below zero on its effective date.
19. Account and Pool reconciliation snapshots never alter balances.
20. DEC-050 candidate on a date with multiple existing same-day entries includes those entries; edit excludes old candidate.
21. Future income/outflow dates and date-only same-day transfer legs produce correct projections.
22. Deleting or editing any earlier source record recomputes every later as-of balance.
23. Account deletion is blocked for every dependent source record family.

No test execution is claimed by this inventory.

## 10. D1 conclusion and next gate

The four follow-up areas are now traced at source level. D1 has identified the canonical records, their balance effects, historical Cash flags, snapshot-only reconciliation semantics, Lending/Pool destinations, linked-interest atomicity, and date-only same-day candidate model.

This closes the read-only source-tracing work for the listed Accounts/Cash/Reconciliation/Lending/Pool balance paths at the inspected source snapshot. It does **not** certify full repository-wide parity, all account deletion paths, every optional schema field, import/export compatibility, timezone behaviour, malformed legacy values or runtime behaviour. Those must be covered by the fixture inventory and a final source/schema review before D2.

**Next step:** prepare the complete D1 fixture matrix and compare every source record field/relationship against current Next types and storage envelope. Present the remaining unresolved items and obtain approval before any D2 implementation. No D2 code is authorised by this document.

## 11. Change log

- 24 December 2026 — Read-only follow-up source trace for historical Cash linking, Cash adjustments, account/Pool reconciliation, Lending/Pool linked movements and date-only same-day ordering. No application code or data changed.


## 12. D1 schema, reference and compatibility audit — 24 December 2026

The follow-on audit is recorded in [FM-01E D1 Schema, References, Import/Export and Date Audit](FM-01E_D1_SCHEMA_IMPORT_DATE_AUDIT.md). It extends the source map with Account/Transaction field inventories, the account-reference dependency registry, JSON backup/import and CSV export contracts, date-only versus UTC timestamp behaviour, local-midnight hazards and observed numeric coercion/rounding boundaries.

The account-deletion source trace found a generic legacy handler with a partial guard, not a complete registry. It checks transactions and Lending loans/repayments but omits Cash adjustments, account reconciliations, Account-sourced Pool funds, recurring templates, one-time payment commitments and linked historical Cash review metadata. Next checks only ordinary transactions and also misses its Cash adjustment/reconciliation collections.

The fixture matrix is consolidated across the D1 mapping documents and classified in the compatibility audit. The nine-test reference oracle passed CI; backup/import/export, deletion-command and date-adapter scenarios remain future acceptance tests until the corresponding Next adapters/commands exist. D1 source discovery is closed following PR #162 merge (49839e7f9a58627fc91c9125429f294e58818571). The user authorised the initial D2 money/date utility slice under DEC-051.
