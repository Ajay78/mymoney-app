# My Money — Feature Register

**Purpose:** Track agreed feature scope and evidence-based delivery status. The Product Roadmap defines direction and sequence; this register tracks core delivery; the Enhancement Backlog holds optional future improvements.

## Status definitions

- **Not started** — agreed work has not begun.
- **In progress** — implementation or validation is underway.
- **Completed** — agreed core scope is merged to `main`; acceptance criteria, scenario tests and regression checks pass; limitations and references are recorded.
- **Blocked** — a dependency, decision or defect prevents safe progress.

Backlog enhancements do not reopen or block a Completed feature unless they expose a defect, missing core requirement, financial-accuracy issue or data-safety risk.

## Mandatory modernisation parity standard (DEC-036)

FM-01 is a UI/UX and technical modernisation of the existing product, not a feature-reduction rewrite. Current `main` is the functional reference. Every module must maintain a legacy capability inventory and classify each item as Preserve, Improve, New, Change (explicit user approval required) or Deferred (reason and revisit milestone required). A module cannot be marked complete while existing capabilities are unaccounted for. UI completion, a successful build or a happy-path demo alone is not parity evidence. See [Section 14 of the Frontend Modernisation Plan](FRONTEND_MODERNIZATION_PLAN.md#14-product-preservation-and-module-delivery-standard-dec-036) and the mandatory PR template.

## Latest delivery checkpoint — 27 December 2026

FM-01H H1 Investments and H2 Loans & Liabilities are merged and user iPhone-accepted. The active workstream is **FM-01K Integration & Release**. PRs #278/#279 (protected workspace/passkey routes, staging Worker dispatcher and Secure Access UI) are merged to `staging-next`; the dedicated staging Worker is deployed, D1 migrations 0001–0006 are applied, and the staging owner/passkey credential/session state is verified. PRs #280–#283 (frontend sync adapter, authenticated workspace discovery, atomic settings, connected sync runtime) are merged to `staging-next` in dependency order using merge commits. Their exact-head frontend/Worker checks passed before merge. Merge commits: #280 `0d0f7165b537afb72d59f7d7af95b12db86d7c38`; #281 `a304cab27cbc1237f01a4b83a10fdb131a0a63fc`; #282 `ea68ff4a9faa97101a9d81da1ce9559cae40730f`; #283 `37c7e2f13363ad64d12ce24bf0be1df9f724dff5`. Migration 0007 remains unapplied; a post-merge duplicate TypeScript import was corrected in `891b3ef23b46da6f0a821c7d40286eb75ad71fdd` and Pages Preview deployment `c1f392d5-cdb3-4a3a-9da6-bfe9d2885a6a` passed build/deploy. Live browser API verification, iPhone sync acceptance, PWA offline shell, legacy migration/reconciliation and rollback remain open. No personal financial data has been imported or synced; production and legacy remain untouched.

## Active roadmap register

### Highest-priority programme

| Feature ID | Feature | Core scope / acceptance criteria | Status | Implementation / validation |
|---|---|---|---|---|
| FM-01 | Premium frontend and PWA modernisation (My Money Next) | Build a separate React + TypeScript + Vite frontend module by module; establish a premium design system; isolated staging and synthetic test data; preserve the production app and infrastructure; require full regression and explicit release approval before cutover. Detailed scope and gates: `FRONTEND_MODERNIZATION_PLAN.md`. | In progress | Foundation PRs #132–#140 and FM-01E slices #141–#151 are tracked in [FM-01 PR history and documentation audit](FM-01_PR_HISTORY_AUDIT.md). Recent FM-01E staging feature slices #215–#226 are reconciled in [FM-01 PR history and documentation audit](FM-01_PR_HISTORY_AUDIT.md): Activity date grouping and filter controls, transaction-form hierarchy, account search/sorting and purpose selection, and account-activity history/search/details/date/direction improvements. PR #226's final head `ae383c78cb89684b7887cac924cb2233876004c` passed CI and user staging acceptance. Current enhancement PR #227 is open against `staging-next` for smart Activity filters and period insights. Validated feature head `5b6cbadf8d619ebe3a21527349091806e79f5b68` passed GitHub Actions run `51814125912` (typecheck, ESLint, 258 tests across 25 files and production build) and exact-head Next Pages deployment `https://feat-activity-smart-filters.mymoney-next-staging.pages.dev`; user iPhone acceptance remains pending. FM-01E remains In Progress: full legacy parity, historical correction/import workflows, linked recurring effects, complete Data Health, backup/recovery and module-wide regression remain open. All Next workspace data remains synthetic and browser-local; no production `main` merge, backend integration or cutover has occurred.

**Priority note:** FM-01 supersedes the former immediate next step while active. Existing P1–P6 statuses and evidence remain intact; unfinished legacy roadmap work is paused, not cancelled.


| Feature ID | Feature | Core scope / acceptance criteria | Status | Implementation / validation |
|---|---|---|---|---|
| P1A | Account reconciliation | Select account and statement date; enter actual statement/physical balance; calculate app balance on that date; show difference and transparent breakdown; preserve history; never silently alter transactions. Test historical dates, transfers, lending/pool movements, empty and legacy records, and difference signs. | Completed | Merged to `main` via PR #83 (merge commit `80cbefd647db06e3cfd809197cc48bfc8fda9a51`). Staging sample dataset/safeguards merged via PR #84 (merge commit `08a39e1d4d57692eaba7c553d8c62b9ad33a8df6`). Inline JavaScript syntax and calculation scenario checks passed; user confirmed staging testing completed. Known limitations: opening balance has no effective date and is treated as baseline; undated/invalid-dated balance-affecting records are excluded from historical calculation and flagged. Optional improvements remain in Enhancement Backlog; they do not block core completion. |
| P1B | Duplicate transaction detection | Identify likely duplicates using multiple signals; show both records; allow keep/edit/explicit removal; dismiss false positives; never auto-delete. Test near-matches and legitimate repeated payments. | Completed | Merged via PR #85 (merge commit `24fa458956671d33d8855f4d339967905a9bce16`). Includes reviewable candidate pairs in existing Data Health, confidence/reason explanation, Edit A/B, confirmed Delete A/B, and persistent Keep both decisions. Exact/near-match, different-account, recurring-payment and linked-lending scenario checks passed; inline JavaScript syntax validation passed. User confirmed staging tests for duplicate detection and all five actions. No automatic deletion or merging. Optional confidence tuning and bulk review remain in Enhancement Backlog (EN-P1B-01, EN-P1B-02).
| P1C | Audit trail and safe corrections | Trace important edits/deletes and balance-affecting changes; record before/after values and timestamp, with optional reason support; audit data must not affect balances. Test linked repayments/interest records, transaction/account changes, reconciliation snapshots, legacy data and audit retention. | Completed | Merged to `main` via PR #94 (merge commit `1c389980b9dae9ef638f40c4a48daebdc3567911`). Adds an additive `auditLog` collection, read-only audit history in Data Health, 30-entry pagination through the 250-event retention window, readable changed-field summaries, a dedicated lending-repayment view grouping principal/interest with linked interest income, expandable technical snapshots, and compact CSV export of all retained events with record context and changed fields only. Inline JavaScript syntax and targeted helper/scenario checks passed. User confirmed all planned P1C checks completed successfully on production on 17 December 2026. Optional CSV presentation polish remains separate as EN-P1C-02 and does not block core completion.
| P1D | Phase 1 exit review | Validate P1A–P1C together; pass financial calculation and regression scenarios; resolve critical/high defects; update documentation. | Completed | Phase 1 exit review completed 17 December 2026. Automated checks: both inline scripts compiled with `new Function`; synthetic account balance and historical balance scenario (₹1,195 expected/actual) passed with income, expense, transfers, lending principal/repayment and Lending Pool funding; duplicate detection edge cases passed (same-account match, different-account exclusion, four-day exclusion, linked-lending exclusion, Keep Both suppression); audit retention capped at 250 events. User completed the combined iPhone staging regression using isolated sample data and confirmed all checklist items passed: reconciliation/history without transaction or balance mutation, duplicate review controls, audit history/CSV, lending and pool balances, dashboard/net-worth consistency, module loading, persistence and mobile usability. No unresolved critical/high defects identified in this review; no open PRs at review time. GitHub Pages deployment after PR #96 was verified successful (workflow run `50040129054`). Optional enhancements remain tracked separately and do not block Phase 1. |
| P2 | Proper Cash Wallet | Real cash balance/ledger; bank-cash transfers; income/expense/lending flows; dated opening balance; physical reconciliation; safe review of historical Cash labels; no double counting with Lending Pool. | Completed | Core Cash Wallet scope merged via PR #98 (merge commit `8888ae8a01ff5f344a6b5146538c0ade3d4efa7e`): wallet-linked income/expenses/lending, bank-cash transfers, dated opening balances, auditable physical-cash adjustments and individual historical Cash review. EN-P2-01 merged via PR #99 (merge commit `c02a169b4c26a8eab4d0e5dae0fa4a2753e5cb83`): compact **Link only** / **Link and include** choices, Link only default, balance preview and audit recording, including linked lending interest. Automated calculation/scenario checks and the complete combined staging/iPhone regression passed. On 17 December 2026, user confirmed all recent changes are working on production, completing the post-merge verification gate. No unresolved critical/high issues were reported in this review. Optional future improvements remain separate from the agreed core scope. |
| P3 | Complete loan management | Full agreed loan workflow: loan principal/disbursement and lender-confirmed outstanding balance; rate/type/revision history; EMI terms; actual principal/interest split; part-prepayments; clearly labelled projections; lender statement/repayment history and reconciliation. Preserve actual lender values and never infer principal/interest from an EMI amount. | Not started | On hold from 17 December 2026 because reliable lender repayment information may not be available and regular updates may not be practical. The user chose to wait until enough information is gathered rather than deliver a reduced/limited loan feature. Existing liability and EMI association remain in the app. Resume when full-scope calculations and scenarios can be validated. See DEC-018. |
| P4 | Personal Lending intelligence | Improve existing Personal Lending: borrower-wise statements; separate principal lent/recovered/outstanding and interest due/received/pending; flexible repayments without fixed expected instalments or due dates; per-loan monthly interest with partial/interest-only receipts; Lending Pool opening balance and reconciliation; traceable pool movement ledger linked to borrower events; exportable borrower and pool statements. Validate edit/delete consistency and ensure bank/cash, pool, receivables and interest are each reflected exactly once. A dedicated settlement workflow is deferred for now and is not a current core acceptance criterion (DEC-021). | Completed | P4A (PR #105), P4B (PR #107) and P4C (PR #109) are merged and production-verified. On 22 December 2026, the user confirmed all 22 integrated staging regression scenarios passed, covering Lending Pool balance/ledger consistency, historical exclusions, future-dated movements, funding, loan disbursement, principal/interest accounting, repayment edit/delete and rollback consistency, Bank/Cash Wallet treatment, multiple loans per borrower, borrower statements, PDF/CSV exports, audit history and Data Health. The user then confirmed production checks passed for Lending Pool balance/ledger, borrower principal and interest figures, repayment edits/deletions, borrower statements and Lending Pool exports. Phase 4 exit criteria are met. Dedicated settlement workflow remains deferred by user choice and is not a core blocker (DEC-021). See the Phase 4 exit review in `PRODUCT_ROADMAP.md`. |

| P5A | Recurring payment partial-payment lifecycle | For recurring Income/Expense occurrences, allow multiple actual payments with actual payment dates while preserving the scheduled due date; show paid and remaining amounts; keep the occurrence open and do not advance the schedule until fully paid; link exact matching existing transactions without duplication; keep occurrence totals and schedule state consistent when linked Activity transactions are edited/deleted; reflect the unpaid remainder in Calendar and cash-flow forecast. Investment SIP remains on its existing separate flow. No automatic deductions or automatic carry-forward to the next occurrence. | Completed | Implemented and merged via PR #120 (merge commit `7bc919bfadaa355848de7efc6f4206bf30ec8faf`). Staging scenarios passed, including partial/full payment, schedule advancement only on full payment, overpayment rejection, existing-transaction linking, linked transaction edit/delete recalculation and rollback, and Calendar/forecast outstanding remainder. User confirmed the updated Dashboard Upcoming payments distinction works in the iPhone Home Screen shortcut and confirmed post-merge production checks passed on 22 December 2026. Safari browser-only testing was not separately confirmed; the iPhone Home Screen shortcut was verified. |

## Existing baseline references

Do not backfill Completed status solely because a feature appears in the app or a historical PR exists. Verify current implementation, agreed scope, merged PR and acceptance/regression evidence first.

| Reference | Area | Evidence/status note |
|---|---|---|
| BASE-REC-01 | Recurring duration and Calendar occurrence lifecycle | PR #80 was reported merged on 17 December 2026. Treat as existing baseline; verify current `main` and acceptance behaviour before extending. Does not imply Phase 1 completion. |
| DOC-GOV-01 | Roadmap governance documentation | Proposed by this PR. Adopted through the project governance documentation PR; see the Decision Log for the governance baseline. |

## PR and change traceability

Every implementation PR must identify its Feature ID and, where relevant, Enhancement ID and Decision Log entry. It must record scope, changed files/systems, acceptance scenarios, syntax/calculation tests, mobile testing status, data-safety impact, limitations and documentation updates. Use `.github/PULL_REQUEST_TEMPLATE.md`.

Feature status is authoritative here. Roadmap wording about current status and immediate next steps must agree with this register. Open PRs do not change a feature's status to Completed. Older open PRs must be reviewed for relevance and conflicts before reuse; they are not automatically active roadmap work.

## Update protocol

For each status update record date, exact scope/criteria passed, PR and merge commit (only after verified merge), tests performed/not performed, known limitations/backlog IDs, and next roadmap task. Keep this register concise; do not turn every backlog idea into a mandatory acceptance criterion.


## FM-01E current delivery checkpoint — 23 December 2026

PRs #141–#151 have advanced the mock-only Transactions & Accounts workspace; PR #152 is a documentation-only historical reconciliation. The full chronological PR status, merge commits, unmerged proposals and scope summary are recorded in [FM-01 PR history and documentation audit](FM-01_PR_HISTORY_AUDIT.md).

- PR #147: Activity filters, search dimensions, clear-all, result count and deterministic ordering merged.
- PR #148: account details, Cash Wallet adjustments and non-mutating reconciliation merged.
- PR #149: isolated browser-local persistence/audit design merged.
- PR #150: versioned localStorage persistence and atomic audit capture merged as `6cdf624c87974ca162aca4c4dd13222aacc92660`.
- PR #151: readable audit history and Summary/Detailed CSV exports merged as `f43688e871a260ecfc77b5c6e7da30dae0d20f4e`. The user reported “Preview passed”; the matching merged staging deployment succeeded.

The stable staging alias is `https://staging-next.mymoney-next-staging.pages.dev`. PR #152 merged the programme documentation audit; it did not change application code. Production `main` remains untouched. Earlier paragraphs in this register that describe PR #147, #148, #150 or #151 validation as pending are historical pre-merge snapshots and are superseded by this checkpoint and the PR history ledger.

**Still open:** complete legacy parity inventory and accepted deferrals; actual Personal Lending/Recurring linked-record models and event views; lending-reference account deletion protection; historical unlinked Cash compatibility; full Data Health checks and safe review/correction workflows; audit rollback/restore; exports and cross-module regression not yet implemented in Next; Dashboard-ledger integration; and remaining device/viewport checks. Do not mark FM-01E complete or start FM-01F solely because these slices are merged.

## Legacy parity inventory checkpoint — 24 December 2026

The first source-level comparison of legacy `main` against current Next staging is recorded in [Legacy Feature Parity Audit](LEGACY_FEATURE_PARITY_AUDIT_2026-12-24.md).

- **Inventory:** completed for all existing product areas, including ledger/balance behaviour, Data Health, lending/pool, recurring/payment workflows, investments, wealth/liabilities, budgets/goals, Dashboard, Calendar, reports/exports and backup/recovery.
- **Parity:** not established. Dashboard is synthetic and not ledger-integrated; Accounts/Activity are partial; Data Health is only an audit-history slice; Personal Lending, Payments & Recurring, Investments, Wealth/Liabilities, Budgets, Goals, Calendar, Reports and Settings/Backups remain navigation placeholders.
- **Required preservation:** no legacy capability is approved for removal or simplification. DEC-036 classifications and module exit criteria remain mandatory.
- **Approved behaviour (DEC-050):** date-effective insufficient-balance warning and explicit confirmation; future-dated transactions use projected balances including previously recorded future activity. Implementation and parity tests remain outstanding.
- **Cross-module blockers:** full account balance effects, lending references in account deletion, historical Cash treatment, linked Lending/Recurring events, full Data Health/correction, backup/recovery parity and cross-module regression remain open.

FM-01E remains **In progress**. This audit does not mark a module complete, approve a deferral, authorise backend integration or permit production cutover.


**Personal Lending improvement intake (24 December 2026):** EN-P4-01 — editable original loan principal — is prioritised for design under DEC-046. This is a new improvement, not a legacy-parity requirement. Its detailed validation, balance/pool effects, interest treatment, atomicity and acceptance scenarios are in [FM-01 Personal Lending Design Notes](FM-01_PERSONAL_LENDING_DESIGN.md). Implementation is not yet authorised; P4's historical legacy delivery status is unchanged.


**FM-01E domain foundation design (24 December 2026):** A proposed framework-independent financial domain and derived-posting architecture is documented in [FM-01E Financial Domain & Ledger Foundation](FM-01E_FINANCIAL_DOMAIN_LEDGER_DESIGN.md). This is a planning artefact only; it does not change FM-01E status, acceptance evidence, product behaviour or implementation authorisation. The proposal's open decisions must be reviewed before code work.


## Architecture decision update — 24 December 2026

DEC-048 is approved: canonical source records remain the sole persisted source of truth; ledger postings and balances are deterministic derived projections, not a second independently authoritative ledger. This is an architecture decision within FM-01E, not a delivered feature or implementation approval. FM-01E remains **In progress** and all parity, validation and user-staging gates remain open. See the Decision Log and FM-01E Financial Domain & Ledger Foundation design.
## Architecture decision update — DEC-049

**FM-01E financial-domain foundation:** The approved internal money representation is integer minor units (paise for INR), with explicit decimal-safe compatibility adapters for existing rupee-number records. This is an architecture constraint, not delivered functionality. Mark no feature complete on this basis. Implementation remains gated on adapter tests, legacy calculation parity, and a separately approved schema/data migration plan if one is ever needed.
## FM-01E behaviour decision — DEC-050

DEC-050 now classifies insufficient-balance handling as **Approved behaviour, implementation pending**: evaluate the date-effective balance and require explicit confirmation before an ordinary transaction makes it negative. Future transactions use projected balances including previously recorded future income and outflows; historical corrections remain possible with confirmation. Keep unrelated validation and strict Personal Lending Pool safeguards. FM-01E remains In progress.


## FM-01E D1 discovery status — 24 December 2026

Accounts/Transactions source-level D1 mapping is documented in [FM-01E D1 Legacy-to-Domain Source Mapping](FM-01E_D1_LEGACY_DOMAIN_MAPPING.md). This is a discovery milestone only: FM-01E remains In progress and no application capability is marked complete from this work. The mapping records legacy date-effective balance inputs and current Next gaps, while preserving unresolved historical Cash, reconciliation and linked Lending/Pool items as open gates. No implementation or data migration is authorised by this documentation update.


## FM-01E D1 follow-up discovery — 24 December 2026

The second source-level mapping is documented in [FM-01E D1 Follow-up — Historical Cash, Adjustments, Reconciliation and Lending Links](FM-01E_D1_CASH_LENDING_RECONCILIATION_MAPPING.md). Historical Cash link treatments, Cash adjustments, account/Pool reconciliation snapshots, Lending principal/repayment/linked-interest atomicity, Pool destination effects and date-only DEC-050 same-day checks are now mapped from legacy source. This was a D1 source-discovery checkpoint. PR #162 subsequently completed and merged the compatibility inventory and fixture classification; D1 is now closed. The wider FM-01E parity requirements remain open. D2's initial money/date utility slice is authorised under DEC-051 and is in progress.


## FM-01E D1 compatibility audit update — 24 December 2026

The source audit [FM-01E D1 Schema, References, Import/Export and Date Audit](FM-01E_D1_SCHEMA_IMPORT_DATE_AUDIT.md) now records legacy Account/Transaction fields, missing Next linked metadata, account-reference dependencies, partial legacy and Next deletion guards, JSON backup/import compatibility, CSV export contracts, date-only/timezone behaviour and numeric conversion observations. These are discovery findings, not delivered features. No feature is marked complete; FM-01E D1 source audit is **ready for closure review**: field/reference mapping and the 17-case fixture disposition are documented, and the nine-test reference oracle passes CI. PR #162 merged to staging-next as 49839e7f9a58627fc91c9125429f294e58818571; D1 is closed. The user authorised the initial D2 money/date utility slice; implementation is in progress on a feature branch.


## FM-01E D2 implementation checkpoint — 24 December 2026

D1 is closed following PR #162. The user has authorised the initial D2 slice: pure TypeScript integer-paise money primitives and date-only calendar utilities. Implementation is in progress on feature/fm01e-d2-money-date-foundation. Scope is limited to domain utilities and tests; existing UI, ledger behaviour, storage/schema and production resources remain unchanged. Do not mark FM-01E complete; D3 account-posting projections and the wider parity gates remain outstanding.

## FM-01E D2 domain-record contracts checkpoint — 24 December 2026

PR #163 merged to `staging-next` (merge commit `62069a8842fecc77cfd83305d16513b67515608c`) with standalone integer-paise money and date-only utilities. PR #164 subsequently merged as `e888dbab9808fa216267bbe73fd36417890e5d74`, adding typed, read-only domain views and round-trip compatibility adapters for legacy Accounts, Transactions, Cash Adjustments and Reconciliation snapshots. PR #165 merged the pure-validation slice; see the D2 validation checkpoint below and the PR History Audit for exact-head evidence. PR #165 merged to `staging-next` as `7984786991147a310ddb1be3e9f626f298c21e78`. No UI, store, schema, posting/balance logic or production resource changes are included. FM-01E remains In progress; D2 is not complete.


## FM-01E D2 validation checkpoint — 24 December 2026

PR #164 merged to `staging-next` as `e888dbab9808fa216267bbe73fd36417890e5d74`, completing the standalone typed-record/legacy-adapter slice for Accounts, Transactions, Cash Adjustments and Reconciliation snapshots. The next D2 slice is pure structural validation of those typed records under DEC-053. It distinguishes errors from warnings, preserves unknown transaction kinds and historical unlinked transactions for review, and does not mutate or auto-repair records. Balance projections/postings remain D3 and are not included. No UI, store, schema, persisted data or production resource changes are authorised.


**FM-01E D2 pure-domain foundation closeout (24 December 2026):** D2 is complete for its approved pure-domain scope; closeout PR #167 is merged. PRs #163–#165 implement money/date primitives, typed source-record contracts and pure structural validators; PR #166 reconciles the verified merge record. This does **not** complete FM-01E or implement runtime balances, DEC-050 confirmation, store/UI integration or cross-module parity. See [D2 closeout](FM-01E_D2_CLOSEOUT.md).


**FM-01E D3 update — 24 December 2026:** D2 is closed for its approved pure-domain scope (PR #167). The first D3 pure account-posting projection merged to `staging-next` via PR #168 (merge commit `84a5f1bb01b1f156c770b760801b3aee3b63280e`). Exact-head GitHub Actions run #175 on `9182a2f8ec80bf642da64f8a3e5c3c3757702077` passed TypeScript typecheck, ESLint, unit tests and production build; Cloudflare Pages deployed that exact commit successfully at https://91191952.mymoney-staging.pages.dev. The implementation remains a pure projection: it does not integrate the workspace/store/UI, persist postings, implement Lending/Pool/Recurring, or enforce DEC-050 at runtime. The separate Worker build failed and was not deployed; no Worker or Cloudflare configuration was changed. See [D3 account-posting projection](FM-01E_D3_ACCOUNT_POSTINGS.md). FM-01E remains In progress and all parity/acceptance gates remain open.


**FM-01E D3 DEC-050 assessment checkpoint — 24 December 2026:** PR #170 adds a pure, non-mutating assessment of Expense, Investment and Transfer candidates against the D3 date-effective account projection. It includes already-recorded future events on/before the candidate date, excludes the old candidate ID on edits, treats same-day events as a date bucket and assesses transfer legs atomically. Outcomes distinguish ready, confirmation-required, review-required and invalid. PR #170 merged as `bb580c4ef2f7d7064095b06262d57b6485a59cbc`; it remains a pure decision/read model and does not itself deliver transaction save-path enforcement, confirmation UI or workspace/store integration. DEC-056 authorises the separate command/UI integration proposed in PR #171. FM-01E remains In progress.


**FM-01E DEC-050 command/UI integration — 24 December 2026:** PR #170 merged as bb580c4ef2f7d7064095b06262d57b6485a59cbc, adding the pure date-effective assessment only. Under DEC-056, PR #171 connected it to the staging Activity transaction save flow, including visible negative-balance warning, explicit confirmation, pre-save reassessment, future-date ordering, edit exclusion and review-required handling for malformed relevant history. It merged as `7f673e87bd97aead7a70c5338bc31e50776792e3`; exact-head CI passed and the user confirmed the warning behaviour works. Full FM-01E parity remains open. Current account summaries remain today's actual balances; no production or infrastructure changes are included. FM-01E remains In progress.


**FM-01E DEC-050 command/UI verification — 24 December 2026:** PR #171 connects the D3 date-effective assessment to the staging Activity save flow for Expense, Investment and Transfer. GitHub Actions run #197 passed typecheck, ESLint, unit tests and production build on exact head `440e9325b1eba0a1505b7bed5e824f7e6e8055cd`. The user tested the runtime preview deployed from `def2ac660134bdb5e5ff326da081d689059e18e7` at https://ea9230b4.mymoney-staging.pages.dev and confirmed the warning behaviour works; the exact PR head differs only by a test-only commit, so an exact-head Pages deployment is not claimed. PR #171 merged as `7f673e87bd97aead7a70c5338bc31e50776792e3` after exact-head CI passed and the user confirmed the staging warning behaviour works. DEC-050 command/UI integration is implemented in the staging mock workspace; FM-01E remains In progress pending historical correction/import, linked-module integration and full legacy parity.


**FM-01E D3 Lending/Pool projection and workspace update — 24 December 2026:** PR #173 (scope proposal) merged to staging-next as `8273d199e69e1b3c9abd69d047f25ffac0ca4f8f`; PR #174 (pure Lending/Pool projection) merged as `00ac592d94945b99a417b2694a71681de112218f`. PR #174 exact-head runtime checks passed on `30898337920c1a92807f4b2e083ac37ed3f57e5f` (run #232). PR #175 is the open staging workspace integration on `work/fm01e-lending-ui`, head `1c61a8cab36d837d73c0b465172246c5d0f4e529`; runtime checks passed on code commit `31d9129c917e27b2526d926f2b5d46a9a51e97f2` (run #240), and its exact-head preview is `https://6b5106e5.mymoney-next-staging.pages.dev`. User runtime/iPhone/Home Screen acceptance remains pending. PR #175 is not merged, and Lending/Pool are not complete; outstanding parity includes full interest-position calculations, PDF statements, Pool movement edit/delete, date-specific reconciliation, linked-account safeguards, historical Cash workflows and full regression. See [D3 Lending and Pool projection](FM-01E_D3_LENDING_POOL_POSTINGS.md) and PR #175.


**DEC-058 — product-wide experience modernisation (24 December 2026):** The user confirmed that migration's primary purpose is modernisation and UI/UX enhancement, informed by critical research into leading finance/fintech products. This is a product-wide design direction, not a request to reproduce legacy layouts. Preserve financial behaviour and module parity while rethinking information architecture, visual design and workflows. Competitive research, shared design-system foundations and Dashboard visual design are the first planning priorities. Detailed direction and gates: [My Money Experience Modernisation](MY_MONEY_EXPERIENCE_MODERNISATION.md). No module is marked complete and no specific financial-rule, schema, production or infrastructure change is authorised by this decision.


**DEC-058 research deliverable — Dashboard UX Blueprint (24 December 2026):** Competitive pattern research and the first Dashboard information-architecture proposal are documented in [DASHBOARD_UX_BLUEPRINT.md](DASHBOARD_UX_BLUEPRINT.md). Research covers Monarch Money, Copilot Money, YNAB, Revolut India and Groww. The proposed Dashboard layers financial position, monthly money flow, actionable attention, goals/budget progress and recent activity; iPhone-first and desktop-responsive behaviour are specified. The Lending experience recommendations are also recorded, but redesign is deferred until PR #175 user acceptance and core parity gaps are addressed/classified. This is design planning only; no runtime UI implementation or feature-completion claim is made.


## PR #175 staging delivery and user feedback — 24 December 2026

PR #175 (`feat: add Personal Lending and Lending Pool workspace`) is approved for a partial staging delivery, not full feature completion. The user reports that the staging implementation is working but has some issues. The issue details were not supplied as individually reproducible cases; they remain unresolved/unspecified and must be captured in a later defect-triage pass. Do not mark them fixed or infer the scope of the defects.

Delivered: More → Personal Lending navigation; borrower search and Active/All/Settled filters; create loan and edit borrower details/rate (original principal read-only); create/edit/delete repayments with linked interest Income updated in the same workspace commit; account/Cash/Pool modes; projection-derived Pool balance and initial funding/opening/adjustment/reconciliation create flows; borrower and Pool CSV; bounded audit labels; backward-compatible optional Lending/Pool collections in the browser-local v1 workspace envelope. Synthetic/browser-local staging only.

Evidence: exact PR head `1c61a8cab36d837d73c0b465172246c5d0f4e529`; GitHub Actions run #241 passed (typecheck, lint, tests and build). Exact-head Pages preview: `https://6b5106e5.mymoney-next-staging.pages.dev` (deployment `6b5106e5-b77f-43ea-83e9-fb7c01efe0bf`). User says it works with issues; this is not a claim that every scenario or device was tested. No individual defect details were provided.

Held for later: full interest-position/carry-forward and exact ±5-day/month-end parity; borrower PDF/full statements; Pool movement edit/delete and full audit rollback; date-specific reconciliation; all Lending/Pool account-reference deletion safeguards; historical Cash include/exclude workflows; full module/cross-module regression and responsive iPhone Safari/Home Screen/desktop acceptance. EN-P4-01 original-principal editing remains design-only and unauthorised. Keep FM-01/Personal Lending/Pool In progress; do not mark Completed. Follow-up must first capture reproducible issue details, then address defects and remaining parity in a separately scoped staging slice.

Merge boundary: merge this partial implementation to `staging-next` only. Production `main`, real financial data, Worker, D1, OAuth, Google Drive backup, Cloudflare configuration and production deployment remain untouched. No financial-rule change, schema migration or real-data migration is included.


## DEC-058 shared design-system foundation — 24 December 2026

The current staging design-system starter was audited in `frontend-next/src/design-system/`: semantic light/dark tokens; Button, Card, Badge, NavItem, TextField, EmptyState, LoadingState, ErrorState and Dialog; preview gallery and component tests. The product-wide component/token contract and financial patterns are specified in [DESIGN_SYSTEM_FOUNDATION.md](DESIGN_SYSTEM_FOUNDATION.md). This is design documentation only; runtime implementation remains separately gated. The next sequence is design review, a scoped staging implementation proposal for shared-system refinements, then the Dashboard wireframe/high-fidelity prototype. No feature is marked complete by this design specification.


### FM-01 shared design-system implementation checkpoint — 24 December 2026

The shared design-system foundation implementation is underway on the isolated branch `feat/shared-design-system-foundation`, following user approval. It extends the existing tokens and primitives, adds reusable presentational financial patterns, expands the mock-only showcase and adds focused component tests. It does not integrate patterns into Dashboard or financial workflows and does not change calculations, validation, navigation, persistence, schema or production infrastructure. See `DESIGN_SYSTEM_IMPLEMENTATION.md`. FM-01 and FM-01E remain In progress; design-system completion and Dashboard acceptance are not yet claimed. PR #179 is merged to `staging-next` as `aca425637d6c5d5ed8dfc57c81b778db8f135681`; its shared design-system foundation is available on the integration branch. PR #180 was subsequently merged to `staging-next` as `e9588a989e008080606f2a739179850e6162d1d8`; see the status reconciliation at the end of this register. Its code/test head `741ac747a790cf619f94f0a171a620fc1847b2f7` passed Actions run `51533653722` and deployed to `https://eac147db.mymoney-next-staging.pages.dev/?showcase=dashboard`. The user confirmed the preview and Light/Dark switch work on iPhone. At that historical checkpoint PR #180 was still open. It subsequently merged to `staging-next` at `e9588a989e008080606f2a739179850e6162d1d8`; full Dashboard parity and runtime integration remain out of scope.


## Dashboard prototype checkpoint — 24 December 2026

- Shared design-system implementation PR #179 is merged to `staging-next` (merge commit `aca425637d6c5d5ed8dfc57c81b778db8f135681`).
- Dashboard high-fidelity prototype is being delivered separately on `feat/dashboard-high-fidelity-prototype`; it is synthetic-only and not yet merged or accepted.
- Five blueprint layers are represented: financial position, monthly money flow, attention centre, goals/progress and recent activity.
- Runtime integration, financial calculations, navigation and persistence remain out of scope. FM-01 and Dashboard work remain In progress.


## EN-FM-UX-02 — Dashboard concept prototype — 24 December 2026 update

Historical checkpoint: PR #180 was open at the time of this entry; it subsequently merged to `staging-next` at `e9588a989e008080606f2a739179850e6162d1d8`. Module status remains In Progress. Revision 1 was superseded after user feedback that it looked too similar to the existing dashboard. Revision 2 changes the visual composition and hierarchy while preserving the approved five information layers and synthetic-only boundary. It does not establish runtime feature parity or authorize Dashboard integration, financial-rule changes, navigation, persistence, schema, backend, infrastructure or production changes. Exact-head CI, updated staging preview and device acceptance remain open. See DASHBOARD_PROTOTYPE.md and DASHBOARD_VISUAL_REVISION_2.md.

### EN-FM-UX-02 validation checkpoint — 24 December 2026

Superseded by the EN-FM-UX-02 Dashboard usability refinement checkpoint appended below. The prior preview URL was from the legacy Pages project and is not valid evidence for the Next frontend prototype.

## EN-FM-UX-02 — Dashboard usability refinement — 24 December 2026

Historical checkpoint: PR #180 was open at the time of this entry; it subsequently merged to `staging-next` at `e9588a989e008080606f2a739179850e6162d1d8`. Module status remains In Progress. The synthetic-only concept now has five-layer show/hide customisation with reset, a deterministic insight preview with its formula shown, selectable Quick Capture intent feedback without data entry/save, localised dynamic date text and balance masking that includes goal amounts. The insight is not AI-generated advice; no AI model, real financial records, persistence, backend, navigation or financial rules are involved. The correct preview project is `mymoney-next-staging` (root `frontend-next`); `mymoney-staging` is the legacy application project. Code/test head `c98f1b9d93bea2447ce21d2f7ff5da9daff830b2` passed Actions run `51531126791`; the code/test head was deployed and content-checked at https://f8f720f3.mymoney-next-staging.pages.dev/?showcase=dashboard; later PR commits only reconcile documentation. iPhone acceptance remains open. Do not mark Dashboard integration or product-wide modernisation complete.


### Dashboard prototype theme refinement — 24 December 2026

PR #180 now includes a preview-only Light/Dark theme switch following user feedback. Both palettes have deliberate surface, text, border and semantic-colour treatments; automated tests cover switching in both directions and accessible state. The setting is transient component state only. This does not complete a product-wide theme preference or theme persistence feature, and does not change the main application. Dashboard visual acceptance and iPhone validation were still open at that historical checkpoint; the user later confirmed the preview and theme switch on iPhone.


### Dashboard theme switch validation — 24 December 2026

The preview-only Light/Dark switch has passed automated tests and browser interaction checks in both directions. Exact code/test head `741ac747a790cf619f94f0a171a620fc1847b2f7` passed Actions run `51533653722` and was deployed successfully to `mymoney-next-staging` preview `eac147db`. Browser automation could not emulate the 375px iPhone viewport; device validation remains open. This does not complete the separate product-wide appearance preference.


### Dashboard theme device check — 24 December 2026

User confirmed the deployed preview and Light/Dark switching work on their iPhone. The preview theme interaction is accepted for this prototype checkpoint. This does not imply acceptance of full Dashboard feature parity, global theme persistence, or production integration. PR #180 was open at the time of this historical checkpoint; it subsequently merged to `staging-next` at `e9588a989e008080606f2a739179850e6162d1d8`.

## Product-wide scope clarification — 24 December 2026

FM-01 is explicitly a **whole-product modernisation programme**. Dashboard is the first visual milestone, not the only redesign target. All product areas in [Product-wide Modernisation Programme](PRODUCT_WIDE_MODERNISATION_PROGRAM.md) must receive a modern experience and full legacy-capability accounting: Dashboard; Transactions/Activity; Accounts/Cash; Budgets/Goals; Payments/Calendar/Recurring; Personal Lending/Lending Pool; Wealth/Investments; Loans/Liabilities; Analytics/Reports; Data Health/Audit/Corrections; Settings/Backup/Platform; and cross-cutting navigation/design system. Preserve canonical workstream IDs FM-01E–FM-01K; this clarification does not reorder or redefine them. Current implementation status remains as recorded in the dated Legacy Feature Parity Audit: many destinations are still placeholders and Dashboard is synthetic-only. Do not mark a module complete based on visual design, route presence or a prototype. Apply DEC-036 module gates and explicit user acceptance to every module.


## Dashboard route integration checkpoint — 24 December 2026

PR #180 already integrated the explicit showcase route in frontend-next/src/main.tsx. The route was re-verified at https://d7e4828f.mymoney-next-staging.pages.dev/?showcase=dashboard: concept route, Light/Dark, layout panel, Quick Capture selection/close and normal-root-route isolation passed. The extra App.tsx wrapper proposed in PR #181/#183 was redundant and has been removed. PR #183 is documentation-only and records DEC-059; PR #181 remains stale/open and must not be merged. Dashboard remains In Progress because live staging-workspace binding, data-source coverage, functional navigation handoff, responsive/accessibility regression and complete module acceptance remain open.


## Dashboard runtime integration checkpoint — PR #184 — 24 December 2026

PR #184 replaces synthetic Dashboard fixture values with a read-only model derived from the staging WorkspaceSnapshot and approved D3 account/Lending/Pool projection. It adds date-effective account balances, actual period flows, recent transaction/principal activity, Pool separation, honest unavailable states for unimplemented module sources, and Activity/Accounts handoff. Focused projection/UI tests are added. Exact-head Actions run 51540750890 is in progress; no latest-head deployment or acceptance is claimed. Dashboard remains In Progress. PR #183 is closed unmerged as superseded; PR #180 already provides the showcase route.


PR closure correction — 24 December 2026: PR #181 (stale route wrapper) and PR #183 (superseded documentation-only branch) are both closed unmerged. PR #180 remains the merged showcase-route implementation. PR #184 is the active Dashboard runtime integration PR.


### Dashboard exact-head verification — 24 December 2026

PR #184 code head 1fa8c70769d1fd68e2406806ecc4189b97fec115 passed Actions 51541341260 (typecheck, ESLint, tests, production build), Pages deployment ef349bc6-580a-40dd-817f-063fe96affda, and browser verification of seeded workspace values, missing-source states, Pool separation, no fixture leakage, hide/show, theme, layout, Quick Capture handoff and Activity/Accounts navigation. No records were written. User iPhone/Home Screen review and staging acceptance remain pending. PR #184 is open/unmerged; Dashboard is not yet promoted to the default route.



## Dashboard default Home integration candidate — 24 December 2026

PR #184 is merged to `staging-next` at `72f1043732d67707a38334427b1c30fe7a236471`; it delivered the read-only WorkspaceSnapshot-backed Dashboard but intentionally left it behind `?showcase=dashboard`. The user authorised a staging-only promotion candidate on `feat/dashboard-default-staging-home`: normal Home now selects the workspace-backed Dashboard, and a safe-area-aware mobile bottom navigation exposes Home, Activity, Accounts and More. The legacy mock Dashboard must not be shown as the default Home. This is a candidate branch, not merged or accepted. Require exact-head CI, deployed normal-root staging preview, real-route handoff checks, iPhone Safari/Home Screen and accessibility/responsive regression, then explicit user acceptance. Dashboard remains In Progress until all agreed feature-parity gaps are classified; the modernisation programme continues through FM-01E–FM-01K for every module.



### Dashboard default Home candidate — PR #187 verification — 24 December 2026

PR #187 exact head `a7824e3e0f2c724e5f7e8dc31bda54b8026fbe86` passed Actions run `51547119904` (typecheck, ESLint, unit tests, production build) and deployed successfully to the modern staging Pages project at https://32d93121.mymoney-next-staging.pages.dev/ (deployment `32d93121-a3a5-46bf-ae85-53432196c20b`). Browser verification `3e488c8e-aa96-4bdf-b598-5581d30f1b0a` verified the normal root route, workspace-backed figures/disclaimers, absence of old sample figures, period/masking/theme/layout controls, Quick Capture no-save handoff, and navigation among Home/Activity/Accounts/More. No records were changed. Actual iPhone 375px viewport/safe-area visual validation remains pending because the browser tool could not emulate that viewport. PR #187 remains open/unmerged; user iPhone review and explicit staging acceptance are required. Dashboard remains In Progress.


### Dashboard UX refinement — 24 December 2026

The Dashboard control hierarchy has been revised after user feedback: remove the three-dot overflow menu; keep the header to brand/staging context; place balance masking directly on the Financial Position card; expose layout controls through a labelled Customize action beside the Dashboard introduction. Appearance remains a preview-local toggle in the Customize panel until global Settings preferences are implemented. This is a UI-only change; data projections and financial semantics are unchanged.


### Dashboard-wide Hide/Show control — 24 December 2026

The privacy toggle is a Dashboard-level control, not part of Financial Position. Its placement is beside the introduction actions, in the order **Add a record → Hide/Show → Customize**. It remains available even when Financial Position is unchecked in Customize. When enabled, it masks every rendered monetary amount across visible Dashboard sections (account balances, money-flow totals/breakdown/insight and recent-activity amounts) while retaining dates, labels, descriptions, counts and percentage context. It is display-only: calculations, projections, source records and other modules are unchanged. Customize controls section visibility independently and must not reset the privacy state. The global preference is currently component-local preview state and is not represented as persisted or app-wide.


### Hide/Show refinement verification — 24 December 2026

The implementation commit `413b9794e2ca00b38964f0b17393efbdeed2f960` passed GitHub Actions run `51553474815`: TypeScript typecheck, ESLint, unit tests and production build all succeeded. The subsequent branch-head commits are documentation-only. The matching code was deployed successfully in Pages preview `https://c2314a9b.mymoney-next-staging.pages.dev/` (deployment `c2314a9b-3630-4bf9-ae96-39ffd9bb60e0`, commit `22e9aad4a5f8e1fc436a8dc4fa58659350047b41`). Browser verification run `eda99bd7-4ccf-4fea-8eba-5ae5a4b0d933` confirmed action order, masking of all visible monetary values, Hide/Show availability and operation with Financial Position hidden, independent section visibility/reset, and Quick Capture no-save handoff. No financial records were changed. The browser could not explicitly set a mobile viewport; actual iPhone Safari/Home Screen review remains pending. PR #187 remains open/unmerged pending user staging acceptance and explicit merge approval.


### Dashboard legacy-capability comparison — 24 December 2026

The earlier staging Dashboard preview exposed a six-month cash-flow chart, category spending breakdown, upcoming commitments, Financial Health panel, and a richer asset strip. These are tracked as parity follow-ups in EN-DASH-01 through EN-DASH-05. Their earlier displayed values were hard-coded illustrative fixtures, not canonical records; do not copy them into the workspace-backed Dashboard. The Dashboard milestone remains In Progress until capability parity is either implemented from canonical data or explicitly documented as deferred with its module dependency and revisit milestone.


### Dashboard UX follow-up — 24 December 2026

The Customize panel now has an explicit accessible close control and Escape-key dismissal. The privacy action label reflects the next action: **Hide amounts** while values are visible and **Show amounts** while values are masked. The Overall period heading reads "Your money, decoded" rather than the month-specific heading. These are display-only refinements and do not change data or financial rules.


### Dashboard follow-up UX verification — 24 December 2026

Current branch head `a30fc73f0dfd997aa7e0279d5161ab4e02b2ffe5) passed GitHub Actions run `51555383553`: TypeScript typecheck, ESLint, all unit tests and production build. A preceding intermediate run failed because the App-level accessibility test still expected the old "Hide balances" label; the assertion was corrected to "Hide amounts"/"Show amounts", and the final run passed.

Exact-head Pages preview `https://f53c1ee3.mymoney-next-staging.pages.dev/` deployed successfully (deployment `f53c1ee3-3e23-4770-a843-5eab25c52843`). Browser smoke run `eefe3bc3-7511-4644-bb9d-c9182d66e3d9` passed all four exact-head checks: Customize close button, Escape dismissal, dynamic privacy action label, and Overall-specific heading. A prior preview browser run `72dbac7f-fd5c-42b7-8aab-4a9a67e275ae` additionally verified Customize reopen/section toggles and no data mutation. Exact viewport dimensions could not be obtained; real iPhone Safari/Home Screen and safe-area review remain outstanding. PR #187 remains open and unmerged pending user acceptance.


### EN-DASH-01 / EN-DASH-02 — canonical Dashboard parity

**Status: Implemented and merged to `staging-next` via PR #188 (`4e0aeee8ec6d1ded572f03fe2f16785df920987d`).** The six-month trend is derived from valid dated canonical Income/Expense transactions, includes zero months and marks the current month partial. Selected-period categories derive from canonical Expense records, retain blank categories as Uncategorised, and disclose any mismatch against the Dashboard expense total. Both remain read-only and respect Dashboard-wide amount masking. Final verification head `a3cd482c9fb8340926fddf8a7c8d5bfa1ec09371` passed Actions run `51560753454` (TypeScript, ESLint, 160 tests, build). Browser preview https://4569ac3a.mymoney-next-staging.pages.dev/ passed run `18c46838-5a90-41b5-be21-3a36bf0ab8b0`.

### EN-DASH-01 / EN-DASH-02 final delivery — 24 December 2026

PR #188 is merged to `staging-next` after user staging acceptance. Exact reconciled-head Actions run `51562486118` passed TypeScript, ESLint, unit tests and production build. Exact-head modern staging Pages deployment succeeded at https://6317adcf.mymoney-next-staging.pages.dev. The features remain read-only, canonical-data-backed and subject to Dashboard-wide amount masking. Upcoming commitments, Financial Health, full asset context and further parity remain tracked separately; Dashboard is not declared wholly complete. No production `main` changes.


## FM-01E integrated Activity / Accounts layout checkpoint — 24 December 2026

The approved Activity/Accounts hierarchy is being implemented in the real `TransactionsWorkspace` rather than the isolated showcase: Activity shows canonical Income, Expenses and Invested summaries above the existing activity controls; Accounts shows total account balance first, then Add account, then the existing account list, with Cash Wallet distinct and included only in the supporting balance breakdown. PR #189 remains a synthetic prototype only. The separate integration PR must pass exact-head automated checks, normal-route staging verification and user iPhone visual acceptance. This is a presentation/derived-read-model slice only; it does not complete FM-01E parity or authorise financial-rule changes, production deployment or cutover.


### FM-01E integrated Activity / Accounts implementation verification — 24 December 2026

PR #190's final code head `be8915fff07e6fffecd01ff5e3c488fd6437cc96` passed exact-head Actions run `51568810595` (typecheck, ESLint, unit tests and production build) and deployed successfully to the authoritative `mymoney-next-staging` Pages project as deployment `a5813313-d51c-4c55-befb-1dd1e66d3d80`. Normal Activity and Accounts route content/DOM checks passed. Rendered visual inspection and user iPhone Safari/Home Screen acceptance remain pending; PR #190 is open/unmerged. Do not treat this slice as full FM-01E completion or as production acceptance.


### Shared design-system consistency — PR #190 initial implementation slice — 24 December 2026

Activity/Accounts now adopt the Home Dashboard's visual direction for palette, typography, cards, controls and mobile SVG navigation. This is not full product-wide design-system completion; subsequent module redesigns must apply and validate the same shared visual contract. Exact-head CI/deployment and user iPhone visual acceptance remain required for this PR.


### Shared app shell and global navigation — PR #190 — 24 December 2026

Home, Activity and Accounts now render within one App shell rather than separate route-level headers/navigation. The mobile primary navigation is fixed to Home / Activity / Accounts / More on every route. Other modules must use this same shell; module-local navigation may not duplicate or replace global navigation. Final responsive visual validation remains pending.


## FM-01E Activity & Accounts — source parity status — 24 December 2026

PR #190 is **Merged to staging-next** at `b3086f67f6d7f8ce6d28219a94032f445beffbfa`. It implements the integrated Activity period summaries and Accounts total-balance → Add account → account-list hierarchy. This is an implemented slice, not FM-01E completion.

The source-level audit in [FM-01E Activity & Accounts Parity Audit](FM-01E_ACTIVITY_ACCOUNTS_PARITY_AUDIT.md) records the remaining Preserve/Improve gaps: Lending-aware account deletion protection; complete date-effective account/reconciliation projections; historical unlinked Cash review and treatment choice; null/optional legacy field compatibility; Lending Activity/account-detail events; recurring-linked transaction lifecycle; complete audit/Data Health and export contracts. Full JSON backup/import is assigned to FM-01J and reports to FM-01I. Keep these statuses open; do not mark FM-01E complete or advance the canonical module sequence based on PR #190 alone.


## FM-01E-01 — implementation in review preparation

The feature branch `feat/fm01e-01-lossless-contracts-reference-registry` contains the first lossless workspace contract and account-reference registry slice. It supports null/absent opening dates and transaction account links, unknown fields and types, avoids posting unknown transaction kinds, preserves extra transaction fields through edits, and checks currently available Cash/Lending/Pool/account references before deletion. Future Recurring, commitment and Cash-review collection wiring remains open. Status: implemented on branch; CI/PR review pending.

 
**Exact-head verification update:** PR #192 head `dce16283c5b764e71f98044323a92c9822e663eb` passed the GitHub Actions “Frontend Next verification” workflow (run `51576644618`) on 24 December 2026: TypeScript typecheck, ESLint, unit tests and production build all passed. This confirms automated checks only; it is not a mobile visual acceptance or a merge.

## FM-01E-02 — unified account balance read model — 24 December 2026

**Status: Partial implementation in draft PR #194; not merged or user-accepted.** A workspace-facing pure selector adapts synthetic workspace Account, Transaction, Cash adjustment, Lending and Pool records and composes the existing D3 projections. Accounts overview totals and the date-specific balance used by reconciliation preview now use this selector. Tests cover ordinary flows, Lending principal, linked interest exactly once, Account-funded Pool movement, as-of dates and immutability.

**Not complete:** full differential legacy-oracle coverage, projection issue presentation, reactive updates after Lending/Pool mutations, performance review, all account-detail/reconciliation surfaces, correct `mymoney-next-staging` deployment and iPhone/desktop acceptance. FM-01E remains In Progress.

**Dependency/status correction:** PR #174 and #175 are merged to `staging-next`; PR #192, #193 and #194 remain open/unmerged. PR #194 is stacked on PR #192. The unknown historical transaction-kind posting conflict between PR #192 documentation and D3 code remains an acceptance blocker.


**Exact-head verification update — 24 December 2026:** PR #194 head `936b56c6ab16a065ac9554638d3c13e314d2f69d` passed GitHub Actions run `51582864514`: TypeScript, ESLint, unit tests and production build all succeeded. Cloudflare Pages project `mymoney-next-staging` deployed the same exact head successfully at `https://b3024a35.mymoney-next-staging.pages.dev` (deployment `b3024a35-fc52-41d4-ba99-91e06bbd403c`). The separate legacy `mymoney-staging` preview is not the review target. Worker build checks are unrelated to this frontend-only change and no Worker deployment is part of the PR. Manual iPhone review and user acceptance remain pending; PR #194 remains draft/open/unmerged.


**Final source-head verification update — 24 December 2026:** The latest source/test head is `ab94987b872589672bca7e08729bcd040a602473`. GitHub Actions run `51583496268` passed TypeScript, ESLint, unit tests and production build. Cloudflare Pages project `mymoney-next-staging` deployed that exact head successfully as deployment `7367c59e-9a11-4f2a-b4d1-9ae82e5743f1`, preview `https://7367c59e.mymoney-next-staging.pages.dev`; the deployment's build and deploy stages both report success. A read-only page fetch confirmed the app shell loads. Manual iPhone review and user acceptance remain pending; PR #194 remains draft/open/unmerged.


## Unknown historical transaction-kind compatibility correction — 24 December 2026

**Resolved against the legacy oracle; no new financial rule is introduced.** The exact legacy `main:index.html` implementation (`accountBalance` and `accountBalanceBreakdown`) treats every transaction kind other than `Income` and `Transfer` as an account outflow. The legacy breakdown explicitly adds the amount to `outflows` for every non-Income, non-Transfer kind. The current D3 `account-postings.ts` implementation already follows that same rule: unknown kinds are retained, posted as outflows, and surfaced with an `unknown-transaction-kind` review issue. This is the compatibility behaviour to preserve.

Correction to PR #192 wording: “unknown kinds are not interpreted as income or expense postings” was too broad and contradicted the legacy oracle. The accurate contract is: unknown kinds are preserved losslessly; they are not treated as Income or Transfer; for account-balance compatibility they follow the legacy non-Income/non-Transfer outflow treatment and are flagged for review. New transaction creation continues to reject unsupported kinds. Do not relabel the historical source record or silently map it to a supported kind.

Regression coverage must assert the outflow amount and review issue together. This resolves the acceptance blocker for this classification question only; it does not close the remaining FM-01E parity work or imply PR merge/user acceptance.


## FM-01E synthetic test workspace — 24 December 2026

A deterministic, synthetic-only FM-01E test workspace is now included on the unified account-balance branch through PR #193 consolidation commit `0eb7a6ec2a28d57429ce5121aabf1bb82c724fbf`. It is opt-in on allowlisted local/staging hosts and uses a separate browser-storage namespace. This is test infrastructure, not a user-facing financial feature and not a completion claim for FM-01E. Exact-head CI, preview and iPhone acceptance are pending.


## Personal Lending UX modernisation — 24 December 2026

Personal Lending / Lending Pool is receiving the same shared design-system treatment as Home, Activity and Accounts. This is a visual and information-hierarchy improvement to the already integrated workspace, not completion of FM-01G and not permission to change lending formulas or workflows. Implementation branch `feat/fm01g-lending-ux-modernisation` is stacked on open PR #194. Overview hierarchy, supporting metrics, shared App shell and responsive component styling are being updated. All legacy borrower, repayment, interest-link, Pool and CSV workflows remain required. Full interest-position, borrower PDF, Pool lifecycle, historical Cash, audit and account-reference parity remain open. See [FM-01G Personal Lending UX Modernisation](FM-01G_PERSONAL_LENDING_UX_MODERNISATION.md). Verification and user acceptance are pending.


## Cross-cutting shared shell consistency — 24 December 2026

In progress under PR #196. Fixes four user-reported product-wide consistency gaps: shared-design-system Lending forms; section URL/history and active More navigation for routes opened from More; global light/dark appearance across modules; and Dashboard Customise support for all ten More modules via a module launcher. UI preferences are isolated in local storage and do not alter finance records. This does not close FM-01G parity or authorise financial-rule changes. See APP_SHELL_THEME_CUSTOMISATION_UX.md. Exact-head verification and user acceptance pending.


**Verification checkpoint — PR #196:** Exact code head 3042f79f020cd6a839eaada2822b7a2ebf1f8de5 passed the isolated Pages TypeScript + Vite production build and deployment 4670814d-515e-4cfc-a37e-457335a3ce11. Read-only browser regression passed the module shortcuts/customisation, More active route, theme state toggle and shared Lending dialogs; no visible runtime errors or financial data mutation. Screenshot-based dark palette review, browser Back/Forward, Vitest/ESLint execution, iPhone and accessibility acceptance remain pending. PR remains open/unmerged.


### PR #196 user-review correction — 24 December 2026

The initial shared-shell implementation did not fully match the intended UX. Follow-up corrections are being made on the same staging PR: (1) use a 16px minimum for mobile editable controls to prevent iOS Safari focus zoom without disabling user zoom; (2) keep More as the final permanent tab, retain one contextual module tab immediately before it even while visiting More or another permanent tab, and replace that contextual tab only when a different More module is opened; module pages also provide a clear Back to More route; (3) improve dark-mode text contrast across secondary/helper content and Dashboard widgets; and (4) limit Dashboard Customise to independently configurable Dashboard widgets, including Past six months and Spending categories, not all More modules. See `APP_SHELL_THEME_CUSTOMISATION_UX.md` and DEC-061. These changes remain unmerged and staging-only; manual iPhone contrast/interaction review and automated tests are still required.


### Latest navigation and dark-mode review correction — 24 December 2026

- The four permanent destinations are ordered Home, Activity, Accounts, More, with **More always the final tab**.
- One contextual tab is retained immediately before More once a More module has been opened. Visiting More or another permanent tab does not remove it. Selecting it returns to that module.
- Opening a different module from More replaces the retained contextual tab; no additional tabs accumulate. The contextual tab uses that module's own assigned icon and label in both desktop and mobile navigation.
- Dark-mode Activity summary figures (Income, Expense and related values) must use the primary readable text token at full opacity; supporting labels use the readable muted-text token. The explicit summary-card contrast override is part of PR #196.
- These corrections supersede earlier PR #196 wording that described replacing the fourth navigation slot or rendering the contextual tab only while its module was active. They remain staging-only until exact-head build, automated tests, browser checks and user review are complete. No production or financial behaviour changes are included.


### Exact-head verification update — 24 December 2026

- PR #196 code head `ef4cad9fe11129f9f53b7b3adcfb9845808991e2` completed the Cloudflare Pages `npm run build` successfully (TypeScript project build + Vite production build) and deployed successfully to the isolated `mymoney-next-staging` preview: `https://90cb0ee3.mymoney-next-staging.pages.dev`, deployment `90cb0ee3-a721-448f-b5e9-57d916327cca`.
- Read-only browser regression on the earlier source-equivalent navigation build verified Home / Activity / Accounts / contextual module / More ordering, More-last placement, contextual tab persistence when visiting More, replacement by a second module, correct module-specific icon/label and no visible runtime errors. The automation rendered desktop only; iPhone bottom-tab behaviour remains for user review.
- The first dark-mode browser assessment reported Activity as light despite the theme switch state changing. The latest code now explicitly applies the design-system dark tokens at the shared App shell and gives Activity summary figures explicit high-contrast text. The latest visual contrast still requires confirmation on the preview and on the user's iPhone.
- Vitest and ESLint have not been executed; do not treat the successful production build as a substitute. PR #196 remains draft/open/unmerged. No production or financial data changes occurred.


### PR #196 merge record — 24 December 2026

PR #196 (shared shell, More-last contextual navigation, global appearance and Dashboard-only widget customisation) was approved by the user after staging review and merged into `feat/fm01g-lending-ux-modernisation` on 24 December 2026. Merge commit: `e868eb626921e57ebb2545d9499d9cc6444b37c4`. This is the intended stacked-PR integration into PR #195's feature branch; it is **not** a merge to `staging-next` or production `main`. PR #195 remains the next parent integration step, itself stacked on PR #194. The successful exact-head Pages build and preview review are recorded above; Vitest/ESLint and real-device mobile/theme acceptance were not claimed as automated checks. No financial data or financial rules changed.


## FM-01E / Lending consolidated staging merge — 24 December 2026

PR #192 and PR #195 are merged into staging-next in dependency order. Merge commits: #192 39613380edc098d0777a113adf08a962a85bb6df; #195 9e34d75468788c8579ef8eb4c6447d7888aec7f9. PR #193 and #194 were closed as superseded after their useful work was integrated into #195. The user confirmed the merged staging app is working. Production main remains untouched.

The consolidated staging baseline includes the lossless workspace contract/reference registry, unified account-balance projection, synthetic test workspace and Personal Lending/shared-shell integration. This does not close FM-01E or FM-01G parity; linked Activity/account-detail events, recurring lifecycle, full Data Health and export parity remain open.

## Consolidated FM-01E / Lending verification — 24 December 2026

Source/test head `bf577bd5bff4aa18942e347c42b771abaeb34dd7` passed GitHub Actions run `51600517102` (TypeScript, ESLint, all unit tests and production build). The fixture, unified account-balance projection, legacy-kind correction and Lending UX are present on PR #195. Current isolated preview and user acceptance remain pending; FM-01E and FM-01G are not marked parity-complete.


## FM-01E-04 historical Cash review — draft PR #197 — 24 December 2026

Implementation is in draft PR #197 on feat/fm01e-04-historical-cash-review. It restores explicit Link only / Link and include / Leave unlinked decisions for unlinked Cash transactions and Lending repayments; updates linked interest in the same atomic save; previews date-effective wallet balance impact; persists review decisions and audit history; and adds the review collection to account-deletion reference checks. Automated TypeScript, ESLint, unit tests and production build are being verified on the exact final head. The isolated mymoney-next-staging preview is deployed. Interactive browser/iPhone acceptance and user review remain pending. Do not mark FM-01E-04 complete or start FM-01F until the entire FM-01E parity gate is closed or gaps are explicitly accepted.


## FM-01E delivery checkpoint — 24 December 2026 (supersedes earlier PR #197 status)

PR #197 (FM-01E-04 historical Cash review) is merged into `staging-next` at `8b6628d985e4a86b58a7ef536c26d7fb147632c9`; the user confirmed the merged staging app works. Historical Cash review restores Link only / Link and include / Leave unlinked, linked-interest atomicity, date-effective preview, audit history and deletion-reference protection.

PR #198 is draft/open/unmerged and implements the next active parity requirement, FM-01E-05: canonical Lending principal events in Activity and account-detail history. It uses the existing Lending/Pool projection, preserves principal as neither Income nor Expense, excludes Pool events from account Activity, avoids linked-interest duplication and applies existing Activity filters. Synthetic tests and exact-head CI/Pages preview are pending. FM-01E remains In Progress; do not start FM-01F until all required FM-01E capabilities are complete or explicitly deferred with user acceptance. Production `main` remains untouched.


### FM-01E-05 scope refinement — account-funded Lending Pool contributions

PR #198 also surfaces account-funded Lending Pool contributions as account outflow events because the canonical projection includes these movements in the source account balance. Lending Pool-funded loan disbursements and Pool-directed repayments remain exclusively in the Pool view. Cash-funded Pool contributions without an explicit Cash Wallet reference remain unlinked; no wallet is inferred. This refinement supersedes any earlier sentence in the PR #198 checkpoint that broadly said all Pool movements are excluded from account Activity.

### PR #198 verification update — 24 December 2026

Exact source/test head `b071db67030183a22ec6462a9c600c44068882ab` passed GitHub Actions run `51630018159`: TypeScript, ESLint, unit tests and production build all succeeded. Cloudflare Pages project `mymoney-next-staging` deployed the same exact source/test head successfully as deployment `8d50416b-670c-4a2d-bf01-9d530605f35a`, preview `https://feat-fm01e-05-linked-activit.mymoney-next-staging.pages.dev`. Read-only fetch confirmed the app, isolated More/test-workspace route and Activity route render.

Interactive QA found the Test workspace panel, but the browser automation environment auto-dismisses the native `window.confirm()` dialog used by Load sample data. The synthetic fixture was not loaded, so the live Activity/account-detail fixture assertions and iPhone visual acceptance remain pending; do not claim those passed. The user can load the sample data and accept the native confirmation on the isolated `?testData=1` preview. No normal staging or production storage is touched. PR #198 remains draft/open/unmerged; `staging-next` and production `main` are unchanged.


## User staging QA findings — Personal Lending form and Cash Wallet — 24 December 2026

The user reported five acceptance blockers in the Next Personal Lending workspace: optional inputs are incorrectly browser-required; Lending Purpose lost the legacy dropdown values; Cash repayments fail account validation; opening a second loan leaves Principal lent disabled; and Lending's Cash option is not reliably bound to the canonical Cash Wallet account.

The corrective implementation is being carried on draft PR #198 only. It makes optional mobile/note fields optional, restores the legacy Purpose choices (Personal, Emergency, Business, Education, Other), clears stale loan/repayment IDs when resetting a new form, preserves the intended principal lock only while editing an existing loan, and synchronizes the selected account ID whenever Account/Cash/Lending Pool mode changes. Cash mode explicitly selects a workspace account whose type is Cash and labels it Cash Wallet; opening an existing Cash repayment with a missing historical account reference defaults the selector to the existing Cash Wallet without silently changing the saved historical record until the user saves. Regression tests cover optional-field validation, the Purpose options, second-loan principal availability and Cash Wallet selection.

These are form/parity corrections; no interest, principal, repayment, date, balance-affecting or Pool calculation rule is changed. Cash-funded Lending Pool contributions without an explicit Cash Wallet reference remain governed by the existing canonical projection contract and are not inferred as wallet movements. Exact-head CI, isolated Pages preview and interactive staging/iPhone acceptance must be rechecked after these changes. PR #198 remains draft/open/unmerged; staging-next and production main remain unchanged.


## Add-funds Cash Wallet correction — 24 December 2026

Follow-up staging QA found that the Lending Pool Add Funds form still exposed “My own cash” rather than the actual Cash Wallet. This was not merely a label issue: the old form saved Cash as an unlinked source and did not debit the user's Cash Wallet. The corrected form labels the source “Cash Wallet”, requires selection of the existing workspace account with type Cash, validates the amount against that wallet's projected balance, and saves its accountId. The canonical projection now posts both sides atomically: debit the selected Cash Wallet and credit the Lending Pool. A Cash source with an invalid/missing wallet reference is not silently linked. Historical legacy Cash Pool-fund records without accountId remain unlinked and retain their prior treatment; no wallet is inferred for old records.

Regression coverage added for UI selection/saving, canonical Cash Wallet debit, Pool credit, and preservation of legacy unlinked Cash records. This is a parity correction to the intended real-wallet linkage; it does not alter loan principal, repayment, interest, month-count, or Lending Pool over-lending rules. Exact-head CI, fresh isolated Pages preview, and interactive/iPhone acceptance remain pending. PR #198 remains draft/open/unmerged; staging-next and production main are unchanged.


## PR #198 final verification and staging merge checkpoint — 25 December 2026

PR #198 (FM-01E-05) exact implementation head `3d6fcc44af7380c000123adbad0195c4b808c6f7` passed GitHub Actions run `51717180480`: TypeScript typecheck, ESLint, all unit tests and production build succeeded. The exact head also deployed successfully to the isolated Cloudflare Pages project `mymoney-next-staging` as deployment `82217bb1-69d6-47f4-bbfc-573b27404a30`, preview `https://82217bb1.mymoney-next-staging.pages.dev`. Read-only smoke fetch confirmed the Personal Lending route renders. This smoke fetch did not load synthetic fixture data or prove all Activity/account-history scenarios; do not represent it as fixture-based acceptance. The user requested documentation and merge after reporting the staging check passed; the remaining scenario-level manual QA is not separately itemized as independently verified.

PR #198 is approved for merge into `staging-next` only. This does not authorize production `main`, Worker, D1, Drive, OAuth, API or real-data changes. The separate Cloudflare Worker build failure reported by the integration bot is outside this frontend-only PR (no Worker source is changed) and is not a successful Worker deployment. Keep FM-01E broader parity status open until its remaining explicitly tracked gaps are closed or accepted. Do not start FM-01F solely because this slice merges.


## FM-01E staging status reconciliation — 25 December 2026

PR #197 (FM-01E-04 historical Cash review) and PR #198 (FM-01E-05 Lending principal Activity/account-detail events and Cash Wallet funding correction) are merged into `staging-next`; the user confirmed the post-merge staging check passed. Merge commit `0499a759128066e3898c3b29b49dd09356d2d2aa` deployed successfully to the isolated `mymoney-next-staging` preview. Earlier entries describing PR #197/#198 as draft or unmerged are historical checkpoints and are superseded by this entry. FM-01E remains In Progress.

The next required parity slice is FM-01E-02 projection diagnostics. Work is underway on `feat/fm01e-02-projection-issue-visibility` to retain issue codes/fields/account references and expose account-specific balance warnings in Account Details. No financial rules or canonical records are changed. Exact CI, preview and user acceptance are pending. Full balance/reconciliation breakdown parity, differential legacy-oracle tests, broader Data Health and exports remain open; FM-01F dependencies stay gated.


## PR #199 exact-head verification checkpoint — 25 December 2026

PR #199 code/documentation head `739828d6b1d29cc12508051bad307f00f48aa116` passed GitHub Actions run `51758767754`: TypeScript typecheck, ESLint, all unit tests and production build succeeded. The exact head deployed successfully to the isolated `mymoney-next-staging` Pages project as deployment `d8c909a8-f001-4a44-8231-f440828344d9`, preview `https://d8c909a8.mymoney-next-staging.pages.dev`. A read-only fetch of the synthetic Accounts route confirmed the app and Accounts page render. This did not expand an account's detail panel or exercise a projection warning with malformed fixture data; no sample data was loaded and no records were changed by the check. User iPhone/device acceptance remains pending.

PR #199 remains open and unmerged to `staging-next`. Its scope is diagnostic/presentation-only: issue code, field and account context are retained and account-associated projection warnings are displayed in Account Details. No balance formula, date treatment, source record, financial rule, production service or real financial data is changed. Keep FM-01E In Progress; full differential legacy balance/reconciliation breakdown coverage and the other recorded parity gates remain open.


## PR #199 staging acceptance — 25 December 2026

The user reported “Passed” for the PR #199 staging review. Record this as user staging acceptance for the FM-01E-02 projection issue visibility slice. Latest code head: `db24c1320a70f2f2c45a9f059eae98d4c44f07b7`. GitHub Actions run `51759138520` completed successfully (TypeScript, ESLint, unit tests and production build). Exact-head Cloudflare Pages deployment `bc5920d2-760b-4e25-816e-ac2ce6af44d5` succeeded at `https://bc5920d2.mymoney-next-staging.pages.dev`; branch alias: `https://feat-fm01e-02-projection-iss.mymoney-next-staging.pages.dev`.

PR #199 remains open and unmerged; user acceptance is not an instruction to merge. Production `main` is untouched. Cloudflare's separate Worker integration check reported a failed build/not deployed for `mymoney-app`; this PR changes frontend files only and does not change Worker source or deploy a Worker. Track that separately rather than treating it as a Pages failure or as a successful Worker deploy.

This acceptance closes only the FM-01E-02 issue-visibility slice. FM-01E remains In Progress pending remaining differential legacy balance/reconciliation coverage and other parity gates.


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

Draft PR #203 adds test-only differential checks between `deriveWorkspaceAccountBalances` and the D1 legacy `accountBalanceBreakdown` oracle across mixed transaction types, ordinary transfer legs, Lending principal/repayments, Pool funding, Cash opening dates, historical include/exclude, Cash adjustments, future events and undated references. The oracle now counts linked invalid-date transactions before the Cash exclusion filter, matching the exact legacy breakdown.

DEC-054's atomic historical Cash-opening transfer treatment and PR #198's explicit Cash Wallet-funded Pool movement are documented approved contracts/extensions, not claims of legacy parity. Preserve them; no financial rule is silently changed. PR #203 is test-only; exact-head CI, Pages deployment and user acceptance remain pending. FM-01E stays **In Progress** and FM-01F remains blocked pending the remaining FM-01E gates or explicit deferral/acceptance.


## PR #203 exact-head verification checkpoint — 25 December 2026

Final head `08b10fcefff2eb8f86c5a4289a96af2edd33bad4` passed Actions run `51767907587` (TypeScript, ESLint, unit tests, production build). Exact-head isolated Pages preview deployed successfully: https://13756230.mymoney-staging.pages.dev (deployment `13756230-7723-4375-bca6-7535422e45aa`). Earlier failing test run was corrected; final head is green. The change remains test-only. User iPhone/device acceptance is pending; PR #203 remains draft/open/unmerged. No production resource or real data was touched; no browser automation success is claimed.


## PR #203 merge reconciliation — 25 December 2026

This checkpoint supersedes earlier PR #203 draft/open/unmerged and pending-user-acceptance statements in this document. The user explicitly accepted the exact final docs-updated preview and then authorized merge. PR #203 is no longer draft: it was merged into `staging-next` only. Merge commit: `d8c8e4229f7b2a277e0edb9b36c81f287f104579`; final PR head: `608eb92766bc4b0c14f7bc53ce1db9d116bdecdb`. GitHub confirms the `staging-next` branch now points to the merge commit. Final exact-head CI (TypeScript, ESLint, unit tests, production build) passed, and the same final docs-updated head deployed successfully to isolated Pages preview `https://50e13ce8.mymoney-staging.pages.dev`; user staging acceptance: Passed. The PR changes tests only; no application behaviour or financial rules changed. The unrelated Cloudflare Worker build notification failures are not frontend CI failures and no Worker deployment was part of this PR. No production `main`, production Worker/D1/OAuth/Drive/API, production configuration, or real financial data was changed.

FM-01E remains **In Progress**. PR #203 closes only its broader legacy account-balance oracle test slice; it does not close complete cross-surface/device regression, remaining Data Health parity decisions, or full audit/export parity. Payment-commitment and recurring Data Health checks remain deferred until their canonical Next modules/collections exist. FM-01F remains blocked until all remaining FM-01E gates are closed or explicitly deferred/accepted. Preserve DEC-054 atomic historical Cash-opening transfer treatment and PR #198 explicit Cash Wallet-funded Pool movement as approved contracts/extensions, not strict legacy-oracle mismatches.

## FM-01E checkpoint — account deletion reference regression — 25 December 2026

The account-reference registry and current workspace deletion guard now have explicit integration-test coverage across all live Next reference families supplied to the guard, including transfer destinations, Cash adjustments, reconciliation snapshots, Lending loan funding and nested repayments, Account-funded Pool contributions, and retained historical Cash review wallet references. Cash-sourced Pool funding is explicitly verified not to block deletion as an account reference. This is a test-only preservation slice; no financial behaviour or data model changed.

Recurring-template and payment-commitment references remain pending canonical Next module/store integration. FM-01E remains In Progress; no FM-01F advancement is implied.

## PR #205 exact-head verification — 25 December 2026

PR #205 is open as a draft against `staging-next`; no merge or production release is implied. Final head: `3ce241c30a4ca5aac50a00233e44b0294827da22`. GitHub Actions run #560 (ID `51771072665`) passed TypeScript typecheck, ESLint, all unit tests and production build. The exact same head deployed successfully to isolated Pages previews: `https://b901a8db.mymoney-staging.pages.dev` (deployment `b901a8db-d594-4cf7-a4b1-a79619df7062`) and `https://8e5700e5.mymoney-next-staging.pages.dev` (deployment `8e5700e5-5c3b-4e89-ae2b-1cd951d5c877`). The initial test attempts exposed test-selector ambiguity only; selectors were corrected and the final exact-head run is green. Two automatic Cloudflare Workers Builds checks for unrelated Worker services failed; they are separate from the frontend Actions workflow and Pages deployments. PR #205 changes only tests and documentation; no Worker source/configuration, D1, OAuth, Drive, production service, real data, app runtime or financial rule is changed. User staging acceptance and explicit merge approval remain pending.

## PR #205 staging acceptance — 25 December 2026

The user reviewed the exact-head isolated staging previews `https://3f1f73aa.mymoney-staging.pages.dev` and `https://a06dc675.mymoney-next-staging.pages.dev` and explicitly confirmed **Passed**. This closes the user staging/device acceptance gate for PR #205 head `718e1c64980fa06b0be2a21856faa514ff463089`. GitHub Actions run #564 passed typecheck, lint, unit tests and build; both Pages previews succeeded. The two unrelated Cloudflare Workers Builds checks failed and are not frontend or Pages failures. PR #205 remains open and unmerged; explicit merge authorization is still required. Production remains untouched. FM-01E remains In Progress; recurring-template and payment-commitment deletion-reference gaps remain open, and FM-01F remains blocked.


## PR #205 merge reconciliation — 25 December 2026

This entry supersedes the earlier PR #205 checkpoints above that describe the PR as draft/open/unmerged, staging acceptance pending, or explicit merge approval pending. The user reviewed the isolated staging previews and explicitly accepted them (**Passed**), then authorized merge. PR #205 was successfully merged into `staging-next` only. Final PR head: `08e76e3206fcf4ac01814fc30b5a1c51df860303`; merge commit: `2c88af501c81743c2b9efdaf1e48de5505cda1af`. GitHub confirms `staging-next` points to that merge commit. The PR adds workspace-level regression coverage for live account-deletion reference families and is test-only; it changes no runtime behaviour, financial rule, schema, persisted data, Worker, D1, OAuth, Drive, production service, or production `main`. The four GitHub Actions checks (TypeScript typecheck, ESLint, unit tests, production build) passed on the exact PR head. The two automatic Cloudflare Workers Builds failures were for separate Worker services and are not frontend Actions or Pages test failures. The accepted previews were `https://3f1f73aa.mymoney-staging.pages.dev` and `https://a06dc675.mymoney-next-staging.pages.dev`. The final documentation-updated head was separately deployed to the two Pages projects; its deployment state is tracked in the PR conversation and must not be conflated with the earlier accepted code preview.

Recurring-template and payment-commitment references remain unresolved until their canonical Next collections and linked workflows are integrated. FM-01E remains **In Progress**; FM-01F remains blocked. No production release is implied.


## Product transformation and module-classification standard — 25 December 2026

This register follows the updated product mandate: My Money Next is a product transformation, not a literal legacy screen/module port. Preserve financial intelligence, valuable capabilities, historical meaning and safeguards while reinventing information architecture, workflows and visual experience.

For every capability, record one explicit disposition: **Preserve**, **Improve**, **Enhance**, **Consolidate**, **Retire** (explicit user approval required), or **Defer** (with dependency and revisit milestone). Do not interpret a missing legacy screen as permission to omit its capability. Do not recreate a poor legacy workflow solely for parity. Do not alter financial rules without a separate explicit user-approved decision.

The Feature Register remains the delivery-status source of truth. The dependency-aware practical sequence is: close FM-01E; then FM-01F (Budgets → Savings Goals → Recurring/Payment Commitments → Calendar); complete the existing partial FM-01G Lending implementation when its FM-01E contracts are stable (it does not depend on FM-01F); FM-01H Investments/Wealth and Loans/Liabilities; FM-01I Analytics/Reports; FM-01J Settings/Backup and full Data Health after all dependent modules; FM-01K integration/release. Canonical IDs and definitions do not change.

**Data Health status:** retain the current Next implementation as provisional. Full Data Health/Audit/Corrections is deferred until all applicable canonical modules and record collections are deployed. No piecemeal checks or partial parity patches should be implemented before that point. At that milestone, audit the complete legacy capability set and design a coherent improved module. FM-01E remains In Progress; this note does not authorise FM-01F to start before FM-01E closeout.


## PR #207 merge reconciliation — 25 December 2026

PR #207 (product transformation roadmap refresh) is merged into `staging-next`. Final PR head: `35c664700e8c4ddaae37bcfca8f1d5242dba7fca`. Merge commit: `6000145f5a02eec3dd46ae17e9ca83efd28fefbb`. User reviewed the staging previews and explicitly accepted them (“Passed”), then authorised merge (“Merge”).

The merged documentation establishes **“Preserve the intelligence. Reinvent the experience.”**, the six capability dispositions (Preserve / Improve / Enhance / Consolidate / Retire with explicit approval / Defer with dependency and revisit milestone), the research/design-first module workflow, and dependency-aware sequencing without changing canonical FM-01E–FM-01K definitions. Full Data Health/Audit/Corrections remains deliberately deferred until all applicable canonical Next modules and record collections are deployed; the current Next slice is provisional.

PR #207 was documentation-only. No runtime code, financial rules, schema, persisted data, Worker, D1, OAuth, Drive, production configuration or production `main` changes were made. The two Pages preview deployments were still queued at the last direct deployment check; user acceptance was explicitly provided. The unrelated Cloudflare Worker build check for `docs-fm03-isolation-audit-2026-12-23` failed and is not a frontend test result. Do not describe it as a Pages or application failure. FM-01E remains In Progress and FM-01F implementation remains gated on FM-01E closeout.



## 25 December 2026 — PR #208 / #209 status update

- Product transformation guardrails from PR #207 are now fully merge-reconciled by PR #208; PR #208 merged to `staging-next` as `aab3963687bc313be5d7848f03acc7818bbb1839`.
- FM-01E Activity/Lending integration-test slice FM-01E-10 is merged via PR #209 (`50ab6c27f2ddfb8720b281d83443c74a9e3dc448`). The test covers principal lent/repaid Activity events, linked interest non-duplication, source details and Lending filters.
- Classification: **Preserve** Lending Activity financial meaning; **Improve** integrated Activity visibility/filtering; this PR supplies regression evidence only, not a new runtime implementation.
- FM-01E status remains **In Progress**. Cross-surface/device regression and other remaining gates remain open. FM-01F is not authorised by this checkpoint.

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


## FM-01E — recent Activity and Accounts UX increments — 25 December 2026

PR #216 (Add/Edit Transaction form hierarchy) and PR #218 (collapsed Activity filter count and quick Clear) are accepted and merged to `staging-next`. These are UX improvements only; existing transaction validation, account/Cash distinctions, balance safeguards, filter predicates and financial calculations remain unchanged. PR #218 merge commit: `8a584ae6b1471c0858d0b03fc7e014d78d2263c0`.

The current follow-up branch `feat/accounts-search-and-sort` adds account search across name, institution, type and purpose, with sorting by current projected balance or name, result count and a clear-search empty state. Automated verification and staging acceptance are pending. FM-01E remains **In Progress**; FM-01F remains gated. Production remains untouched.


## FM-01E — Accounts usability follow-up — 25 December 2026

PR #219 (account search/sort) is accepted and merged to `staging-next` at `e9332a7c4413cf5d023ac414d9f21b0991b6c635`. Current projected balances drive sorting; account data and financial calculations are unchanged.

The current feature branch `feat/account-form-hierarchy` improves the new-account form hierarchy, separating account essentials, opening balance, and purpose/notes while preserving conditional bank/Cash fields and existing validation. CI and staging acceptance are pending. FM-01E remains **In Progress**; FM-01F remains gated. Production remains untouched.


## Unified account activity — current PR

Account Details now presents ordinary transactions and Lending principal movements in one newest-first Recent account activity list, showing the latest five and a combined movement count. Incoming/outgoing direction is visible, and linked interest remains represented only by its existing transaction record; Lending principal events remain distinct. This consolidates the detail view without changing balance calculations, source records, or financial rules.


## Account activity history expansion — current PR

The current feature branch `feat/account-activity-show-all` keeps Account Details compact by default (latest five combined transaction and Lending principal movements) and lets the user expand to the full account activity history, then collapse back to the latest five. This is display-only; event ordering, direction, source records, linked-interest de-duplication, balances and financial rules remain unchanged. Automated checks and exact-head staging acceptance are pending. FM-01E remains **In Progress**; FM-01F remains gated. Production remains untouched.


## Account activity search — current PR

Account Details adds a compact search field when an account has more than five combined transaction and Lending principal movements. Search matches description, date and movement type, shows the matching count, and supports clearing the query. The existing latest-five / Show all behaviour applies to the matching results. This is presentation-only; event data, ordering, linked-interest de-duplication, balances and financial rules are unchanged. Exact-head CI and staging acceptance are pending. FM-01E remains **In Progress**; FM-01F remains gated. Production remains untouched.


- **Account activity movement details (in progress):** Account Details can expand an individual movement to inspect transaction category, payment mode, notes, or Lending principal source context without leaving the account. Display-only; no financial behaviour changes.


- **FM-01E — Account Details date-grouped activity:** Account activity is grouped into newest-first date sections with per-day movement counts. Existing search, latest-five / Show-all and inline details remain available; display-only, no financial behaviour change. Staging validation pending.


- **FM-01E — Account activity direction filter:** Account Details can narrow the existing searchable movement history to All movements, Money in, or Money out. The filter composes with search and resets on account change; display-only, no financial behaviour change. Staging validation pending.


### FM-01E Activity & transaction entry update — 25 December 2026

PR #227 (smart Activity filters and period insights) is merged and user-accepted on iPhone; its post-merge staging deployment succeeded at `https://38269565.mymoney-next-staging.pages.dev`. PR #228 is merged, user-accepted and its post-merge staging deployment succeeded. It reuses the last successfully saved payment mode and compatible source account in Add transaction without altering financial rules or data contracts. FM-01E remains In Progress and FM-01F remains gated.

### FM-01E Activity & transaction entry update — 25 December 2026

PR #228 is merged and accepted; its post-merge staging deployment succeeded. PR #229 is merged and user-accepted on iPhone after CI and exact-head staging deployment passed. Duplicate opens a new unsaved draft with today's date and copied details; the original remains unchanged and normal balance safeguards apply. FM-01E remains In Progress; FM-01F remains gated.

## Activity duplicate-entry safeguard

The Add/Edit Transaction flow checks for an exact likely duplicate using type, amount, date, source/destination account, payment mode and normalized description. It displays a non-blocking warning and requires a second explicit Save anyway action; legitimate repeated payments remain recordable. The current record is excluded while editing, linked/system-managed entries are excluded from matching, and changing draft details resets the warning. This is an advisory UX safeguard only: no transaction is blocked permanently, modified or deleted, and no financial calculation or data contract changes. PR #230 passed CI and exact-head staging, was user-accepted on iPhone and merged to staging-next.


## Activity productivity batch — PR #231 — 25 December 2026

Planned consolidated scope: richer transaction details; recent Activity search reuse (session-only); multi-select of visible eligible ordinary transactions; bulk category correction restricted to a single transaction kind; confirmed bulk deletion; and selected-record CSV export. Every bulk category/delete operation uses the existing workspace store so per-record audit diffs are retained. Linked/system-managed, Lending principal and unsupported historical entries are excluded. Transfers can be exported or deleted after confirmation; category correction is not offered for transfers. Existing amount-range search remains available. No schema or financial calculation changes are intended. PR #231 passed CI and exact-head staging deployment, was accepted on iPhone and merged into staging-next.


## Optional split expenses — in progress

The Activity expense form supports an optional parent-transaction allocation list: one real payment remains one transaction with one source account, date and total amount, while two or more category allocations explain the total. Allocation amounts must be positive, have at most two decimal places and sum exactly to the transaction total. Existing balance projection continues to post only the parent amount once. Edit and duplicate retain the allocations; Activity category filtering/search and transaction detail disclosure expose the allocation categories; selected CSV export includes the allocation breakdown. Bulk category changes are withheld when a selected record is split, preventing accidental flattening. This is an additive optional transaction field; ordinary single-category expenses remain unchanged. Budget/report aggregation by allocation is a downstream FM-01F/FM-01I integration task, not yet claimed as complete. CI, exact-head staging and user acceptance pending.


Category UX refinement in the same PR: expense categories are grouped into practical receipt-oriented sections, with Household Supplies and Vehicle Maintenance & Parking added. Existing labels remain intact for historical compatibility. Split rows start unselected, each category can be used only once, and the form shows exact allocated/remaining amounts. Split Activity rows identify the count of categories rather than presenting the first allocation as the transaction's primary category. Mobile row layout separates selection, type icon, details and amount. No unrelated-category suggestions are made; allocations should reflect items on one receipt.

## PR #232 — Optional split expense allocations — merged to staging-next

One real Expense payment remains one parent transaction. Optional category allocations are validated to total the parent amount in paise, and the parent amount posts to the account balance once. Edit and Duplicate preserve allocations; Activity search/details, Account Details and selected CSV export expose the breakdown; bulk category correction is withheld for split selections. Existing single-category expenses and financial rules remain unchanged. Grouped receipt-oriented category choices, unique category selection, remaining-amount feedback and mobile row refinements are included. PR #232 merge commit: `14992d67c3fa1b55e24417e33e3bce87645a6076`. Exact-head Actions run `51890294680`, accepted iPhone preview and merge-commit Pages deployment succeeded. Budgets/Reports allocation aggregation remains deferred to FM-01F/FM-01I.

## PR #233 — Split expense lifecycle and cross-surface regression — in progress

Adds automated workspace regression for editing and duplicating split expenses without losing allocation data or transaction identity, displaying the allocation breakdown in Activity and Account Details, and confirming the parent expense affects the account balance once. Test-only; no runtime financial logic or schema change is intended. Exact-head CI, staging preview and user acceptance are pending.

## FM-01E-14 — dated balance differential regression

Added a synthetic 15-date × 2-account differential matrix to the D1 oracle suite. It exercises Bank and Cash effective-date boundaries and the existing transaction, transfer, Lending, Pool, historical Cash and adjustment posting rules. Test-only; no calculation or rule change. PR #234 verification and acceptance are pending.


**Approved exceptions retained:** this matrix compares the independent D1 oracle only for scenarios where exact legacy equality is the contract. The DEC-054 atomic treatment of pre-opening Cash transfers and PR #198 Cash Wallet-funded Lending Pool contribution debit/credit are intentionally covered by their dedicated tests and are not redefined by this matrix.


## PR #234 exact-head verification checkpoint — 26 December 2026

PR #234 head `90779493f45499c824fc865b8eddd496aeb66740` adds the synthetic 15-date × 2-account D1 legacy differential matrix. GitHub Actions run `51894324743` passed TypeScript typecheck, ESLint, all unit tests and production build. The exact-head isolated Next Pages preview deployed successfully at https://a76dd9e1.mymoney-next-staging.pages.dev (deployment `a76dd9e1-c9a3-466c-b490-43fdf1fb4ef6`). The test-only matrix deliberately leaves the separately approved DEC-054 atomic pre-opening transfer and PR #198 Cash Wallet-funded Pool exceptions to their dedicated tests; no financial rules or runtime code changed. User iPhone/staging acceptance remains pending. PR #234 remains open and unmerged; production remains untouched.


## FM-01E accepted deferrals and FM-01F activation — 26 December 2026

The user accepted the dependency-based FM-01E deferrals and authorised FM-01F to begin. FM-01E remains **In Progress**; this is not a declaration of full parity or production readiness.

| Remaining capability / gate | Accepted disposition | Revisit milestone |
|---|---|---|
| Recurring-linked transaction lifecycle, payment commitments and their account references | Implement with canonical FM-01F collections and Activity integration; do not invent placeholder records in FM-01E. | FM-01F |
| Full Data Health, Audit & Corrections, including recurring/payment findings and complete linked-reference inventory | Hold; current Next Data Health remains provisional. Deliver one coherent full experience after all applicable modules/record families exist. | FM-01J |
| Full PDF/CSV reports and cross-module analytics | Defer from FM-01E; keep current Activity CSV functionality distinct. | FM-01I |
| Full JSON backup/import and restore parity | Defer; no backup/restore changes in FM-01F. | FM-01J |
| Split-expense allocation aggregation in budget category actuals | Include in FM-01F budget calculations; overall budget counts the parent once. | FM-01F |

**FM-01F — Budgets, Goals & Recurring: In progress (PR #238, open/draft/unmerged).** Budgets and Savings Goals have initial user-facing implementations: monthly overall/category limits with split-expense-aware actuals, non-overwriting copy-previous-month and expandable transaction drill-down to Activity; plus manual goal progress, contribution plans and projections. The user accepted this UI slice on staging; retain it and validate through integration regression rather than redesigning it. Payments & Recurring has commitment/template CRUD, deterministic persisted occurrences, ongoing/duration/date end conditions, pause/resume, explicit missed status, partial linked payments posted atomically to Activity, duplicate-submit idempotency, and controlled reversal. Account deletion guards include recurring templates, occurrences and commitments. Calendar now combines actual and scheduled events and provides 30/60/90-day planning totals without projecting account balances. Existing SIP transactions can now be linked to recurring Investment occurrences without duplicate posting. Linked-payment corrections use a controlled reverse-and-rerecord flow; direct Activity edits remain blocked for system-managed links. Budgets also provide expandable matching-transaction drill-down to Activity, including split-allocation values. Recurring/payment Data Health, complete lifecycle regression and user acceptance of the Payments/Calendar slice remain open. Exact PR head `11b7fc541e5c398bce80272c374359190709dd13` passed Frontend Next verification (TypeScript, ESLint, 303 tests across 31 files, production build) and deployed successfully to isolated preview https://6be37c5d.mymoney-next-staging.pages.dev. A separate Cloudflare Workers Build check for the existing `mymoney-app` Worker is failing; this PR changes no Worker code and no Worker deployment was made. Production remains untouched. See [FM-01F Budgets, Goals & Recurring Design](FM-01F_BUDGETS_GOALS_RECURRING_DESIGN.md). All work remains isolated to `staging-next` and synthetic browser-local data; production `main` remains untouched.


### FM-01F follow-up — 26 December 2026

- Budget form now opens directly below **＋ Add budget** and before the Monthly limits card; the saved budget list is no longer the form's parent container.
- Savings goal Close is aligned beside Create goal / Save changes.
- Commitment rows expose one Undo latest payment action; successive partial payments can still be reversed one at a time.
- Calendar now projects active recurring templates into the visible month without requiring explicit occurrence generation. Persisted occurrences retain precedence and payment state; this calendar projection is read-only.
- Updated iPhone layout and regression tests are included in PR #238. User acceptance of these corrections is pending.


### FM-01F follow-up — budget width and quarterly recurrence (26 December 2026)

- Budget form is explicitly full-width and stretched directly below Add budget; Monthly limits card is also constrained to the full available workspace width on mobile.
- Quarterly duration now asks for a number of quarters (1–200). The number includes the first due date: 3 quarters creates exactly 3 dates, each 3 calendar months apart.
- New quarterly schedules persist `durationQuarters`; older `durationMonths` records remain supported, and editing an older quarterly schedule converts its existing inclusive duration to the equivalent occurrence count.
- Payments generation and Calendar projection share the same quarterly-count rule. Other recurrence frequencies retain month-based duration.
- Automated exact-count coverage and documentation are included in PR #238; staging/device acceptance is pending.


### FM-01F module sequencing decision — 26 December 2026

- User accepted the weekly and yearly recurrence duration correction on staging.
- Going forward, implementation is strictly sequential, one user-facing module at a time.
- **Current active module: Budgets.** Complete the legacy audit, full user journeys, calculations (including split allocations), empty/error/edge states, mobile layout, automated regression, documentation and user staging acceptance before moving on.
- Goals, Payments & Recurring, and Calendar are parked for new development until Budgets is formally closed. Existing code in PR #238 is not a substitute for completing their own later module gates and is not permission to expand their scope now.
- Planned order after Budgets: Goals → Payments & Recurring → Calendar and cross-module integration. Keep PR #238 unmerged until the user explicitly says Merge.

### FM-01F follow-up — weekly and yearly duration units (26 December 2026)

- Recurring duration input is now frequency-specific: weekly = number of weeks, monthly = number of months, quarterly = number of quarters, yearly = number of years.
- Counts include the first scheduled due date. Calendar projection and manual occurrence generation apply the same count.
- Existing legacy month-duration schedules remain supported. Regression coverage added for exact weekly and yearly date counts.


### FM-01F — Budget-only audit checkpoint (26 December 2026)

- Budgets is the sole active user-facing module. Goals, Payments & Recurring and Calendar are parked for new development until Budgets is fully complete and accepted.
- Rechecked legacy monthly budget behaviour and fixed previous-month copy deduplication/invalid amount filtering. Added regression coverage for repeated categories and invalid source amounts.
- Activated the full-width Budgets workspace CSS selector by applying its missing root class. Device acceptance of the overall iPhone layout remains pending.
- Preserve the improved split-expense rule: category actuals sum matching allocations; overall actual counts the parent expense once. Income, Transfers and Investment contributions are excluded.
- Budgets remains In Progress; do not mark FM-01F complete or move to Goals until all Budget acceptance gates pass.


### FM-01F Budgets acceptance — 26 December 2026

Budgets is accepted on iPhone staging after the final edit/copy/delete checks. The exact status boundaries are 80% to below 100% = Near limit, exactly 100% = Limit reached, and above 100% = Over limit. Exact PR head `55d04a7cd8e10b9887d81a37cce46f16092fa52f` passed TypeScript, ESLint (four existing warnings, no errors), 307 tests across 31 files, production build and exact-head Cloudflare Pages deployment https://bfaf729e.mymoney-next-staging.pages.dev. Budgets is accepted as a module; FM-01F remains In Progress. Next active module: Goals. Payments & Recurring and Calendar remain parked until Goals is completed and accepted. PR #238 remains draft/open/unmerged; production is untouched.


### FM-01F Goals-only audit started — 26 December 2026

Budgets is accepted. Goals is now the sole active module; Payments & Recurring and Calendar remain parked. The legacy audit confirms manual-only saved progress, optional target date/monthly plan, plan baseline reset only when the monthly contribution changes, accepted saved amounts above target (display capped at 100%), retained past target dates, dedicated Update saved action, ahead/behind variance and confirmed non-financial deletion. Current Next gaps include saved<=target and future-only target-date validation, missing focused Update saved action and hidden plan variance; these are parity/UX corrections to address without introducing automatic money movement. See the Goals-only audit in the FM-01F design document. FM-01F remains In Progress; PR #238 remains unmerged and production untouched.


### FM-01F Goals implementation batch — 26 December 2026

Goals parity and UX work is now implemented on PR #238: over-target saved values remain valid with capped display progress; past target dates are retained and labelled; a dedicated Update saved action changes only manual progress; aggregate target/saved/remaining summaries and neutral goal counts are shown; completed goals are distinct; and plan variance is surfaced with an explicit manual-plan/not-bank-balance explanation. Plan baselines reset only when the monthly contribution changes. Added regression coverage for progress-only updates, past dates, over-target values, no transaction mutation and baseline semantics. Exact-head automated verification, isolated staging deployment and user device acceptance are pending. Goals is the only active FM-01F module; Payments & Recurring and Calendar remain parked.


### FM-01F Goals accepted — 26 December 2026

**Status: Accepted.** User passed the short iPhone staging checklist. Exact-head commit `1d54040950c5afc1a3874d8417fdf45d5c283b8f` passed TypeScript, ESLint, unit tests and production build; isolated Cloudflare Pages build and deploy both succeeded. Goals parity/UX batch is complete: over-target saved values, retained past dates, dedicated manual Update saved, aggregate summaries, completed state, plan variance and legacy plan-baseline semantics. No transaction/account/balance side effects. Budgets and Goals are accepted. **Next active module: Payments & Recurring only.** Calendar remains parked until Payments & Recurring is accepted. PR #238 remains unmerged; production untouched.


### FM-01F Goals v2 — activity ledger and accurate projections (26 December 2026)

- **Original Goals module:** accepted by user after staging review; retain as the accepted baseline.
- **Goals v2:** In Progress. Add manual contributions, withdrawals and adjustments; optional links to eligible existing Activity transactions; dated activity history; opening-balance carry-forward for legacy goals; transaction edit synchronization and deletion/unlink safeguards; paise-accurate ledger totals; anchored monthly-plan due dates; correct expected-vs-actual and ahead/behind calculations; required contributions by remaining due dates; and completion forecasts based on future due dates.
- Goal activity is tracking-only. It never posts a transaction or changes an account/Cash balance. A linked transaction is referenced once, not duplicated. Existing saved totals are carried forward as opening balances when tracking starts; older transactions are not backfilled to prevent double counting.
- Exact-head code commit `6fc341fee7f65abb292a11fa29f8fb174a114aee` passed TypeScript, ESLint, 323 tests and production build. Exact-head isolated Pages preview build and deploy succeeded at https://709ac1b7.mymoney-next-staging.pages.dev. User passed the Goals v2 iPhone staging checklist on 26 December 2026. Goals v2 is accepted and closed for this milestone.
- **Next active enhancement: Budgets v2.** Goals v2 has been accepted. The original Budget module remains accepted; its baseline is not reopened. Define and implement the Budgets v2 scope as the sole active module. Payments & Recurring and Calendar remain parked until then.
- Payments & Recurring and Calendar remain parked while Goals v2 is active, then Budgets v2 is next.


### Acceptance status — 26 December 2026
- Goals v2: **Accepted** by user after iPhone staging checklist. Exact-head CI and isolated Pages deployment verified (PR #238 head `75ed89501a516e3257e0f29c3223bafc2c2a7e7a`; 323 tests across 33 files).
- Budgets v2: **Active next module**. Original Budget baseline remains accepted.
- Payments & Recurring and Calendar: parked.
- PR #238 remains draft/open/unmerged; production untouched.

 
### FM-01F Budgets v2 implementation — 26 December 2026

- **Status: In Progress.** User approved the scoped enhancement after the Budget v2 audit. The original Budget baseline remains accepted and is not reopened.
- Implemented monthly daily-spend pace and current-month-only month-end estimate; previous-month recorded-expense comparison; consolidated Near limit / Limit reached / Over limit attention; category comparison and Activity drill-down; and preview-before-copy of missing previous-month limits.
- Preserved Expense-only actuals, split-allocation category sums, parent-once overall actuals, exact threshold boundaries, edit/delete and non-overwriting copy behaviour. Forecasts are labelled estimates, not account balance or future transaction projections.
- Automated regression and documentation have been added. Exact-head CI, isolated staging deployment and user iPhone acceptance remain pending. Payments & Recurring and Calendar remain parked. PR #238 remains draft/open/unmerged; production untouched.


Exact Budgets v2 code head `86ebe1a2bc366213752d894b9aaff067b438b24a` built and deployed successfully to isolated Next staging preview https://7d7a6271.mymoney-next-staging.pages.dev. Cloudflare `npm run build` (TypeScript and Vite production build) passed. GitHub Actions/combined status returned no exact-head run/check, so ESLint and Vitest are not yet verified. User iPhone acceptance remains pending; Budgets v2 remains In Progress.


### Budgets v2 acceptance checkpoint — 26 December 2026
- **User staging/device acceptance: Passed.** The user completed the short iPhone checklist.
- **Automated verification: Pending.** Exact-head unit-test and lint results have not yet been verified.
- **Release status:** PR #238 remains draft/open/unmerged. This acceptance is not merge approval. Production remains untouched.


### Budgets v2 dark-mode acceptance — 26 December 2026
The Budgets v2 dark-mode contrast/surface pass was deployed to the isolated staging preview and the user replied **Passed** after iPhone testing. Acceptance covers the Budgets workspace surfaces, text contrast, forms/fields, navigation, drill-down and status states in dark appearance. Goals and Payments & Recurring dark-mode work remain explicitly deferred to their respective module phases; no calculations or financial rules were changed. This is device acceptance only, not merge authorization. PR #238 remains draft/open/unmerged; production remains untouched.


### Budgets v2 — full legacy category selector and final verification (26 December 2026)

The Add/Edit Budget category selector now uses the complete shared legacy expense-category catalogue (21 expense categories), while retaining the Overall monthly budget option and any additional categories already present in saved budgets or Expense records. This avoids a reduced two-item selector and prevents a second, hard-coded category catalogue from drifting from Transactions. A regression test verifies the complete catalogue and the dropdown's overall-budget default. The selector fix was deployed on exact code head `dc65e68ccab92efe3637aa9fcfffccbc2e1dd24e` to isolated Pages preview https://1899f7e1.mymoney-next-staging.pages.dev; user iPhone acceptance: **PASSED**.

The final automated verification run for test-fix head `e0bb03a4407dee1234d152360f285457453dffb4` passed TypeScript typecheck, ESLint (0 errors; 5 existing warnings), all 327 tests across 33 files, and the production build. The test-only follow-up aligns regression coverage with the accepted review-before-copy flow; no runtime or financial behaviour changed. Budgets v2, including the dark-mode and full-category-selector follow-ups, is accepted. PR #238 remains draft/open/unmerged pending explicit user merge authorization; production remains untouched.


### Budgets v2 closeout and next module — 26 December 2026

Budgets v2 is **closed and accepted**. User iPhone acceptance covers the core experience, dark-mode correction and full legacy expense-category selector. Exact code/test head `e0bb03a4407dee1234d152360f285457453dffb4` passed GitHub Actions run `51931147077` (TypeScript, ESLint, 327 tests across 33 files, production build); the final documentation head `ab03c35bb1663fc254e036042984cd0fdfa40c92` also passed GitHub Actions run `51931291616` and its exact-head isolated Pages build/deployment at https://13f95d6a.mymoney-next-staging.pages.dev succeeded. No runtime code or financial rules changed in the documentation closeout. **Next active module: Goals dark-mode follow-up only.** Payments & Recurring dark mode remains deferred until Goals work is accepted; Calendar remains parked. PR #238 stays draft/open/unmerged pending explicit “Merge”; production remains untouched.


## Payments & Recurring dark-mode follow-up — 26 December 2026

Goals dark-mode follow-up was deployed to isolated staging preview `https://59c622d8.mymoney-next-staging.pages.dev`; user iPhone acceptance: **Passed**. Goals dark mode is accepted and closed. The next scoped task is **Payments & Recurring dark mode only**; Calendar remains parked. The Payments workspace now has a dedicated `.payments-workspace` scope and dark-theme styling for cards/panels, labels, fields, placeholders, focus states, tabs, secondary/action controls, record dividers, status badges, errors and notices. A UI regression test covers both tabs in dark theme and verifies opening a recurring reminder form does not mutate the transaction ledger. No payment, recurring, transaction, account-balance or financial rules were changed.

Current code/test head `58a61701fb6719c224b74b4e4c5abba0b8593f03` passed GitHub Actions run `51932267663`: TypeScript, ESLint (0 errors; 5 existing warnings), 329 tests across 34 files and production build. Exact-head isolated Pages preview deployment `06094f09-488a-4f50-99ee-b26076a1ad0b` completed successfully at https://06094f09.mymoney-next-staging.pages.dev. User iPhone acceptance for Payments & Recurring dark mode is pending. PR #238 remains draft/open/unmerged; production remains untouched.


## FM-01F — Payments & Recurring acceptance follow-up (26 December 2026)

- Payments & Recurring dark-mode styling is **user accepted** after iPhone staging review. This acceptance covers presentation only.
- The user reported that **Generate next 12 months** was not useful and incomplete, and approved replacing it with on-demand recurring-template projection. The batch action is removed; upcoming dates are derived for the selected Calendar month and forecast horizon without mass-writing future placeholder records. Saved paid/partial/missed occurrence history remains authoritative and is not duplicated.
- Calendar was otherwise parked; only the recurring projection and forecast integration needed for this correction is in scope. No transaction posting, account/Cash balance changes, recurring payment safeguards or financial rules are changed.
- Corrective implementation is in progress on PR #238. It is not accepted until exact-head automated checks, isolated staging preview and user iPhone acceptance pass.


### Verification checkpoint — recurring projection correction (26 December 2026)

- Code/test head: `1e767b3ddc4aed19ca441c4dc063890bfe6cc53a`.
- GitHub Actions run `51933519179` passed TypeScript, ESLint (0 errors; 5 existing warnings), 332 tests across 34 files, and the production build.
- Exact-head isolated Next Pages preview deployed successfully: https://a945daa7.mymoney-next-staging.pages.dev. Use `?testData=1` for the isolated synthetic workspace.
- The separate Cloudflare Worker build check failed and explicitly reports **Not deployed**. No Worker deployment or Worker/D1/configuration change was made; this frontend-only correction does not depend on that build.
- User iPhone acceptance for the recurring projection correction remains pending. Do not mark Payments & Recurring complete or merge PR #238 until acceptance and explicit merge authorization.


### Monthly duration boundary correction — 26 December 2026

A user staging test found that a monthly recurring template with an end condition of 3 months projected 4 calendar entries. Root cause: the duration end date was calculated at start date + N months and included that boundary date, making the starting month plus N additional months inclusive. Corrected the monthly duration boundary to start date + (N - 1) months, so the start occurrence counts as month 1. Added regression assertions for exact 2-month and 3-month occurrence counts. Weekly, quarterly and yearly count-based duration rules are unchanged. Pending automated verification and user staging retest.


### Monthly recurring duration boundary — accepted (26 December 2026)

- Monthly count-based duration now treats the start occurrence as month 1: a 3-month end condition produces exactly 3 calendar-month occurrences, not 4. The inclusive end boundary is calculated from start date + (N - 1) months.
- Regression assertions cover exact 2-month and 3-month occurrence counts. Weekly, quarterly and yearly count-based duration semantics remain unchanged.
- Exact code head `7db46b49cfe1683c42e6e48ea0fb5bc42ccd5955` passed GitHub Actions run `51934249803` (Frontend Next verification).
- User iPhone staging acceptance: **PASSED**. This closes the recurring projection correction acceptance; it is not merge authorization.
- PR #238 remains draft/open/unmerged against `staging-next`. Production `main`, Worker, D1, OAuth, Drive, configuration and real financial data remain untouched.


## FM-01G Next modernisation — 26 December 2026

FM-01G is the active canonical module after FM-01F. Do not confuse the completed legacy Phase 4/P4A–P4C production history with completion of the new Next workspace. PR #239 introduces canonical interest-position calculations in frontend-next/src/domain/lending-interest.ts, regression coverage for legacy month matching, month-end boundaries, paise rounding, unpaid carry-forward, advance credit, partial principal and future-dated repayments, and initial Lending overview integration. Status: In Progress; exact-head CI, isolated Pages preview and user iPhone acceptance are pending. No financial posting, Pool, Cash Wallet, Worker, D1, OAuth, Drive or production main changes are included.


### FM-01G phase 1 — accepted; borrower statements — implementation in progress (26 Dec 2026)
- User accepted the canonical interest position and repayment calculation slice on iPhone.
- PR #239 adds detailed borrower CSV/PDF statement generation in the Next workspace; pending automated verification and device acceptance.
- No production merge or service changes.


FM-01G Pool lifecycle phase 3 is now implemented in PR #239: manual Pool funding and adjustment records can be edited/deleted through the existing audited workspace commit; selected-date reconciliation calculates an as-of Pool projection without changing the Pool balance. Linked loan/repayment movements remain editable only through their source records. Store regression covers funding/adjustment create-update-delete audit snapshots. Exact-head CI and iPhone acceptance are pending; PR remains unmerged.
\n\n### FM-01G borrower-first workflow — PR #241 (26 December 2026)\n- Draft PR #241 adds repeat-borrower grouping by normalized name/phone, borrower-level outstanding and pending-interest totals, borrower count and principal recovery rate.\n- Individual borrower exports use the same identity key to prevent same-name records being combined.\n- Repayment form adds explicit optional elapsed-month guidance outside anniversary matching, an interest-due preview, and editable 25%/50%/full principal shortcuts.\n- Focused tests cover Indian +91 phone normalization, same-name disambiguation and elapsed-month suggestions.\n- No interest formula, posting semantics, due-date rules or production integration changed. Exact-head CI, isolated preview and user acceptance remain pending.\n

### FM-01G repayment experience refinement — PR #241 follow-up (26 December 2026)
- Repayment entry now offers explicit Principal only / Interest only / Both modes; the selection only changes which input is shown and does not change accounting treatment.
- Live review displays principal received, interest actually received, total received and remaining principal before save.
- Interest-only repayment does not require elapsed-month input because no principal is being used to calculate interest due.
- Validation now distinguishes invalid amounts, principal above outstanding, zero total, invalid date, pre-loan date, future date, invalid month increments and missing receiving account.
- Historical balance treatment remains under Advanced options and is unchanged.
- Mobile and dark-mode styling added. Regression tests cover interest-only entry and future-date rejection.
- User reported the repayment UX refinement passed device acceptance on 26 December 2026. Automated regression repair and exact-head CI remain pending. No production/backend changes.


### FM-01G borrower activity and settlement clarity — PR #241 follow-up (26 December 2026)
- Added a chronological per-loan activity timeline with initial principal, repayments, principal/interest split, total received and running principal remaining after each event.
- Timeline retains edit/delete actions for existing repayment records; it is collapsed by default to keep borrower cards compact.
- Settlement labels now distinguish active principal, principal recovered with interest still pending, and fully settled/no current interest pending.
- This is a display/review improvement only. No loan closure, forgiveness, write-off, repayment recalculation or balance posting is performed.
- Focused regression tests added. Exact-head CI and staging preview verification pending.


### FM-01G borrower activity and settlement clarity — acceptance (26 December 2026)
- User passed the iPhone staging test for timeline ordering, running principal balances and the distinction between principal recovered and fully settled.
- Exact-head commit `f25a76df` passed TypeScript, ESLint, unit tests and production build; Cloudflare isolated preview deployed successfully.
- PR #241 remains open and unmerged to `staging-next`; no production changes.


### FM-01G Lending Pool activity and reconciliation clarity — PR #241 follow-up
- [x] Show the configured opening balance as a baseline event in Pool activity.
- [x] Group Pool activity by date and show the calculated end-of-day Pool balance for each date, derived from the canonical date-specific projection.
- [x] Label reconciliation snapshots as matched, surplus counted or shortfall counted, with counted/calculated values and signed variance.
- [x] Add regression coverage for opening-balance visibility and all three reconciliation states.
- [ ] Verify exact-head CI and isolated staging preview; user iPhone acceptance pending.
- Financial rules unchanged: no automatic adjustment, no mutation of the Pool balance during reconciliation, and no changes to source records or strict Pool safeguards.

- Device acceptance: user tested the Lending Pool activity/reconciliation clarity batch on iPhone and replied “Passed” on 26 Dec 2026. PR #241 remains open; do not merge without explicit approval.


### FM-01G opening-balance correction guard — PR #241 follow-up
- [x] Replacing an existing Pool opening baseline shows current versus proposed calculated balance before save.
- [x] Confirmation identifies the new effective date, previous effective date and number of reconciliation snapshots from the affected date range.
- [x] Cancelling confirmation leaves the existing baseline unchanged; confirming retains the same baseline identity and records the correction through the existing audited save path.
- [x] Historical reconciliation snapshots remain immutable and are explicitly disclosed as original recorded values.
- [x] Regression covers preview, confirmation, snapshot preservation and cancellation.
- [ ] Exact-head CI and isolated staging preview; user iPhone acceptance pending.
- Opening balance remains a single current baseline record; this does not add a baseline history ledger or delete action. No Pool posting formula or strict balance guard changed.


### Lending Pool CSV correction — PR #241 follow-up
- [x] Negative principal outflows remain numeric spreadsheet values; formula protection applies to text fields only.
- [x] Export is chronological and includes canonical end-of-day Pool balance for each dated movement.
- [x] Principal and interest portions of Pool repayments are separate columns; total cash movement remains visible.
- [x] Reconciliation snapshots show counted balance, calculated balance and variance in separate columns.
- [x] CSV retains UTF-8 BOM, CRLF rows, quoting and spreadsheet-formula protection for text.
- [ ] Exact-head CI, isolated staging preview and iPhone acceptance pending.


### FM-01G Lending Pool opening balance semantics correction — PR #241 follow-up
- [x] Opening balance is an additive starting amount; its effective date controls when that amount becomes active.
- [x] Dated Pool funding, lending, repayments and adjustments remain included even when their dates precede the opening-balance effective date.
- [x] Regression reproduces the reported case: ₹20,000 added through Add funds before the opening date + ₹15,000 opening balance = ₹35,000 calculated Pool balance.
- [x] Regression confirms earlier Pool lending and adjustments also remain in the cumulative movement ledger.
- [x] Exact-head CI run `51974342190` passed TypeScript, ESLint, unit tests and production build on `9dd53eb13e0fbf2c9a9a588550784d105cfd712`.
- [x] Exact-head isolated Cloudflare Pages preview deployed: `https://bfeaca07.mymoney-next-staging.pages.dev/?testData=1`.
- [ ] User iPhone acceptance pending.
- This replaces the previous lower-bound behaviour, which excluded pre-baseline movements and caused an existing Add funds amount to disappear when a later opening balance was set. No existing records are rewritten; no reconciliation snapshot is recalculated.


### FM-01G guarded loan deletion — implementation in progress (26 December 2026)
- The existing Delete action is limited to loans with no repayments; this follow-up adds a domain guard that also blocks deletion when linked transaction records remain.
- Before deletion, the user sees borrower, principal, lending date and funding source, plus a clear explanation that lending history, borrower totals, calculated balances and reports will be recomputed from remaining records. Pool-funded loans explicitly disclose the Pool projection recalculation.
- The mutation continues through the shared lending-record update path so the existing audit mechanism captures it. No separate bank/Cash posting is created.
- Unit tests cover eligible deletion, repayment-history blocking, orphaned linked-transaction blocking and unrelated transaction isolation.
- Exact-head CI, isolated Pages preview and iPhone acceptance are pending. FM-01G remains In Progress; production remains untouched.



### FM-01G consolidated borrower statement balance correction — 26 December 2026
The All Borrowers ledger now maintains a separate running principal balance per canonical borrower identity (name + normalized phone), rather than incorrectly combining balances across different borrowers. The borrower CSV includes an explicit Borrower column, and the PDF activity rows identify the borrower. Repeat loans for the same borrower remain grouped together. No lending records, interest rules, account postings or Pool rules are changed. Regression coverage added; exact-head CI and staging preview pending. Stacked on PR #242; do not merge without explicit approval.


### FM-01G Pool deletion guard — 26 December 2026
Pool funding and adjustment deletion now checks the resulting projected balance across all dated movements. The check respects the additive opening-balance contract and blocks deletion when the projection is unavailable or would become negative. Regression tests added; exact-head CI and staging preview pending.


### FM-01G reconciliation and merge status — 26 December 2026
PR #242 and PR #243 are merged into `staging-next`. PR #243 was reconciled on top of the PR #242 target state, retaining the guarded loan-deletion domain/UI behaviour while applying borrower-specific consolidated statement balances, borrower identification in CSV/PDF exports, and the additive Pool movement deletion guard. The reconciled feature tree is identical to the exact-head tree that passed TypeScript, ESLint, unit tests and production build on `21008a0720c769f7993847fdca802c4f17842cef`; the user had already accepted the feature on iPhone staging. The Pages preview for reconciliation commit `0ec818c0c234d7b0b5d66081d896588e29ea478f` completed successfully at `https://a94dad19.mymoney-staging.pages.dev`. The post-merge `staging-next` Pages deployment for `9120bc05dbb547784380ceab5c5a9ab793a18423` was queued at the time of this update. A Cloudflare Worker build for the earlier feature head reported Failed / Not deployed; no Worker deployment occurred and no backend or Worker code was changed by this batch. Production `main`, Worker, D1, OAuth, Drive and real financial data remain untouched. FM-01G remains In Progress; do not mark the module complete until the remaining roadmap and integration/release checks are reviewed.


### Planning workspaces dark-mode contrast — 26 December 2026

Budgets, Savings Goals and Payments & Recurring received a shared-shell dark-theme pass after the initial scoped overrides proved insufficient for a consistent experience. The shared stylesheet now applies token-based surface, border, text, form-control, focus, secondary-action, helper-copy and status treatments after workspace-local styles load. Budget copy/attention rows and goal ledger/history surfaces are included. No planning calculations, transactions, account balances or scheduling rules changed. Exact-head CI and iPhone staging acceptance are pending; do not mark this item complete until both are verified.


## FM-01G staging audit and acceptance reconciliation — 26 December 2026

This supersedes earlier FM-01G entries above that still show PR #239–#243 work as pending, in progress on feature branches, or awaiting staging acceptance.

- [x] Canonical simple-interest position and repayment calculation parity, including anniversary matching, month-end handling, manual half-month increments, pending-interest carry-forward and advance credit — PR #239; exact-head CI run `51964224783`; user accepted phase 1 on iPhone.
- [x] Borrower-first grouping, borrower-level metrics/recovery rate, optional elapsed-month guidance, interest-due preview, editable repayment shortcuts and explicit repayment modes — PR #241; exact-head CI run `51974549831`; user accepted staging.
- [x] Chronological activity timeline, principal/interest split, running principal and distinct principal-recovered/settled states — PR #241; user accepted staging.
- [x] Pool funding/adjustment lifecycle, audit snapshots, date-specific informational reconciliation, opening-baseline correction preview and additive opening-balance semantics — PRs #239/#241; exact-head verification and user staging acceptance recorded.
- [x] Signed/chronological Pool CSV with end-of-day balance, principal/interest split and reconciliation fields — PR #241; user accepted staging.
- [x] Guarded loan deletion for repayment history and linked transaction dependencies, with impact preview and audited mutation — PR #242; exact-head CI run `51975391912`.
- [x] Borrower-specific consolidated statement balances and borrower identification in CSV/PDF — PR #243; exact-head CI run `51977708191`; reconciled tree run `51978357169`; user accepted staging.
- [x] Lending Pool movement deletion guard evaluates the post-delete projection across all dated movements and fails closed for negative/unavailable projection — PR #243; user accepted staging.
- [x] Merged PR #243 Pages deployment succeeded at `https://db873c05.mymoney-staging.pages.dev`; latest documentation-only staging deployment succeeded at `https://f3b5554b.mymoney-staging.pages.dev`.
- [ ] Production `main` merge, production deployment and post-release verification — not authorised or performed; do not attempt.

**Status: In Progress at programme level.** Approved FM-01G staging scope has been implemented, automated checks passed on the cited exact/reconciled heads, isolated Pages deployment succeeded and user staging acceptance is recorded. Production release remains a separate future approval boundary. Optional reminders/due dates, expanded transaction linking, forgiveness/write-off, receipt attachments and other market-benchmark ideas remain deferred and do not block this staging-scope audit.


## FM-01E staging-scope closeout — 26 December 2026

The source and PR audit has reconciled the FM-01E staging baseline through PR #237 and the latest documentation baseline. Delivered areas include lossless workspace contracts, canonical derived account balances and breakdowns, historical Cash review, Lending principal Activity/account-detail integration, account-reference safeguards, Activity/account workflows, and mixed-ledger/reconciliation regression coverage.

The former FM-01F dependency is now integrated on staging: recurring templates, occurrences and payment commitments are canonical workspace collections; account deletion passes these collections to the shared reference registry; linked payment creation, existing SIP linking and reversal keep transaction and planning state together, with no duplicate posting.

**Accepted deferrals remain explicit:** full Data Health/Audit/Corrections and legacy backup/import to FM-01J; full reports and cross-module analytics to FM-01I. PR #235 was closed unmerged and is not counted as delivered. These accepted deferrals do not authorise silent data repair or financial-rule changes.

**Disposition:** FM-01E staging implementation scope is reconciled and ready for dependent-module work. The Feature Register status remains **In Progress** because its Completed definition requires merge to production `main` and release acceptance. Production `main`, Worker, D1, OAuth, Drive and real financial data remain untouched. The next module-design/audit step is FM-01H Investments & Wealth.


## FM-01H — Investments & Wealth current delivery checkpoint — 26 December 2026

**Programme status: In Progress. Active slice: H1 Investments.** PR #248 (source audit/design) is merged to `staging-next` at `279ce8fd1fbe4c61a36d27883de0681f4b642f30`. PR #249 is open and unmerged on `feat/fm01h-h1-investment-domain`, targeting `staging-next`.

### H1 delivered on PR #249
- Canonical holding, dated manual valuation, explicitly linked contribution and independent non-cash invested-basis adjustment domain contracts.
- Backward-compatible local workspace collections and audit history for investment record create/update/delete.
- Visible More → Investments workspace: create/edit holdings; review invested/current/gain-loss totals; record dated valuations; correct invested basis without cash posting; explicitly link an existing eligible Investment transaction without duplication.
- Synthetic Mutual Fund, EPF/PPF and Stock holdings, valuations and explicit sample Activity links in the isolated `?testData=1` workspace.
- Regression coverage for domain ordering/validation, store persistence/explicit links, synthetic fixtures and the App-level create-holding/update-valuation flow.

### Verification and acceptance
- Exact-head GitHub Actions run `51983886829` passed TypeScript, ESLint, unit tests and production build at head `685c213610289d8a81dbf43962dcf76c3e482b14`.
- Isolated Pages preview succeeded at `https://feat-fm01h-h1-investment-dom.mymoney-staging.pages.dev` (deployment commit `95f235fee3108c4d54e58dfb68e51341801d00a7`, same source tree as the later CI-trigger commit).
- User iPhone acceptance remains pending. PR #249 remains open/unmerged until explicit “Merge”.

### Remaining H1/H2/H3 boundaries
- H1 still requires user device acceptance and final documentation/preview reconciliation.
- H2 Loans & Liabilities (dated balance history, payoff estimates and reciprocal recurring-EMI relationships) is not started.
- H3 consolidated Wealth UI integration is deferred until H1/H2 source contracts reconcile.
- No live market prices, Worker, D1, OAuth, Drive, production `main`, production Pages or real financial data changes.
- FM-01H cannot be marked Completed until the full agreed scope is merged to production `main` and its release/acceptance gates are met.


## FM-01H — current delivery checkpoint — 27 December 2026

**Programme status: In Progress. Active slice: H3 consolidated Wealth.** H1 Investments (PR #249) and H2 Loans & Liabilities (PR #250) are merged to `staging-next` and passed user iPhone staging acceptance. H2 merge commit is `1fd54ba6f78a7c803e18b76321244b18d54466d6`; merged Pages deployment `78a66d78` succeeded at `https://78a66d78.mymoney-staging.pages.dev`.

### H3 implementation in PR #251
- Consolidated read-only Wealth selector across bank/Cash account projections, canonical investment holdings, manual assets, Personal Lending principal receivables and liability balances.
- Manual Property/Other assets with dated values and audited create/edit/delete.
- Investment-type account balances excluded by default when non-zero and unclassified; user can explicitly confirm broker cash only. Unclear balances mark Wealth partial/needs-review.
- Lending Pool and upcoming payment commitments remain excluded from net worth to prevent duplicate or conceptually incorrect totals.
- Synthetic Property/Other asset fixtures and selector regression cases for inclusion, ambiguity and double-counting.

PR #251 is open on `feat/fm01h-h3-wealth-consolidation`, targeting `staging-next`. Current code head `70986bcf2a031a5246c5c67782fd662fb57943d5`; exact-head CI and Pages deployment are still pending verification. No user acceptance or merge approval is recorded. Production `main`, Worker, D1, OAuth, Drive and real financial data remain untouched.

FM-01H remains In Progress until H3 parity, cross-surface regression and staging acceptance gates are completed. Programme production release remains separate and unauthorised.


### H3.1 modern Wealth refinement — 27 December 2026
- The Wealth selector now includes canonical dashboard/account/ledger projection issues in its Partial / review-required state, in addition to unclassified broker cash.
- Wealth overview adds a compact responsive asset-allocation bar and accessible percentage legend using the same reconciled asset totals.
- Theme-aware review-state styling and product-wide modern UX principles are documented in the Frontend Modernisation Plan, Product Roadmap and FM-01H design audit.
- PR #251 remains open/unmerged; exact-head validation and user iPhone acceptance are pending. Do not mark the programme complete or infer production release.


### H3.2 Wealth UX correction — 27 December 2026
- User rejected the first H3 Wealth screen as complicated and plain/documentation-like; redesign as a polished, concise finance overview with net-worth hero, compact allocation, four asset rows and a liabilities summary.
- Broker Cash is removed from the visible Wealth experience. Investment-type account balances are excluded from Wealth; recorded holdings in Investments remain the sole investment valuation source, consistent with the audited legacy formula.
- No broker classification workflow or migration. Stored legacy classification fields remain inert for compatibility.
- Calculation explanation and manual asset maintenance use progressive disclosure. Do not fabricate historical performance or trend data.
- PR #251 remains open/unmerged. Exact code-head CI passed TypeScript, ESLint, 392 tests and production build; exact code-head Pages preview deployed successfully. User iPhone acceptance and explicit merge approval remain pending.

### H3.3 legacy Wealth parity completion batch — 27 December 2026
- Restored one combined Assets list containing every active investment holding and every manually valued Property/Other asset. Investment rows show type, invested basis, latest valuation date/value and route to Investments for management; manual assets retain audited edit/delete actions.
- Restored Upcoming commitments as a separate next-calendar-month cash-flow section: unpaid/part-paid one-time commitments and active Expense recurring schedules, with remaining amounts and due dates. Paid, missed, paused, non-Expense and out-of-month records are excluded.
- Upcoming commitments remain planning-only and never affect net worth, assets or liabilities. Existing liability EMI links remain a single reminder source and are not double-counted.
- Fixed Wealth navigation to open the consolidated WealthWorkspace rather than the standalone LiabilitiesWorkspace; asset and commitments actions route to Investments and Payments & Recurring.
- Added selector regression coverage for partial payments, paid/paused/non-expense exclusions, next-month boundaries and net-worth isolation. Staging-only; PR #251 remains open pending exact-head CI, preview and iPhone acceptance.

- Follow-up visual accessibility refinement: Wealth primary actions (Add asset, Manage, View details) now use solid high-contrast evergreen buttons with explicit hover/active states; secondary Edit/Delete/form actions use readable text and stronger borders. Focus-visible outlines are explicit in light and dark themes.


## FM-01H staging reconciliation and FM-01I handoff — 27 December 2026

**FM-01H staging implementation:** H1 Investments (PR #249), H2 Loans & Liabilities (PR #250) and H3 consolidated Wealth (PR #251) are merged into `staging-next`. H3 includes the unified Assets list, next-month Upcoming commitments, and More → Wealth routing. PR #252 adds the app-wide visual redesign of implemented workspaces. PRs #253–#255 deliver focused Calendar, Wealth and Investments theme/contrast refinements; the user reported iPhone acceptance for these three fixes before authorising the staging merges. All seven PRs target `staging-next`; none is a production release.

- PR #249 merge: `ccbfaa67586ecfff2464e3fc8965bed6b90649e0`.
- PR #250 merge: `1fd54ba6f78a7c803e18b76321244b18d54466d6`.
- PR #251 merge: `50fae4191140955ebf228caab5b261d4d994586b`.
- PR #252 merge: `ae8f9598aa634db5f420eb880a1461f810b8272d`.
- PR #253 merge: `fd7e98c3dd67294ac04cf7a95c84311219ca303e`.
- PR #254 merge: `c3aebc8bd3cbb1a459730dfeeac12e4bc7f29aa6`.
- PR #255 merge: `1bb8b2186b3dfbb81099a93bffa6215f1747a2f4`.

The current staging baseline is `1bb8b2186b3dfbb81099a93bffa6215f1747a2f4`; production `main` remains `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`. This is staging implementation progress only. Do not infer production deployment, data migration, Worker/API integration or programme completion.

## FM-01I — Analytics & Reports — 27 December 2026

**Status: In progress (source audit/design).** The legacy Reports and Spending Analysis source has been audited against the current Next staging baseline. The design brief is `docs/FM-01I_ANALYTICS_REPORTS_AUDIT_DESIGN.md`. It records the selected-month report, Income/Expense/Investment/Free Surplus metrics, smart monthly review, month-over-month insights, category and uncategorised spending, cash-flow and savings rates, six-month trends, recurring Expense estimate, spending drill-down/alerts, and monthly CSV/PDF exports.

Next currently routes More → Reports to the generic unimplemented-module placeholder. FM-01I is the next canonical workstream because source modules FM-01E through FM-01H now have their staging collections/contracts. The immediate gate is user review of the audit/design and its open decisions; runtime implementation has not started. The approved direction remains read-only, synthetic-data-only and staging-first. Full Data Health/Audit/Corrections and backup/import parity remain deferred to FM-01J.


## FM-01J — Settings & Platform — 27 December 2026
- Added a Settings workspace reachable from a persistent top-header gear on every page and from the existing More → Settings & Backups entry; no new bottom tab.
- Added Light, Dark and System appearance choices with local-device persistence and live system-theme following.
- Backup/restore actions remain deferred and are not enabled; Full Data Health/Audit/Corrections remains gated on canonical module readiness.
- Staging branch `feat/fm01j-settings-workspace`; exact-head Cloudflare Pages build (TypeScript + Vite production build) passed and isolated preview deployed at `https://98ba1c8b.mymoney-next-staging.pages.dev/?section=settings&testData=1`. ESLint/unit tests were not run; device review pending. No production or backend changes.


### FM-01J interaction refinement (27 December 2026)
- Refined the header gear as a clear toggle: opens Settings from any page and closes it on a second tap, returning to the page from which Settings was opened.
- Appearance is now collapsed by default and expands on demand; the selected Light/Dark/System choice remains visible in the collapsed row.
- Refined the gear artwork, active state, rotation feedback, focus treatment and compact mobile sizing. No new bottom tab; More entry remains.
- Validation of this refinement and its isolated preview is pending; prior intermediate preview is not the acceptance build.


### FM-01I Reports implementation reconciliation — 27 December 2026
- Reports and Spending Analysis implementation is integrated onto the current `staging-next` baseline, preserving the merged Settings workspace and theme/gear behaviour.
- Report projections remain read-only; no schema, Worker, D1, OAuth, Drive, or production changes.
- Exact-head CI and isolated Cloudflare Pages preview are required before merge.


### FM-01I Reports implementation reconciliation — 27 December 2026
- Reports and Spending Analysis implementation is integrated onto the current `staging-next` baseline, preserving the merged Settings workspace and theme/gear behaviour.
- Report projections remain read-only; no schema, Worker, D1, OAuth, Drive, or production changes.
- Exact-head CI and isolated Cloudflare Pages preview are required before merge.


### FM-01K — Interactive navigation icon refresh (27 December 2026)
- Replace mixed text glyphs and one-off SVGs with a shared outlined icon system across desktop sidebar and mobile bottom navigation.
- Add compact outlined active states, hover/focus feedback, pressed/tap response, and reduced-motion support while preserving existing tab labels, routes, and layout.
- Stage and verify on iPhone before merge; production remains untouched.


### FM-01K — More-menu icon consistency follow-up (27 December 2026)
- All ten More shortcuts now use the shared outlined SVG icon component rather than mixed text glyphs.
- Shortcut icon containers now share the navigation's subtle hover/focus/pressed treatment, with reduced-motion support and unchanged labels/routes.
- Added automated coverage for all ten shortcut icons and a Reports navigation action. Exact-head verification and iPhone review remain pending.


### FM-01K More menu icon consistency (27 December 2026)
- All ten More menu shortcuts now use the same outlined SVG artwork as desktop/mobile navigation; text glyph icons are no longer shown in the shortcut tiles.
- Interactive feedback includes hover/focus, pressed/tap and reduced-motion handling. Labels, descriptions and navigation destinations remain unchanged.
- Workspace identity icon also uses the selected module's shared SVG. Staging validation and iPhone re-review pending.


## FM-01J — Data Health, Audit & Safe Data Portability (27 December 2026)

**Status: In progress — one consolidated PR #260.** User requested the full approved scope in one implementation/review unit, not multiple smaller PRs.

Scope includes:
- Read-only data-quality and cross-reference checks for Accounts, Transactions, Personal Lending, Planning, Payments & Recurring, Investments & Wealth, and Audit History.
- Preserve legacy Data Health checks for transaction and lending integrity, paid/overdue one-time payments, recurring amount/date/frequency/account checks, paused reminders and overdue recurring reminders.
- Keep review actions reversible and auditable: Open record/workspace, Mark expected, Dismiss, Show again and Keep both. No automatic correction or deletion.
- Extend audit capture to Data Health/duplicate-review decisions and workspace restore.
- Add current-schema local JSON export and a validated import preview with record counts and explicit whole-workspace replacement. A valid restore can recover a malformed local workspace and records a workspace-restore audit event.
- Preserve Settings appearance preferences and global navigation.

**Not included:** Google Drive sync/OAuth, automatic cloud backup, production backup credentials, legacy-format JSON migration, backend/API integration or real financial data. These remain gated by field-by-field migration mapping and proven staging isolation.

PR #260 is the single draft/open PR against `staging-next`; no merge or production release is authorised. Validation and iPhone acceptance are pending.


## FM-01J validation update — 27 December 2026

- Frontend Next verification passed on application commit `a6ef3718420300044ed27bcb0e92ab83d63d38ca`, workflow run #1165: TypeScript, ESLint, **43 test files / 413 tests**, and production build all passed.
- Dedicated Cloudflare Pages project `mymoney-next-staging` preview deployment `2584a76c-4ec3-4f6e-91ab-9585f482fef6` succeeded for the same application commit: https://2584a76c.mymoney-next-staging.pages.dev
- iPhone Safari / Home Screen acceptance remains pending. PR #260 is open and unmerged; explicit merge approval is still required.
- A separate legacy Worker Builds check ran `npx wrangler preview` and failed because the existing Wrangler configuration has no `previews` block for its D1 binding. No Worker code/configuration was changed and no Worker deployment occurred. Do not add D1 preview configuration as part of this frontend-only PR; retain this as a separate infrastructure task.
- No production `main`, Pages, Worker, D1, API, OAuth, Google Drive or real financial data was changed.


### FM-01J iPhone review usability correction — 27 December 2026
- Added staging-only synthetic dataset controls directly to Data Health so reviewers can load the full multi-module fixture without navigating away to More.
- Kept all seven Data Health categories visible, including explicit no-issues states and per-category counts.
- Clarified the local restore flow: choose a compatible JSON backup through the iOS Files picker; the validated record-count preview and Replace / Cancel actions appear after file selection. There is no in-app backup-file list.
- Same consolidated PR #260; exact-head validation and refreshed preview pending. No merge or production action authorised.


### FM-01J corrected Data Health preview — 27 December 2026
- Latest code commit 3fbb6da6e371f5a649a044b80064341878b17b6e passed the dedicated Cloudflare Pages build and deployment: https://52226e3e.mymoney-next-staging.pages.dev (deployment 52226e3e-9c4a-4432-be3b-db4aebeeeb62).
- The earlier code commit b4e85321d7b76d909cb1a968238caea96f3b5dbd passed GitHub Actions workflow 52073555820 (TypeScript, ESLint, unit tests and production build). The later record-count UI refinement has a successful exact-commit Pages build; a separate GitHub Actions run for that exact commit was not exposed.
- Corrected preview now exposes Load sample data / Reset sample data at the top of Data Health, keeps all seven categories visible, and shows record counts alongside finding counts. Settings explains the iOS Files picker restore flow.
- iPhone review remains pending. PR #260 remains open/unmerged; production remains untouched.


## FM-01J staging acceptance and merge — 27 December 2026

**Status: Staging implementation accepted and merged; overall modernisation remains in progress.** PR #260 squash-merged to `staging-next` as `8b7ee5db49237b93274aece5f8c9bfedfd71436a` after user iPhone acceptance. It adds read-only Data Health coverage across seven canonical groups, auditable review decisions, current-schema local JSON export and validated restore with explicit replacement. The review-discovered discoverability/empty-state issues were corrected in the same PR and accepted on iPhone. Legacy JSON migration, Google Drive/OAuth, automatic cloud backup and backend integration remain deferred. Production release is not implied.

### FM-01K — Integration & Release readiness audit
- **Status:** Audit drafted; user review/open decisions pending.
- Live configuration confirms the dedicated Next Pages project has production deployments disabled and previews enabled for all branches, but Cloudflare Access is not enabled and previews are public. Synthetic data only.
- The dedicated staging Worker remains a fail-closed HTTP 503 placeholder; staging D1 has zero tables; no frontend API integration exists.
- Current-schema local JSON export/restore is available, but legacy migration and disaster-recovery readiness are not established.
- PWA/offline behaviour, consolidated cross-module regression, accessibility, backup/rollback rehearsal and production cutover readiness remain unverified.
- See `FM-01K_INTEGRATION_RELEASE_READINESS_AUDIT.md`. No production/infrastructure implementation is authorised.


### FM-01K follow-up — baseline and confirmed decisions (27 December 2026)
- Public preview + synthetic-only decision is confirmed; no Cloudflare Access changes.
- Exact `staging-next` commit `8b7ee5db49237b93274aece5f8c9bfedfd71436a` has a successful Next Pages deployment. Fresh full frontend CI on that merged SHA remains pending.
- Separate `mymoney-app` Workers Builds trigger failed because `npx wrangler preview` lacks preview D1 configuration; shared root `wrangler.jsonc` describes production resources. No configuration or resource was changed; resolve only through explicit staging/production separation.
- Legacy-first backup strategy confirmed: preserve original app and data, create/verify a separate complete copy, and redesign UI independently. Import/conversion/overwrite remain on hold.


## FM-01K — backup and migration integration checkpoint (27 December 2026)

- Local recovery foundation: provider-neutral backup contract, rolling same-device IndexedDB checkpoints, debounced saves, checkpoint history and validated restore. User confirmed the iPhone preview worked. This is local recovery, not off-device backup.
- Remote backup architecture: provider-neutral snapshot coordinator, integrity checks, retry/status model and safe restore design are documented separately. No remote provider, Google OAuth, Worker/D1/API or Drive connection is implemented.
- Legacy migration: selected source inventory, candidate collection mapping, high-risk semantic areas, dry-run report and atomic-import safeguards are documented separately. Exact field-level mapping and importer remain pending.
- Preserve the legacy app, original backup file and production services. No personal financial data is committed or placed in public staging.


## FM-01K — integrated backup and migration delivery (27 December 2026)

- PR #265 merged to staging-next as 79b83fe8a6c8f924952392a72a0412f28cb47cca. It consolidates the iPhone-reviewed local IndexedDB recovery foundation, the remote-backup architecture design and the legacy-to-Next migration map.
- Exact-head GitHub Actions run 52082170439 passed TypeScript typecheck, ESLint, unit tests and production build. Cloudflare Pages staging deployment succeeded at https://a897c972.mymoney-next-staging.pages.dev.
- Original PRs #262, #263 and #264 were closed as superseded by #265; their distinct accepted work and documents are included in the merged integration.
- Remote backup remains design-only. Legacy migration remains mapping-only; exact field-level mapping, deterministic fixtures and private dry-run reconciliation are next. No real-data import or Google/Worker/D1/Drive connection was introduced.


## FM-01K — field-level migration schema audit (27 December 2026)

The legacy source and current Next domain contracts have now been inspected field by field. Existing account/transaction, planning and lending adapters are documented as typed/oracle adapters, not as a complete importer. Remaining unmapped areas include liabilities, assets, investments, review decisions and audit entity aliases. See FM-01K_FIELD_LEVEL_SCHEMA_AUDIT.md. No importer or real-data import has been implemented.


## FM-01K — deterministic migration candidate (27 December 2026)

PR #267 extends the field-level audit with a pure legacy-to-Next candidate converter and synthetic tests. It preserves the source archive, rejects malformed or sub-paise amounts without rounding, uses deterministic IDs only for legacy records that lack IDs, and reports unresolved references/unsupported types. The candidate is diagnostic only: `canImport` remains false and there is no local or cloud import path. Exact-head verification run 52083543161 passed TypeScript, ESLint, 419 tests and production build; Pages preview https://4df87e93.mymoney-next-staging.pages.dev. Next gates are exhaustive lending/cash one-effect reconciliation and a local-only dry-run preview.


### FM-01K — local legacy dry-run UI (27 December 2026)

PR #267 adds a local-only legacy backup dry run in Settings. The browser parses the selected JSON file, builds a diagnostic conversion candidate in memory, and displays counts/issues. The file is not uploaded, stored, imported, or used to change the active workspace. Public staging is synthetic-only; do not select personal financial data. Exact-head validation/deployment are pending. No import or cloud integration is enabled.

## FM-01K — local dry-run and projection (27 December 2026)

PR #267 now provides a browser-memory-only legacy JSON dry run in Settings. It reports collection counts, blocking issues/warnings, projected account balances and Lending Pool postings/balance using existing pure projection logic. No upload, storage write, recovery point, workspace restore or import occurs; `canImport` remains false. Linked repayment interest is checked against one loan/repayment identity and duplicate linked income is blocked. Remaining work is expanded Pool/Cash source-pair fixtures and iPhone review with synthetic JSON only. Exact-head Actions run 52084818001 passed TypeScript, ESLint, 421 tests across 44 files and production build; preview https://6400646f.mymoney-next-staging.pages.dev.


### FM-01K — expanded synthetic reconciliation fixtures (27 December 2026)

Added synthetic end-to-end dry-run fixtures for Lending Pool source pairing (account funding, principal lent, principal/interest repaid, Pool adjustments) and historical Cash include/exclude treatment around the Cash Wallet opening date. Expected balances are asserted in minor units, and the fixture verifies that the linked Pool interest Income is not posted a second time. Exact-head CI and Pages deployment for the new test commit are pending; no importer, real backup, cloud connection or production/legacy service change is included.


### FM-01K — repayment ownership integrity gate (27 December 2026)

Tightened linked repayment validation: a transaction's `lendingLoanId` and `lendingRepaymentId` must identify a repayment nested under that exact loan, not merely a repayment with a matching ID somewhere in the backup. Repayment IDs are also checked for uniqueness across loans. Added a synthetic wrong-parent regression fixture. This is a fail-closed migration diagnostic; no financial records are changed. Exact-head CI and Pages deployment are pending. Import remains disabled; production and legacy services remain untouched.


### FM-01K historical review integrity follow-up (27 December 2026)
- Duplicate-review pair keys are parsed only in explicitly supported two-ID forms and both transaction IDs must exist in the same source backup; opaque, malformed, self-pairs and dangling pairs block the candidate.
- Data Health review targets are checked against the corresponding migrated collection. Null targets remain valid; malformed, unsupported collection aliases and dangling record IDs block the candidate rather than being silently retained.
- Added synthetic regression tests for dangling duplicate pairs, dangling Data Health targets, and valid historical references.
- Candidate remains non-importable (`canImport: false`). No upload, workspace write, import, cloud connection, legacy service or production resource is touched.
- Exact-head CI and updated Pages deployment are pending.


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


### FM-01K — liability migration integrity (27 December 2026)
- Reciprocal liability/reminder relationship validation and nested balance-history ID/value checks are included in the deterministic legacy candidate audit.
- Candidate remains dry-run only (canImport: false); real-data import and production release are not enabled.


### FM-01K — paid commitment and singular occurrence-link validation (27 December 2026)

- A commitment marked paid must retain a resolvable link to its existing transaction. The dry-run refuses a paid commitment with no transaction reference and never synthesizes a replacement expense.
- A supplied singular recurring-occurrence transactionId must be a non-empty string; malformed values are no longer silently normalized to an empty link list.
- Added synthetic regression coverage for both malformed cases. Import remains disabled; no personal backup, workspace write, cloud connection, production or legacy service change is included.


### FM-01K consolidated audit follow-up (27 December 2026)

- Added non-negative financial amount validation for asset, liability/baseline, investment, budget, goal, recurring, commitment, lending, Lending Pool and cash-adjustment fields. Legitimately signed reconciliation differences and transaction direction semantics are not rewritten.
- Required source liability rate and remaining term; missing values are no longer silently converted to 0% and zero months. Optional extra-payment fields retain their documented zero default.
- Validates optional transaction links to recurring templates, occurrences and commitments, plus both sides of liability/reminder links. Present malformed or dangling references block candidate acceptance.
- Added synthetic regression tests. Import remains disabled; this is still a dry-run candidate only.


## FM-01K consolidated audit and release-readiness checkpoint — 27 December 2026

**Verified on exact PR head `f0cf9c9acd444d2f10646bf03092230aa3e5009d`:** GitHub Actions run #1221 passed TypeScript, ESLint, all 445 unit tests across 44 files, production build and lockfile artifact review. The matching `mymoney-next-staging` Pages deployment completed successfully. This is automated verification, not iPhone acceptance.

**Still open; not represented as completed:**
- Full interactive browser regression has not been demonstrated by the unit/jsdom suite; the user must review the exact preview on iPhone before merge.
- The Next app currently has no PWA manifest/service-worker assets in `frontend-next/public`, and its Vite config has no PWA plugin. The root-level manifest and `sw.js` belong to the preserved legacy app and are not evidence of Next offline support.
- The legacy Worker build/configuration check remains a separate unresolved staging issue: its configuration references the legacy D1 binding and does not yet provide an isolated preview database configuration. No Worker deployment or D1 mutation is authorized or performed.
- Rollback rehearsal and source-backup integrity rehearsal remain unperformed. The frozen legacy source and backup path remain untouched.
- Migration import remains deliberately disabled (`canImport=false)); no atomic importer, pre-import export or rollback mechanism is being enabled by this PR.

**Guardrails:** synthetic fixtures only; public staging only; no personal backup upload/restore, Google OAuth/Drive, Worker deployment, D1 changes, production merge or legacy service modification.


### FM-01K audit additions — normalized identity and lending metadata (27 December 2026)

- Repeated explicit IDs inside the legacy `recurring` collection now block conversion; a row already represented in `recurringTemplates` remains a deliberate compatibility skip.
- Duplicate-review decisions now require unique normalized transaction pairs; reversed pair order is treated as the same pair.
- Loan monthly interest rates and repayment elapsed-interest metadata are validated before projection (non-negative finite rate; elapsed months in half-month increments).
- Synthetic tests cover each case. The audit remains dry-run only and import remains disabled.


### Exact-head verification update — 27 December 2026

The consolidated audit commit `3909a0a2973988ef7e8dfc81da13e8ad4eb371fe` passed GitHub Actions run #1223: TypeScript, ESLint, **448 tests across 44 files**, production build and generated lockfile artifact review. The matching `mymoney-next-staging` Pages deployment is in progress; the preview URL is not considered ready until Cloudflare reports the deploy stage successful. This automated check does not replace iPhone review.


## FM-01K backend foundation — schema v1 (27 December 2026)

| Feature ID | Feature | Core scope / acceptance criteria | Status | Implementation / validation |
|---|---|---|---|---|
| FM-01K-DB-01 | Next D1 schema v1 and migration tests | Source-controlled workspace/membership/record/settings/audit/idempotency schema; preserve current Next record collections and stable identities; local SQLite migration tests; no live D1 apply or Worker enablement. | Staging schema applied | PR #273 merged as `eefaaa960b57154317223bba5c39cdb1701fa8d2`; exact-head GitHub Actions passed 9/9 Worker + schema tests. Applied `0001_workspace_storage.sql` to the dedicated empty `mymoney-staging-db`; read-only verification confirms six app tables, migration ledger entry and zero workspaces. Next-only Wrangler D1 binding is proposed in PR #274; Worker is not deployed. Cross-collection validation remains an API responsibility and must be transactional. |


## FM-01K backend foundation — workspace access contract (27 December 2026)

| Feature ID | Feature | Core scope / acceptance criteria | Status | Implementation / validation |
|---|---|---|---|---|
| FM-01K-API-01 | Workspace access and write preconditions | Reject unverified principals; enforce workspace membership and role capabilities; require optimistic revisions; validate record identity; canonicalize and hash idempotency requests. | In progress | PR #275; pure helpers and Node tests. Not wired to HTTP/D1; session verification, transactional writes, domain-reference validation and audit persistence remain open. Worker remains fail-closed. |

Status reconciliation: PR #274 has since been merged as `29c69a012648185571d2705ad8524888b890159d`; the isolated staging D1 binding and previously verified migration are in `staging-next`. The Worker has not been deployed.


## FM-01K backend foundation — current status (27 December 2026)

| Feature ID | Feature | Core scope / acceptance criteria | Status | Implementation / validation |
|---|---|---|---|---|
| FM-01K-API-02 | Cross-collection write validation | Validate documented workspace references, stable identities, nested repayment ownership, duplicate linked repayment postings and reciprocal liability/recurring links before writes. | In progress | PR #276 adds pure `worker-next/src/workspace-domain.js` and synthetic tests. Not wired to D1 or HTTP routes; exact-head CI is pending. Full financial one-economic-effect validation remains open. |
| FM-01K-API-01 | Workspace access and write preconditions | Verified principal provenance, membership/role, revision preconditions, stable record identity and canonical idempotency request hash. | Foundation merged; integration pending | PR #275 merged as `0e2476c1dbdebe777cd0739fca19ca70007a76e6`. Helpers are not an authentication resolver or transactional write service. |
| FM-01K-DB-01 | Next D1 schema v1 and migration tests | Workspace-scoped records, memberships, settings, audit and idempotency schema; isolated staging binding/migration. | Staging foundation applied | PRs #273 and #274 merged; dedicated staging D1 migration applied and read-only verified. Worker remains undeployed. |


| Feature ID | Feature | Core scope / acceptance criteria | Status | Implementation / validation |
|---|---|---|---|---|
| FM-01K-API-03 | Atomic D1 record update | One D1 batch must claim idempotency, recheck membership/revision, update record, append immutable audit and persist exact response or roll back all effects. | Source-only foundation; stacked PR pending | `worker-next/src/workspace-write.js` and migration `0002_atomic_record_updates.sql`; local SQLite tests cover replay, access denial, races and rollback. Depends on PR #276. Not routed or deployed; migration v2 unapplied. |


## FM-01K backend foundation — financial one-economic-effect validation (27 December 2026)

| Feature ID | Feature | Core scope / acceptance criteria | Status | Implementation / validation |
|---|---|---|---|---|
| FM-01K-API-04 | Financial one-economic-effect validation | Transfers, account/Cash lending, Lending Pool funding/loans/repayments, linked interest and investment contributions must not create duplicate or contradictory balance effects; preserve historical Cash include/exclude treatment; strict paise precision; reconciliations/reminders remain non-posting observations. | Pure diagnostic implemented; verification pending | `worker-next/src/workspace-financial-effects.js` plus synthetic Node tests. Not wired to D1 or HTTP routes. Explicitly linked lending interest and investment contributions are checked; unlinked historical transactions are not heuristically matched. Worker remains fail-closed. |


## FM-01K backend integration — atomic workspace mutation coordinator (27 December 2026)

| Feature ID | Feature | Core scope / acceptance criteria | Status | Implementation / validation |
|---|---|---|---|---|
| FM-01K-API-05 | Validated atomic multi-record workspace mutation | Validate a complete candidate workspace against structural and financial one-effect rules; check per-record and workspace revisions; atomically persist inserts/updates/deletes, immutable per-record audit events, idempotency response and one workspace revision advance. | Source-only; exact-head verification pending | PR #278 adds `worker-next/src/workspace-mutation.js`, migration `0004_atomic_workspace_mutations.sql` and synthetic SQLite tests for multi-record commit, replay, invalid candidate rejection and concurrent-writer rollback. Not wired to HTTP routes; migration unapplied. Worker remains fail-closed. |


## FM-01K authentication decision — single-owner passkeys (27 December 2026)

| Feature ID | Feature | Core scope / acceptance criteria | Status | Implementation / validation |
|---|---|---|---|---|
| FM-01K-AUTH-01 | Single-owner iPhone-first passkey authentication | Cryptographically verify WebAuthn registration/assertion; one immutable owner; staging/production origin isolation; secure revocable sessions; CSRF/Origin protection; audited recovery and passkey re-enrolment. No password or multi-user sharing. | In progress | User approved DEC-070. Design: docs/FM-01K_PASSKEY_AUTH_DESIGN.md. No authentication code/routes enabled yet; Worker remains HTTP 503. Must pass cryptographic, route, recovery and iPhone staging acceptance before any route enablement. |


## FM-01K Phase 2 — passkey service, browser client and fail-closed route gate (27 December 2026)

| Feature ID | Feature | Core scope / acceptance criteria | Status | Implementation / validation |
|---|---|---|---|---|
| FM-01K-AUTH-01 | Single-owner iPhone-first passkey authentication | Cryptographic WebAuthn verification; one immutable owner; exact staging/production origin isolation; secure revocable sessions; CSRF/Origin protection; one-time offline recovery and re-enrolment; no password or multi-user sharing. | In progress — routes deliberately disabled | PR #278 now contains SimpleWebAuthn-backed service/route modules, hashed one-time challenges/sessions/recovery verifiers, browser WebAuthn adapter, same-origin API client, standalone auth panel and API contract tests. Synthetic P-256 registration/assertion fixtures are accepted by the real SimpleWebAuthn verifiers. The panel is not mounted in App; route modules are not imported by the Worker entry point, which remains HTTP 503. No live iPhone flow is claimed. |
| FM-01K-API-06 | Passkey browser API contract and fail-closed entry-point regression | Test same-origin browser ceremony contracts and prove auth/workspace routes cannot activate merely because bindings exist. | In progress — exact-head CI pending | Commit 7c24565c3dd1e87819301d1d5022644770f3d7b7 passed frontend workflow 52104482462 and Worker workflow 52104482465. Follow-up commit 0a5cd9c352d500dcc56f2cf4e0af0afa32c2022d adds route-denial regression coverage; documentation follow-ups culminate at e07c4920505e88ab124ba522fb473686cfb05a62, whose source/test tree at d5cf4ed6cfa0c704ef5674d4e931ee16766a7064 passed frontend workflow 52104808075 and Worker workflow 52104808043. Later commits were documentation-only. See FM-01K_PHASE2_PASSKEY_CLIENT_AND_ROUTE_GATE.md. |


## FM-01K same-origin API proxy foundation (27 December 2026)

| Feature ID | Feature | Core scope / acceptance criteria | Status | Implementation / validation |
|---|---|---|---|---|
| FM-01K-API-07 | Fail-closed Pages-to-Worker same-origin proxy | Proxy only auth and protected workspace API paths through a dedicated staging Service Binding; require exact HTTPS origin and explicit staging marker; reject preview/cross-origin requests; never fall back to production or a public Worker URL. | Source-only foundation passed CI; Cloudflare binding not configured | Pages Functions routes and shared proxy are in frontend-next/functions. Exact code head 79b0db0b11475166196663dfa27cc6b40e8481bd passed frontend workflow 52105364870 and Worker workflow 52105364781. No Pages/Worker environment variables, Service Binding, route, secret or deployment was changed. Live binding/IP/rate-limit acceptance remains open. |


## FM-01K protected workspace browser client (27 December 2026)

| Feature ID | Feature | Core scope / acceptance criteria | Status | Implementation / validation |
|---|---|---|---|---|
| FM-01K-API-08 | Same-origin workspace snapshot and atomic mutation client | Read workspace snapshot without caching; submit atomic multi-record changes with CSRF, workspace revision and idempotency; validate request envelope; preserve exact server response shape. | Source-only client passed CI; app/backend integration pending | Added frontend-next/src/auth/workspace-api.ts and tests. Exact code head ee354d8dc0d1cb684a010abe3402d7ca5054dacf passed frontend workflow 52105915257 (48 files / 470 tests) and Worker workflow 52105915218. Not wired to local store or UI; no live D1 API. |


Read-only Cloudflare topology review (27 December 2026): the staging Worker remains non-public on workers.dev and no incoming Pages Service Binding was reported. The Pages project recognizes Functions, has production deployments disabled, previews enabled for all branches, and no configured environment variables in the project response. No Cloudflare configuration changed. Treat previews as public/synthetic-only until access protection is evidenced; proxy activation remains blocked pending explicit review.


## FM-01K authenticated workspace sync — 27 December 2026

| Feature ID | Feature | Core scope / acceptance criteria | Status | Implementation / validation |
|---|---|---|---|---|
| FM-01K-AUTH-02 | Dedicated staging Worker and owner passkey provisioning | Separate Next staging Worker/D1 and stable origin/RP ID; protected passkey session; one-time owner bootstrap; recovery and exact origin enforcement. | Staging provisioning verified; live browser flow still requires end-to-end verification | PRs #278/#279 merged. Dedicated Worker deployment succeeded; D1 migrations 0001–0006 applied; one owner workspace, passkey credential and session row verified; bootstrap consumed. D1 state is not proof of the live browser ceremony. |
| FM-01K-API-09 | Authenticated remote workspace hydration and atomic sync | Load authenticated owner workspace before enabling writes; validate snapshot; preserve pre-hydration local archive; revision/idempotency guarded atomic record and settings writes; encrypted offline queue; conflict-safe reconciliation. | Implemented and merged to `staging-next`; end-to-end acceptance pending | PRs #280–#283 merged in dependency order. Merge commits: `0d0f7165b537afb72d59f7d7af95b12db86d7c38`, `a304cab27cbc1237f01a4b83a10fdb131a0a63fc`, `ea68ff4a9faa97101a9d81da1ce9559cae40730f`, `37c7e2f13363ad64d12ce24bf0be1df9f724dff5`. Exact-head CI passed; see `FM-01K_WORKSPACE_SYNC_IMPLEMENTATION.md`. Migration 0007 remains unapplied. |
| FM-01K-API-10 | Staging browser end-to-end acceptance | Verify stable Pages → Service Binding → Worker → D1 read/write path, CSRF/origin/rate-limit behaviour, snapshot hydration, atomic mutation/replay, offline retry and conflict resolution on iPhone using synthetic data. | Not yet accepted | Live browser endpoint verification and iPhone sync-runtime acceptance remain outstanding. D1 migration 0007 is source-controlled but not yet applied. |
| FM-01K-MIG-01 | Legacy-to-Next financial data migration | Complete field mapping, pre-import export, duplicate/omission analysis, atomic import, reconciliation, recovery and rollback before any real-data import. | Not started / separately gated | No legacy data has been imported or synced. This implementation intentionally does not upload existing local data; it preserves a device-local archive before authenticated remote hydration. |

No FM-01K integration feature is marked Completed. Production and legacy resources remain unchanged; real financial-data migration and production cutover are not authorised.



## FM-01K current verified status — 27 December 2026 (supersedes older rows above)

| Feature ID | Feature | Status | Current evidence / limits |
|---|---|---|---|
| FM-01K-AUTH-02 | Dedicated staging Worker and owner passkey provisioning | Staging provisioned and iPhone-verified | Dedicated staging Worker/D1 and owner passkey remain isolated from production. Migration 0007 is applied to staging; all seven migrations and 10 triggers were verified, with a pre-migration time-travel bookmark. |
| FM-01K-API-09 | Authenticated workspace sync | Implemented; user-verified staging acceptance passed | iPhone tests confirmed passkey login, synced writes, refresh persistence, offline queue/retry, edit/delete persistence, sign-out, fresh login, app restart and private Safari sign-in. Simultaneous multi-session conflict remains unverified; automated reconciliation tests are separate evidence. |
| FM-01K-API-11 | Protected server audit history | Merged; CI passed | PR #286 merged to `staging-next` as `09dd30badf9d8dd9d86b042b7008d584ce2ad979`. Worker and frontend exact-head CI passed. |
| FM-01K-REC-01 | Recovery rotation and conflict regression coverage | Open draft PR | PR #285 exact head `0060f2fe06417588b2d02e8ccb5be3ea392bed75`; Worker and frontend CI passed. Not merged. |
| FM-01K-MIG-01 | Legacy-to-Next financial data migration | In progress; import disabled | Source mapping remains read-only. New PR #287 adds exact-source SHA-256 manifest generation, privacy-minimised count/diagnostic reporting, verified same-device rollback checkpoints and guard-before-restore. It does not import or upload financial data. |

Production, legacy app, production Worker/D1, Google Drive and real-data import remain untouched and separately gated.

## FM-01K atomic import preflight reconciliation — 27 December 2026

The atomic import preflight helper and protocol are now carried forward on reconciled draft PR #290, based on the current staging head after PR #287 merged. The helper counts inserts, updates, deletes and settings together, calculates exact serialized request size, and blocks when source fingerprint, mapper, queue, in-flight mutation, revision, 100-change, or 256 KiB limits fail. Oversized candidates are rejected rather than split. Import remains disabled; no source upload or D1 write is introduced. See [atomic import protocol](FM-01K_ATOMIC_IMPORT_PROTOCOL.md).

## FM-01K read-back reconciliation — updated staging base — 27 December 2026

PR #287 migration safety and reconciled PR #290 atomic import preflight are merged. The read-only post-commit reconciliation helper is carried forward on reconciled draft PR #291. It compares all 23 synchronized collections by stable identity, reports missing/extra/changed IDs and SHA-256 hashes without record payloads, compares settings, and requires workspace identity/revision, commit audit evidence and independently calculated financial projections. It is not wired to an importer. The remote financial projection adapter remains a separate requirement; import stays disabled.

## FM-01K financial projection and recovery — 27 December 2026

Merged milestone work is being prepared on `fm01k-financial-projection-recovery`: the new adapter recalculates account and Lending Pool effects from a supplied workspace snapshot using the canonical domain posting engine, and the pure recovery state machine requires server idempotency evidence plus full read-back reconciliation before classifying a commit as complete. Synthetic tests cover changed financial effects and fail-closed ambiguity. This remains implementation groundwork only: no importer is wired or enabled, no idempotency lookup endpoint exists yet, and no remote write is performed.

The same open implementation batch also adds a protected, read-only idempotency lookup helper and route to the isolated workspace route module. It returns only request hash/state/response metadata, scoped to the verified workspace member. The route module remains disconnected from the deployed Worker entry point. A `not_found_now` lookup is not definitive proof of non-commit because the original request may still commit. No live endpoint is enabled.


## FM-01K reconciliation checkpoint — 27 December 2026

- PR #285 recovery-rotation and sync-conflict coverage is merged to `staging-next` (squash `4034f7cae500f1b06cdf5442e8b9a09e07cd06bc`).
- PR #292 financial projection and ambiguous-import recovery foundations are merged (squash `9bcc15f8485cd29fe60a5d410503277bcab3edb8`). The recovery classifier now keeps a missing idempotency lookup ambiguous; exact-head frontend and Worker CI passed.
- Original PR #284 diverged from current staging and was superseded by reconciled PR #293. PR #293 carries the atomic passkey enrolment/recovery implementation and synthetic rollback/rotation tests onto the latest staging head; it remains subject to exact-head Worker verification before merge.
- Legacy import remains disabled. No real financial data, production resources, or legacy resources have been changed. No importer, automatic retry, compensation, or live idempotency route has been activated.


## Documentation status reconciliation — 29 December 2026

The older FM-01K rows and dated status sections above are retained as historical checkpoints and must not be interpreted as the latest overall delivery state. PR #346, #347 and #348 are merged to `main`; PR #348 merge commit is `910be90f073b9edd752fcd7a4a3c622a6642169b`. The production Pages workflow for that commit completed successfully. This deployment result is not a claim that every possible real-device conflict, retry and server read-back scenario has been separately re-tested.

Per user direction, further sync development is paused while the current implementation is working as expected. Do not open additional sync enhancements or refactoring tasks unless a confirmed defect or data-safety issue is found. Treat this as a delivery/maintenance pause, not as authorisation to mark unrelated migration, data-reconciliation or cutover gates complete. Real-data migration and production data cutover remain separately gated.

The 29 December documentation comparison found 81 Markdown files on main and 80 on staging-next. The missing staging-next path is `docs/WORKSPACE_CONFLICT_RECONCILIATION_DESIGN.md`; copy/reconcile it through the controlled main-to-staging-next workflow.
