# FM-01E — Financial Domain & Ledger Foundation

**Status:** Approved architecture baseline; D1 and D2 closed; first D3 pure account-posting projection merged via PR #168 (`84a5f1bb01b1f156c770b760801b3aee3b63280e`). Workspace/UI integration and cross-module posting compatibility remain later gates. See [D3 account-posting projection](FM-01E_D3_ACCOUNT_POSTINGS.md).
**Date:** 24 December 2026
**Target branch:** `staging-next`
**Design branch:** `docs/fm01e-financial-domain-ledger-design`
**Baseline:** `d998724768afeb5d88e8732cb5c123c89e48df1c`
**Legacy reference:** `main` at `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`
**Related requirements:** DEC-036, FM-01E Transactions & Accounts, Legacy Feature Parity Audit — 24 December 2026.

## 1. Purpose and boundary

Define a framework-independent financial domain and balance-derivation foundation for the existing My Money Next programme. The immediate product module remains **FM-01E Transactions & Accounts**. This design does not reorder the approved roadmap or authorise early implementation of Personal Lending, Recurring, Investments, Wealth, Budgets or Goals.

The objective is one consistent interpretation of each financial event across Account balances, Cash Wallet, Lending Pool, Activity, Dashboard, reconciliation, reports and audit. A financial event must affect each relevant balance exactly once. UI components must not implement their own financial arithmetic.

This proposal is deliberately limited to domain boundaries, source records, derived balance effects, mutation safety, compatibility and a staged implementation sequence. It does not authorise:
- application code or schema changes;
- real financial data, production storage or data migration;
- API, Worker, D1, OAuth, Google Drive or backup integration;
- Cloudflare or production configuration changes;
- a change to any legacy financial rule;
- PR merge or production release.

## 2. Verified baseline and evidence

### 2.1 Repository state

- `staging-next` is at `49839e7f9a58627fc91c9125429f294e58818571` after documentation-only PR #162.
- PRs #153 and #154 are merged; there are no open PRs at the time this design was prepared.
- Production `main` remains separate and is not a development target.
- Latest verified legacy source reference for the FM-01E account/transaction scope is `main` commit `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`.
- Current Next data remains synthetic-only in origin-scoped browser storage. It is not a production-data migration target.

### 2.2 Current Next implementation inspected

- `frontend-next/src/transactions/ledger.ts`: Account and Transaction types, sample records, basic balance calculation, transaction validation and update/delete helpers.
- `frontend-next/src/transactions/store.ts`: schema-version-1 workspace envelope, localStorage load/validation, accounts/transactions/cash adjustments/reconciliations/audit collections, and a shared commit path.
- `frontend-next/src/transactions/TransactionsWorkspace.tsx`: presentation and workspace interactions (must remain a consumer of domain operations, not a second financial rules engine).
- `docs/FM-01E_TRANSACTIONS_ACCOUNTS.md`: current FM-01E scope, legacy source map, invariants, acceptance criteria and known deferrals.
- `docs/FM-01E_STORAGE_AUDIT_DESIGN.md`: synthetic staging persistence and atomic audit design.
- `docs/LEGACY_FEATURE_PARITY_AUDIT_2026-12-24.md`: complete source-level feature inventory and legacy behaviour baseline.

The current Next ledger is intentionally partial. Its balance function handles opening balances and basic Income, Expense, Investment and Transfer transactions. It does not yet derive all legacy effects from lending principal/repayments, Lending Pool funding/movements, historical Cash treatment or linked recurring records. The current transaction creation helper also contains a fixed date cutoff and an outgoing insufficient-balance rejection. Both require explicit source-to-source parity review. DEC-050 now approves a date-effective warning-and-confirmation rule; the fixed date cutoff remains a separate open decision.

### 2.3 Evidence limitations

This is a source/document review, not a runtime certification. No new app tests, browser tests, deployment or live financial calculations were run for this design. The exact legacy branches for historical inclusion and Lending Pool repayment destination must be re-traced in the implementation slice before coding.

## 3. Proposed domain boundaries

Keep financial rules in plain TypeScript modules with no React, DOM, localStorage, network or Cloudflare dependencies. UI, persistence and external integrations call domain operations through explicit interfaces.

| Layer | Responsibility | Must not do |
|---|---|---|
| Domain records | Typed source records and relationships | Render UI or read browser storage |
| Domain calculations | Money, dates, interest, balance and validation rules | Persist or mutate records |
| Financial-effect projection | Derive balance effects from source records | Become a second manually edited source of truth |
| Application commands | Validate a requested action, prepare one consistent next state and audit | Contain screen-specific arithmetic |
| Repository/storage adapter | Load and atomically persist a versioned workspace | Redefine financial rules |
| Read models/selectors | Account balances, statements, Activity and summaries | Independently recalculate financial meaning |
| UI | Forms, previews, confirmation and accessible presentation | Directly mutate ledger records or calculate balances |

Suggested code boundaries (names are proposals, not committed files):

```text
frontend-next/src/domain/
  money.ts
  dates.ts
  records/
    account.ts
    transaction.ts
    cash-adjustment.ts
    reconciliation.ts
    lending.ts              # added when its approved module is implemented
    recurring.ts            # added when its approved module is implemented
  calculations/
    account-postings.ts
    account-balance.ts
    lending-interest.ts     # added with Lending domain implementation
    lending-pool.ts         # added with Lending domain implementation
  commands/
    account-commands.ts
    transaction-commands.ts
  projections/
    activity.ts
    account-statement.ts
    financial-health.ts
frontend-next/src/application/
  workspace-repository.ts
  workspace-commands.ts
  selectors.ts
frontend-next/src/transactions/   # existing UI/workspace; migrate incrementally
```

Do not create empty modules or perform a broad folder refactor solely to match this sketch. Introduce only the boundaries needed by the next tested slice.

## 4. Source records and canonical ownership

Persist the user-editable/source records once. Other views are projections of those records.

| Record family | Canonical owner | Balance meaning |
|---|---|---|
| Account / Cash Wallet | Accounts domain | Opening balance and account-level postings |
| Income / Expense / Investment / Transfer | Transactions domain | Ordinary account cash movements and classifications |
| Cash adjustment | Accounts/Cash domain | Physical cash correction; not income or expense |
| Reconciliation | Accounts domain | Observation of actual vs calculated balance; never a posting |
| Lending loan / repayment | Personal Lending domain | Principal receivable and repayment effects, with destination-specific cash effects |
| Lending Pool movement | Lending Pool domain | Funding, principal lent, collected repayment and adjustment movements |
| Recurring template / occurrence | Payments & Recurring domain | Planned obligation until an actual payment is recorded/linked |
| Investment holding / valuation | Investments domain | Invested basis and valuation; contribution cash movement is recorded once |
| Liability / actual balance update | Wealth & Liabilities domain | Outstanding obligation and dated factual updates; estimates remain labelled |
| Budget / Goal | Planning domains | Limits and targets only; no direct cash posting |

The canonical owner controls create/edit/delete rules and linked-record lifecycle. Activity, Dashboard, reports and statements display source records and derived events; they must not create duplicate financial records just to display them.

A future module may link an existing transaction to an occurrence or receipt. The link must identify the authoritative record and must not cause the same payment to be posted twice.

## 5. Proposed derived financial-effect model

### 5.1 Source records first; postings are derived

For review, adopt a **derived-posting projection** as the preferred design:
- source records remain the persisted business records;
- pure, deterministic adapters translate each source record into zero or more signed balance effects;
- account and pool balances are sums of opening positions plus applicable derived effects;
- postings are rebuilt from source records and can be compared in tests;
- a cached projection, if later needed, is disposable and rebuildable, never an independent editable source of truth.

This is a proposal requiring review. Do not persist a second manually maintained ledger alongside the source records unless a later performance requirement demonstrates the need and an explicit consistency/recovery design is approved.

### 5.2 Posting shape

A derived posting should carry enough context to explain and trace the effect:

| Field | Purpose |
|---|---|
| `postingKey` | Deterministic identity from source type, source ID and posting leg |
| `sourceType` / `sourceId` | Exact source record that produced the effect |
| `effectiveDate` | Local calendar date on which the effect applies |
| `ledgerAccountId` | Account or Lending Pool receiving the effect |
| `amountMinor` | Signed amount in the currency's minor unit |
| `effectKind` | Income, expense, investment contribution, transfer, lending principal, repayment, pool funding, cash adjustment, etc. |
| `balanceScope` | Account, Cash Wallet or Lending Pool projection to which it belongs |
| `historicalTreatment` | Explicit inclusion/exclusion/review state where legacy behaviour requires it |
| `displaySource` | Human-readable source label for Activity and statements |

Posting keys must be stable and deterministic. Generating the same workspace twice must produce the same posting set. A linked source record must not create duplicate posting keys or duplicate cash effects.

### 5.3 Core account effects

- Opening balance becomes effective from the account's opening date.
- Income increases the receiving account once.
- Expense reduces the paying account once.
- Investment contribution reduces the selected cash/bank account once; it is not also counted as a second expense.
- Transfer produces exactly two effects: source decrease and destination increase. It is not income or expense.
- Cash adjustment changes the Cash Wallet balance in its recorded direction and is not income or expense.
- Reconciliation produces no posting.
- Lending principal and repayment effects come from the canonical Lending records, not from duplicate editable Activity transactions.
- A linked interest-income record must preserve the legacy relationship and contribute the interest cash effect exactly once. The implementation must determine whether its posting is cash-affecting or classification-only from the actual repayment destination and legacy data model; never assume both paths should add cash.

### 5.4 Lending Pool and repayment destination

The Lending Pool is a separate internal cash ledger, not a bank account and not the user's Cash Wallet.

The eventual Lending adapter must distinguish:
- own bank/Cash funding into the pool (internal transfer, not expense);
- principal lent from the pool (pool cash decreases; borrower receivable increases);
- principal and interest collected back into the pool (pool cash increases according to the recorded receipt);
- repayments received directly into a bank account or Cash Wallet;
- interest-income classification and its linked Income record;
- historical/non-balance-affecting entries;
- explicit pool adjustments and dated reconciliations.

A repayment received into the pool must not also increase a bank/Cash account unless the source record says that was the destination. A linked interest Income record must not duplicate the cash receipt. The exact legacy mapping for pool receipt, interest destination and historical flags is a mandatory discovery gate before implementing the Lending adapter.

## 6. Balance projections and financial invariants

### 6.1 One authoritative projection

Provide pure selectors such as:
- `accountBalance(accountId, asOfDate, workspace)`;
- `accountBalanceBreakdown(accountId, asOfDate, workspace)`;
- `lendingPoolBalance(asOfDate, workspace)` when the Lending domain is implemented;
- `accountStatement(accountId, fromDate, toDate, workspace)`.

Every UI surface consumes these selectors. Do not separately calculate balances in Account cards, Activity, Dashboard, reports or reconciliation dialogs.

### 6.2 Invariants

1. Every real-world cash movement is represented once for each actual cash destination/source.
2. A transfer decreases one ledger and increases another by the same amount; combined cash is unchanged.
3. Income and Expense classifications do not duplicate principal, repayment or recurring-linked cash effects.
4. Investment contributions reduce cash once; investment basis increases once; valuation is not added as cash.
5. Lending principal is a receivable movement, never income or expense.
6. Principal repayment reduces receivable; the cash effect follows the recorded destination.
7. Interest received is income; actual receipt history is immutable when correcting original principal.
8. Pool funding is an internal movement, not household expense or income.
9. Historical inclusion is explicit and date-aware; no automatic relinking or inferred flags.
10. Reconciliation is a snapshot, never a balance-changing posting.
11. Budgets and goals are planning records; editing them moves no money.
12. A linked transaction/occurrence/repayment has one authoritative owner and one cash effect.
13. Account deletion is blocked while any source record references it, including future Lending, Pool, Recurring and other linked records.
14. Audit events describe mutations but never affect balances.
15. All derived views agree for the same workspace and as-of date.

### 6.3 Date and money precision

- Use local calendar dates for financial effective dates; do not parse a date-only value as a UTC instant and accidentally move it to the previous/next day.
- Use explicit timestamps for audit ordering only.
- Centralise currency parsing, validation, rounding and formatting. Preserve the legacy rule for each calculation; Lending interest is specifically rounded to paise.
- DEC-049 selects integer minor units (paise for INR) for new domain calculations, with explicit decimal-safe adapters around existing rupee-number records. This does not authorise changing persisted representation. Adapters must reject sub-paise precision, malformed/non-finite values and unsafe amounts rather than silently round, truncate or coerce. Preserve family-specific legacy rounding; there is no universal rounding policy.
- Never infer missing dates, accounts, destinations, historical flags or principal/interest splits.

## 7. Command and atomic mutation lifecycle

All balance-affecting operations should pass through one application command boundary:

1. Read the last committed workspace snapshot.
2. Validate the requested action against canonical domain rules and all linked records.
3. Build a candidate next snapshot without mutating the committed one.
4. Derive affected postings and before/after projections.
5. Validate global invariants, references, totals and duplicate posting keys.
6. Create the user-facing audit event(s) with record context and changed fields.
7. Persist the complete versioned workspace and its audit events in one storage write.
8. Publish the new snapshot to subscribers only after persistence succeeds.
9. On any failure, keep the old committed snapshot and show an actionable error.

For a linked multi-record operation (for example, editing a loan and its derived pool/interest state), the complete change must be atomic. Do not save the primary record first and repair linked records later.

Audit events, reconciliation snapshots and read-model caches are not financial postings. Audit CSV should retain the established user-friendly grouping and avoid raw IDs/JSON/unchanged fields/duplicate linked rows.

## 8. Validation, history and safe correction

- Keep validation pure and testable; UI field validation should mirror, not replace, domain validation.
- Preserve record IDs during edits. A correction must update the canonical source record and recompute projections; it must not create a compensating transaction unless that is the documented legacy accounting model.
- No-op saves produce no audit event or balance movement.
- Generic edit/delete must reject system-managed or linked records where the owning module controls them.
- Account deletion checks all references across all record families, not only ordinary transactions.
- Historical records retain their explicit include/exclude treatment. Ambiguous or malformed legacy records are surfaced for review; they are never silently assigned a default.
- Data Health must be able to report missing references, invalid dates/amounts, duplicate linked records and mismatched derived effects without auto-deleting or silently correcting data.
- Any safe correction preview shows the old/new value, derived balance impact, linked records affected and the exact confirmation required.

## 9. Persistence and compatibility

The current FM-01E browser-local store is synthetic-only and schema version 1. This design does not authorise real-data migration or a production storage change.

For subsequent synthetic staging iterations:
- retain a single versioned workspace envelope for related source records and audit events;
- use explicit schema migrations only when a field mapping, unknown-field policy, rollback path and tests are documented;
- preserve unknown/unrecognised records for recovery rather than silently dropping them;
- do not replace malformed data with fixtures or clear browser storage;
- do not split a linked financial mutation across independent localStorage keys;
- keep domain calculations independent of the storage adapter.

Any future production migration requires separate design, approval and isolation verification. No production API, Worker, D1, OAuth, Drive backup or Cloudflare configuration is in scope.

## 10. Staged implementation sequence within the approved roadmap

This is a proposed dependency sequence **inside FM-01E**; it does not reorder canonical roadmap feature IDs.

| Stage | Scope | Exit evidence |
|---|---|---|
| D1 | Resolve source-to-domain mapping for every FM-01E record/field, legacy balance branches, historical Cash flags and open behaviour decisions | **Closed:** PR #162 merged; 17-case matrix classified; nine-test reference oracle passed CI |
| D2 | Add central money/date utilities and pure typed domain functions without changing UI behaviour | **Closed:** PRs #163–#165 merged; closeout PR #167 merged; no UI or persistence integration |
| D3 | Derive account postings for opening balances, Income, Expense, Investment, Transfer and Cash adjustments | **First pure slice merged:** PR #168; exact-head CI run #175 passed; matching Pages preview deployed successfully. Workspace/UI integration and cross-module compatibility remain open |
| D4 | Integrate projections into Account list/detail, Activity, reconciliation and audit | All screens show the same balance; edit/delete and failure rollback tests pass |
| D5 | Add compatibility contracts/fixtures for Lending, Lending Pool, Recurring and historical Cash links without prematurely implementing those modules | Cross-module fixture tests prove no double counting and account-reference guards |
| D6 | Restore full FM-01E linked activity, deletion protection, Data Health and remaining export parity as scoped and dependency-approved | Full FM-01E parity matrix, regression and user staging acceptance |

Later modules must reuse the same domain contracts. Do not implement the Personal Lending principal-edit enhancement (EN-P4-01) as a form-only feature; it depends on an approved Lending domain adapter and balance projection.

## 11. Decisions requiring review before implementation

The following are intentionally **proposals/open questions**, not approved product changes:

1. **Derived postings vs persisted ledger:** review whether deterministic derived postings are sufficient for current scale and audit requirements. Preferred proposal: derive from canonical source records and persist only source records/audit.
2. **Money representation — resolved by DEC-049:** new domain calculations use integer minor units (paise for INR), with explicit decimal-safe adapters around existing rupee-number records. No storage migration is approved.
3. **Insufficient balance:** resolved by revised DEC-050. Check the date-effective balance and require explicit confirmation if the transaction would make it negative; future transactions use the projected balance on their effective date, including previously recorded future activity. Historical corrections remain possible with confirmation.
4. **Future transaction dates:** recheck legacy validation and replace the current fixed cutoff only after the intended rule is established and covered by tests.
5. **Historical Cash treatment:** map every legacy flag and branch exactly; preserve unresolved/ambiguous records for review.
6. **Lending Pool and interest linkage:** identify the precise receipt destination and linked Income balance effect before writing the adapter.
7. **Account deletion:** define a complete reference registry across all future record families; deletion must remain blocked if any reference exists.
8. **Schema evolution:** design additive, non-destructive version changes only; real-data migration remains out of scope.

## 12. Required acceptance scenarios

At minimum, the domain test suite must cover:
- opening balance effective date and transactions before/after opening date;
- income, expense and investment contribution;
- same-day and cross-month transfers, distinct source/destination and combined-cash invariant;
- Cash Wallet vs bank Account payment mode;
- dated Cash adjustment and reconciliation non-mutation;
- historical Cash included, excluded and unresolved/review-required states;
- lending principal from bank, Cash and Pool; partial principal repayment; interest-only receipt; partial interest, pending interest and advance credit;
- repayments to bank, Cash and Pool without double counting linked Income;
- historical lending records excluded from current balance;
- pool funding, lending, collection, adjustment and dated reconciliation;
- recurring full/partial payment linked to Activity, edit/delete rollback and next-due pointer behaviour;
- investment contribution and valuation without double-counting in Wealth;
- account deletion blocked by each source-reference family;
- invalid/missing dates, accounts, destinations, IDs, amounts and malformed legacy fields;
- no-op edit, failed persistence, audit atomicity and deterministic rebuild;
- same balance result in account list, account detail, Activity, Dashboard and reports for the same as-of date.

The first FM-01E implementation slice should only claim the scenarios within its approved scope. Future-module scenarios remain contract/fixture tests until their module is implemented.

## 13. Review checklist

Implementation and phase gates:
- [x] Confirm this remains subordinate to the canonical roadmap and FM-01E scope.
- [x] Approve canonical source-record ownership and deterministic derived projections (DEC-048).
- [x] Resolve internal money representation and date-only compatibility constraints (DEC-049 and D1 audit).
- [x] Close D1 source mapping through merged PR #162.
- [x] User authorised the initial D2 money/date utility slice after PR #162 merged.
- [x] Complete D2 utility, typed-contract and validation CI/PR reviews; D2 closeout PR #167 merged.
- [x] Obtain separate approval before first D3 account-posting projection work (DEC-054).
- [ ] Implement and test revised DEC-050 date-effective warning/confirmation and separately re-trace legacy future-date validation.
- [ ] Map historical Cash and Lending Pool/interest linkage from source.
- [ ] Confirm account-reference/deletion strategy for future linked modules.
- [ ] Review field-by-field compatibility and rollback requirements.
- [ ] Convert the accepted design into small implementation PRs with exact tests.
- [ ] Obtain separate user approval for implementation; staging acceptance and merge approval remain separate gates.

## 14. Change log

- 24 December 2026 — Initial proposed design prepared after PR #154. Documentation only; no product behaviour, schema or implementation decision is approved by this draft.


## 15. Approved architecture decision — 24 December 2026

**DEC-048 — Approved:** Canonical business/source records are the sole persisted source of truth. Account, Cash Wallet and Lending Pool postings and balances are deterministic projections derived from those records. My Money Next must not maintain a second independently authoritative or user-editable persisted ledger.

This resolves only the architecture choice described in Section 3. A derived projection may be computed on demand or cached only when the cache is disposable, rebuildable and never treated as authoritative. Mutations must still go through validated domain commands against canonical records, with linked effects and audit capture handled atomically.

The following remain unresolved and require separate decisions or source mapping: date-only and future-date validation; exact historical Cash inclusion/link mapping; Lending Pool and linked interest-income effects; complete account-reference/deletion registry; schema evolution and migration. Money representation is resolved by DEC-049 and insufficient-balance handling by revised DEC-050. No application implementation, data migration, backend/Cloudflare change or production integration is authorised by DEC-048.

### Supersession of earlier proposal wording

The Section 11 item “persisted ledger vs derived postings” and the Section 13 checklist item asking the user to review the derived-posting architecture are resolved by DEC-048. Other open decisions and all implementation gates remain in force. Earlier descriptions of the whole document as “proposed for review only” are historical as to the architecture choice; the remaining design is still a proposal pending the open decisions.

### Change log

- 24 December 2026 — DEC-048 approved source records as canonical truth with deterministic derived ledger projections. No code or schema changed.
## 13. Approved money representation — DEC-049

The user approved integer minor units for internal financial-domain money representation, with compatibility adapters for existing rupee-number records.

- Use integer minor units for domain calculations and derived posting amounts (paise for INR).
- Parse rupee-denominated input using decimal-safe conversion; do not rely on naïve binary floating-point multiplication as the conversion contract.
- Convert values for legacy reads, UI display, exports and existing interfaces through explicit adapters with tests.
- Validate internal values as finite safe integers. Reject or explicitly handle values outside the supported range; never silently truncate or coerce.
- Preserve the exact meaning and value of existing persisted records. This decision does not authorise rewriting the legacy schema, bulk conversion, data migration or changing the current persisted representation.
- Define and test round-trip behaviour for supported values and preserve the existing currency precision.
- Discover and preserve each legacy business rule's rounding boundary (including lending interest and percentage calculations). DEC-049 does not choose new interest, tax, allocation or date rules, nor does it approve rounding differences.

### Required implementation evidence

Before this decision can be considered implemented, provide:
1. Decimal-safe rupee-to-minor-unit and minor-unit-to-rupee adapters with boundary and round-trip tests.
2. Safe-integer/range validation and explicit handling of unsupported precision.
3. Fixtures proving existing rupee-number records retain their original meaning through read/write-compatible adapters.
4. Differential tests showing legacy calculations and outputs remain equivalent wherever the old rule is being preserved.
5. A separately reviewed migration/compatibility plan before any persisted schema or data format changes.

DEC-049 is a representation decision only. It does not authorise financial behaviour changes, schema migration, production data access, backend integration or implementation in a particular PR.
## 14. Approved date-effective insufficient-balance warning — DEC-050

The user approved a revised rule on 24 December 2026. This supersedes the earlier same-day approval that allowed ordinary transactions to create negative balances without confirmation.

- Before saving an ordinary Expense, Investment contribution or Transfer, calculate the source account's balance immediately before the transaction on its effective date.
- If the transaction would make that date-effective balance negative, show a clear warning with the available balance, transaction amount and resulting projected balance. Require explicit user confirmation before saving.
- For future-dated transactions, include all already-recorded income, expenses, investment contributions and transfer legs effective on or before that future date. A future expense may be saved without warning when projected funds on that date are sufficient, even if today's balance is lower.
- For past-dated transactions and historical corrections/imports, evaluate the historical date-effective balance and retain an explicit confirmation path when the record would make it negative. Never silently discard genuine corrections.
- Keep today's actual balance distinct from future projected balances. Recalculate affected projections when transactions are created, edited or deleted.
- Evaluate transfers as balanced source/destination legs and count each leg exactly once.
- Preserve all other validation: valid positive amounts and dates, account existence/eligibility, required fields, valid transfer destination and distinct source/destination, and all other established legacy rules.
- Personal Lending Pool over-lending/over-withdrawal remains a strict domain safeguard; confirmation must not bypass it.
- Keep canonical source records under DEC-048. Do not create compensating transactions or silently alter amounts.

### Required implementation evidence

1. Today-dated expense exceeding available balance: warning appears; no save without confirmation.
2. Confirmed exceptional transaction: saves only after explicit confirmation and shows the resulting negative balance clearly.
3. Future expense with sufficient future income already recorded: accepted without an insufficient-balance warning even if today's balance is lower.
4. Future expense before a future income date: warning appears if the projected balance would be negative.
5. Multiple future incomes, expenses and transfers: chronological projections are correct and each transaction is counted once.
6. Past-dated transaction and historical correction/import: date-effective warning and explicit confirmation path work without losing the record.
7. Editing/deleting an earlier transaction recalculates later actual/projected balances and warning outcomes.
8. Transfer source and destination projections remain balanced; invalid/same-account transfers remain rejected.
9. Invalid amounts, dates, missing/ineligible accounts and Lending Pool over-lending/over-withdrawal remain blocked.
10. Today's actual balance is never replaced by a future projected balance in account summaries.

DEC-050 defines the product rule only. It does not authorise implementation, production integration, schema/data migration or changes to unrelated validation and domain rules.


## D1 source-mapping result — 24 December 2026

The read-only account/transaction source mapping is recorded in [FM-01E D1 Legacy-to-Domain Source Mapping](FM-01E_D1_LEGACY_DOMAIN_MAPPING.md). It confirms that legacy account balances derive from more than ordinary transactions: opening positions, Income/Expense/Investment, both transfer legs, historical Cash treatment, Lending principal/repayments, Lending Pool funding and Cash adjustments. The legacy ordinary save path accepts valid future dates and has no general insufficient-balance rejection; revised DEC-050 adds date-effective warning/confirmation. Current Next has a fixed future-date cutoff, an insufficient-balance rejection, a basic non-date-parameterised balance selector and UI-side Cash adjustment arithmetic. D1 source mapping is closed by PR #162 and its nine-test reference oracle. Remaining import/export, account-deletion and date-adapter scenarios are future acceptance tests; they do not block the initial D2 money/date utility slice. No production data or backend integration is authorised.


## D1 follow-up source trace — 24 December 2026

The read-only follow-up mapping is recorded in [FM-01E D1 Follow-up — Historical Cash, Adjustments, Reconciliation and Lending Links](FM-01E_D1_CASH_LENDING_RECONCILIATION_MAPPING.md). It traces explicit historical Cash link-only/link-and-include metadata, Cash adjustment lifecycle, account and Pool reconciliation snapshots, Lending principal/repayment/linked-interest atomicity, Pool movement destinations and date-only same-day ordering for DEC-050.

Architecture constraints confirmed by that trace:
- Keep historical Cash treatment on the canonical transaction/repayment record; linked repayment interest Income must carry matching treatment.
- Cash adjustments are canonical source records consumed by the shared account projection. Reconciliations are snapshots only and never create postings.
- Lending repayment principal and linked interest Income are distinct effects, but one atomic command and audit group.
- Account/Cash receipts affect the actual receiving account; Pool receipts affect only Pool by principal plus interest.
- The legacy model has date-only effective dates, not durable intra-day ordering. DEC-050 checks use all other already-recorded events on/before the candidate date and exclude the old candidate during edits.

D1 source tracing for these named paths is complete at the inspected source snapshot. The remaining gate is the complete field/reference inventory and executable fixture plan, including account deletion dependencies, import/export, timezone and malformed legacy values. This is not runtime parity evidence and does not authorise D2/D3 code, schema/data migration or production integration.


## D1 schema, references and compatibility audit — 24 December 2026

The D1 follow-up is recorded in [FM-01E D1 Schema, References, Import/Export and Date Audit](FM-01E_D1_SCHEMA_IMPORT_DATE_AUDIT.md) and was closed by PR #162. It confirms the Account/Transaction field map and missing typed metadata in Next, incomplete account-deletion guards, legacy JSON backup/import contract, distinct transaction/Lending/Pool/audit CSV outputs, and separation between date-only effective dates and UTC audit instants.

The design must preserve unknown/optional source fields and linked IDs through adapters and typed updates. It must not interpret a report CSV as a restorable backup or convert date-only financial dates through UTC. DEC-049's integer-paise representation does not authorise a global rounding rule; the legacy balance formula has no explicit per-event rounding and family-specific tolerances remain to be preserved and tested.

D1 is closed following PR #162 merge (49839e7f9a58627fc91c9125429f294e58818571). The fixture matrix is classified and the nine-test reference oracle passed CI. The user authorised the initial D2 money/date utility slice under DEC-051; see FM-01E_D2_MONEY_DATE_UTILITIES.md.

## D2 implementation checkpoint — typed source-record contracts

PR #163 merged to `staging-next` (merge commit `62069a8842fecc77cfd83305d16513b67515608c`) with pure integer-paise money and date-only utilities. PR #164 merged as `e888dbab9808fa216267bbe73fd36417890e5d74`, adding standalone typed views and compatibility adapters for Account, Transaction, Cash Adjustment and Reconciliation source records. The adapters retain raw source fields and report invalid values without coercion; linked/historical metadata and optional-field presence are preserved. PR #165 merged to `staging-next` as `7984786991147a310ddb1be3e9f626f298c21e78`, adding pure structural validation with exact-head CI and Pages preview passed. No workspace/store integration, schema change, financial posting, balance calculation, UI behaviour or data migration is included. D2 remains in progress; D3 is not started.


## D2 continuation checkpoint — pure record validation — 24 December 2026

PR #163 (money/date primitives) and PR #164 (typed source-record contracts/adapters) are merged to `staging-next`. The next authorised D2 slice is pure, non-mutating structural validation over Account, Transaction, Cash Adjustment and Reconciliation domain records (DEC-053). It may report hard errors and review warnings, but must preserve malformed raw source data, historical unlinked records and unknown legacy kinds for review. It must not auto-correct or infer missing fields.

**D2/D3 boundary:** This slice does not derive account postings or balances, implement DEC-050 command confirmation, integrate with the workspace store/UI, or alter persistence. Section 10's D3 account-posting projection stage remains a separate approval gate. Any future D2 calculations must remain standalone pure functions and must not become application read models or posting integration without the relevant gate.


## D3 follow-up checkpoint — DEC-050 pure assessment — 24 December 2026

PR #170 adds a pure, non-mutating date-effective assessment for outgoing ordinary transaction candidates. It reuses the D3 account-posting projection, includes all previously recorded events through the candidate effective date, excludes the old candidate ID for edits, follows the D1 same-day date-bucket rule and evaluates transfers atomically. It returns explicit ready, confirmation-required, review-required or invalid outcomes. This is a domain assessment only; no save command, confirmation UI, workspace/store integration or runtime DEC-050 enforcement is included. PR #170 merged as `bb580c4ef2f7d7064095b06262d57b6485a59cbc`; DEC-056 separately authorises the command/UI integration proposed in PR #171. Broader Lending/Pool/Recurring compatibility remains separately gated.


## D3 DEC-050 command integration checkpoint — 24 December 2026

PR #170 merged the pure, non-mutating date-effective assessment. DEC-056 authorises a staging-only application-command/UI integration, proposed in PR #171. The command uses the assessment before saving ordinary Expense, Investment and Transfer records, requires explicit confirmation for a negative source projection, and re-assesses immediately before the confirmed write. It uses existing typed adapters and source records; it does not persist derived postings or replace today's account summary with future projections. Malformed relevant records must block the decision for review. Lending/Pool/Recurring adapters, schema/data migration and production integration remain separately gated.


## D3 Lending and Lending Pool projection checkpoint — 24 December 2026

DEC-057 authorises the pure Lending/Pool projection slice now under open PR #174. The implementation is documented in [D3 Lending and Pool projection](FM-01E_D3_LENDING_POOL_POSTINGS.md). It extends D3 with loss-preserving loan/repayment and Pool source adapters, account-side principal/funding effects, Pool-side funds/lending/repayment/adjustment effects, and exactly-once linked interest matching. It does not persist postings or integrate the workspace/store/UI. Recurring, account deletion/reference guards, schema/data migration and production integration remain outside this slice.

The open PR is ready for review; exact-head CI is pending (the current head/run are tracked on PR #174) and staging acceptance has not started. Do not treat this checkpoint as completed parity or merge approval.


## Dashboard consumer contract — 24 December 2026

PR #184 consumes the existing WorkspaceSnapshot through a pure Dashboard selector and the approved D3 account/Lending/Pool projection. This is a read-model consumer only: no duplicate arithmetic, second source of truth, saved posting cache, command path or source mutation is introduced. The Dashboard deliberately labels tracked account balances rather than net worth; investment holdings and liabilities are not available from this workspace snapshot. Missing Budgets/Goals/Recurring/portfolio/liability sources are represented as unavailable, not simulated. Changes to this contract require the same DEC-036 parity and explicit financial-rule approval gates as the underlying module.
