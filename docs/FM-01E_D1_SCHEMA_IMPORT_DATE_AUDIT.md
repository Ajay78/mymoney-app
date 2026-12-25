# FM-01E D1 — Schema, references, import/export and date audit

**Date:** 24 December 2026  
**Status:** D1 source audit completed and closed after PR #162 merged to staging-next on 24 December 2026.  
**Legacy source:** `main/index.html`, inspected file blob SHA `c63bcd0cebf38544ae50e2ac38f7edeae6a7240f`.  
**Next source:** `staging-next` after PR #162 merge `49839e7f9a58627fc91c9125429f294e58818571`.  
**Related decisions:** DEC-036, DEC-048, DEC-049, revised DEC-050.  
**Parent documents:** [D1 legacy-to-domain mapping](FM-01E_D1_LEGACY_DOMAIN_MAPPING.md), [D1 Cash/Lending/Reconciliation mapping](FM-01E_D1_CASH_LENDING_RECONCILIATION_MAPPING.md).

## 1. Scope and safety boundary

This audit closes additional source-discovery questions for the FM-01E Accounts/Transactions domain: account and transaction field compatibility, account-reference dependencies, backup/import/export behaviour, and date/time representation. It also records the numeric and rounding behaviour visible in the inspected source.

This is not runtime parity certification. No application runtime code, schema, sample data, deployment, production `main`, Worker, D1, OAuth, Google Drive backup or Cloudflare setting was changed. A test-only reference oracle is described in Section 12; it is not imported by app runtime. The Next workspace remains synthetic-only. No real-data migration or production integration is authorised. D2 implementation is separately authorised for the money/date utility slice only.

## 2. Account and transaction schema inventory

### 2.1 Legacy Account record

The legacy account creation path constructs these fields:

| Field | Meaning / observed use | Compatibility note |
|---|---|---|
| `id` | Stable account identifier | Preserve exactly; referenced by multiple record families. |
| `bank` | Institution / provider label; Cash uses `Cash`, custom providers are free text | Next calls this `institution`; map explicitly, do not drop custom values. |
| `name` | User-facing account nickname | Preserve exact value. |
| `type` | Account type, including Cash | Preserve type-specific rules and unknown legacy values for review; do not silently coerce. |
| `purpose` | Account purpose/category | Free-form historical values may exist; preserve them. |
| `opening` | Opening amount in rupees | Next calls this `openingBalance`; adapter required. |
| `openingDate` | Effective opening date, populated for Cash; other account types may have an empty value | Next currently requires a string. Do not invent a date for legacy blanks. |
| `notes` | Optional user notes | Preserve absent, empty and populated states without unintended overwrite. |

Legacy account editing changes only `name`, `purpose` and `notes`; bank, type, opening amount and opening date are deliberately kept unchanged to protect transaction history and balance calculations.

### 2.2 Legacy ordinary Transaction record

The ordinary transaction save path creates or updates:

| Field | Meaning / observed use |
|---|---|
| `id` | Stable transaction identifier |
| `kind` | Income, Expense, Investment or Transfer |
| `amount` | Positive rupee amount |
| `title` | Description |
| `date` | Effective date stored as a date-only string |
| `category` | Category; Transfer uses the Transfer label |
| `accountId` | Source/receiving account; may be absent for preserved unlinked historical Cash records |
| `toAccountId` | Transfer destination; null/absent for non-transfer records |
| `paymentMode` | Account or Cash for Income/Expense; other ordinary kinds use Account |
| `notes` | Optional notes |

Additional linked/history metadata observed on transaction records:

- `cashBalanceTreatment`: `exclude` (Link only) or `include` (Link and include) for reviewed historical Cash records.
- `recurringTemplateId` and `recurringDueDate`: link a recorded payment to a recurring template/occurrence.
- `lendingLoanId` and `lendingRepaymentId`: link an interest Income transaction to its Lending loan and repayment.

These fields are not disposable UI metadata. They control balance inclusion, linked-record editing/deletion, recurring occurrence totals, and Lending principal/interest exactly-once effects.

### 2.3 Current Next type mapping

| Legacy field | Next field | Current compatibility state |
|---|---|---|
| Account `bank` | Account `institution` | Explicit rename required |
| Account `opening` | Account `openingBalance` | Explicit rupee-value adapter required |
| Account `openingDate` | Account `openingDate` | Next requires a string; legacy non-Cash blank values must remain meaningful |
| Transaction core fields | Similar names, with some type differences | Current type is only a partial subset |
| `cashBalanceTreatment` | Not in Next Transaction interface | Missing from typed domain model |
| `recurringTemplateId`, `recurringDueDate` | Not in Next Transaction interface | Missing from typed domain model |
| `lendingLoanId`, `lendingRepaymentId` | Not in Next Transaction interface | Missing from typed domain model |

The current Next `Account` interface uses `institution` and `openingBalance`; `Transaction` omits the legacy Cash, Recurring and Lending metadata. Its storage validator checks a limited set of required fields and returns the parsed envelope without an explicit field-stripping pass, so unknown JSON properties can survive initial loading. That is not sufficient compatibility assurance: typed edits/reconstruction (notably `updateTransaction`, which builds a replacement from the editable input) can drop metadata not represented in the type. Any future adapter/editor must preserve unknown and linked fields deliberately and test round trips.

## 3. Account-reference dependency registry

### 3.1 Active account references found in legacy source

| Record family | Reference fields | Why it matters |
|---|---|---|
| `transactions` | `accountId`, `toAccountId` | Ordinary account effects and both transfer legs |
| `lendingLoans` | `accountId` | Account/Cash-funded principal |
| `lendingLoans[].repayments` | `accountId` | Actual principal receipt destination |
| `lendingPoolFunds` | `accountId` when `sourceMode === 'Account'` | Account-to-Pool funding debit |
| `cashAdjustments` | `accountId` | Physical Cash Wallet corrections |
| `accountReconciliations` | `accountId` | Historical account statement snapshots |
| `recurringTemplates` | `accountId` | Future scheduled payment/income account |
| `paymentCommitments` | `accountId` | One-time payment destination/source account |
| `cashLegacyReviews` | `walletId` for linked review decisions | Historical Cash link decision and selected wallet |

Linked provenance that must also remain intact includes transaction `lendingLoanId`/`lendingRepaymentId`, recurring `recurringTemplateId`/`recurringDueDate`, occurrence `templateId`/`transactionId`/`transactionIds`, and the liability/recurring-template relationship. Audit snapshots may retain historical account IDs after later changes and must not be silently rewritten.

### 3.2 Existing deletion guards and gaps

- Legacy generic `deleteItem('accounts', id)` blocks deletion when ordinary transactions refer to the account or when a Lending loan / nested repayment refers to it.
- The inspected legacy guard does **not** check `cashAdjustments`, `accountReconciliations`, Account-sourced `lendingPoolFunds`, `recurringTemplates`, `paymentCommitments`, or linked `cashLegacyReviews.walletId`.
- Current Next `removeAccount` checks only `transactions.accountId` and `transactions.toAccountId`. It does not check its own `cashAdjustments` or `reconciliations` collections.
- The current Next workspace does not yet model the other legacy record families, so absence from its store is not evidence that those references do not exist in the product.

**Required treatment:** retain the existing protections and expand the reference registry before any account deletion capability is considered parity-safe. A dependent record must not be orphaned or silently deleted. The exact future user workflow (block, reassign, archive or an approved alternative) remains a product/design decision; this source audit does not choose a new deletion policy.

## 4. Import, export and backup compatibility

### 4.1 Legacy JSON backup

- `exportData()` serialises the entire `db` object as formatted JSON; it does not export only visible Accounts/Transactions fields.
- Therefore all top-level collections, nested repayment records, linked IDs, review metadata, audit history and unrecognised top-level properties are included in the exported payload.
- The export filename uses `new Date().toISOString().slice(0, 10)`, which is a UTC date, not necessarily the user's local calendar date.
- The legacy payload has no explicit schema-version field in the inspected backup path.

### 4.2 Legacy JSON import

The import path parses JSON, requires truthy `accounts`, `transactions`, `assets` and `liabilities`, asks for confirmation, then merges the payload over `blank()`. It explicitly defaults `budgets` and `investments` to arrays if missing; other absent known collections inherit the blank defaults. Unknown top-level keys survive the object spread.

The validation is intentionally noted as weak: it does not verify that the required properties are arrays or validate each record's shape, IDs, references, dates or numeric values. Import is a full browser-data replacement, not a merge. This permissive legacy behaviour must be understood when designing compatibility; it must not be copied as unsafe validation, nor may a stricter importer silently discard fields/records it does not recognise.

### 4.3 Other legacy exports traced

- Monthly transaction CSV: columns are Date, Type, Description, Category, Account, Transfer to, Amount (INR), Notes; UTF-8 BOM and CRLF row separators are emitted.
- Audit-change CSV: exports audit changes separately.
- Personal Lending borrower CSV: includes loan/repayment events, principal and interest metrics, account/payment mode, historical/balance treatment and running principal.
- Lending Pool statement CSV: includes opening balance, movements, balance impact/status, reconciliation snapshot amounts and notes.
- PDF report/statement exports are separate presentation artefacts; they do not replace the full JSON backup.

No standalone Accounts-only CSV export was found in the inspected paths. Preserve existing export purpose, field meanings and linked record semantics; do not treat a report CSV as a complete restorable backup.

### 4.4 Current Next storage boundary

The Next workspace stores a version-1 browser-local envelope with only `accounts`, `transactions`, `cashAdjustments`, `reconciliations` and `auditLog`. It is synthetic-only and currently has no equivalent JSON import/export workflow. The validator requires these collections and a fixed schema version; it does not constitute a legacy backup importer or migration. No real legacy backup should be loaded into this staging workspace.

## 5. Date-only and timezone compatibility

### 5.1 Effective dates vs timestamps

- Financial effective dates in the traced legacy records are date-only strings in `YYYY-MM-DD` form. They are not UTC instants and carry no durable time-of-day ordering.
- `localToday()` builds a date-only value from local year/month/day components.
- Account balance date validation round-trips the date through a local `new Date(year, month - 1, day)` and checks the components.
- Display helpers commonly parse date-only values with `T00:00:00`, avoiding JavaScript's UTC interpretation of bare ISO date strings in those display paths.
- Audit/creation timestamps use `new Date().toISOString()`; those are UTC instants and must remain distinct from effective dates.

### 5.2 UTC/local date hazards

The inspected source also uses `new Date().toISOString().slice(0, 10)` for some date-input defaults and export filenames. In a positive-offset timezone such as India, that UTC calendar date can differ from the local date around midnight. One SIP date default already applies a timezone-offset correction, while the ordinary transaction default and some filenames do not.

**Compatibility requirement:** define and test separate date-only and instant adapters. Do not parse a date-only value as an instant, and do not derive a local business date from a UTC ISO timestamp without an explicit conversion rule. Preserve legacy effective-date strings during import/export; do not shift them through timezone conversion.

### 5.3 Date validation differences

- Legacy ordinary transaction save requires a non-empty date but does not impose a future-date cutoff; this is consistent with revised DEC-050's future projection rule.
- Some specialised records have their own date restrictions (Cash adjustment, reconciliation, Lending repayment, Pool adjustment); those must remain operation-specific.
- Legacy balance projection excludes records after the requested as-of date and surfaces invalid/missing account-linked dates as undated references rather than assigning a guessed date.
- The current Next ordinary transaction function has a fixed cutoff at `2026-12-23`, and the form also caps the date at today. It therefore cannot currently represent valid future-dated ordinary transactions required by DEC-050.
- Same-day financial events have no durable intra-day sequence in the legacy ordinary transaction model. Use the date-bucket rule already recorded in the D1 Cash/Lending mapping; do not invent ordering.

## 6. Numeric validation and rounding observations

- Legacy ordinary transaction entry converts the form amount to a JavaScript number and requires a finite value greater than zero.
- Legacy account balance calculations use JavaScript numeric coercion and expressions such as `Number(value) || 0` / unary `+`; malformed, empty or non-numeric legacy values can therefore be treated as zero in some paths, while positive infinity is not reliably neutralised by that pattern.
- The read-only Data Health checks flag invalid/non-positive ordinary transaction amounts and several Lending amount/link anomalies, but they do not constitute an automatic repair or a guarantee that every numeric field in every collection is valid.
- The account balance formula does not apply an explicit per-event rounding step. It accumulates JavaScript floating-point values.
- Recurring payment accumulation explicitly uses `toFixed(2)` and uses small tolerances (including `0.005`) when comparing scheduled amounts. Other handlers use their own tolerances. These are existing business/compatibility behaviours, not a licence to apply one global rounding rule.
- Lending interest has family-specific cent-level rounding described in Section 10; principal outstanding and Pool movement sums do not apply a global rounding step. Complete precision-boundary fixture execution remains open.

**DEC-049 constraint:** the target domain uses integer paise internally with explicit adapters, but no new rounding, interest, tax, allocation or truncation rule is approved. Before converting legacy values, identify values with more than two decimal places, numeric strings, empty values, non-finite values and boundary amounts. Reject or quarantine unrepresentable values explicitly; never silently truncate or coerce them.

## 7. D1 fixture matrix — source-derived, not yet executed

| ID | Fixture | Expected invariant |
|---|---|---|
| D1-S01 | Account round-trip with custom bank, blank non-Cash opening date, purpose and notes | All fields and empty/absent distinctions survive adapter/export/import |
| D1-S02 | Transaction round-trip with every optional linked field populated | Cash treatment, recurring links and Lending IDs survive edit and persistence |
| D1-S03 | Unknown account/transaction property in backup | Unknown property is retained or surfaced for explicit review; never silently discarded |
| D1-S04 | Account referenced by ordinary source/destination transaction | Account deletion is blocked or requires an explicit safe resolution |
| D1-S05 | Account referenced by loan, nested repayment, Pool funding, Cash adjustment or reconciliation | Every dependency is detected |
| D1-S06 | Account referenced by recurring template, one-time commitment or historical Cash review | Every dependency is detected |
| D1-S07 | Full legacy JSON export/import with all collections and nested records | Round-trip preserves counts, IDs, optional fields, relationships and numeric values |
| D1-S08 | Older backup missing optional top-level collections | Defaults are explicit and no required legacy information is silently lost |
| D1-S09 | Backup contains malformed required collection or malformed record | Import refuses safely with original local data unchanged and a useful diagnostic |
| D1-S10 | Transaction date around local midnight in Asia/Kolkata | Date-only effective date remains the user's selected local calendar date |
| D1-S11 | UTC audit timestamp vs date-only effective date | Instant formatting and effective-date comparison remain separate |
| D1-S12 | Future-dated ordinary transaction with recorded future income/outflow | DEC-050 uses the projected balance on the effective date |
| D1-S13 | Missing, malformed and impossible date-only strings | No guessed date or accidental timezone shift; review diagnostic is produced |
| D1-S14 | Amounts 0.1 + 0.2, 1.005, 1.999, negative, empty, numeric string, NaN/Infinity-like imported value | Explicit decimal-safe adapter and preserved legacy semantics; no silent truncation |
| D1-S15 | Recurring payment split into multiple partial payments around 0.005 boundary | Existing two-decimal accumulation and tolerance behaviour is preserved |
| D1-S16 | Lending principal/interest and Pool movement near paise boundaries | Existing family-specific rounding and destination effects are preserved |
| D1-S17 | Monthly transaction CSV, borrower CSV, Pool statement CSV and audit CSV | Headers, BOM/encoding, row order, sign, account labels and snapshot-vs-posting meaning remain compatible |

These are acceptance specifications. The D1-only reference oracle executes nine source-calculation fixture groups; backup/import/export, account-deletion command and date-adapter scenarios remain future acceptance tests. The oracle does not prove Next domain parity.

## 8. Findings and remaining D1 gates

**Source-level findings now documented:**
- Legacy Account and ordinary Transaction fields, Next field renames/omissions and linked metadata.
- Active account-reference families and the gaps in both legacy and Next deletion guards.
- Legacy full JSON backup/import semantics and the distinct CSV/PDF export purposes.
- Date-only effective dates versus UTC audit timestamps, including local-midnight hazards.
- Cross-family field inventory for Cash adjustments, account reconciliation, Lending/repayments, Pool movements/baseline/reconciliation, historical Cash reviews, recurring records, commitments and audit events.
- Observed numeric coercion, Lending interest rounding and selected recurring/Pool tolerance behaviour.

**D1 source-audit status:** the 17-case matrix has been reviewed and classified in Section 13. The nine-test reference oracle passes in CI. Backup/import/export, deletion-command and date-adapter cases are retained as future acceptance tests because those Next capabilities do not yet exist.

**D1 is closed:** PR #162 was merged to `staging-next` as `49839e7f9a58627fc91c9125429f294e58818571`, and the user then authorised D2. The D1 oracle remains a test-only source baseline. Differential tests against new domain functions are required as those functions are introduced in D2.

## 9. Change log

- 24 December 2026 — Added source-level schema, account-reference, backup/import/export, date/time and numeric compatibility audit. No application runtime code, schema, data or infrastructure changed.
- 24 December 2026 — Added a test-only legacy calculation oracle and recorded successful CI evidence in Section 12; no runtime behaviour changed.


## 10. Lending interest and Pool precision trace — 24 December 2026

The following rules were traced in the legacy Lending calculation and save handlers. They are existing behaviour to preserve, not proposed new rules:

- Anniversary matching uses the loan date and repayment date. It accepts the anniversary window within ±5 days, with a specific first-of-month boundary window. Outside the window, the user may enter total months since lending in 0.5-month increments; the suggested month count rounds to a half-month.
- Interest on principal is calculated as `principal × monthlyRate × months ÷ 100`, then rounded to two decimal places using `Math.round((value + Number.EPSILON) × 100) ÷ 100`.
- Stored interest due plus newly accrued interest is rounded to two decimals. Net due after subtracting actual interest received is also rounded to two decimals. Pending interest and advance-interest credit are derived from that net amount.
- The repayment record stores `interestDue` and, when needed, `interestMonths`. Changing the loan's monthly rate is documented in the legacy editor as applying to future principal repayments; previously saved repayment interest values are not recalculated.
- Principal outstanding is calculated from original principal minus the sum of principal repayments, bounded at zero; that aggregation has no separate global rounding step. Principal and interest received remain separate values and linked Income is created only for actual interest received.
- Interest-only repayments set principal to zero. Excess actual interest receipts can become credit against future accrual; unpaid interest carries forward. These behaviours must be tested together with partial principal repayments and editing/deleting linked interest Income.
- The Lending Pool projection adds/subtracts recorded movement amounts using numeric sums and does not apply a global per-movement rounding step. Pool decrease/over-lending checks remain strict. Pool reconciliation is a snapshot and never posts a movement.
- The legacy general currency formatter displays INR with zero maximum fraction digits in the ordinary UI, while borrower PDF statement amounts are formatted to two decimals and CSV exports carry numeric values. This is a presentation difference, not permission to round stored values or alter calculations.

Required precision fixtures therefore include half-paise/one-paise boundaries, a value ending in 0.005, repeated partial repayments, interest-only and advance-credit scenarios, changed future rates with historical saved interest, and Pool funding/repayment/adjustment sums. DEC-049 adapters must preserve these legacy calculation boundaries and must not silently apply the UI's whole-rupee display formatting to stored or exported values.


## 11. Cross-family financial source-record inventory — 24 December 2026

This inventory extends the Account/Transaction fields in Section 2 to the other source records that contribute to account, Cash Wallet or Lending Pool projections, or hold account-linked scheduled/legacy references. It records fields constructed or consumed by the inspected legacy handlers; imported historical records may contain additional properties and must not be stripped.

| Source family | Observed fields | Projection / relationship notes |
|---|---|---|
| Cash adjustment | `id`, `accountId`, `amount`, `date`, `direction`, `reason`, `createdAt` | Cash-only signed balance effect; `increase` / `decrease`; reason required. |
| Account reconciliation | `id`, `accountId`, `statementDate`, `actualBalance`, `appBalance`, `difference`, `createdAt` | Immutable comparison snapshot; no posting. |
| Lending loan | `id`, `borrower`, `principal`, `date`, `monthlyInterestRate` (optional), `accountId`, `paymentMode`, `balanceAffecting`, `borrowerPhone`, `purpose`, `notes`, `repayments` | Principal affects Account/Cash or Pool according to payment mode and historical flag. |
| Nested Lending repayment | `id`, `principal`, `interest`, `interestDue`, `interestMonths` (optional), `date`, `accountId`, `paymentMode`, `balanceAffecting`, `cashBalanceTreatment` (optional) | Principal and Pool interest are separate projection effects; Account/Cash interest is a linked Income transaction. |
| Lending Pool funding | `id`, `amount`, `date`, `sourceMode`, `accountId` (nullable for non-Account source), `note`, `balanceAffecting` | Account source debits account and credits Pool; own Cash source credits Pool only; legacy opening entries have separate handling. |
| Lending Pool adjustment | `id`, `amount`, `direction`, `date`, `note`, `createdAt` | Signed Pool-only correction; decrease has strict balance protection. |
| Lending Pool opening balance | `id`, `amount`, `date`, `note`, `createdAt`, `updatedAt` | Independent Pool baseline; legacy opening-fund entries are excluded when this baseline applies. |
| Lending Pool reconciliation | `id`, `date`, `countedBalance`, `calculatedBalance`, `difference`, `note`, `createdAt` | Snapshot only; never a Pool movement. |
| Historical Cash review | `key`, `status`, `walletId` (when linked), `balanceTreatment` (when linked), `reviewedAt` | Review metadata; `linked` and `left_unlinked` decisions persist separately from source records. |
| Recurring template | `id`, `name`, `title`, `amount`, `kind`, `category`, `accountId`, `frequency`, `nextDue`, `startDate`, `endMode`, `durationMonths`, `endDate`, `notes`, `lastAdded`, `active`, optional `liabilityId` | Account-linked plan; recording a payment creates/links an ordinary transaction and occurrence. |
| Recurring occurrence | `id`, `templateId`, `dueDate`, `status`, `amount`, `paidAmount`, `remainingAmount`, `transactionId`, `transactionIds`, `payments`, `recordedAt`, optional `paidAt` | Nested `payments` entries include `transactionId`, `amount`, `paidAt`, `linkedExisting`; updates are linked to recurring transactions. |
| One-time payment commitment | `id`, `name`, `amount`, `dueDate`, `category`, `accountId`, `notes`, `status`, `paidAt`, `transactionId` | Pending item references an account; marking paid creates one linked Expense transaction. |
| Audit event | `id`, `timestamp`, `action`, `entityType`, `entityId`, `label`, `before`, `after`, `reason` | Historical snapshots preserve record provenance; current legacy retention is capped at 250 entries. |

### 11.1 Source-field inventory conclusion

The inspected legacy constructors and projection consumers now provide a source-level field inventory for the account, transaction, Cash adjustment, account reconciliation, Lending loan/repayment, Pool funding/adjustment/opening/reconciliation, historical Cash review, Recurring template/occurrence, one-time commitment and audit families relevant to this D1 financial domain.

This does not claim that the legacy JSON has a closed schema: the backup importer preserves unrecognised properties, and historical imported records may have optional or older fields not emitted by current constructors. Compatibility adapters must preserve unknown fields until an explicit, reviewed migration or disposition exists.

### 11.2 Remaining D1 status

The source-level field/reference inventory, account-deletion guard audit, import/export trace, date/time trace and Lending/Pool numeric-rule trace are documented. The fixture matrix is reviewed and classified; its nine-test reference oracle passed CI. These tests establish a source baseline, not complete Next parity. D1 is closed following PR #162 merge (49839e7f9a58627fc91c9125429f294e58818571); the user authorised the initial D2 money/date utility slice under DEC-051.



## 12. Executable D1 reference-oracle test evidence — 24 December 2026

A test-only legacy calculation oracle lives at `frontend-next/src/transactions/legacyDomainOracle.test.ts`. It is not imported by application runtime code. Its nine focused tests cover:
1. Account projection across income, expense, investment, both transfer legs, Lending principal/repayment, Pool funding, Cash adjustments, historical exclusion and date-effective filtering.
2. Cash Wallet opening-date activation and explicit pre-opening inclusion/exclusion.
3. Invalid-date account references being surfaced as undated and excluded from the account as-of amount, while explicitly excluded records are skipped.
4. Dedicated Lending Pool opening balance, legacy opening-fund exclusion, Account/Cash funding, Pool-funded lending/repayment and adjustments; legacy-only opening-fund fallback.
5. Lending interest cent-rounding, 0.5-month input, stored due, actual interest received and pending amount.
6. Same-day event-bucket evaluation excluding the old candidate version during an edit.
7. Future-dated income and outflows affecting the projected balance on their effective date without changing today's balance.
8. The legacy Lending quirk that undated repayments are included in the interest-position aggregate; this is recorded as a compatibility anomaly, not an endorsement of undated records.
9. Recurring partial-payment two-decimal accumulation and the existing 0.005 completion tolerance.

**Observed CI result:** PR #162 head commit `ca3cb8b747b89db1d8491c05bd3d65cc3439fbd6`, Frontend Next verification run #142, completed successfully. TypeScript typecheck, ESLint, unit tests and production build all passed. The full suite reported **7 test files and 76 tests passed**, including all nine D1 reference-oracle tests.

**Preview checks:** Cloudflare Pages preview builds for `mymoney-staging` and `mymoney-next-staging` both completed successfully for commit `ca3cb8b`. These are PR previews; no production Pages deployment was requested or performed.

**Worker preview check:** the automatic Workers Builds check attempted `npx wrangler preview` and failed before deployment because the existing Worker configuration has no `previews.d1_databases` block for the DB binding. No Worker source, Worker configuration, bindings, D1 database or Cloudflare setting was changed. The failed check does not represent a successful Worker deployment.

This is executable evidence that the source-derived reference fixtures and the existing Next test suite run cleanly. It is **not** evidence that the not-yet-implemented Next financial-domain projection matches the legacy oracle. Differential parity tests must be added when the relevant D2 functions exist. Backup import/export, account-deletion UI and timezone-adapter scenarios remain specifications until there are corresponding application adapters/commands to exercise.


## 13. D1 fixture-matrix disposition and closure review — 24 December 2026

The 17 documented fixture rows have been reviewed against the inspected legacy source families and the current Next implementation boundary. They divide into three groups:

| Fixture rows | Disposition | Required phase |
|---|---|---|
| D1-S05, D1-S12, D1-S14, D1-S15, D1-S16 plus the additional same-day, undated and future-date oracle cases | Source calculations are represented by the test-only oracle where executable today. Literal expected results are now available for differential comparison. | D1 reference baseline; D2 must add differential tests against its pure functions. |
| D1-S04, D1-S06 | The account-reference registry is source-mapped, but the complete deletion guard/command does not yet exist in Next. | Add executable dependency-guard tests when the account command is implemented; no orphaning or silent deletion. |
| D1-S01, D1-S02, D1-S03, D1-S07, D1-S08, D1-S09, D1-S17 | Field and export contracts are documented, but the Next legacy adapter/import/export paths do not yet exist. | Preserve as acceptance fixtures for the compatibility/import/export work; do not claim current implementation coverage. |
| D1-S10, D1-S11, D1-S13 | Date-only/UTC and malformed-date source behaviour is mapped. The reusable Next date adapters do not yet exist. | Add executable adapter tests with D2 date utilities; include Asia/Kolkata local-midnight boundaries. |

### 13.1 D1 exit assessment

The source-discovery deliverables are now present:
- Account/Transaction and cross-family financial field inventory.
- Account reference registry and explicit gaps in legacy/Next deletion guards.
- Legacy backup/import and CSV/PDF export contracts.
- Date-only effective-date versus UTC timestamp mapping.
- Money, Lending-interest, Pool and recurring precision/rounding observations.
- A 17-row acceptance fixture matrix plus a nine-test executable, test-only legacy calculation oracle.
- Successful typecheck, lint, test and build evidence for the current test branch.

**D1 is closed.** PR #162 merged to staging-next as 49839e7f9a58627fc91c9125429f294e58818571. The user then authorised the initial D2 money/date utility slice under DEC-051. Differential tests against new domain projections remain a D2 requirement as those functions are introduced; no real-data migration or production integration is implied.


## 14. D1 closure and D2 hand-off — 24 December 2026

PR #162 merged successfully to staging-next as 49839e7f9a58627fc91c9125429f294e58818571. The 17-case matrix was classified, and the nine-test legacy reference oracle passed in CI. D1 is closed as a source-discovery phase; this does not mean the entire FM-01E product module has achieved feature parity. The user explicitly authorised D2 after the merge. D2 begins with pure integer-paise money primitives and date-only calendar utilities. No UI integration, persisted-data migration, real financial data, backend integration or production change is authorised by this phase approval.

## FM-01E-09 — deletion-reference coverage checkpoint — 25 December 2026

The account-reference registry is pure discovery and does not itself choose a delete/reassign/archive policy. The current Next UI blocks deletion when any supplied live reference is returned. FM-01E-09 adds workspace integration coverage for every currently live supplied family, including transfer destination, Cash adjustments, reconciliation snapshots, Lending loan funding, nested repayments, Account-funded Pool funds and retained Cash-review wallet references; it also verifies the Cash-sourced Pool exception. Recurring-template and payment-commitment adapters remain registry-only because those collections are not yet integrated into the Next workspace. The legacy guard on `main` also does not check those two collections. Preserve this as an unresolved compatibility issue until canonical Next integration and a deliberate legacy-compatible guard are delivered.

## PR #205 exact-head verification — 25 December 2026

PR #205 is open as a draft against `staging-next`; no merge or production release is implied. Final head: `3ce241c30a4ca5aac50a00233e44b0294827da22`. GitHub Actions run #560 (ID `51771072665`) passed TypeScript typecheck, ESLint, all unit tests and production build. The exact same head deployed successfully to isolated Pages previews: `https://b901a8db.mymoney-staging.pages.dev` (deployment `b901a8db-d594-4cf7-a4b1-a79619df7062`) and `https://8e5700e5.mymoney-next-staging.pages.dev` (deployment `8e5700e5-5c3b-4e89-ae2b-1cd951d5c877`). The initial test attempts exposed test-selector ambiguity only; selectors were corrected and the final exact-head run is green. Two automatic Cloudflare Workers Builds checks for unrelated Worker services failed; they are separate from the frontend Actions workflow and Pages deployments. PR #205 changes only tests and documentation; no Worker source/configuration, D1, OAuth, Drive, production service, real data, app runtime or financial rule is changed. User staging acceptance and explicit merge approval remain pending.

## PR #205 staging acceptance — 25 December 2026

The user reviewed the exact-head isolated staging previews `https://3f1f73aa.mymoney-staging.pages.dev` and `https://a06dc675.mymoney-next-staging.pages.dev` and explicitly confirmed **Passed**. This closes the user staging/device acceptance gate for PR #205 head `718e1c64980fa06b0be2a21856faa514ff463089`. GitHub Actions run #564 passed typecheck, lint, unit tests and build; both Pages previews succeeded. The two unrelated Cloudflare Workers Builds checks failed and are not frontend or Pages failures. PR #205 remains open and unmerged; explicit merge authorization is still required. Production remains untouched. FM-01E remains In Progress; recurring-template and payment-commitment deletion-reference gaps remain open, and FM-01F remains blocked.


## PR #205 merge reconciliation — 25 December 2026

This entry supersedes the earlier PR #205 checkpoints above that describe the PR as draft/open/unmerged, staging acceptance pending, or explicit merge approval pending. The user reviewed the isolated staging previews and explicitly accepted them (**Passed**), then authorized merge. PR #205 was successfully merged into `staging-next` only. Final PR head: `08e76e3206fcf4ac01814fc30b5a1c51df860303`; merge commit: `2c88af501c81743c2b9efdaf1e48de5505cda1af`. GitHub confirms `staging-next` points to that merge commit. The PR adds workspace-level regression coverage for live account-deletion reference families and is test-only; it changes no runtime behaviour, financial rule, schema, persisted data, Worker, D1, OAuth, Drive, production service, or production `main`. The four GitHub Actions checks (TypeScript typecheck, ESLint, unit tests, production build) passed on the exact PR head. The two automatic Cloudflare Workers Builds failures were for separate Worker services and are not frontend Actions or Pages test failures. The accepted previews were `https://3f1f73aa.mymoney-staging.pages.dev` and `https://a06dc675.mymoney-next-staging.pages.dev`. The final documentation-updated head was separately deployed to the two Pages projects; its deployment state is tracked in the PR conversation and must not be conflated with the earlier accepted code preview.

Recurring-template and payment-commitment references remain unresolved until their canonical Next collections and linked workflows are integrated. FM-01E remains **In Progress**; FM-01F remains blocked. No production release is implied.
