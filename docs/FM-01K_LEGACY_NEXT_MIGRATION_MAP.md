# FM-01K — Legacy to Next Data Migration Map

**Status:** Source-level mapping plan; no importer or data mutation is implemented here.
**Date:** 27 December 2026
**Migration source:** User-provided `my-money-backup-2026-12-27.json`, treated as the selected current migration copy by user instruction. The file itself is not committed to this repository.

## Non-negotiable preservation rules

- Preserve the uploaded source file byte-for-byte; never edit it in place.
- Keep the frozen legacy source branch `legacy-preserved-2026-12-23` at `ea9620092badf283cd3a29e5adaa54ef827ba202`.
- Do not clear original browser site data, restore an older backup, or write to the legacy Google Drive backup.
- Do not upload real personal financial data to public staging, GitHub, logs, fixtures or test reports.
- Migration must be a dry-run first, with a complete discrepancy report. No destructive import or replacement until a separately approved import workflow is tested.
- Keep original IDs where they are valid and unique. Any unavoidable ID transformation must have an explicit old-to-new mapping table retained in the migration report.
- Preserve unsupported/unknown source fields in a quarantine/sidecar report rather than silently dropping them. Do not guess financial meaning.

## Source inventory

The selected JSON parsed successfully and contains these top-level collection counts:

| Legacy collection | Records |
|---|---:|
| accounts | 8 |
| transactions | 7 |
| assets | 0 |
| liabilities | 0 |
| budgets | 2 |
| goals | 2 |
| investments | 8 |
| recurringTemplates | 4 |
| recurringOccurrences | 0 |
| paymentCommitments | 2 |
| lendingLoans | 13 |
| accountReconciliations | 0 |
| cashAdjustments | 0 |
| cashLegacyReviews | 3 |
| duplicateReviews | 0 |
| dataHealthReviews | 19 |
| auditLog | 21 |
| recurring | 0 |
| lendingPoolFunds | 1 |
| lendingPoolAdjustments | 2 |

There are 7 nested lending repayment records across the 13 loans. The export's `_backupUpdatedAt` metadata is `2026-12-16T07:59:37.414Z`; the user has confirmed this is the updated migration copy and instructed us to use it, so this timestamp is retained as source metadata rather than treated as a reason to reject the file.

Selected upload integrity metadata:
- Byte size: 53,585 bytes.
- SHA-256: `f40c9bb5c164b0abb86acf4482d606966825e328a51021f252a4b538374a879d`.
- Upload filename: `my-money-backup-2026-12-27(1).json`.

Additional source-level checks performed on the selected copy:
- All populated date fields parsed successfully.
- All populated monetary fields tested so far have exact paise precision; no rounding is needed.
- No duplicate record IDs were found across top-level records and nested lending repayments.
- The 19 Data Health decisions include 5 repayment targets in the legacy shape `{ type: "repayment", loanId, repaymentId }`. The mapper now resolves these by checking the repayment ID under the specified parent loan; a repayment ID under a different loan remains a blocking discrepancy.
- One of 21 audit events uses the legacy `lending_borrower` entity type, which has no matching first-class Next audit entity. It remains quarantined in the source archive rather than being mislabelled as a loan event. The other 20 events have known aliases.

Initial integrity checks on the selected copy:
- All identified record IDs were present and unique, including nested repayment IDs.
- No dangling account references were found in transactions, recurring templates, payment commitments, lending loans or nested repayments.
- All 7 transaction-to-repayment link pairs resolve to the corresponding nested repayment.
- All 19 existing Data Health decisions are marked `expected`; preserve them as historical decisions, not as a new clean bill of health.
- Three cash legacy review records are marked `linked`; preserve their review meaning.

These checks establish basic structural integrity, not financial equivalence. Totals, date semantics, investment basis/valuation meaning and every field transformation still require dedicated mapping tests.

## Collection mapping matrix

| Legacy source | Next destination | Mapping / preservation rule | Current status |
|---|---|---|---|
| `accounts` | `accounts` | Preserve stable IDs, institution/name/type, opening balance/date and purpose. Normalize only through explicit enum mapping; report unknown account types. | Candidate direct map; field-level verification required |
| Cash account / wallet representation in `accounts` | Next Cash Wallet account model | Keep cash as a distinct wallet/payment mode, not a bank account. Preserve opening balance and date; do not double-count cash movements. | Semantic mapping required |
| `transactions` | `transactions` | Preserve IDs, date, kind, amount, title/category, account and transfer references, notes and all link metadata. Validate each source kind and account direction. | Candidate direct map; field-level verification required |
| `assets` | `manualAssets` | Preserve all source fields and valuation dates/amounts; no records in selected export. | Zero-record collection; schema mapping still required |
| `liabilities` | `liabilities` | Preserve lender/label, original/current amounts, rate/term/payment details, dates and linked recurring references. No records in selected export. | Zero-record collection; schema mapping still required |
| `budgets` | `budgets` | Preserve period/category/amount and IDs; validate month/year and category semantics. | Candidate map; field-level verification required |
| `goals` | `goals` | Preserve target, current amount, dates/status and IDs. If Next requires activity ledger entries, derive `goalEntries` only from explicit source events; never fabricate history. | Semantic mapping required |
| `investments` | `investmentHoldings`, `investmentValuations`, `investmentContributions`, `investmentBasisAdjustments` | Inspect each source investment's type and fields. Separate holding identity, dated valuation, cash contribution and invested-basis correction only where source data supports it. Preserve original purchase/invested value; never invent units, NAV, dates or cost basis. Unmapped fields go to discrepancy report. | High-risk semantic mapping; requires field-by-field examples/tests |
| `recurringTemplates` and `recurring` | `recurringTemplates` | Prefer canonical template records; inspect legacy `recurring` shape and reconcile without duplicating matching IDs. Preserve schedule, amount, type, due date, account and linked liability/investment semantics. | Semantic mapping required |
| `recurringOccurrences` | `recurringOccurrences` | Preserve occurrence identity and scheduled date/state. Link actual payments only to their exact existing transactions; do not create duplicate transactions. Selected export has zero occurrences. | Zero-record collection; schema mapping required |
| `paymentCommitments` | `paymentCommitments` | Preserve due date, amount, status, recurrence and source links. Validate links to transactions and recurring occurrences. | Candidate map; field-level verification required |
| `lendingLoans` with nested repayments | `lendingLoans` | Preserve loan and borrower identity, principal, rate, dates, status and repayment history. Preserve nested repayment IDs and map each repayment exactly once. Validate principal and interest allocation, partial/interest-only cases and month-count rules. | High-risk semantic mapping; calculation regression required |
| `lendingPoolFunds` | `lendingPoolFunds` | Preserve funding source, amount/date and linked account/cash reference. Must not create a second cash/bank effect if corresponding transaction already exists. | Semantic mapping required |
| `lendingPoolAdjustments` | `lendingPoolAdjustments` | Preserve signed movement, reason, date and source linkage; verify pool balance reconciliation. | Semantic mapping required |
| `accountReconciliations` | `reconciliations` | Preserve statement date, actual/app balance, difference and account link. Selected export has zero records. | Zero-record collection; schema mapping required |
| `cashAdjustments` | `cashAdjustments` | Preserve date, direction, amount, reason and wallet ID; selected export has zero records. | Zero-record collection; schema mapping required |
| `cashLegacyReviews` | `cashLegacyReviews` | Preserve review IDs, key, linked/unlinked decision, wallet, include/exclude balance treatment and timestamp. | Candidate map; verify field names |
| `dataHealthReviews` | `dataHealthReviews` | Preserve review key/status/group/title/detail/target/time. Do not reinterpret `expected` as a new validation result. | Candidate map; verify target shape |
| `duplicateReviews` | `duplicateReviews` | Preserve intentional-pair decisions and pair keys. Selected export has zero records. | Zero-record collection; schema mapping required |
| `auditLog` | `auditLog` | Preserve event IDs, timestamps, actions, entity types/IDs, labels, before/after snapshots and reasons. Map unsupported legacy entity types explicitly; never discard financial audit history silently. | High-risk semantic mapping; audit readability test required |
| `_backupUpdatedAt` | Backup provenance metadata | Preserve exact source timestamp in migration report/provenance; do not use it to overwrite record timestamps. | Preserve verbatim |

## Import transformation rules

1. Parse the original file as read-only input and verify the supported legacy root shape.
2. Build a source-to-target ID map before creating any target record.
3. Transform in dependency order: accounts/Cash Wallet; transactions; planning and recurring; liabilities; investments/assets; lending and pool; review decisions; audit history.
4. Resolve links only through explicit source IDs. A missing target must become a blocking discrepancy, not a guessed match.
5. Ensure each economic event has one balance effect. Linked lending principal/interest transactions, pool funding, Cash Wallet movements and recurring payment links must not be duplicated.
6. Keep dates, amounts, signs, precision, original labels and source metadata. Do not round financial values during migration.
7. Preserve historical review decisions and audit snapshots even if Next's UI presents them differently.
8. Produce a migration manifest containing source checksum, source counts, target counts, mapped IDs, transformed fields, skipped/unsupported fields and all warnings/errors. The manifest must not expose private financial values in public logs.

## Required dry-run report

Before any import, show:
- source file identity, byte size and checksum;
- source and projected target counts for every collection;
- records mapped directly, transformed, intentionally not imported and blocked;
- duplicate/missing IDs and unresolved references;
- account and Cash Wallet opening/closing balance reconciliation;
- transaction totals by kind/account/period and transfer pairing;
- lending principal outstanding, repayment principal/interest totals and pool balance;
- investment holding count, invested basis and valuation totals with clear distinction between original cost and current value;
- recurring templates, occurrences, payment commitments and their exact transaction links;
- audit and review-history counts;
- explicit confirmation that no source file or current workspace has been changed.

A dry-run must be repeatable and deterministic: identical source + same mapper version produces identical target output and report.

## Import and rollback gates

- No real-data import into the public staging preview.
- First execute transformations against synthetic fixtures that represent each legacy record shape and edge case.
- Then use a private, local-only test workspace or a separately approved private environment; do not send the uploaded JSON to a public endpoint.
- Preserve a pre-import Next export and local recovery checkpoint.
- Import must be atomic: either all validated records are committed or the existing workspace remains unchanged.
- Verify the imported workspace by reloading it and recalculating balances and references.
- Keep the legacy app and source backup usable until user acceptance and an agreed observation period.
- Remote backup integration remains deferred until migration is accepted.

## Open engineering tasks

1. Complete exact field-level schema inventory from legacy source and Next domain types.
2. Implement a pure, deterministic legacy-to-Next mapper with no browser/storage/network side effects.
3. Add fixture coverage for all legacy collection shapes and unknown optional fields.
4. Add dry-run counts, discrepancies and financial reconciliation report.
5. Add private/local-only atomic import flow with pre-import export and rollback.
6. Complete user-reviewed migration rehearsal and acceptance before enabling remote backup.
