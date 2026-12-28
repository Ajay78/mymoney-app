# FM-01K — Field-level Legacy to Next Schema Audit

**Status:** Source-level field inventory completed for the selected legacy model and current Next workspace contracts. This is a mapping specification, not an importer.
**Date:** 27 December 2026
**Legacy source:** Frozen branch legacy-preserved-2026-12-23 at ea9620092badf283cd3a29e5adaa54ef827ba202.
**Next source:** staging-next after PR #266, commit ef19c66ce76bc2147f6e40d2692ba0e65f0adc7d.

## Important implementation distinction

The Next repository already contains several legacy-shaped adapters:
- domain/records.ts: accounts, transactions, cash adjustments and account reconciliations.
- domain/planning-records.ts: budgets, goals, recurring templates, recurring occurrences and payment commitments.
- domain/lending-pool-postings.ts: lending loans/repayments, Lending Pool funds, adjustments, opening balance and pool reconciliation.

These are typed domain/oracle adapters that retain a raw source copy and report field issues. Their presence does **not** mean a complete legacy-backup importer exists. The current workspace restore path accepts only the Next versioned schema (schemaVersion 1). No end-to-end legacy conversion, dry-run report or import operation has been implemented.

## Field-level mapping matrix

| Legacy collection | Legacy fields observed in source | Next target contract | Existing support / required work |
|---|---|---|---|
| accounts | id, name, bank, type, opening, openingDate, purpose, notes | accounts: id, name, institution, type, openingBalance, openingDate, purpose, notes | adaptLegacyAccount maps bank to institution and opening to the amount field. Verify account-type semantics and exact rupee-to-paise conversion at the final workspace boundary. |
| transactions | id, kind, amount, date, title, category, accountId, toAccountId, paymentMode, notes, cashBalanceTreatment, recurringTemplateId, recurringDueDate, lendingLoanId, lendingRepaymentId; optional allocations and other linkage metadata | transactions with the same legacy-compatible fields, plus Next-only linkedRecordType/planned-payment/occurrence metadata | adaptLegacyTransaction covers the principal fields and retains raw. Audit optional fields such as allocations, systemManaged, plannedPaymentId, paymentCommitmentId, recurringOccurrenceId and linkedExistingTransaction; do not discard them merely because the typed adapter does not project each one. |
| assets | id, name, category, value | manualAssets: id, name, category, valuePaise, valuationDate, note | No dedicated adapter. Legacy UI categories are Property and Other. Legacy value has no valuation date; preserve it as intentionally undated rather than inventing a date. |
| liabilities | id, name, kind, amount, rate, emi, remainingMonths, monthlyExtra, annualExtra, recurringTemplateId; optional balanceHistory and progressBaseline | liabilities: id, name, type, outstandingPaise, annualRateBasisPoints, emiPaise, monthlyExtraPaise, annualExtraPaise, remainingMonths, recurringTemplateId, balanceHistory, baseline | No dedicated adapter. Map rate as annual percentage to basis points (for example 10.85% becomes 1085) only when exactly representable. Convert each rupee amount to paise. Convert progressBaseline fields explicitly; do not treat a projection as a lender statement. |
| budgets | id, month, category, amount | budgets: id, month, category, amount | adaptLegacyBudget exists. Preserve month/category and original raw fields. |
| goals | id, name, target, saved, targetDate, monthlyContribution, planStartDate, planStartSaved, notes | goals and optional goalEntries | adaptLegacyGoal exists. Legacy progress updates overwrite saved; they do not create a historical event ledger. Do not fabricate goalEntries. |
| investments | id, name, type, invested, value | investmentHoldings plus optional investmentValuations, investmentContributions and investmentBasisAdjustments | No dedicated adapter. Map legacy type labels explicitly: Mutual Funds to Mutual Fund; EPF / PPF to EPF/PPF; Stocks, Gold and Other remain corresponding types. Set opening invested/current values from the aggregate legacy fields and opening valuation date to null (undated). Do not invent units, NAV, purchase dates or contribution history. |
| recurringTemplates | id, name, title, amount, kind, category, accountId, frequency, nextDue, startDate, endMode, durationMonths, endDate, notes, lastAdded, active, liabilityId; possible durationWeeks/durationQuarters/durationYears | recurringTemplates | adaptLegacyRecurringTemplate exists but its typed projection does not expose every optional source field (for example lastAdded, liabilityId and non-monthly duration fields). Keep the raw object and explicitly carry forward fields used by Next. Validate reciprocal liabilityId links. |
| recurring (legacy compatibility collection) | title/name, amount, kind, category, accountId, frequency, nextDate/nextDue, notes, lastAdded, active, optional id | recurringTemplates | Legacy load() normalizes this collection into templates, derives missing IDs from a sequence and clears recurring. For migration, preserve original IDs; for missing IDs use a deterministic source-key/index mapping and record it in the manifest. Avoid duplicating an item already represented by recurringTemplates. |
| recurringOccurrences | id, templateId, dueDate, amount, status, transactionId or transactionIds | recurringOccurrences | adaptLegacyRecurringOccurrence supports either transactionId or transactionIds. Verify every template and transaction reference. Do not create payment transactions from reminder-only occurrences. |
| paymentCommitments | id, name, amount, dueDate, category, accountId, notes, status, paidAt, transactionId | paymentCommitments | adaptLegacyPaymentCommitment exists. A paid commitment's transactionId must resolve to the exact existing transaction; never create a second expense during migration. |
| lendingLoans with nested repayments | loan: id, borrower, principal, date, monthlyInterestRate, accountId, paymentMode, balanceAffecting, borrowerPhone, purpose, notes, repayments; repayment: id, principal, interest, interestDue, interestMonths, date, accountId, paymentMode, balanceAffecting, cashBalanceTreatment | lendingLoans with nested repayments; linked interest transactions remain in transactions | adaptLegacyLendingLoan maps core principal/date/rate/account/payment fields and nested repayment amounts/dates; raw copies retain borrower metadata and fields not projected (including interestMonths and cashBalanceTreatment). Validate each nested repayment ID and each transaction lendingLoanId/lendingRepaymentId pair. Never duplicate linked interest income. |
| lendingPoolFunds | id, amount, date, sourceMode, accountId, balanceAffecting | lendingPoolFunds | adaptLegacyLendingPoolFund exists. Preserve sourceMode and account/balance treatment; reconcile each funding event against any corresponding account/cash transaction so it affects balances once. |
| lendingPoolAdjustments | id, amount, direction, date, note, createdAt | lendingPoolAdjustments | adaptLegacyLendingPoolAdjustment maps amount/direction/date and retains raw. Preserve note/createdAt; validate direction and signed pool effect. |
| accountReconciliations | id, accountId, statementDate, actualBalance, appBalance, difference, createdAt | reconciliations: id, accountId, date, actualBalance, appBalance, difference | adaptLegacyReconciliation exists. Map statementDate to date; retain createdAt if the target type supports it or preserve it as raw provenance. Reconciliation is a snapshot, never a posting. |
| cashAdjustments | id, accountId, date, direction, amount, reason, createdAt | cashAdjustments | adaptLegacyCashAdjustment exists. Next CashAdjustment currently has no createdAt field; preserve it in an extended metadata field or explicit raw sidecar rather than silently dropping it. |
| cashLegacyReviews | key, status, walletId, balanceTreatment, reviewedAt | cashLegacyReviews: id, key, status, walletId, balanceTreatment, reviewedAt | Next requires an id; legacy decisions do not necessarily contain one. Generate a deterministic ID from the stable review key and record the mapping. Preserve include/exclude semantics exactly. |
| duplicateReviews | id, pairKey, status, reviewedAt | duplicateReviews | Next shape is directly compatible for intentional Keep Both decisions. Validate both referenced transaction IDs embedded in pairKey against the source; do not infer deletion. |
| dataHealthReviews | key, status, group, title, detail, target, reviewedAt | dataHealthReviews | Next shape is compatible in principle. Preserve historical expected/dismissed meaning; do not reinterpret prior decisions as fresh validation results. Validate target references separately. |
| auditLog | id, timestamp, action, entityType, entityId, label, before, after, reason | auditLog | Field shape is close, but Next entityType is a narrower union. Add a reviewed explicit alias table for legacy entity types (for example account_reconciliation, lending_loan, lending_repayment, investment_sip, investment_valuation, asset and recurring_template). Unknown types must be retained in a quarantine/raw sidecar, not silently discarded or guessed. |
| _backupUpdatedAt | source backup timestamp | migration provenance | Preserve verbatim in the migration manifest. It is not a record timestamp and must not change record dates. |

## Cross-collection dependencies and one-effect rules

1. Accounts must be mapped before transactions, recurring templates, commitments, lending records or reconciliations that reference them.
2. Preserve transaction IDs and all explicit links. A repayment's linked interest transaction is one income event; do not recreate it if the linked transaction already exists.
3. Cash payment mode and Cash Wallet account linkage are distinct. Historical cashBalanceTreatment values include include/exclude semantics; preserve them and do not apply historical excluded entries to current wallet balance.
4. Investment rows contain aggregate invested/current values. Investment transactions are separate cash/account postings. Because legacy SIP transactions do not necessarily carry a holding ID, do not infer a contribution-to-holding relationship from matching names or amounts.
5. A recurring template linked to a liability uses reciprocal liabilityId/recurringTemplateId references. Validate both sides; do not create an EMI transaction from the reminder.
6. Lending Pool fund/adjustment records and account/cash postings must reconcile to one economic movement, not two.
7. Account and Lending Pool reconciliations are observations only; they must not alter balances.
8. Historical audit and Data Health review decisions are provenance, not balance-affecting events.

## Gaps before a deterministic mapper can be considered complete

- Add explicit adapters for manual assets, liabilities, investment holdings and valuations, cashLegacyReviews, duplicateReviews, dataHealthReviews and auditLog.
- Decide how to preserve source-only metadata that current Next interfaces do not expose (cash adjustment createdAt, recurring lastAdded/extended durations, repayment interestMonths, and legacy audit entity types).
- Define the reviewed audit entityType alias table and a quarantine shape for unknown values.
- Define deterministic IDs for legacy cash review decisions without IDs and for any truly ID-less recurring records.
- Confirm all account, transaction, Cash Wallet, liability and investment amounts are converted without rounding loss.
- Build synthetic fixtures for every listed collection, including malformed records, missing optional fields, linked repayments, partial principal repayments, interest-only receipts, duplicate references and unknown fields.
- Make the mapper pure: no localStorage, IndexedDB, network, OAuth, Worker, D1 or Drive access.

## Next implementation sequence

1. Implement missing field adapters and a versioned migration result type with warnings/errors and raw sidecars.
2. Implement a deterministic pure converter from the legacy root object into a Next WorkspaceSnapshot candidate.
3. Add fixture and round-trip tests for every collection and cross-collection link.
4. Produce a dry-run report with counts, unresolved references, one-effect checks and financial reconciliation.
5. Only after those checks, design a private/local-only atomic import flow with pre-import export and rollback.

No real-data import, public staging upload, source-file mutation or cloud connection is part of this audit.


## Implementation checkpoint — PR #267 (27 December 2026)

The first pure migration-candidate slice is implemented in `frontend-next/src/transactions/legacy-migration.ts`.

- Converts a legacy root object into a Next `WorkspaceSnapshot` candidate without touching browser storage, IndexedDB, network or any account connection.
- Uses existing typed adapters for account/transaction, planning and lending/pool source records; adds explicit candidate mappings for manual assets, liabilities, investments, historical Cash review decisions, duplicate/Data Health reviews and supported audit entity aliases.
- Converts monetary values through exact rupee-to-paise parsing. Sub-paise values are errors; no rounding is performed.
- Generates deterministic IDs only for legacy recurring reminders and Cash review decisions that lack IDs.
- Checks duplicate IDs, selected account/transaction/template/loan references and duplicate transaction links to a single loan repayment.
- Retains a deep-cloned `sourceArchive` in the returned result. Unsupported audit event aliases are reported as quarantined and remain in that archive.
- Candidate is returned only when there are no error-severity issues. `canImport` is deliberately always false: this is not an import path.

Synthetic coverage currently exercises core mappings, undated legacy asset/investment values, rate basis-point conversion, deterministic IDs, dangling references, unsupported categories, sub-paise rejection and audit quarantine. This is an initial fixture set, not yet exhaustive across every collection or every financial one-effect scenario.

Exact-head verification: GitHub Actions run 52083543161 passed TypeScript, ESLint, all 419 unit tests and production build. Cloudflare Pages staging preview deployed successfully at https://4df87e93.mymoney-next-staging.pages.dev for commit 559e474c6d0e4220bc1107a884607f71624cb8ce.

## Remaining gates

1. Expand synthetic fixtures for all lending/pool and cash-treatment paths, nested repayment ownership, reciprocal liability/reminder links, review-key collisions and audit aliases.
2. Add explicit one-effect financial reconciliation for account/cash and Lending Pool movements, with observations kept separate from postings.
3. Build a local-only dry-run file preview that shows counts, warnings, errors and financial differences without writing workspace data.
4. Only after the dry-run is accepted, design atomic import with a pre-import export and rollback. Keep `canImport` false until that separately reviewed flow exists.

No real-data import, public staging upload, source-file mutation, Google OAuth, Worker, D1 or Drive connection is included.


## Implementation checkpoint — local dry run and financial projection (27 December 2026)

The existing PR #267 now also includes a Settings-only, local dry-run interface:
- A selected JSON file is read with the browser File API and parsed in memory. There is no upload, network request, localStorage/IndexedDB write, recovery checkpoint, workspace restore or import.
- The preview shows collection counts, blocking errors, warnings and the first 30 diagnostics. It explicitly tells users that import is disabled and that public staging is synthetic-only.
- The converter now invokes the existing pure account/Lending Pool projection engine using the latest valid source event/opening date. It reports projected account balances, account-side lending postings, Pool postings and Pool balance where available.
- Account projection issues and Lending Pool issues block candidate creation. A linked repayment interest Income is admitted only when its loan/repayment identity, amount, date, destination and Cash treatment match. Duplicate linked income is blocked.
- The projection is not a statement reconciliation: it does not compare to external bank/lender statements. Legacy Pool fund/transaction source-level duplication and all historical cash treatment edge cases still need expanded fixtures and review.

Added automated coverage for the Settings dry-run flow, account projection, a valid linked-interest event counted once, and duplicate linked-interest blocking. Exact-head GitHub Actions run 52084818001 passed TypeScript, ESLint, 421 tests across 44 files and production build. Cloudflare Pages staging deployment succeeded at https://6400646f.mymoney-next-staging.pages.dev for commit 04948aa5093a1fcac248b700f6427bbdd2d4069d.

## Remaining gates

1. Expand synthetic fixtures for Pool funding/repayment/adjustment source pairing, Cash include/exclude semantics, duplicate review keys, all audit aliases and source-only metadata.
2. Review the dry-run panel on iPhone using synthetic JSON only. Do not select a personal financial backup in public staging.
3. Design atomic import only after the dry run and financial projection are accepted. Keep `canImport` false until a separately reviewed import flow with pre-import export and rollback exists.

No personal backup was used. No cloud connection, production or legacy service change was made.


### FM-01K — expanded synthetic reconciliation fixtures (27 December 2026)

Added synthetic end-to-end dry-run fixtures for Lending Pool source pairing (account funding, principal lent, principal/interest repaid, Pool adjustments) and historical Cash include/exclude treatment around the Cash Wallet opening date. Expected balances are asserted in minor units, and the fixture verifies that the linked Pool interest Income is not posted a second time. Exact-head CI and Pages deployment for the new test commit are pending; no importer, real backup, cloud connection or production/legacy service change is included.


### FM-01K — repayment ownership integrity gate (27 December 2026)

Tightened linked repayment validation: a transaction's `lendingLoanId` and `lendingRepaymentId` must identify a repayment nested under that exact loan, not merely a repayment with a matching ID somewhere in the backup. Repayment IDs are also checked for uniqueness across loans. Added a synthetic wrong-parent regression fixture. This is a fail-closed migration diagnostic; no financial records are changed. Exact-head CI and Pages deployment are pending. Import remains disabled; production and legacy services remain untouched.


### FM-01K — Cash review identity and recurring occurrence reference gate (27 December 2026)

- Cash review keys and IDs are now required to be unique. Deterministic IDs for ID-less reviews are checked against all explicit IDs before candidate acceptance; duplicate keys, duplicate IDs and generated-ID collisions block the candidate.
- Recurring occurrence links now validate every entry in the supported `transactionIds` array (or the legacy singular `transactionId` form). Dangling and repeated transaction references block the candidate.
- Added synthetic tests for valid array links, dangling array links, duplicate Cash review keys, duplicate explicit IDs and generated-ID collisions.
- This remains a pure dry-run diagnostic. `canImport` remains false; no personal backup, workspace write, cloud connection, production or legacy service is involved. Exact-head CI and staging preview are pending.


### FM-01K — Lending Pool observation and review identity audit (27 December 2026)

- The legacy source includes a singular `lendingPoolOpeningBalance` record and a `lendingPoolReconciliations` collection. The converter now validates and preserves both instead of silently replacing them with `null` and an empty array.
- The opening balance is supplied to the pure Pool projection and its effective date participates in the projection horizon. Reconciliation rows remain observations only and never create postings.
- Added the exact legacy audit alias `lending_pool_opening_balance`.
- Data Health review keys must be unique. Recurring occurrence records that provide both singular and plural transaction-link fields must express the same single link; conflicting aliases block the candidate.
- Synthetic regression tests cover opening balance, reconciliation preservation, duplicate review keys, conflicting link aliases and the legacy audit alias. `canImport` remains false; no personal backup, workspace write, import, cloud connection, production or legacy service change is included.


### FM-01K — liability relationship and snapshot integrity follow-up (27 December 2026)

- Liability-to-recurring-template references are validated as reciprocal relationships, not merely as two independent references to existing records. A template cannot be owned by multiple liabilities, and mismatched reverse links block the candidate.
- Historical liability balance snapshots require unique IDs within each liability. Deterministic IDs for ID-less snapshots are checked for collisions; negative snapshot balances are rejected.
- Added synthetic regression coverage for non-reciprocal links, multiple liabilities pointing to one template, duplicate snapshot IDs and negative historical balances.
- This is a fail-closed migration diagnostic only. canImport remains false; no real backup, workspace write, import, cloud connection, production or legacy service change is included.


### FM-01K — paid commitment and singular occurrence-link validation (27 December 2026)

- A commitment marked paid must retain a resolvable link to its existing transaction. The dry-run refuses a paid commitment with no transaction reference and never synthesizes a replacement expense.
- A supplied singular recurring-occurrence transactionId must be a non-empty string; malformed values are no longer silently normalized to an empty link list.
- Added synthetic regression coverage for both malformed cases. Import remains disabled; no personal backup, workspace write, cloud connection, production or legacy service change is included.


### FM-01K — non-negative financial field validation (27 December 2026)

- Added fail-closed validation for negative values in assets, liabilities and liability baselines, investment aggregates, budgets, goals, recurring plans, payment commitments, lending principals/repayments, Lending Pool fund/adjustment amounts and cash adjustments.
- Added synthetic regression coverage across asset, liability, investment, goal, nested repayment and Pool funding records. Legitimately signed fields such as reconciliation differences and transaction transfer direction remain untouched.
- Exact rupee-to-paise parsing remains unchanged; malformed/sub-paise amounts continue to be diagnosed by their adapters. Import remains disabled.


### FM-01K — optional cross-collection reference validation (27 December 2026)

- Added fail-closed validation for optional transaction links to recurring templates, recurring occurrences and payment commitments, plus both sides of liability/recurring-template references.
- Present-but-malformed IDs and dangling IDs now block the candidate instead of being silently omitted from the typed projection. Missing optional links remain valid.
- Added synthetic regression coverage. Import remains disabled.


### FM-01K — required liability terms are not inferred (27 December 2026)

- Removed silent 0% defaults for missing liability and progress-baseline rates.
- Missing remainingMonths now blocks the candidate instead of silently treating the liability as having no remaining term.
- Added a synthetic regression test. Optional monthly/annual extra payments continue to default to zero where absent; source raw data remains archived.


## FM-01K consolidated audit and release-readiness checkpoint — 27 December 2026

**Verified on exact PR head `f0cf9c9acd444d2f10646bf03092230aa3e5009d`:** GitHub Actions run #1221 passed TypeScript, ESLint, all 445 unit tests across 44 files, production build and lockfile artifact review. The matching `mymoney-next-staging` Pages deployment completed successfully. This is automated verification, not iPhone acceptance.

**Still open; not represented as completed:**
- Full interactive browser regression has not been demonstrated by the unit/jsdom suite; the user must review the exact preview on iPhone before merge.
- The Next app currently has no PWA manifest/service-worker assets in `frontend-next/public`, and its Vite config has no PWA plugin. The root-level manifest and `sw.js` belong to the preserved legacy app and are not evidence of Next offline support.
- The legacy Worker build/configuration check remains a separate unresolved staging issue: its configuration references the legacy D1 binding and does not yet provide an isolated preview database configuration. No Worker deployment or D1 mutation is authorized or performed.
- Rollback rehearsal and source-backup integrity rehearsal remain unperformed. The frozen legacy source and backup path remain untouched.
- Migration import remains deliberately disabled (`canImport=false)); no atomic importer, pre-import export or rollback mechanism is being enabled by this PR.

**Guardrails:** synthetic fixtures only; public staging only; no personal backup upload/restore, Google OAuth/Drive, Worker deployment, D1 changes, production merge or legacy service modification.


### FM-01K — duplicate legacy recurring ID handling (27 December 2026)

- Corrected normalization so an old recurring row that is already represented by a recurringTemplates ID is skipped as a compatibility duplicate, but repeated explicit IDs inside the legacy recurring collection itself now block the candidate instead of silently dropping the later row.
- Added synthetic regression coverage. Import remains disabled.


### FM-01K — lending rate and elapsed-interest metadata validation (27 December 2026)

- Added validation for optional loan monthly interest rates (finite, non-negative numbers) and repayment interestMonths (finite, non-negative half-month increments). Invalid metadata now blocks the candidate rather than being passed through to calculations.
- Added synthetic regression coverage. Import remains disabled.


### FM-01K — duplicate transaction-pair review identity (27 December 2026)

- Duplicate-review decisions now require one unique normalized transaction pair. Reversed pair order is treated as the same pair and blocks the candidate instead of retaining conflicting duplicate decisions.
- Added synthetic regression coverage. Import remains disabled.


### Exact-head verification update — 27 December 2026

The consolidated audit commit `3909a0a2973988ef7e8dfc81da13e8ad4eb371fe` passed GitHub Actions run #1223: TypeScript, ESLint, **448 tests across 44 files**, production build and generated lockfile artifact review. The matching `mymoney-next-staging` Pages deployment is in progress; the preview URL is not considered ready until Cloudflare reports the deploy stage successful. This automated check does not replace iPhone review.
