# My Money — Product Roadmap & Direction

**Document status:** Product direction and development guardrails  
**Roadmap version:** 1.6  
**Last reviewed:** 27 December 2026  
**Repository:** `Ajay78/mymoney-app`

This document is the durable source of truth for the product direction discussed and agreed for My Money. It exists to preserve continuity across development sessions and prevent feature drift. Before proposing or implementing a new feature, read this document and check the current application and open pull requests.

## Read this first — current operating direction

**One-go execution direction — 27 December 2026:** The active workstream is **FM-01K Integration & Release**. The consolidated migration-safety foundation is merged to `staging-next` in PR #294 at `87c53b7e9c01fc864901653015598e11704a945a`. It includes the device-local persistent import journal, restart-safe one-shot coordinator, exact-body workspace mutation/idempotency API clients, checkpoint verification, audit-event checks, full 23-collection/settings/account/Lending Pool reconciliation adapter, synthetic tests and documentation. Exact-head frontend CI passed (typecheck, lint, unit tests and build); the dedicated `mymoney-next-staging` Pages deployment succeeded at the stable staging origin. The adapter is not yet connected to the user-facing migration screen or app-level sync freeze/resume controls; import remains disabled. The next development slice is to connect that UI safely and run a full synthetic end-to-end import/recovery drill before any real-data import is considered.

**Current verified operating state — 27 December 2026:** PRs #287, #290–#294 are merged to `staging-next`; migration 0007 is applied to the dedicated staging D1 and user-verified passkey/workspace-sync/offline/recovery acceptance for the current staging flow is recorded. PR #293 merged at `711d82d716d686e7a646ac88332623b876ea62a2`; PR #294 merged at `87c53b7e9c01fc864901653015598e11704a945a`. Dedicated Next Pages deployment for PR #294 completed successfully with `MY_MONEY_API_ENV=staging` and the Service Binding targeting `mymoney-next-staging-api`. The manual competing-edit conflict test remains uncompleted; automated conflict coverage is the evidence for that case. No D1 migration was added by PR #294 and no real financial data was imported. A temporary default-branch file commit during development was immediately reverted; the file is absent from final `main`, and the production-configured `mymoney-app` Worker was restored to its prior version (version 150, unchanged code fingerprint). Do not infer production cutover or real-data import approval.

**FM-01E D2 update — 24 December 2026:** D1 is closed (PR #162); D2's approved pure-domain scope is implemented by PRs #163–#165, merge documentation was reconciled by PR #166, and D2 closeout PR #167 is merged. See [FM-01E D2 closeout](FM-01E_D2_CLOSEOUT.md). D3's pure posting projection (PR #168) and pure DEC-050 assessment (PR #170) are merged. PR #171 merged the staging command/UI path as `7f673e87bd97aead7a70c5338bc31e50776792e3`; exact-head CI passed and the user confirmed the staging warning behaviour works. Remaining FM-01E work includes historical correction/import behaviour, linked-module integration and full legacy parity.


The highest active priority is FM-01, documented in [the My Money Next modernisation plan](FRONTEND_MODERNIZATION_PLAN.md). The legacy roadmap phases below remain preserved but paused; do not resume them without a new explicit user instruction.

**Live FM-01 update — 24 December 2026:** FM-03 foundation and FM-01 foundation/design/navigation work are merged to `staging-next`; the complete PR-by-PR record, including subsequent FM-01E D1/D2/D3 slices, is in [FM-01 PR history and documentation audit](FM-01_PR_HISTORY_AUDIT.md). FM-01E PRs #141–#151 cover the mock-only account/transaction workspace, payment modes, transaction/account editing safeguards, Activity filters, account details, Cash adjustments, reconciliation, isolated browser-local persistence, audit capture, readable audit history and two CSV export formats. PR #151 merged as `f43688e871a260ecfc77b5c6e7da30dae0d20f4e`; the user reported “Preview passed” and the matching merged staging deployment succeeded. PRs #134 and #136 were closed unmerged; neither is part of the staging baseline. The canonical module sequence remains FM-01E Transactions & Accounts, FM-01F Budgets/Goals/Recurring, FM-01G Personal Lending, FM-01H Investments/Wealth, FM-01I Analytics/Reports, FM-01J Settings/Platform and FM-01K Integration/Release. My Money Next remains synthetic-only; no production `main` merge, production deployment, backend integration or cutover occurred. FM-01E remains In progress because its complete legacy parity and cross-module acceptance gates remain open.

Current operating state (24 December 2026; verify live GitHub state before acting):
- FM-01 remains In progress. The latest feature-code merge is PR #171 at `7f673e87bd97aead7a70c5338bc31e50776792e3`; DEC-050 command/UI integration is merged to `staging-next`.
- FM-01E is the active canonical module. PRs #141–#152 and subsequent D1/D2/D3 plus #192/#195 integration are merged to `staging-next`. PRs #134, #136, #193 and #194 are closed unmerged/superseded and their relevant work is either excluded or carried into later merges. Draft PR #197 implements historical Cash review. See the PR history ledger and parity audit.
- The current mobile navigation is Home / Activity / Accounts / More, with a contextual module tab. More remains the final primary destination.
- The current Next workspace is mock/synthetic-only and uses browser-local persistence on the dedicated staging origin. It is not encrypted, synced, or a production backup; never enter private financial data.
- Do not connect APIs, Worker, D1, OAuth, Google Drive or production data. Do not alter Cloudflare settings or production infrastructure as part of module work.
- The stable staging alias is `https://staging-next.mymoney-next-staging.pages.dev`; verify the exact deployed commit before future testing.
- Production `main` and the production Pages app remain unchanged. Branch protection is not confirmed/configured.

## Future initiative — Zero-cost-first conversational assistant (DEC-047)

The user has approved the direction for a future in-app conversational assistant, tracked as EN-FM-AI-01. Its detailed, durable specification and phased plan are in [My Money AI Assistant Roadmap](MY_MONEY_AI_ASSISTANT_ROADMAP.md).

**Status: Deferred until My Money Next is technically ready.** This is not part of the active migration scope and does not change its current priority or sequence. Do not begin assistant implementation until the documented readiness gates are evidenced and the user separately authorises the initiative.

The initial approach must work without a paid AI API or additional paid infrastructure: deterministic help, navigation, search and financial analysis first; controlled draft/review/explicit-confirmation operations later. Every financial mutation requires review and confirmation of the exact action. New features should document assistant-relevant capabilities, but no generic or automatic write access is granted.
## 1. Product vision

My Money should become a dependable personal financial management system, not merely an expense tracker.

The app should help its user understand and manage:
- Where money is held (bank accounts and cash).
- Where money goes (income, expenses, transfers and investments).
- What is owed to the user (personal lending receivables).
- What the user owes (loans and other liabilities).
- What the user's assets are worth.
- What payments are coming due and whether they were paid.
- How current decisions affect cash flow and net worth over time.

The central product promise is:

> Every financial event should be recorded once, affect the correct balances, remain traceable, and appear consistently everywhere in the app.

Accuracy, understandable workflows, data safety and continuity are more important than feature count or visual novelty.

## 2. Current product foundation

The application already has substantial functionality. Treat these as existing product areas to improve and integrate, not reasons to create duplicate sections:
- Dashboard, Financial Health, cash-flow forecast and monthly reporting.
- Accounts, transactions, transfers, Activity search/details and exports.
- Budgets, savings goals and recurring templates.
- Calendar and recurring payment occurrence tracking (PR #80 merged).
- Wealth overview, investments, assets and liabilities.
- Loan/EMI planning and recurring EMI association with liabilities.
- Personal Lending, borrower records, repayments, analytics and Lending Pool.
- Data Health and existing backup/recovery mechanisms.

Verify current `main` before changing any feature; this list is a product map, not a substitute for code inspection.

## 3. Product principles — non-negotiable

1. **One event, one financial effect.** Avoid duplicate transactions, double-counted income/expenses, or repeated balance movements.
2. **Separate concepts clearly.** Transfers are not income/expenses; loan principal is not interest; lending principal received is not income; investment contributions are not investment returns; future reminders are not actual transactions.
3. **Traceability.** Important financial changes must be explainable and reviewable. Prefer reversible corrections and audit history over silent destructive edits.
4. **No silent data mutation.** Never automatically delete, merge, relabel, backfill or overwrite user financial records without explicit user review and approval.
5. **Preserve legacy data.** New fields and calculations must handle existing records safely. Missing optional fields should retain the established legacy behaviour.
6. **No false precision.** Clearly distinguish estimates from actual lender/bank/investment values. Never silently infer actual principal, interest or balances.
7. **Mobile-first.** The primary experience is iPhone Safari and the iOS Home Screen shortcut. Forms, modals, scrolling, navigation and text must work on a phone.
8. **Keep navigation lean.** Improve existing pages and group related functions. Do not add new tabs or More-menu items unless there is a strong, approved reason.
9. **No automatic financial actions.** Reminders and forecasts do not create transactions, deduct money or change balances on their own.
10. **Protect existing data and infrastructure.** Do not reset localStorage, clear Safari website data, alter backups, restore cloud data, or change Worker/D1/OAuth/Drive/service-worker behaviour as part of unrelated feature work.

### 3.1 Modernisation principle — same product, better experience (DEC-036)

My Money Next is an evolution of the existing My Money product, not a replacement with reduced functionality. The current `main` application is the functional baseline. The modernisation goal is to upgrade UI, styling, navigation, accessibility, responsiveness and maintainability while preserving established features, workflows, calculations, settings, edge cases, linked-module effects and data integrity.

Changing programming language, framework, architecture or data structures is an implementation technique only; it does not authorise removing, simplifying or redefining existing behaviour. Each module must first be discovered and documented against `main`, then classified as **Preserve**, **Improve**, **New**, **Change** (requires explicit user approval) or **Deferred** (reason and revisit milestone recorded). Implementation must be followed by legacy-versus-new parity tests, cross-module regression, exact staging review and documentation reconciliation. Schema changes require field mapping, legacy compatibility, loss-prevention tests and a non-destructive migration/rollback plan before any real-data migration is considered.

The detailed mandatory module workflow and exit criteria are in [Section 14 of the Frontend Modernisation Plan](FRONTEND_MODERNIZATION_PLAN.md#14-product-preservation-and-module-delivery-standard-dec-036). This principle applies to all FM-01 modules and cross-cutting work. New capabilities are additive; they do not replace existing functionality.

## 4. Prioritised roadmap

> **Priority override (23 December 2026):** The existing product roadmap sequence is paused by user decision while the premium frontend modernisation programme FM-01 is planned and delivered. Existing phase statuses, scope, acceptance criteria, evidence and deferred items are preserved below; they are not cancelled or silently marked complete. FM-01 is the highest active priority. See [My Money Next — Frontend Modernisation Programme](FRONTEND_MODERNIZATION_PLAN.md) and DEC-023. Do not resume the paused sequence without explicit user reprioritisation.

The sequence below is intentional. Complete and validate each phase before moving to the next. A later phase may be refined after learning from real use, but work should not drift into unrelated features.

### Phase 1 — Financial accuracy and integrity (Completed 17 December 2026)

**Goal:** Make every balance and financial record trustworthy.

#### 1A. Account reconciliation
- Let the user enter the actual statement/physical balance for an account as of a chosen date.
- Compare actual balance with the app's calculated balance.
- Show the difference and a transparent calculation breakdown.
- Help locate missing, duplicate or incorrectly classified transactions.
- Preserve reconciliation history.
- Never silently create, delete or alter transactions to force a match.

#### 1B. Duplicate transaction detection
- Warn about likely duplicates using date, amount, account, type and description/category signals.
- Show both records for comparison.
- Allow the user to keep both, edit one, or explicitly remove one.
- False positives must be possible to dismiss; detection must never auto-delete.

#### 1C. Audit trail and safe corrections
- Preserve a trace of important edits, deletions, repayment changes and balance-affecting adjustments.
- Where practical, record before/after values, timestamp and optional reason.
- Prefer reversible correction/reversal flows for important financial events.
- Audit data must not itself change financial balances.

**Exit criteria:** Reconciliation math is tested; duplicate warnings are non-destructive; edits/deletes and linked records remain consistent; existing data is preserved. **Exit review passed 17 December 2026:** automated calculation, duplicate-detection, audit-retention and syntax checks passed; user confirmed the complete combined iPhone staging regression checklist passed using isolated sample data. No unresolved critical/high defects were identified in the review. Evidence is recorded in `FEATURE_REGISTER.md` (P1D) and DEC-008.

### Phase 2 — Proper Cash Wallet (Completed 17 December 2026)

**Goal:** Track physical cash as a real balance, distinct from a payment-mode label.

**Implementation and exit review (17 December 2026): Completed.** The Cash Wallet core implementation was merged via PR #98 (merge commit `8888ae8a01ff5f344a6b5146538c0ade3d4efa7e`): wallet-linked income, expenses and Personal Lending flows, dated opening balances, reason-required physical-cash adjustments with audit history, and individual review of historical unlinked Cash entries. Enhancement EN-P2-01 was implemented and merged via PR #99 (merge commit `c02a169b4c26a8eab4d0e5dae0fa4a2753e5cb83`): historical links offer **Link only** (default; balance-neutral) and **Link and include**, with a balance preview and audited treatment, including linked lending interest. Automated calculation/scenario checks and the complete combined staging/iPhone regression passed. The Audit History CSV correction was merged via PR #101 (merge commit `acc34806f6f4ac2b6ffb9423cb4f0a882e251c8c`). On 17 December 2026, the user confirmed all recent changes work on production. This completes the post-merge verification and Phase 2 exit review; no unresolved critical/high issues were reported. The separate Lending Pool remains distinct from general household cash.

Required behaviour:
- Maintain a Cash Wallet balance and transaction history.
- Cash withdrawal from a bank account is a transfer: decrease bank, increase cash; it is not an expense.
- Cash deposit into a bank is a transfer: decrease cash, increase bank; it is not income.
- Cash expenses reduce cash and count as expenses once.
- Cash income increases cash and counts as income once.
- Cash lending and repayments must use the same clearly defined source/destination rules as other lending flows.
- Support an opening cash balance with a date and clear meaning.
- Support physical cash reconciliation and adjustment with an auditable reason.
- Existing historical entries labelled Cash must not be automatically migrated or guessed into wallet movements. Provide a safe review/import path if needed.

**Important:** Cash Wallet must not double-count existing bank balances or the existing Lending Pool. The Lending Pool remains a separate earmarked pool and is not the same as general household cash.

### Phase 3 — Complete loan management (On hold)

**Status and reason (17 December 2026):** This phase is deliberately deferred until the user has gathered enough reliable lender information to validate the complete loan workflow. In particular, a lender repayment schedule and dependable principal/interest details may not be readily available, and the user may not be able to update loan details or EMI records regularly. Do not reduce the agreed scope to a limited approximation just to advance the roadmap. Preserve the existing loan/liability functionality. Revisit this phase when the required information and validation approach are ready.

**Goal:** Link loan liabilities, EMI payments and principal reduction accurately.

For each loan, support:
- Original/sanctioned principal and disbursed amount where relevant.
- Current outstanding principal (actual lender-confirmed value).
- Interest rate, rate type and rate revision history.
- EMI amount, frequency and due date.
- Remaining tenure and lender-provided amortisation schedule where available.
- Principal/interest split for each actual payment.
- Part-prepayments and their dates/amounts.
- Revised estimated tenure/closure date and interest cost after prepayment.
- Loan statement and repayment history.

Rules:
- EMI expense and loan liability are different concepts.
- Only the principal component reduces outstanding principal.
- Interest is an expense, not principal repayment.
- When recording an EMI, allow actual principal and interest values from lender records to override estimates.
- Any projected amortisation must be labelled as an estimate and must disclose assumptions (especially floating rates).
- Never reduce liability by the full EMI automatically.
- Reconcile the app's calculated outstanding amount against the lender's actual statement.

### Phase 4 — Personal Lending intelligence (Completed 22 December 2026)

**Status and sequencing (17 December 2026):** This is the active roadmap phase while Phase 3 is on hold. Improve and integrate the existing Personal Lending and Lending Pool implementation; do not create a duplicate lending module. Inspect current code and data structures before defining implementation slices.

**Goal:** Make borrower receivables and the revolving Lending Pool easy to reconcile.

**P4A implementation status (17 December 2026):** PR #105 has been merged to `main` as `be5433375b61c365b3adf674087ea9a3133a8809`. The GitHub Pages production deployment build and deploy jobs completed successfully, and the user confirmed the production checks passed on 17 December 2026. P4A is production-verified. The merged slice adds an independent dated Lending Pool opening balance, snapshot-only reconciliation (counted balance, calculated balance and difference; no automatic correction), a complete classified movement ledger for own funds added, principal lent, principal recovered and interest received, explicit auditable increase/decrease adjustments, and complete Lending Pool CSV statement export. This was partial delivery of Phase 4; the remaining edit/delete consistency and integrated regression gates were completed on 22 December 2026, as recorded in the Phase 4 exit review below. The user has explicitly deferred a dedicated settlement workflow for now; it is not a current Phase 4 deliverable. See DEC-021. See P4 in `FEATURE_REGISTER.md` and DEC-019.

**P4B production verification (17 December 2026):** PR #107 was merged to `main` as `ba9ee15bdf1935087cc7267d2482f6d4fa2af326`. It adds a borrower-wise chronological principal statement to the existing PDF export and a matching borrower-wise CSV export. The ledger separates principal lent, principal recovered and interest received, calculates running principal outstanding for dated events, and identifies payment mode and historical account-balance treatment. Same-day lending is ordered before repayments because event times are not stored; undated events are listed without a calculated running balance. The user confirmed all staging checks passed, including multi-loan statement scenarios, PDF/CSV downloads, regression and iPhone Safari/Home Screen shortcut checks, and subsequently confirmed production checks passed. P4B's agreed slice is delivered and production-verified.

**P4C production verification (22 December 2026):** PR #109 implements flexible per-loan monthly interest without fixed expected instalment amounts or due dates. It supports anniversary-window month suggestions (±5 days), manual month counts in 0.5 increments when outside the window, partial principal returns, interest-only receipts before or after principal settlement, carried-forward unpaid interest and loan-specific advance credits. Interest due, actually received and pending are distinct; only actual interest received creates linked income. Borrower cards, PDF and CSV share the same interest position. Legacy repayments remain unchanged when a rate is added. The user confirmed all staging scenarios passed, including edit/delete linked-income consistency, PDF/CSV totals, legacy compatibility, Bank/Cash Wallet/Lending Pool treatment, and iPhone Safari/Home Screen usability. PR #109 was merged to `main` as `9aa45e58bef9ed5a6f16721a8d4f354c628c568d`. On 22 December 2026, the user confirmed the merged production app is working. P4C is therefore **Completed**. The Cloudflare Pages preview had deployed successfully; the separate Cloudflare Worker build check reported a failure whose root cause remains unidentified, so this is not recorded as a diagnosed build issue. User-confirmed production behaviour is the post-merge verification evidence. A dedicated explicit settlement workflow is deferred by user choice and is not a Phase 4 completion blocker (DEC-021). See DEC-020 and `FEATURE_REGISTER.md`.

**Phase 4 exit review (22 December 2026): Completed.** The user confirmed all 22 integrated staging regression scenarios passed, followed by production verification of the Lending Pool balance/ledger, borrower principal and interest figures, recent repayment edits/deletions, borrower statements and Lending Pool exports. The integrated regression covered current balance versus movement ledger, historical balance-neutral entries, future-dated movements, principal and interest accounting, pool funding and loan disbursement, historical repayment treatment, pool adjustments, repayment edits/deletions, Bank/Cash Wallet treatment, multiple loans per borrower, statements/exports, audit history, Data Health and failed-save/delete recovery. P4A, P4B and P4C were already merged and production-verified; the remaining consistency and regression acceptance criteria are now validated. The user deferred the dedicated settlement workflow (DEC-021), which is not part of the current core acceptance criteria. Phase 4 is therefore **Completed**.


Improve existing Personal Lending rather than creating a duplicate lending module:
- Borrower-wise statement of account.
- Separate principal outstanding, principal recovered and interest received.
- Flexible, borrower-initiated partial repayments; do not require fixed expected instalment amounts or due dates.
- Partial repayment handling within the existing flexible repayment workflow. A dedicated explicit settlement workflow is deferred and is not currently required (DEC-021).
- Lending Pool opening balance and reconciliation.
- Clear distinction between own funds added to the pool and funds recycled from repayments.
- Pool movement ledger with source/destination and linked borrower events.
- Exportable borrower statement and pool statement.

Review note (17 December 2026): Closed PR #72 explored pool-funded lending/repayments and a separate linked movement-entry collection. Its branch uses an older, incompatible data model; do not merge or cherry-pick it. The underlying requirement is already retained in this Phase 4 scope: an explicit, traceable pool movement ledger with source/destination and linked borrower events. Verify the current `lendingPoolFunds` and linked loan/repayment implementation before extending it.

Rules:
- Lending principal is a receivable asset, not an expense or investment.
- Principal repayment reduces receivable; it is not income.
- Interest received is income.
- Lending Pool balance is separate from total outstanding borrower receivables.
- Historical loans/repayments must not affect current balances unless the user explicitly records a balance-affecting event.
- Editing/deleting a linked repayment must update all linked records consistently, without duplicate interest transactions.

### Phase 5 — Recurring payment lifecycle (In progress; programme work paused by DEC-023)

**Goal:** Build on the recurring occurrence and Calendar foundation (PR #80) to handle real-world exceptions without creating duplicate financial effects or losing the distinction between scheduled and actual payments.

**P5A — Partial payments and actual payment dates (PR #120, merged and production-verified 22 December 2026):**
- Allow multiple actual payments against one recurring Income/Expense occurrence.
- Preserve scheduled due date separately from each actual payment date.
- Show paid and remaining amounts; keep a partial occurrence open and hold the schedule pointer until fully paid.
- Link an exact matching existing transaction rather than creating a duplicate.
- Keep occurrence amounts and schedule state consistent when linked Activity transactions are edited or deleted, with rollback on failed saves.
- Reflect the unpaid remainder in Calendar and cash-flow forecast.
- Keep the existing Investment SIP recording flow unchanged.
- No automatic deductions and no automatic carry-forward of unpaid remainder to the next occurrence.

**Remaining Phase 5 candidates (not currently active; FM-01 takes priority):**
- PR #124's Skip/Cancel/Defer occurrence-management implementation was closed unmerged on 23 December 2026 at the user's request to avoid unnecessary scope/confusion. It is deferred for possible future reconsideration, not merged and not part of `main`. See DEC-024.
- Skip, cancel or defer an occurrence without rewriting history.
- Separate overdue occurrences from the next upcoming occurrence where the current presentation needs it.
- Annual and financial-year reports for paid, paid late, partially paid, missed, skipped and overdue occurrences.
- Improve Calendar distinction between projected future occurrences and actual recorded payments.

Rules:
- Future occurrences are reminders/projections, not financial transactions.
- Never deduct account balances automatically when a due date arrives.
- Do not generate hundreds of saved placeholder transactions for long-duration schedules.
- Preserve due date, actual payment date, status and linked transaction.
- Avoid duplicate transactions when linking an existing payment.
- Do not fabricate historical payment records for legacy templates.

### Phase 6 — Financial intelligence and review

**Goal:** Turn existing reporting into clear, actionable explanations.

Monthly review should explain:
- Income, expenses and free surplus.
- Investment contributions separately from investment gains.
- Loan principal paid separately from interest paid.
- Cash-flow changes and upcoming commitments.
- Expense increases and the categories driving them.
- Savings rate and progress toward goals.
- Changes in assets, liabilities and net worth.
- Possible cash shortages, with transparent calculation details.

Additional capabilities to consider:
- Investment performance and XIRR using dated cash flows and current valuation.
- Financial-year tax report and categorised export.
- Net-worth history.
- Multi-month budgets and goal contribution tracking.
- Subscription/recurring service review.
- Global search across transactions, borrowers and liabilities.

These should follow the integrity work; do not present estimates as verified financial advice or actual returns.

## 5. Cross-app calculation contract

The following figures must use consistent underlying records and definitions across Dashboard, Accounts, Wealth, Reports, Calendar, Payments and Personal Lending:

- Bank account balances.
- Cash Wallet balance (when implemented).
- Lending Pool balance.
- Borrower principal receivables.
- Loan and other liability balances.
- Investment current values and contributions.
- Income and expenses.
- Cash flow and savings rate.
- Net worth.

A change to a financial event must update every affected view exactly once. Unrelated balances must remain unchanged.

Suggested conceptual rules:
- **Net worth** = bank balances + general cash + asset values + lending receivables − liabilities. Do not add the Lending Pool again if its funds are already represented in bank/cash balances; define and document its accounting treatment before implementation to avoid double counting.
- **Transfers** change the location of money, not income or expense totals.
- **Investment contribution** is a movement from cash/account to an investment asset, not consumption expense. Portfolio gain/loss is reflected through valuation/performance.
- **Loan EMI** is split into principal (liability reduction) and interest (expense).
- **Lending repayment** is split into principal (receivable reduction) and interest (income).
- **Future recurring reminder** has no balance effect until paid and recorded.

## 6. Quality and release gates

Every implementation PR should:
1. State the user scenario and expected behaviour.
2. Inspect current `main` and relevant existing code before editing.
3. Be focused; avoid unrelated refactors and feature creep.
4. Preserve existing local financial records and legacy data shapes.
5. Explain any data migration; default to non-destructive compatibility.
6. Validate all inline JavaScript syntax (including compiling each inline script with `new Function(script)` where applicable).
7. Test financial calculations and edge cases, not only the happy path.
8. Check iPhone Safari/Home Screen layout, modal scrolling, form controls and navigation.
9. Check that no duplicate income/expense, transaction, balance movement or net-worth component is introduced.
10. State exactly which files and systems changed.
11. Remain in a PR for review. **Do not merge without the user's explicit approval for that PR.**
12. Verify merge and deployment separately; never claim the live app is updated until confirmed.

High-risk scenarios to include in tests:
- Edit/delete a transaction linked to a repayment, recurring occurrence or liability.
- Partial and full repayment; cash vs bank vs Lending Pool.
- Historical events that must not change current balances.
- Duplicate transaction candidates.
- Month-end dates, leap years, paused templates and long recurring durations.
- Floating interest-rate changes and part-prepayments.
- Reconciliation differences and adjustments.
- Empty, legacy and partially populated records.
- Multiple views displaying the same underlying financial event.

## 7. Scope control and change management

- This roadmap is the default direction. Do not substitute a different roadmap because a new idea seems attractive.
- Before each new phase, inspect what is already implemented and what remains open/in progress.
- Do not implement all phases in one PR.
- Do not add a new navigation tab by default. First look for a natural place within existing pages.
- Visual redesign is secondary to financial correctness and mobile usability.
- Do not reopen backup work unless the user explicitly requests it.
- Do not modify Worker, D1, OAuth, Google Drive backup or service-worker logic for unrelated product features.
- If a requested feature conflicts with a principle here, explain the conflict and ask before changing the roadmap.
- The user may reprioritise the roadmap explicitly; record that decision in this document through a separate reviewed change.

## 8. Immediate next steps

**Current direction (23 December 2026):** FM-01 remains the highest active priority; the earlier roadmap sequence is paused by DEC-023. Application PRs #132–#151 are inventoried in `FM-01_PR_HISTORY_AUDIT.md`; PR #152 reconciled programme documentation and historical status. The latest merged FM-01E slices are PR #150 (isolated persistence/audit capture) and PR #151 (audit history and CSV export), with the latest staging commit `f43688e871a260ecfc77b5c6e7da30dae0d20f4e`. Continue FM-01E by completing the legacy parity inventory, classifying every capability, resolving the documented cross-module gaps and validating the full module before moving to FM-01F.


1. **Phase 1 (P1A–P1D): Completed 17 December 2026.** P1A account reconciliation, P1B duplicate detection, P1C audit trail/safe corrections and P1D combined exit review have passed their documented gates. See `FEATURE_REGISTER.md` and DEC-008. Optional backlog items remain separate and do not block the phase.
2. **Phase 2 — Proper Cash Wallet: Completed 17 December 2026.** Core scope, historical-link balance treatment, staging/iPhone regression and post-merge production verification passed. See `FEATURE_REGISTER.md` (P2) and DEC-017.
3. **Phase 3 — Complete loan management: On hold.** Resume only when sufficient reliable lender information is available to validate the full agreed scope. Do not narrow the scope merely to keep the phase moving.
4. **Phase 4 — Personal Lending intelligence: Completed 22 December 2026.** P4A, P4B and P4C are merged and production-verified. The user confirmed all 22 integrated staging regression scenarios passed and the final production checks passed, including Lending Pool balance/ledger consistency, borrower principal and interest, repayment edits/deletions, borrower statements and Lending Pool exports. Flexible borrower-initiated repayments remain free of fixed expected instalments or due dates. The dedicated settlement workflow remains deferred by user choice and is not a core completion blocker (DEC-021). See the Phase 4 exit review and `FEATURE_REGISTER.md`.

Do not jump to later phases or unrelated feature work before the Phase 1 foundation is complete, unless the user explicitly changes priorities. Review existing open PRs before adopting any older work; an open PR is not automatically part of the active roadmap.

## 9. Current project continuity notes

- **23 December 2026 priority change:** FM-01 Premium Frontend Modernisation is now the highest active priority. The pre-existing roadmap sequence is paused, not cancelled. Preserve all previous phase definitions, feature statuses, backlog items and decision history. See DEC-023 and `FRONTEND_MODERNIZATION_PLAN.md`. PR #117 and PR #124 are closed unmerged; their code is not part of the production baseline. PR #124's scope is deferred under DEC-024.
- P5A (partial recurring payments) is Completed; remaining Phase 5 candidates are not approved to start while FM-01 is active.
- **23 December 2026 FM-01E update:** PR #143 was merged to `staging-next` as `910305f1aa994b9b9323f515a789b15b423865b8`. The exact synchronised PR head passed TypeScript, ESLint, unit tests and production build; both the PR-head preview and merged staging deployment succeeded. User-confirmed PR-preview scenarios covered transaction management, category parity, insufficient balances and same-account transfers. The full FM-01E module remains in progress; see `FM-01E_TRANSACTIONS_ACCOUNTS.md` for outstanding parity work.

- PR #80 (recurring duration, Calendar schedule visibility and occurrence paid/missed tracking) was merged on 17 December 2026. Treat it as part of the current baseline, but verify the live code before building on it.
- The existing app has a separate Personal Lending Pool. Do not conflate it with general household cash.
- Cash has historically existed as a payment mode; that is not equivalent to a reconciled Cash Wallet ledger.
- Liability records and recurring EMI templates are linked, but the actual outstanding principal must be maintained from lender-confirmed data or a clearly labelled estimate.
- The user's primary device is iPhone 15 using Safari and a Home Screen shortcut. Mobile usability is a release requirement.
- Existing financial records are valuable and must be preserved. Never suggest clearing site data, resetting localStorage or restoring an older backup as a generic troubleshooting step.

---
This roadmap is intentionally a living document. Update it only when implementation status changes or the user explicitly approves a change in product direction.


## 10. Feature completion and enhancement governance

Companion documents:
- [Feature Register](FEATURE_REGISTER.md): stable feature IDs, core scope, acceptance criteria, status, PR/merge references, validation and limitations.
- [Enhancement Backlog](ENHANCEMENT_BACKLOG.md): optional improvements kept separate from agreed core scope.

### Status definitions

- **Not started:** agreed work has not begun.
- **In progress:** implementation or validation is underway.
- **Completed:** agreed core scope is merged to `main`; acceptance criteria, scenario tests and regression checks pass; limitations and references are recorded.
- **Blocked:** a dependency, decision or defect prevents safe progress.

**Completed means the agreed scope works reliably.** Later improvements remain valid backlog items and do not reopen the feature automatically.

### Scope and completion rules

1. Give each roadmap feature a stable ID and document its core requirements and testable acceptance criteria before implementation.
2. Keep each PR limited to its approved scope. Record optional ideas in the Enhancement Backlog.
3. Treat defects, missing agreed requirements, financial inaccuracies and data-safety issues as blockers, not optional enhancements.
4. Do not mark work Completed until merged to `main` and acceptance/regression evidence is recorded.
5. Do not mark old functionality Completed based only on its presence; verify scope and evidence.
6. A phase exit requires all core features Completed, calculation and regression tests passing, no unresolved critical/high defects, and current documentation. Backlog-only items do not block phase completion.
7. Update the Feature Register after relevant merges; update the Roadmap for status/priority/direction changes; maintain the Backlog as ideas are added or resolved.

### Current tracking baseline

Phase 1 is Completed as of 17 December 2026. Account Reconciliation (`P1A`) is Completed: its agreed core scope is merged to `main` via PR #83, the isolated staging sample-data support is merged via PR #84, syntax/calculation scenario checks passed, and the user confirmed staging testing is complete. Known limitations are documented in the Feature Register. Optional reconciliation improvements remain in the Enhancement Backlog and do not block P1A completion. Duplicate Detection (`P1B`) is Completed via PR #85. Audit Trail and Safe Corrections (`P1C`) is Completed: implementation merged via PR #94 (merge commit `1c389980b9dae9ef638f40c4a48daebdc3567911`), and the user confirmed all planned P1C checks completed successfully on production on 17 December 2026. The Phase 1 exit review (`P1D`) is Completed after automated checks and user-confirmed combined iPhone staging regression. Phase 2 Proper Cash Wallet is Completed as of 17 December 2026. Core wallet functionality merged via PR #98 (`8888ae8a01ff5f344a6b5146538c0ade3d4efa7e`), historical-link balance treatment via PR #99 (`c02a169b4c26a8eab4d0e5dae0fa4a2753e5cb83`), and Audit History CSV completeness/account labels via PR #101 (`acc34806f6f4ac2b6ffb9423cb4f0a882e251c8c`). The user confirmed staging/iPhone regression and, after merge, that all recent changes work on production. Phase 2 exit review passed; see P2 in `FEATURE_REGISTER.md` and DEC-017. PR #102 (`b9fcbaacc51f75098e5aea97d8112e25b2899376`) established the revised documentation and post-merge completion workflow. Phase 3 Complete loan management is on hold pending sufficient lender information; Phase 4 Personal Lending intelligence was completed on 22 December 2026 after integrated staging regression and production verification. P4A in PR #105 is merged and production-verified for the Lending Pool opening baseline, snapshot-only reconciliation, classified movement ledger, auditable adjustments and CSV statement export. P4B in PR #107 is merged and production-verified for chronological borrower statements and PDF/CSV exports. P4C in PR #109 is merged and production-verified for flexible monthly interest. Phase 4 was completed on 22 December 2026 after the user confirmed all 22 integrated staging regression scenarios and final production checks passed; the dedicated settlement workflow remains deferred under DEC-021 and is not a core blocker. P1C remains Completed. Its CSV export defect correction was merged via PR #101 (`acc34806f6f4ac2b6ffb9423cb4f0a882e251c8c`), ensuring every retained audit event exports at least one row and account IDs resolve to display names. PR #100 was superseded and closed unmerged after the two branches conflicted on `index.html`. Optional CSV presentation polish remains tracked separately as EN-P1C-02 and does not block P1C or Phase 1 completion. P1B is Completed and must not be shown as pending.


## FM-01E current checkpoint — 23 December 2026

PRs #147–#151 are merged to `staging-next`. PR #150 established versioned browser-local synthetic persistence and atomic audit capture (`6cdf624c87974ca162aca4c4dd13222aacc92660`). PR #151 added the read-only audit timeline, before/after field changes, expandable snapshots, 30-event pagination, and Summary/Detailed CSV exports (`f43688e871a260ecfc77b5c6e7da30dae0d20f4e`). The user reported the preview passed; the matching merged staging deployment succeeded. Production `main` remains untouched.

The earlier dated PR #147–#151 paragraphs in this roadmap are retained in Git history but are superseded by this current checkpoint. FM-01E remains In progress. Open parity includes actual Lending/Recurring linked events and safeguards, lending-reference account deletion protection, historical unlinked Cash handling, full Data Health checks/review/correction, audit rollback/restore, remaining exports and cross-module regressions, Dashboard-ledger integration, and complete device/viewport acceptance. No feature is complete merely because its current slice is merged.

## Legacy parity audit checkpoint — 24 December 2026

The first complete source-level legacy capability inventory is now recorded in [Legacy Feature Parity Audit — 24 December 2026](LEGACY_FEATURE_PARITY_AUDIT_2026-12-24.md). It covers every existing product area and documents the current Next implementation boundary, legacy financial rules, linked-record behaviour, backup/recovery workflows, parity gaps, required tests and open approval items.

The audit is a discovery/documentation milestone only. FM-01E remains In progress; the current Next Dashboard is synthetic, Accounts/Activity are partial, Data Health is incomplete, and other module destinations are placeholders. No feature removal, simplification or deferral has been approved. Insufficient-balance handling is resolved by revised DEC-050: date-effective warning and confirmation, with future projected-balance evaluation; implementation remains pending.

The canonical roadmap feature IDs and sequence are unchanged. Use the audit's dependency-aware test sequence when planning implementation, but do not silently reorder the approved roadmap or begin real-data/backend work. Production `main`, Cloudflare resources and production backup remain outside scope.


## Personal Lending improvement intake — 24 December 2026

The user selected EN-P4-01, safe editing of original principal lent, for design. This is a new My Money Next improvement beyond the legacy parity inventory: current `main` supports editing borrower details/rate/notes but not the original principal. The design is recorded in [FM-01 Personal Lending Design Notes](FM-01_PERSONAL_LENDING_DESIGN.md) and DEC-046. It is prioritised for design only; implementation is not authorised. Preserve the current Lending roadmap/dependency sequence and do not begin a form-only implementation before the canonical lending calculations, balance effects, pool movement and audit model are defined.


## FM-01E financial domain and ledger design proposal — 24 December 2026

Following the complete legacy parity inventory and PR #154, a documentation-only proposal has been prepared in [FM-01E Financial Domain & Ledger Foundation](FM-01E_FINANCIAL_DOMAIN_LEDGER_DESIGN.md). This work remains within the canonical FM-01E Transactions & Accounts module; it does not reorder the roadmap or authorise early Lending/Recurring implementation.

The proposal recommends a framework-independent domain layer and deterministic balance-effect projections from canonical source records. It explicitly leaves future-date validation, historical Cash mapping and Lending Pool/interest linkage open for review; money representation and insufficient-balance handling were resolved later by DEC-049 and revised DEC-050. No application code, schema, infrastructure or production data changed. FM-01E remains In progress.


## FM-01E architecture decision update — 24 December 2026

DEC-048 resolves the source-of-truth architecture: persist canonical business/source records; derive account, Cash Wallet and Lending Pool postings/balances deterministically. Any cache must be rebuildable and non-authoritative. This does not reorder the roadmap, complete FM-01E, resolve the remaining financial behaviour decisions or authorise implementation/migration. Continue FM-01E in its existing canonical sequence; keep production `main`, production data and Cloudflare infrastructure untouched.
## FM-01E architecture decision update — DEC-049

The approved internal money representation is integer minor units (paise for INR), with explicit compatibility adapters around existing rupee-denominated records. This decision informs the FM-01E domain foundation but does not change roadmap order, authorise implementation or migration, or close any legacy parity requirement. Preserve existing business rounding and financial behaviour.
## FM-01E behaviour decision — DEC-050

Revised DEC-050 requires a date-effective insufficient-balance warning and explicit confirmation before an ordinary transaction makes an account balance negative. Future transactions use projected balances including previously recorded future activity; historical corrections remain possible with confirmation. Lending Pool safeguards remain strict. Implement and validate this within FM-01E without reordering the roadmap or marking the feature complete.


## FM-01E D1 source-mapping checkpoint — 24 December 2026

The read-only Accounts/Transactions D1 mapping is documented in [FM-01E D1 Legacy-to-Domain Source Mapping](FM-01E_D1_LEGACY_DOMAIN_MAPPING.md). It confirms the multi-source, date-effective legacy balance model and identifies current Next gaps, including the fixed future-date cutoff, insufficient-balance rejection and separate Cash adjustment arithmetic. FM-01E remains In progress. D1 source review is not implementation or parity acceptance; unresolved historical Cash, reconciliation and Lending/Pool mapping gates remain open. No roadmap order change or implementation authorisation is implied.


## FM-01E D1 follow-up discovery — 24 December 2026

The second read-only source trace is recorded in [FM-01E D1 Follow-up — Historical Cash, Adjustments, Reconciliation and Lending Links](FM-01E_D1_CASH_LENDING_RECONCILIATION_MAPPING.md). It maps historical Cash inclusion/exclusion, Cash adjustments, account and Pool reconciliation snapshots, linked Lending principal/interest effects, Pool movement destinations and date-only same-day DEC-050 checks. This closes source-level discovery for those named paths only. The complete source-field/reference inventory and executable fixture plan remain the gate before D2. FM-01E stays In progress; no app implementation, migration, deployment or roadmap reorder is authorised.


## FM-01E D1 schema and compatibility audit — 24 December 2026

The additional read-only source audit is documented in [FM-01E D1 Schema, References, Import/Export and Date Audit](FM-01E_D1_SCHEMA_IMPORT_DATE_AUDIT.md). It maps Account/Transaction fields and linked metadata, identifies incomplete account-deletion reference guards, documents legacy JSON backup/import and CSV export contracts, and records date-only/timezone and numeric compatibility behaviour. This was D1 source discovery, not feature parity acceptance. PR #162 subsequently merged as 49839e7f9a58627fc91c9125429f294e58818571, closing D1. The 17-case matrix is classified and the nine-test reference oracle passed CI. The user has authorised the initial D2 money/date utility slice under DEC-051; no roadmap reorder or data migration is implied.


## FM-01E D1 closure and D2 start — 24 December 2026

PR #162 merged to staging-next (49839e7f9a58627fc91c9125429f294e58818571), closing D1 source discovery. The user then authorised D2's first slice: pure TypeScript integer-paise money primitives and date-only calendar utilities, with explicit adapters around existing rupee-number records. Implementation is limited to utilities and tests; no UI behaviour, account postings, schema, persisted data, backend, Cloudflare configuration or production deployment changes are included. D3 remains a separate milestone after D2 review and acceptance. FM-01E remains In progress.

## FM-01E D2 domain-record contracts — 24 December 2026

PR #163 merged to `staging-next` as `62069a8842fecc77cfd83305d16513b67515608c`, delivering pure money/date primitives. PR #164 subsequently merged as `e888dbab9808fa216267bbe73fd36417890e5d74`, delivering typed Account, Transaction, Cash Adjustment and Reconciliation views with loss-preserving legacy adapters and focused round-trip tests. PR #165 merged to `staging-next` as `7984786991147a310ddb1be3e9f626f298c21e78`, adding pure structural validation under DEC-053. This remains FM-01E foundation work, not module completion. No UI, persistence, schema, balance/posting logic or production infrastructure is changed.


## FM-01E D2 pure record validation — 24 December 2026

PR #164 is merged to `staging-next` as `e888dbab9808fa216267bbe73fd36417890e5d74`. The next D2 implementation slice adds pure structural validators over the typed records. Validation reports hard errors separately from review warnings and preserves historical unlinked records/unknown kinds without assigning or reclassifying them. It does not perform workspace-aware reference checks, account balance calculations, posting derivation, mutation or UI integration. The architecture sequence keeps account-posting projections in D3; no D3 work is authorised by this checkpoint. FM-01E remains In progress.


## FM-01E D3 DEC-050 assessment update — 24 December 2026

PR #170 — [Pure DEC-050 date-effective balance assessment](https://github.com/Ajay78/mymoney-app/pull/170) — merged to staging-next as `bb580c4ef2f7d7064095b06262d57b6485a59cbc`. It evaluates outgoing ordinary transactions against the shared account projection on their effective date, includes previously recorded future events through that date, excludes the old candidate during edits, treats same-day events as a date bucket, and assesses transfer legs atomically. It returns an explicit confirmation-required outcome when the source would become negative, but does not save records or implement the user-facing confirmation path. DEC-056 authorises the separate command/UI integration proposed in PR #171. This does not complete DEC-050 runtime behaviour or FM-01E; production main and infrastructure remain untouched.


## FM-01E DEC-050 transaction command/UI integration — 24 December 2026

PR #170 merged the pure date-effective assessment as bb580c4ef2f7d7064095b06262d57b6485a59cbc. The user then authorised DEC-056 to integrate it into the staging Transactions/Activity save flow. PR #171 implemented an explicit warning and confirmation for negative projected source balances, a fresh assessment before save, valid future-dated entries with date-effective future income/outflow ordering, edit exclusion and review-required handling for malformed relevant source history. The current account summary must continue to show today's balance, not a future projection. PR #171 is merged; exact-head CI passed and the user confirmed the staging warning behaviour works. Remaining historical correction/import and linked-module parity work remains open. Production main, Worker, D1, OAuth, Drive backup and Cloudflare configuration remain outside scope.


## FM-01E D3 Lending and Lending Pool projection — 24 December 2026

PR #173's DEC-057 scope proposal merged to `staging-next` as `8273d199e69e1b3c9abd69d047f25ffac0ca4f8f`. PR #174 implemented the approved pure Lending/Pool source adapters and projections and merged as `00ac592d94945b99a417b2694a71681de112218f`. Exact-head checks passed on runtime commit `30898337920c1a92807f4b2e083ac37ed3f57e5f` (run #232). The pure projection remains separate from command/UI/store integration and does not itself complete module parity.

PR #175 adds the first staging-only Personal Lending/Pool workspace integration. It is open, not merged, on `work/fm01e-lending-ui`, current head `1c61a8cab36d837d73c0b465172246c5d0f4e529`. Runtime checks passed on code commit `31d9129c917e27b2526d926f2b5d46a9a51e97f2` (run #240); the current PR-head preview deployed successfully at `https://6b5106e5.mymoney-next-staging.pages.dev`. User runtime acceptance, iPhone Safari, Home Screen shortcut and responsive checks remain pending. Known parity gaps remain documented: full interest-position calculations, PDF statements, Pool movement edit/delete, date-specific reconciliation, linked-account safeguards, historical Cash workflows and complete regression. FM-01E and Personal Lending/Pool remain In progress. No production `main`, Worker, D1, OAuth, Google Drive backup or Cloudflare configuration changes are included. See PR #175 and [D3 Lending and Pool projection](FM-01E_D3_LENDING_POOL_POSTINGS.md).


## DEC-058 — product-wide experience modernisation

The migration's primary purpose is substantial product modernisation and UI/UX enhancement, not simply framework replacement or legacy UI recreation. My Money will study leading finance/fintech products, critically adapt effective patterns and build a distinctive, coherent, premium and mobile-first experience. Preserve financial behaviour and feature parity while rethinking presentation, information architecture and workflows. The approved research/design programme, shared design-system scope, module directions, deliverables, quality gates and success measures are in [My Money Experience Modernisation](MY_MONEY_EXPERIENCE_MODERNISATION.md). Competitive research and design-system foundations come first; the Dashboard remains the first major visual milestone after technical foundation/data-isolation requirements. This is a product direction, not blanket approval for financial-rule, schema, production or infrastructure changes.


## First design milestone — competitive research and Dashboard blueprint — 24 December 2026

The initial competitive research and design brief is recorded in [Dashboard UX Blueprint](DASHBOARD_UX_BLUEPRINT.md). The research compares interaction patterns from Monarch Money, Copilot Money, YNAB, Revolut India and Groww and translates them into a My Money-specific Dashboard architecture. It recommends a financial-position hero, monthly money-flow view, actionable attention centre, goals/budget progress and recent activity, with a single-column iPhone layout and responsive desktop grid. It also documents the future Lending workspace direction while keeping PR #175's acceptance and parity gates intact.

**Current state:** research and blueprint documented; high-fidelity prototype and implementation are not yet started. Next design deliverable is a mobile-first wireframe/high-fidelity Dashboard prototype using synthetic data. This is still planning/design work; no UI implementation, financial-rule change, navigation change, schema/data migration or production/infrastructure action is authorised by this entry. Continue DEC-036 feature parity and staging-first controls.


## PR #175 — partial Personal Lending / Pool staging delivery — 24 December 2026

PR #175 introduces the initial Personal Lending and Lending Pool workspace to the isolated Next staging app. The user reports the preview is working but has some issues; no individual issue descriptions were supplied, so defects remain untriaged/unresolved and must not be marked fixed. This is a partial delivery, not module acceptance.

Implemented: borrower search and status filters; loan create and borrower-detail/rate edit; repayment create/edit/delete with linked interest Income updated in the same workspace commit; Account/Cash/Pool handling; projection-derived Pool balance; initial Pool funding/opening/adjustment/reconciliation create flows; borrower and Pool CSV; audit labels; backward-compatible optional Lending/Pool browser-local collections. Exact PR head `1c61a8cab36d837d73c0b465172246c5d0f4e529` passed Actions run #241 (typecheck, ESLint, unit tests, production build); exact-head Pages deployment succeeded at `https://6b5106e5.mymoney-next-staging.pages.dev`.

Held for later scoped work: full legacy interest position/carry-forward and ±5-day/month-end behaviour; borrower PDF and full chronological statements; Pool movement edit/delete and full audit lifecycle; date-specific reconciliation; complete Lending/Pool account-reference deletion safeguards; historical Cash include/exclude linked effects; full cross-module and device regression. Original-principal editing remains design-only under EN-P4-01. The user’s unspecified issues must be captured as reproducible cases before fixing. FM-01 and FM-01E remain In progress; no completion claim is made.

Staging-only boundary retained: no production `main`, real financial data, Worker, D1, OAuth, Google Drive backup, Cloudflare configuration, production deployment, schema migration or financial-rule change.


## DEC-058 shared design-system foundation — 24 December 2026

The source audit and reusable system specification are recorded in [Shared Design-System Foundation](DESIGN_SYSTEM_FOUNDATION.md). The current Next source already has semantic light/dark tokens and starter Button/Card/Badge/NavItem/TextField/Empty/Loading/Error/Dialog components plus a preview gallery and tests. The gap is the documented product-wide contract and domain patterns needed by Dashboard and later modules. This milestone is documentation/design only. The next stage is review/approval of the token/component direction, followed by a separate staging-only implementation proposal; Dashboard wireframe/high-fidelity prototype follows the shared-system foundation. No runtime UI, financial behaviour, navigation, schema, production or infrastructure change is authorised by this document.


## Shared design-system implementation — 24 December 2026

Following the merged foundation specification (PR #178) and the user's explicit approval, the next staging-only implementation slice is underway on `feat/shared-design-system-foundation`. It evolves the existing design-system starter with semantic typography/chart/layout/safe-area tokens, 44px medium controls, reusable financial metric/alert/progress/disclosure/transaction-row patterns, an expanded mock-only showcase and focused tests. It deliberately does not integrate the patterns into app workflows or change financial behaviour, navigation, data/schema, persistence, backend or production. Delivery evidence and boundaries are in `DESIGN_SYSTEM_IMPLEMENTATION.md`. After exact-head CI and staging preview review, proceed to the Dashboard wireframe and high-fidelity prototype; Dashboard runtime integration remains separately gated.


## 24 December 2026 — Dashboard prototype milestone

PR #179 has established the shared design-system implementation on `staging-next` (merge commit `aca425637d6c5d5ed8dfc57c81b778db8f135681`). The next design deliverable is a separate high-fidelity, responsive Dashboard prototype using synthetic data and the five approved blueprint layers. Prototype review and iPhone validation precede any runtime integration. The prototype does not authorise changes to financial rules, data contracts, navigation, persistence, infrastructure or production `main`.


## Dashboard visual revision 2 checkpoint — 24 December 2026

At this historical checkpoint PR #180 was still open; it subsequently merged to `staging-next` at `e9588a989e008080606f2a739179850e6162d1d8`. Following user feedback that revision 1 looked too similar to the existing dashboard, the prototype was reworked to change its visual composition rather than merely restyle the legacy card layout. Revision 2 introduces a dark financial-position stage with an illustrative asset mix, a single money-flow allocation story, a contrasting priority rail, compact goal progress and an editorial activity timeline. It remains synthetic-only and isolated behind the dashboard showcase route. No runtime integration, financial-rule changes, navigation changes, persistence, backend, Cloudflare infrastructure or production main changes are included. See DASHBOARD_PROTOTYPE.md and DASHBOARD_VISUAL_REVISION_2.md. At that historical checkpoint CI, Pages deployment and device review were pending; subsequent entries record the completed checks, user iPhone confirmation and merge.

### Dashboard visual revision 2 — validation evidence — 24 December 2026

Superseded by the Dashboard usability refinement checkpoint below. The earlier preview host was from the legacy Pages project and must not be used to review the Next frontend prototype.

## Dashboard usability refinement — 24 December 2026

The PR #180 Dashboard concept has a verified preview-routing distinction: `mymoney-staging` is the legacy Pages project and must not be used for the Next frontend showcase; `mymoney-next-staging` builds from `frontend-next` and serves `?showcase=dashboard`. At this historical checkpoint PR #180 was still open; it subsequently merged to `staging-next` at `e9588a989e008080606f2a739179850e6162d1d8`. A follow-up preview-only refinement added section visibility controls, a transparent arithmetic-based insight example, clearer Quick Capture selection feedback, dynamic date text and complete balance masking. It does not implement AI, live financial data, saved personalisation, transaction forms, navigation or financial rules. Exact code/test head `c98f1b9d93bea2447ce21d2f7ff5da9daff830b2` passed Actions run `51531126791`; Cloudflare Pages deployed code/test head `c98f1b9d93bea2447ce21d2f7ff5da9daff830b2` successfully at https://f8f720f3.mymoney-next-staging.pages.dev/?showcase=dashboard; the content was checked. Documentation-only commits later advanced the PR head. At that historical checkpoint iPhone device behaviour remained to be reviewed; the user later confirmed the preview and Light/Dark switch work on iPhone. Runtime integration remains a separate gated milestone.


### Dashboard theme review refinement — 24 December 2026

The user reviewed PR #180's revised Dashboard and said it feels better than the previous design, requesting a dark-mode switching option. The isolated prototype now includes a Light/Dark header switch and separately authored palettes. This is still a synthetic-data visual prototype; no global app theme, persisted preference, OS theme integration or production change is authorised. iPhone/device review and user acceptance remain open. Consider a separate product-wide Light / Dark / System preference after the shared app shell and theme architecture are designed.


### Dashboard theme switch — delivery evidence — 24 December 2026

The PR #180 prototype Light/Dark switch passed exact-head CI at `741ac747a790cf619f94f0a171a620fc1847b2f7` (run `51533653722`) and deployed successfully to https://eac147db.mymoney-next-staging.pages.dev/?showcase=dashboard. Browser interaction verified both theme directions. iPhone viewport validation remains open because the browser tool could not emulate 375px. Product-wide Light / Dark / System preference remains a separate proposed enhancement.


### Dashboard prototype device check — 24 December 2026

The user confirmed the latest Dashboard preview and Light/Dark switch work on iPhone, closing the immediate device-check item for the theme interaction. PR #180 subsequently merged as an isolated synthetic prototype; this does not imply live data integration or full module parity. The product-wide Light / Dark / System preference remains a separate proposed enhancement, and no production integration is authorised by this device check.

### Next FM-01E planning checkpoint — 24 December 2026

Before another implementation PR, reconcile the complete current FM-01E parity inventory against `main` and the latest `staging-next` source. Candidate workstreams, in dependency order, are: (1) a safe account-reference registry and delete/reassignment guards covering Transactions, Lending, Recurring and all other linked records; (2) historical unlinked Cash compatibility and explicit Link only / Link and include treatment across linked Lending repayment and interest events; (3) real Lending/Recurring read-only Activity and audit integration with exactly-once balance effects; (4) remaining audit review/correction/rollback scope and export parity; (5) Dashboard totals sourced from the approved shared projections. This is a planning recommendation, not implementation approval or a change to financial rules. Each workstream needs a complete legacy inventory, scope/decision review, isolated PR, exact-head tests/preview and user acceptance. Keep FM-01E In progress.

## Product-wide modernisation programme — 24 December 2026

The user has confirmed that modernisation applies to **all My Money modules**, not only Dashboard. The governing programme, complete product-area scope map, canonical FM-01E–FM-01K sequence, module workflow, quality bar, protected boundaries and exit criteria are now documented in [Product-wide Modernisation Programme](PRODUCT_WIDE_MODERNISATION_PROGRAM.md). Dashboard remains the first major visual milestone, not the whole programme and not a replacement for the canonical module sequence. The next delivery priorities are: resolve the separate Dashboard showcase route PR #181; complete FM-01E parity/domain foundations; then deliver each canonical module with its own legacy inventory, competitive research, design review, implementation, cross-module regression and documentation gates. The staging baseline for this planning update is `e9588a989e008080606f2a739179850e6162d1d8`; PR #181 remains open and unmerged. Keep `main`, real financial data, production services and Cloudflare infrastructure untouched.


## Dashboard delivery update — 24 December 2026

The synthetic Dashboard concept has user-reviewed visual direction and iPhone confirmation for the prototype theme interaction. PR #180 already connects the explicit showcase route through main.tsx; the route and prototype interactions were re-verified on the PR #183 preview. The additional App.tsx wrapper was redundant and has been removed; PR #183 is now documentation-only. PR #181 remains stale/diverged and must not be merged. Next Dashboard work is governed by DEC-059: staging-only read-only binding to available workspace records and approved projections, explicit unavailable states for modules not yet implemented, and handoff to existing Activity/Accounts workflows. Dashboard remains In Progress; do not mark complete based on route verification alone. After Dashboard integration is accepted, continue the canonical sequence with FM-01E Transactions & Accounts.


## Dashboard runtime integration — 24 December 2026

PR #184 is implementing DEC-059: replace concept fixtures with read-only staging workspace data and approved projections; keep actuals date-effective; show the Lending Pool separately; exclude future-dated entries from actual period totals; provide honest not-connected states for modules whose canonical sources are not implemented; and route Quick Capture to the existing Activity workflow. Exact-head CI and Pages verification are pending. Dashboard remains In Progress until the final preview, mobile/accessibility/cross-module regression and user acceptance pass. After that, proceed to FM-01E Transactions & Accounts. PR #183 was closed unmerged as superseded; PR #180 already implements the showcase route.


PR status correction — 24 December 2026: PR #181 (stale route wrapper) and PR #183 (superseded documentation-only branch) are closed unmerged. PR #180 remains the original showcase route. PR #184 is the active Dashboard runtime integration workstream.


### Dashboard verification checkpoint — 24 December 2026

PR #184's code head passed exact-head CI (typecheck, lint, unit tests and build), deployed successfully to the modern staging Pages project, and passed browser verification of live staging workspace-derived balances/flows, Pool separation, unavailable states, masking/theme/layout, Quick Capture handoff and Activity/Accounts navigation. No financial records were modified. Await the user's iPhone/Home Screen review and explicit staging acceptance before merge or default-route promotion. Dashboard remains In Progress until those gates pass; FM-01E follows Dashboard acceptance.



## Dashboard default Home integration — 24 December 2026

PR #184 merged to `staging-next` at `72f1043732d67707a38334427b1c30fe7a236471`. Its read-only workspace-backed Dashboard is still an explicit showcase route; the normal root route still rendered the legacy sample-data Home. The user has now authorised proceeding with a staging-only promotion candidate. Branch `feat/dashboard-default-staging-home` changes the normal App Home route to render the workspace-backed Dashboard and adds a safe-area-aware iPhone bottom navigation (Home, Activity, Accounts, More). The Dashboard remains read-only and uses the existing DEC-059 selector/projections; links hand off to existing app routes. No financial rules, source records, persistence, schema, Worker/D1/OAuth/Drive, Cloudflare infrastructure or production main are changed. This candidate is not merged or accepted: exact-head CI, Pages deployment, browser/mobile/accessibility regression and user review remain required. Dashboard stays In Progress until those gates pass. FM-01E remains the next module-wide modernisation milestone; PR #186 must be reconciled onto the latest staging base before review.



### Dashboard default Home candidate — PR #187 verification — 24 December 2026

PR #187 (`feat: make workspace-backed Dashboard the staging Home`) is open and unmerged on `feat/dashboard-default-staging-home`, exact head `a7824e3e0f2c724e5f7e8dc31bda54b8026fbe86`. Actions run `51547119904` passed TypeScript typecheck, ESLint, all unit tests and production build. Cloudflare Pages deployment `32d93121-a3a5-46bf-ae85-53432196c20b` successfully deployed the exact head at https://32d93121.mymoney-next-staging.pages.dev/ . Browser verification `3e488c8e-aa96-4bdf-b598-5581d30f1b0a` confirmed that the normal root route (not a showcase URL) serves the workspace-backed Dashboard, expected source-derived values and disclaimers, no legacy sample figures, period/masking/theme/layout controls, Quick Capture handoff, and Home/Activity/Accounts/More navigation. No financial records were changed. The browser tool could not emulate a 375px iPhone viewport or visually inspect the safe-area inset; actual iPhone Safari/Home Screen review and explicit staging acceptance remain open. Do not merge or mark Dashboard complete until the user reviews the deployed preview. After acceptance, proceed with FM-01E Transactions & Accounts.


### Dashboard UX review refinement — 24 December 2026

The staging Dashboard control layout is being refined based on user feedback: quiet brand-only header, contextual eye control on Financial Position, and a visible Customize action beside the Dashboard introduction. The appearance switch remains preview-local for now; global persistent theme preferences are deferred to FM-01J Settings & Platform. This refinement does not change the data model or financial calculations.


### Dashboard-wide Hide/Show control — 24 December 2026

The privacy toggle is a Dashboard-level control, not part of Financial Position. Its placement is beside the introduction actions, in the order **Add a record → Hide/Show → Customize**. It remains available even when Financial Position is unchecked in Customize. When enabled, it masks every rendered monetary amount across visible Dashboard sections (account balances, money-flow totals/breakdown/insight and recent-activity amounts) while retaining dates, labels, descriptions, counts and percentage context. It is display-only: calculations, projections, source records and other modules are unchanged. Customize controls section visibility independently and must not reset the privacy state. The global preference is currently component-local preview state and is not represented as persisted or app-wide.


### Hide/Show refinement verification — 24 December 2026

The implementation commit `413b9794e2ca00b38964f0b17393efbdeed2f960` passed GitHub Actions run `51553474815`: TypeScript typecheck, ESLint, unit tests and production build all succeeded. The subsequent branch-head commits are documentation-only. The matching code was deployed successfully in Pages preview `https://c2314a9b.mymoney-next-staging.pages.dev/` (deployment `c2314a9b-3630-4bf9-ae96-39ffd9bb60e0`, commit `22e9aad4a5f8e1fc436a8dc4fa58659350047b41`). Browser verification run `eda99bd7-4ccf-4fea-8eba-5ae5a4b0d933` confirmed action order, masking of all visible monetary values, Hide/Show availability and operation with Financial Position hidden, independent section visibility/reset, and Quick Capture no-save handoff. No financial records were changed. The browser could not explicitly set a mobile viewport; actual iPhone Safari/Home Screen review remains pending. PR #187 remains open/unmerged pending user staging acceptance and explicit merge approval.


### Dashboard capability parity — 24 December 2026

A comparison against the earlier staging Dashboard identified capability gaps: six-month cash-flow trend, category spending breakdown, upcoming commitments/Financial Health, full asset and lending context, and desktop/mobile navigation continuity. These are recorded as EN-DASH-01 through EN-DASH-06 in the Enhancement Backlog. The older preview used hard-coded showcase fixtures for its metrics, categories and upcoming payments; those figures are not to be restored. Rebuild the capabilities using canonical workspace data and owning-module projections, sequencing recurring/budget/wealth integrations before showing derived commitments, health or full asset totals. Dashboard remains In Progress pending user acceptance and parity review.


### Dashboard UX follow-up — 24 December 2026

The Customize panel now has an explicit accessible close control and Escape-key dismissal. The privacy action label reflects the next action: **Hide amounts** while values are visible and **Show amounts** while values are masked. The Overall period heading reads "Your money, decoded" rather than the month-specific heading. These are display-only refinements and do not change data or financial rules.


### Dashboard follow-up UX verification — 24 December 2026

Current branch head `a30fc73f0dfd997aa7e0279d5161ab4e02b2ffe5) passed GitHub Actions run `51555383553`: TypeScript typecheck, ESLint, all unit tests and production build. A preceding intermediate run failed because the App-level accessibility test still expected the old "Hide balances" label; the assertion was corrected to "Hide amounts"/"Show amounts", and the final run passed.

Exact-head Pages preview `https://f53c1ee3.mymoney-next-staging.pages.dev/` deployed successfully (deployment `f53c1ee3-3e23-4770-a843-5eab25c52843`). Browser smoke run `eefe3bc3-7511-4644-bb9d-c9182d66e3d9` passed all four exact-head checks: Customize close button, Escape dismissal, dynamic privacy action label, and Overall-specific heading. A prior preview browser run `72dbac7f-fd5c-42b7-8aab-4a9a67e275ae` additionally verified Customize reopen/section toggles and no data mutation. Exact viewport dimensions could not be obtained; real iPhone Safari/Home Screen and safe-area review remain outstanding. PR #187 remains open and unmerged pending user acceptance.


### Dashboard parity implementation — 24 December 2026

EN-DASH-01 (six-month cash-flow trend) and EN-DASH-02 (selected-period category spending) are implemented and merged to `staging-next` via PR #188 at `4e0aeee8ec6d1ded572f03fe2f16785df920987d`. Both use canonical workspace transactions only, remain read-only and respect monetary masking. The trend includes empty months and marks the current month partial; categories retain Uncategorised and disclose reconciliation mismatches. Reconciled exact-head Actions run `51562486118` passed TypeScript, ESLint, unit tests and production build; both Pages projects deployed successfully, with `mymoney-next-staging` the authoritative preview. PR #187 merged first at `374ce46e9d5abda6168093b368030218af92cc4a`. User staging acceptance passed. PR #188 is closed/merged; neither PR changes production `main`.

### Dashboard parity merge checkpoint — 24 December 2026

The workspace-backed Dashboard default Home (PR #187) and canonical six-month cash-flow/category parity (PR #188) are now merged to `staging-next`. PR #187 merge: `374ce46e9d5abda6168093b368030218af92cc4a`. PR #188 merge: `4e0aeee8ec6d1ded572f03fe2f16785df920987d`. Dashboard milestone continues as In Progress because EN-DASH-03 through EN-DASH-06 and other module-dependent parity work remain; do not mark the whole Dashboard or product modernisation complete. Production `main` remains unchanged.


## FM-01E Activity / Accounts integration checkpoint — 24 December 2026

The user clarified that the FM-01E showcase prototype is not a valid final iPhone acceptance target. Continue with actual integration into the existing Activity and Accounts workspace routes on a separate staging-only branch. Activity summary cards (Income, Expenses, Invested) must be derived from real workspace transaction records for the selected period, excluding transfers and future-dated records and remaining independent of search/type/account/category filters. Accounts hierarchy is total balance tile first, Add account immediately below, then the existing account list, with Bank & other accounts and Cash Wallet shown as a distinct breakdown. Preserve all existing workflows and financial behaviour. PR #189 remains a synthetic concept prototype and is not implementation acceptance. Do not merge or promote until exact-head CI, normal-root staging verification, cross-module regression and explicit user iPhone visual acceptance pass. Production `main` remains untouched.


### PR #190 integrated Activity / Accounts exact-head checkpoint — 24 December 2026

The actual Activity and Accounts workspace hierarchy is implemented on PR #190. Final head `be8915fff07e6fffecd01ff5e3c488fd6437cc96` passed exact-head Actions run `51568810595` (TypeScript, ESLint, unit tests, production build) and deployed successfully as Pages deployment `a5813313-d51c-4c55-befb-1dd1e66d3d80`. Normal-route content/DOM checks confirmed Activity summary placement and Accounts total-balance → Add account → list order. Rendered visual and iPhone Safari/Home Screen review remains outstanding; PR #190 is open/unmerged pending explicit user acceptance. PR #189 remains prototype-only. Production `main` remains untouched.


### Cross-module visual consistency — ongoing quality gate — 24 December 2026

User iPhone review identified that Activity/Accounts did not visually match Home. PR #190 applies the Home Dashboard's warm canvas, navy/lime palette, compact surfaces, typography and SVG navigation icon language to Activity/Accounts. This is a first consistency pass only. The same design-system review is now an explicit acceptance requirement for all subsequent module work. Updated iPhone visual review remains required after the final exact-head staging deployment.


### Single shared app shell — PR #190 implementation — 24 December 2026

A root-cause audit found Dashboard used a separate local header and bottom navigation while other modules used App.tsx. PR #190 moves Dashboard content into the same App shell and standardises four primary mobile tabs (Home, Activity, Accounts, More). The shared shell is now an architectural acceptance requirement for all module routes. Final iPhone review remains pending.


## FM-01E source parity audit — status correction — 24 December 2026

**Current baseline:** `staging-next` PR #190 merged as `b3086f67f6d7f8ce6d28219a94032f445beffbfa`. Production `main` remains `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`. PR #190 is not open or awaiting merge; older chronological checkpoints above are superseded by this correction.

The source-level gap analysis is in [FM-01E Activity & Accounts Parity Audit](FM-01E_ACTIVITY_ACCOUNTS_PARITY_AUDIT.md). FM-01E remains **In Progress**. The initial Activity summaries and Accounts hierarchy are implemented; remaining required work includes lossless historical record contracts, complete account-reference deletion guards, canonical balance projection integration (including Cash/Lending/Pool effects), historical Cash review, Lending/Recurring linked Activity and lifecycle, and audit/Data Health/export parity.

The next work remains inside FM-01E. Do not advance to FM-01F until the required FM-01E Preserve/Improve capabilities and cross-module acceptance are complete or explicitly deferred with user acceptance. No financial-rule changes, real-data import, production integration or production merge are authorised by this audit.


## FM-01E-01 delivery checkpoint — 24 December 2026

FM-01E-01 (lossless workspace contracts and account-reference registry) is implemented on a staging feature branch after PR #191 merged. The slice includes nullable/absent legacy account/transaction references, preservation of unknown fields/types, safe handling of unknown transaction kinds, a reusable cross-module account-reference registry and integration of current workspace references into account deletion blocking. It is pending exact-head CI and PR review; do not mark it merged or complete yet. No production change or real-data import.

 
**Exact-head verification update:** PR #192 head `dce16283c5b764e71f98044323a92c9822e663eb` passed the GitHub Actions “Frontend Next verification” workflow (run `51576644618`) on 24 December 2026: TypeScript typecheck, ESLint, unit tests and production build all passed. This confirms automated checks only; it is not a mobile visual acceptance or a merge.

## FM-01E-02 delivery checkpoint — 24 December 2026

PR #194 is the draft implementation branch for the first unified account-balance integration. It composes the existing D2 adapters and D3 account/Lending/Pool projections in a single read-only selector and routes the Accounts overview plus date-specific reconciliation calculation through it. PR #194 is stacked on open PR #192 and is not merged. Exact-head CI, correct-project staging deployment and user device acceptance remain pending.

Historical status reconciliation: PR #174 (pure Lending/Pool projection) and #175 (Personal Lending/Pool workspace integration) are merged to `staging-next`; PRs #187, #188, #190 and #191 are also merged. PRs #192, #193 and #194 are open/unmerged. FM-01E remains In Progress. Do not advance to FM-01F.

An unresolved code/documentation conflict exists for unknown historical transaction kinds: PR #192 specifies non-posting, while the existing D3 projection treats unknown non-Income/non-Transfer kinds as legacy outflows. Resolve against the exact legacy oracle before accepting FM-01E-02; no financial classification change is authorised by PR #194.


**Exact-head verification update — 24 December 2026:** PR #194 head `936b56c6ab16a065ac9554638d3c13e314d2f69d` passed GitHub Actions run `51582864514`: TypeScript, ESLint, unit tests and production build all succeeded. Cloudflare Pages project `mymoney-next-staging` deployed the same exact head successfully at `https://b3024a35.mymoney-next-staging.pages.dev` (deployment `b3024a35-fc52-41d4-ba99-91e06bbd403c`). The separate legacy `mymoney-staging` preview is not the review target. Worker build checks are unrelated to this frontend-only change and no Worker deployment is part of the PR. Manual iPhone review and user acceptance remain pending; PR #194 remains draft/open/unmerged.


**Final source-head verification update — 24 December 2026:** The latest source/test head is `ab94987b872589672bca7e08729bcd040a602473`. GitHub Actions run `51583496268` passed TypeScript, ESLint, unit tests and production build. Cloudflare Pages project `mymoney-next-staging` deployed that exact head successfully as deployment `7367c59e-9a11-4f2a-b4d1-9ae82e5743f1`, preview `https://7367c59e.mymoney-next-staging.pages.dev`; the deployment's build and deploy stages both report success. A read-only page fetch confirmed the app shell loads. Manual iPhone review and user acceptance remain pending; PR #194 remains draft/open/unmerged.


## Unknown historical transaction-kind compatibility correction — 24 December 2026

**Resolved against the legacy oracle; no new financial rule is introduced.** The exact legacy `main:index.html` implementation (`accountBalance` and `accountBalanceBreakdown`) treats every transaction kind other than `Income` and `Transfer` as an account outflow. The legacy breakdown explicitly adds the amount to `outflows` for every non-Income, non-Transfer kind. The current D3 `account-postings.ts` implementation already follows that same rule: unknown kinds are retained, posted as outflows, and surfaced with an `unknown-transaction-kind` review issue. This is the compatibility behaviour to preserve.

Correction to PR #192 wording: “unknown kinds are not interpreted as income or expense postings” was too broad and contradicted the legacy oracle. The accurate contract is: unknown kinds are preserved losslessly; they are not treated as Income or Transfer; for account-balance compatibility they follow the legacy non-Income/non-Transfer outflow treatment and are flagged for review. New transaction creation continues to reject unsupported kinds. Do not relabel the historical source record or silently map it to a supported kind.

Regression coverage must assert the outflow amount and review issue together. This resolves the acceptance blocker for this classification question only; it does not close the remaining FM-01E parity work or imply PR merge/user acceptance.


## FM-01E synthetic validation support — 24 December 2026

The isolated synthetic test workspace from PR #193 has been consolidated into the PR #194 account-balance branch. It supports repeatable Activity/Accounts/Lending/Cash/Pool validation using a dedicated opt-in staging storage namespace. This is a testability improvement only and does not change the FM-01E completion criteria or authorize moving to FM-01F. Remaining parity gaps stay open until implemented and accepted.


## Personal Lending visual consistency checkpoint — 24 December 2026

Following the user's review that Accounts balances work correctly, the next requested UX refinement is to bring the existing Personal Lending / Lending Pool workspace into the same design language as Home, Activity and Accounts. The UI-only slice is on `feat/fm01g-lending-ux-modernisation`, stacked on draft PR #194 so it inherits the unified account-balance integration. It updates the Lending overview hierarchy, summary metrics, shared-shell navigation and responsive surfaces while preserving the existing loan, repayment, linked-interest, account/Cash/Pool and strict Pool behaviours. Full FM-01G feature parity is not claimed and the canonical FM-01E–FM-01K sequence is unchanged. See [Personal Lending UX Modernisation](FM-01G_PERSONAL_LENDING_UX_MODERNISATION.md). Automated checks, exact Pages deployment and user acceptance remain pending; no merge or production change is authorised.


## Shared shell consistency correction — 24 December 2026

User review of Personal Lending identified four cross-cutting issues: module forms did not follow the standard design system; routes opened from More did not remain represented in shared navigation/history; dark appearance was Dashboard-only; and Dashboard Customise omitted specialist modules. These are now being addressed centrally in PR #196, branch feat/shared-shell-theme-customise-consistency, stacked on PR #195 and therefore the open PR #194 dependency. Scope includes shared Dialog/Button/field patterns for Lending forms, URL/history-backed section navigation with More active state, App-owned persisted light/dark preference across routes, and customisable shortcuts for every More module. Theme and layout preferences are UI-only local keys, separate from financial records. No financial rules or data are changed. See APP_SHELL_THEME_CUSTOMISATION_UX.md. Exact-head tests, deployment, browser and mobile acceptance are pending; no merge or production change is authorised.


**Verification checkpoint — 24 December 2026:** PR #196 code head 3042f79f020cd6a839eaada2822b7a2ebf1f8de5 passed the exact-head Cloudflare Pages npm run build and deployment to mymoney-next-staging (deployment 4670814d-515e-4cfc-a37e-457335a3ce11). Read-only browser regression confirmed module customisation, shortcut isolation, theme state switching, More active state/route URL and shared Lending dialogs. Dark palette screenshot verification and browser Back/Forward remain limited; Vitest and ESLint execution, iPhone acceptance and accessibility review remain pending. No merge or production action is authorised.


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


## Consolidated staging delivery path — 24 December 2026

The FM-01E foundation remains in PR #192. The synthetic test workspace, unified account-balance integration and Personal Lending/shared-shell work are consolidated into the existing PR #195 branch, now stacked on PR #192. PR #193 and PR #194 are closed as superseded with their useful changes preserved. This reduces the open chain to #192 → #195 without creating another PR. Do not merge until the consolidated exact-head checks, isolated `mymoney-next-staging` review and user acceptance are complete. Remaining FM-01E parity requirements are unchanged.


## Consolidated PR #195 automated verification — 24 December 2026

The consolidated source/test head `bf577bd5bff4aa18942e347c42b771abaeb34dd7` passed GitHub Actions run `51600517102`: TypeScript, ESLint, all unit tests and production build. The open delivery path remains PR #192 → PR #195. Current-head `mymoney-next-staging` deployment and iPhone review are still required before staging integration; production `main` remains untouched.


## Consolidated PR #195 staging preview — 24 December 2026

The consolidated PR #195 branch has a successful isolated Pages preview at `https://aeb214c0.mymoney-next-staging.pages.dev` (deployment `aeb214c0-4376-4325-a838-7bc6d700382c`, branch head `b158cbba46a8aefae91bc3f03c4f84aa5e4935b6`). The Dashboard shell and opt-in synthetic test-workspace entry route were confirmed by read-only browser fetch. Automated source/test head `bf577bd5bff4aa18942e347c42b771abaeb34dd7` passed TypeScript, ESLint, all unit tests and production build. iPhone review and user acceptance are still required before merging into `staging-next`; production `main` remains untouched.


## Latest FM-01E delivery checkpoint — 24 December 2026

PR #192 and #195 are merged to staging-next (see exact merge SHAs above). The user confirmed the resulting app is working. The unified account balance selector is now the account overview/reconciliation read model; account-detail history and Activity Lending event parity remain open. PR #197 is a separate draft adding historical Cash review; it has not been merged or user-accepted. The correct branch preview is https://feat-fm01e-04-historical-cas.mymoney-next-staging.pages.dev (verify latest commit after each push). The automation's static fetch confirms the Data Health section is present, but interactive browser/iPhone QA is still pending. A Worker build check failed on this frontend-only branch; no Worker deployment or code change is included. No production action is authorised.


## Current FM-01E checkpoint — PR #197 merged; PR #198 in progress — 24 December 2026

PR #197 is merged to `staging-next` at `8b6628d985e4a86b58a7ef536c26d7fb147632c9`; the user confirmed staging works. FM-01E-04 historical Cash review is integrated. The next active slice is FM-01E-05 in draft PR #198: include Account/Cash Lending principal disbursements and repayments in Activity and account detail history using the existing canonical projection. Principal remains separate from Income/Expense, linked interest remains a single Income record, and Lending Pool movements remain in the Pool module. The PR is not merged; exact-head checks, isolated Pages preview and user iPhone review remain acceptance gates. FM-01E remains In Progress. No production `main` change is authorised.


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


## FM-01E delivery update — 25 December 2026

PR #197 (FM-01E-04) and PR #198 (FM-01E-05) are merged into `staging-next`; the user confirmed the post-merge staging check passed. Merge commit `0499a759128066e3898c3b29b49dd09356d2d2aa` deployed successfully to the isolated `mymoney-next-staging` preview. These are completed slices, not completion of the FM-01E workstream. Earlier draft/unmerged status notes are historical and superseded.

The active follow-up is FM-01E-02 projection issue visibility on `feat/fm01e-02-projection-issue-visibility`. Remaining FM-01E gates include full differential legacy balance/reconciliation coverage, transparent breakdown parity, broader Data Health/audit/export workflows, cross-surface/device acceptance, and Recurring lifecycle integration only after FM-01F canonical records exist. FM-01F is not the next module until FM-01E required parity is closed or explicitly accepted. Production `main` remains untouched.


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

Draft PR #203 adds test-only differential checks between `deriveWorkspaceAccountBalances` and the D1 legacy `accountBalanceBreakdown` oracle across mixed transaction types, ordinary transfer legs, Lending principal/repayments, Pool funding, Cash opening dates, historical include/exclude, Cash adjustments, future events and undated references. The oracle now counts linked invalid-date transactions before the Cash exclusion filter, matching the exact legacy breakdown.

DEC-054's atomic historical Cash-opening transfer treatment and PR #198's explicit Cash Wallet-funded Pool movement are documented approved contracts/extensions, not claims of legacy parity. Preserve them; no financial rule is silently changed. PR #203 is test-only; exact-head CI, Pages deployment and user acceptance remain pending. FM-01E stays **In Progress** and FM-01F remains blocked pending the remaining FM-01E gates or explicit deferral/acceptance.


## PR #203 exact-head verification checkpoint — 25 December 2026

Final head `08b10fcefff2eb8f86c5a4289a96af2edd33bad4` passed Actions run `51767907587` (TypeScript, ESLint, unit tests, production build). Exact-head isolated Pages preview deployed successfully: https://13756230.mymoney-staging.pages.dev (deployment `13756230-7723-4375-bca6-7535422e45aa`). Earlier failing test run was corrected; final head is green. The change remains test-only. User iPhone/device acceptance is pending; PR #203 remains draft/open/unmerged. No production resource or real data was touched; no browser automation success is claimed.


## PR #203 merge reconciliation — 25 December 2026

This checkpoint supersedes earlier PR #203 draft/open/unmerged and pending-user-acceptance statements in this document. The user explicitly accepted the exact final docs-updated preview and then authorized merge. PR #203 is no longer draft: it was merged into `staging-next` only. Merge commit: `d8c8e4229f7b2a277e0edb9b36c81f287f104579`; final PR head: `608eb92766bc4b0c14f7bc53ce1db9d116bdecdb`. GitHub confirms the `staging-next` branch now points to the merge commit. Final exact-head CI (TypeScript, ESLint, unit tests, production build) passed, and the same final docs-updated head deployed successfully to isolated Pages preview `https://50e13ce8.mymoney-staging.pages.dev`; user staging acceptance: Passed. The PR changes tests only; no application behaviour or financial rules changed. The unrelated Cloudflare Worker build notification failures are not frontend CI failures and no Worker deployment was part of this PR. No production `main`, production Worker/D1/OAuth/Drive/API, production configuration, or real financial data was changed.

FM-01E remains **In Progress**. PR #203 closes only its broader legacy account-balance oracle test slice; it does not close complete cross-surface/device regression, remaining Data Health parity decisions, or full audit/export parity. Payment-commitment and recurring Data Health checks remain deferred until their canonical Next modules/collections exist. FM-01F remains blocked until all remaining FM-01E gates are closed or explicitly deferred/accepted. Preserve DEC-054 atomic historical Cash-opening transfer treatment and PR #198 explicit Cash Wallet-funded Pool movement as approved contracts/extensions, not strict legacy-oracle mismatches.

## FM-01E checkpoint — account deletion reference regression — 25 December 2026

FM-01E-09 adds workspace-level tests for every currently live Next account-reference family supplied to the deletion guard, plus a negative Cash-sourced Pool case. The existing block-on-reference behaviour is preserved. This does not complete the full reference inventory: recurring templates and payment commitments remain unavailable in the Next workspace and are not checked by the legacy `main` deletion guard. Keep FM-01E In Progress and FM-01F blocked until those linked-module gaps and all other exit gates are resolved or explicitly deferred/accepted.

## PR #205 exact-head verification — 25 December 2026

PR #205 is open as a draft against `staging-next`; no merge or production release is implied. Final head: `3ce241c30a4ca5aac50a00233e44b0294827da22`. GitHub Actions run #560 (ID `51771072665`) passed TypeScript typecheck, ESLint, all unit tests and production build. The exact same head deployed successfully to isolated Pages previews: `https://b901a8db.mymoney-staging.pages.dev` (deployment `b901a8db-d594-4cf7-a4b1-a79619df7062`) and `https://8e5700e5.mymoney-next-staging.pages.dev` (deployment `8e5700e5-5c3b-4e89-ae2b-1cd951d5c877`). The initial test attempts exposed test-selector ambiguity only; selectors were corrected and the final exact-head run is green. Two automatic Cloudflare Workers Builds checks for unrelated Worker services failed; they are separate from the frontend Actions workflow and Pages deployments. PR #205 changes only tests and documentation; no Worker source/configuration, D1, OAuth, Drive, production service, real data, app runtime or financial rule is changed. User staging acceptance and explicit merge approval remain pending.

## PR #205 staging acceptance — 25 December 2026

The user reviewed the exact-head isolated staging previews `https://3f1f73aa.mymoney-staging.pages.dev` and `https://a06dc675.mymoney-next-staging.pages.dev` and explicitly confirmed **Passed**. This closes the user staging/device acceptance gate for PR #205 head `718e1c64980fa06b0be2a21856faa514ff463089`. GitHub Actions run #564 passed typecheck, lint, unit tests and build; both Pages previews succeeded. The two unrelated Cloudflare Workers Builds checks failed and are not frontend or Pages failures. PR #205 remains open and unmerged; explicit merge authorization is still required. Production remains untouched. FM-01E remains In Progress; recurring-template and payment-commitment deletion-reference gaps remain open, and FM-01F remains blocked.


## PR #205 merge reconciliation — 25 December 2026

This entry supersedes the earlier PR #205 checkpoints above that describe the PR as draft/open/unmerged, staging acceptance pending, or explicit merge approval pending. The user reviewed the isolated staging previews and explicitly accepted them (**Passed**), then authorized merge. PR #205 was successfully merged into `staging-next` only. Final PR head: `08e76e3206fcf4ac01814fc30b5a1c51df860303`; merge commit: `2c88af501c81743c2b9efdaf1e48de5505cda1af`. GitHub confirms `staging-next` points to that merge commit. The PR adds workspace-level regression coverage for live account-deletion reference families and is test-only; it changes no runtime behaviour, financial rule, schema, persisted data, Worker, D1, OAuth, Drive, production service, or production `main`. The four GitHub Actions checks (TypeScript typecheck, ESLint, unit tests, production build) passed on the exact PR head. The two automatic Cloudflare Workers Builds failures were for separate Worker services and are not frontend Actions or Pages test failures. The accepted previews were `https://3f1f73aa.mymoney-staging.pages.dev` and `https://a06dc675.mymoney-next-staging.pages.dev`. The final documentation-updated head was separately deployed to the two Pages projects; its deployment state is tracked in the PR conversation and must not be conflated with the earlier accepted code preview.

Recurring-template and payment-commitment references remain unresolved until their canonical Next collections and linked workflows are integrated. FM-01E remains **In Progress**; FM-01F remains blocked. No production release is implied.


## Product direction reset and dependency-aware next steps — 25 December 2026

This update governs the interpretation and execution of the roadmap. My Money Next is **not** a literal port of legacy screens or modules. The goal is to transform My Money into a substantially better personal-finance product.

**Guiding principle: Preserve the intelligence. Reinvent the experience.**

Legacy remains the source reference for financial calculations, useful capabilities, data meaning, historical behaviour, edge cases, safeguards and cross-module effects. It is not a UI blueprint and does not require reproducing confusing navigation, redundant steps, outdated layouts or technical limitations.

Every module and capability must be classified as:

- **Preserve:** retain its financial meaning, useful capability and necessary outcome.
- **Improve:** keep the purpose while materially improving clarity, workflow, accessibility or implementation.
- **Enhance:** add useful new value to the product.
- **Consolidate:** combine overlapping workflows into a clearer experience without losing required outcomes or data.
- **Retire:** only with explicit user approval and recorded impact.
- **Defer:** retain in scope with a reason, dependency and revisit milestone.

A change to a financial rule is not a UX improvement by default. It requires separate explicit approval and a documented decision. A capability may be redesigned or consolidated, but must not disappear merely because its legacy screen is inconvenient.

### How the remaining roadmap will be executed

The canonical feature IDs and scope definitions FM-01E through FM-01K remain unchanged. The following clarifies the practical dependency-aware execution order:

1. **FM-01E — Transactions & Accounts:** close the remaining core ledger/account, reference-safety, historical correction and cross-surface/device gates. FM-01E is still In Progress; no FM-01F implementation starts until its remaining gates are closed or explicitly accepted/deferred.
2. **FM-01F — Budgets, Goals & Recurring:** after FM-01E acceptance, deliver Budgets, Savings Goals, Recurring/Payment Commitments, then Calendar/occurrences. Design can overlap where canonical FM-01E contracts are stable; recurring execution depends more tightly on Activity integration.
3. **FM-01G — Personal Lending & Lending Pool:** complete the existing partial Next module after verifying its legacy rules and current gaps. It depends primarily on FM-01E account/balance foundations and Activity integration, not on FM-01F; it may be scheduled alongside FM-01F only when dependencies and regression capacity permit.
4. **FM-01H — Investments & Wealth:** manual investment records and valuation history, Loans & Liabilities, then consolidated Wealth/Net Worth based on trustworthy source domains.
5. **FM-01I — Analytics & Reports:** complete cross-module analytics and PDF/CSV parity after the source modules are canonical.
6. **FM-01J — Settings & Platform:** settings and platform behaviour; Backup/Restore after canonical persistence contracts; full Data Health after all relevant modules/record collections are deployed.
7. **FM-01K — Integration & Release:** cross-module acceptance, data integrity, staging isolation, recovery, compatibility, cutover and rollback. Production remains a separate explicit approval gate.

This is execution guidance within the existing canonical workstreams, not a renumbering or silent change to their approved scope. Independent discovery/design may overlap, but implementation must respect source-data and domain dependencies.

### Data Health — deliberately deferred as a complete module

The current Next Data Health slice remains provisional. Do not pursue piecemeal payment/recurring checks or isolated reference-guard fixes before their canonical Next collections and workflows exist. After all applicable modules and record families are deployed, audit the complete legacy Data Health, Audit and Corrections behaviour and deliver one coherent improved experience. The full audit must include transaction/account checks, lending and linked-interest integrity, payment commitments, recurring templates/occurrences, duplicate review, historical Cash review, audit history, safe correction/navigation and all applicable linked references. Preserve review states and safeguards; never silently repair, delete or mutate records.

### Required module workflow

For each module: (1) audit legacy and current Next behaviour; (2) research relevant modern finance-product patterns; (3) define the target user experience and information architecture; (4) classify all capabilities using the six decisions above; (5) review design before major coding; (6) implement on synthetic isolated staging; (7) test financial invariants, scenarios, device/accessibility and cross-module effects; (8) reconcile all relevant documentation and earlier PR statuses. A successful build or a visually modern screen alone is not module acceptance.

**Immediate next step:** finish FM-01E closeout. FM-01F is the next canonical module after that gate; do not skip the foundation to start it prematurely.


## PR #207 merge reconciliation — 25 December 2026

PR #207 (product transformation roadmap refresh) is merged into `staging-next`. Final PR head: `35c664700e8c4ddaae37bcfca8f1d5242dba7fca`. Merge commit: `6000145f5a02eec3dd46ae17e9ca83efd28fefbb`. User reviewed the staging previews and explicitly accepted them (“Passed”), then authorised merge (“Merge”).

The merged documentation establishes **“Preserve the intelligence. Reinvent the experience.”**, the six capability dispositions (Preserve / Improve / Enhance / Consolidate / Retire with explicit approval / Defer with dependency and revisit milestone), the research/design-first module workflow, and dependency-aware sequencing without changing canonical FM-01E–FM-01K definitions. Full Data Health/Audit/Corrections remains deliberately deferred until all applicable canonical Next modules and record collections are deployed; the current Next slice is provisional.

PR #207 was documentation-only. No runtime code, financial rules, schema, persisted data, Worker, D1, OAuth, Drive, production configuration or production `main` changes were made. The two Pages preview deployments were still queued at the last direct deployment check; user acceptance was explicitly provided. The unrelated Cloudflare Worker build check for `docs-fm03-isolation-audit-2026-12-23` failed and is not a frontend test result. Do not describe it as a Pages or application failure. FM-01E remains In Progress and FM-01F implementation remains gated on FM-01E closeout.



## Delivery status — 25 December 2026 (PR #208 / #209)

PR #208's documentation reconciliation is merged to `staging-next` (merge `aab3963687bc313be5d7848f03acc7818bbb1839`). PR #209's FM-01E-10 Activity/Lending integration test is merged to `staging-next` (merge `50ab6c27f2ddfb8720b281d83443c74a9e3dc448`). The test confirms Lending principal appears in Activity without duplicating linked interest Income and that the integrated events expose source details and respond to Lending filters.

This is a scoped regression-test milestone, not FM-01E completion. Continue cross-surface/device regression and close or explicitly defer all remaining FM-01E gates before starting FM-01F. Preserve the dependency-aware roadmap and “Preserve the intelligence. Reinvent the experience.” product direction. Production remains untouched.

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

PR #214 adds one synthetic rendered-workspace regression test for Lending principal Activity search, Lending category filtering, inclusive custom date-range filtering, and maximum-amount filtering. It complements the existing FM-01E-10 coverage for Lending type/account/minimum-amount filters and the FM-01E-11 Account Details integration test. The Activity projection already implemented these filter predicates; this slice adds missing integration coverage only. Exact PR head `714f2b5ceb48e3a03fd7df125147aa1c303b3326` passed GitHub Actions run `51784690403` (TypeScript typecheck, ESLint, unit tests, production build and lockfile review upload). Exact-head Pages deployments succeeded: Next `https://e5493d6d.mymoney-next-staging.pages.dev` (deployment `e5493d6d-cd70-48ae-9e66-2a2bce3051ee`) and legacy `https://f7864eaa.mymoney-staging.pages.dev` (deployment `f7864eaa-a37c-4a97-996b-11d454ad636d`). User staging/device acceptance remains pending; PR #214 is open and unmerged. No runtime code, financial calculation/rule, schema, persisted record, Worker, D1, OAuth, Drive, production configuration or production `main` changed. FM-01E remains **In Progress**; FM-01F remains gated.


**Live Activity update — 25 December 2026:** PR #227 is merged to `staging-next`, user-accepted on iPhone, and its exact merge-commit Pages deployment succeeded. PR #228 is merged and user-accepted; its post-merge staging deployment succeeded. It reuses the last successfully saved payment mode and compatible source account in Add transaction without changing financial rules or data contracts. FM-01E remains In Progress; FM-01F remains gated.

**Activity & Transactions update — 25 December 2026:** PR #228 is merged and its post-merge staging deployment succeeded. PR #229 is merged and user-accepted on iPhone; its exact-head CI and staging deployment passed. It duplicates an eligible transaction into a fresh draft dated today, leaving the original unchanged and using standard balance validation. FM-01E remains In Progress; FM-01F remains gated.

## Activity & Transactions productivity batch — 25 December 2026

PR #229 (duplicate into a fresh draft) and PR #230 (non-blocking duplicate warning) are merged into `staging-next`, CI/deployment validated, and user-accepted on iPhone. PR #231 is the consolidated Activity productivity batch. Planned scope: richer transaction detail disclosure; recent-search shortcuts; select visible ordinary transactions; same-kind bulk category correction with audit reason; confirmed bulk deletion; and CSV export of selected eligible records. Transfers may be selected for export and confirmed deletion; category changes are restricted to one homogeneous Income, Expense or Investment kind. Lending principal, linked/system-managed and unsupported historical records remain excluded. Bulk operations must preserve existing transaction identity, account posting rules, DEC-050 balance safeguards and audit history.

The following previously proposed items remain separately designed/deferred rather than being approximated in this batch: split expenses (requires an explicit parent/child transaction and balance/export/audit contract); recurring recognition (depends on FM-01F recurring templates and must never auto-create duplicate transactions); merchant/spending insights (requires reliable merchant/source data, not guesses from free-text descriptions); automatic category suggestions (must be explainable and user-confirmed). FM-01E remains In Progress and FM-01F remains gated until FM-01E closure.


## FM-01E update — PR #232 merged; cross-surface verification next — 26 December 2026

PR #232 optional split expense allocations is merged to `staging-next` at `14992d67c3fa1b55e24417e33e3bce87645a6076`. Exact-head CI, user iPhone acceptance and the merge-commit Next Pages deployment succeeded. The feature keeps one parent Expense and one balance posting; category allocation aggregation remains a later FM-01F/FM-01I integration. The next scoped FM-01E slice is PR #233, adding synthetic cross-surface regression for edit/duplicate preservation, Activity/Account Details breakdowns and one-time parent balance posting. FM-01E remains In Progress; FM-01F implementation remains gated until the remaining FM-01E closeout gates are closed or explicitly accepted/deferred. Production remains untouched.

## PR #234 exact-head verification checkpoint — 26 December 2026

PR #234 head `90779493f45499c824fc865b8eddd496aeb66740` adds the synthetic 15-date × 2-account D1 legacy differential matrix. GitHub Actions run `51894324743` passed TypeScript typecheck, ESLint, all unit tests and production build. The exact-head isolated Next Pages preview deployed successfully at https://a76dd9e1.mymoney-next-staging.pages.dev (deployment `a76dd9e1-c9a3-466c-b490-43fdf1fb4ef6`). The test-only matrix deliberately leaves the separately approved DEC-054 atomic pre-opening transfer and PR #198 Cash Wallet-funded Pool exceptions to their dedicated tests; no financial rules or runtime code changed. User iPhone/staging acceptance remains pending. PR #234 remains open and unmerged; production remains untouched.


## FM-01E deferral acceptance and FM-01F start — 26 December 2026

This entry supersedes older historical statements that FM-01F must remain blocked after FM-01E. The user explicitly accepted the following dependency-based deferrals and authorised FM-01F to begin:

- **Recurring-linked transaction lifecycle and payment-commitment canonical collections:** deliver in FM-01F; FM-01E account-reference and linked-lifecycle parity remains tracked as a cross-module dependency, not silently marked complete.
- **Full Data Health / Audit / Corrections:** deliberately held until all applicable canonical Next modules and record collections exist; deliver one coherent improved experience at FM-01J. The current Next Data Health remains provisional. No piecemeal Data Health work is authorised.
- **Full PDF/CSV reports and cross-module analytics:** FM-01I.
- **Full backup/restore parity:** FM-01J.
- **Split-expense category allocation aggregation in budgets:** FM-01F; cross-module reporting aggregation remains FM-01I.

FM-01E remains **In Progress**; these accepted deferrals do not certify its complete legacy parity or release readiness. Its stable ledger/account contracts and merged staging baseline are sufficient to begin dependent module design and implementation. No production `main`, production Pages, Worker, D1, OAuth, Drive, production configuration or real financial data changes are authorised.

**FM-01F is now the active module.** Begin with the source-level legacy audit and domain/experience design in [FM-01F Budgets, Goals & Recurring Design](FM-01F_BUDGETS_GOALS_RECURRING_DESIGN.md). The first runtime batch must establish backward-compatible canonical records and domain contracts before building the user-facing workspaces. Preserve the modernisation principle: **Preserve the intelligence. Reinvent the experience.**


### FM-01F Budget-only audit checkpoint — 26 December 2026

Budgets is the sole active module. A fresh legacy parity review confirmed the monthly/category identity, Expense-only calculation, 80%/100% thresholds, edit/delete semantics and non-overwriting previous-month copy contract. The Next implementation retains the approved split-allocation improvement (category allocations summed, parent counted once overall). A duplicate-source copy defect and invalid source amount handling were corrected, with regression coverage. The Budgets workspace now receives the full-width styling class its existing CSS expected. This is an implementation checkpoint, not module completion: automated verification, exact-head staging deployment and user iPhone acceptance remain required. Do not start Goals until Budgets is fully accepted.


### FM-01F sequential delivery update — 26 December 2026

- **Budgets: accepted on staging.** Legacy parity audit, create/edit/delete, copy previous month, split-expense-aware actuals, alerts and responsive form layout are accepted. Exact states: 80% to below 100% = Near limit; exactly 100% = Limit reached; above 100% = Over limit.
- Exact accepted PR head `55d04a7cd8e10b9887d81a37cce46f16092fa52f`: TypeScript and ESLint passed (four existing warnings, no errors); 307 tests across 31 files passed; production build and exact-head isolated Pages deployment succeeded at https://bfaf729e.mymoney-next-staging.pages.dev.
- **Next active module: Goals.** Begin with its own legacy/current audit and experience design. Payments & Recurring and Calendar remain parked until Goals is fully accepted.
- FM-01F remains In Progress. PR #238 remains draft/open/unmerged; no production changes.


### FM-01F next active module — Goals (26 December 2026)

Budgets has passed staging/device acceptance and is documented as accepted. **Goals is now the sole active module.** Its legacy audit identified parity items: allow saved progress above target while capping displayed completion at 100%; preserve past target dates; keep manual-only progress and plan-baseline reset semantics; expose a focused Update saved action and ahead/behind variance; and retain a compact aggregate summary. Implement and validate Goals only. Payments & Recurring and Calendar remain parked until Goals acceptance. PR #238 remains open/draft/unmerged; production remains untouched.


### FM-01F — Goals active implementation (26 December 2026)

Budgets is accepted. Goals is the sole active module. A cohesive Goals parity/UX batch is now implemented on PR #238: restored legacy validation for saved amounts above target and past target dates; added focused manual progress updates, aggregate summaries, completed state, ahead/behind plan variance and baseline-preserving edit semantics. Regression tests were added. Pending exact-head CI, isolated staging preview and user iPhone acceptance. Payments & Recurring and Calendar remain parked until Goals is accepted. PR #238 remains open/draft/unmerged; production is untouched.


### FM-01F — Goals accepted (26 December 2026)

Goals has passed staging/device acceptance. User replied **Passed** after testing the exact-head preview. Commit `1d54040950c5afc1a3874d8417fdf45d5c283b8f` passed TypeScript, ESLint, unit tests and production build; Cloudflare Pages build and deployment both succeeded. Goals is closed as accepted; reopen only for regression. Budgets and Goals are accepted. **Next active module: Payments & Recurring.** Calendar remains parked until Payments & Recurring is fully accepted. PR #238 remains open/draft/unmerged; production is untouched.


## FM-01F current sequence correction — Goals v2 then Budgets v2 (26 December 2026)

This update supersedes the earlier FM-01F note that Payments & Recurring was next after the original Goals acceptance.

1. **Goals v2 — sole active module.** Deliver the approved dated activity ledger (manual contributions/withdrawals/adjustments plus optional existing-transaction links), accurate monthly-plan and between-contribution calculations, history, projections and transaction-link safeguards. Original Goals remains accepted; Goals v2 is a separate enhancement milestone. Exact-head CI passed on code commit `6fc341fee7f65abb292a11fa29f8fb174a114aee` (TypeScript, ESLint, 323 tests, production build), and exact-head isolated Pages preview build/deploy succeeded at https://709ac1b7.mymoney-next-staging.pages.dev. User passed the Goals v2 iPhone staging checklist on 26 December 2026; Goals v2 is accepted and closed for this milestone.
2. **Budgets v2 — sole active module.** Goals v2 has now been accepted. The original Budget module remains accepted; do not reopen its baseline. Discover and agree the enhancement scope then.
3. Payments & Recurring and Calendar remain parked until Budgets v2 is delivered and accepted.

Goal activity remains tracking-only; transaction links never duplicate transactions or alter account balances. Existing saved goal totals become opening balances when ledger tracking begins; older transactions are not backfilled. No production main, production Pages, Worker, D1, OAuth, Drive, configuration or real financial data changes are authorised. PR #238 remains open/draft/unmerged; user acceptance does not authorise merge.


### Current status after Goals v2 acceptance — 26 December 2026
Goals v2 passed user iPhone staging acceptance. Budgets v2 is now the sole active enhancement milestone. The original Budget module remains accepted and must not be reopened for baseline work. Payments & Recurring and Calendar remain parked. PR #238 is open/draft/unmerged; acceptance does not authorise merge or production changes.

 
### Budgets v2 implementation checkpoint — 26 December 2026

The user approved the five-part Budgets v2 scope after the audit. Implementation is underway on the existing PR #238 branch: smarter monthly summary and daily pace, current-month-only labelled month-end estimate, previous-month actual comparison, consolidated threshold attention, category comparison/Activity drill-down, and preview-before-copy of missing limits. All accepted Budget baseline calculations and safeguards remain unchanged, including split allocation and exact 80%/100%/>100% states. Forecasts are estimates only; no automatic transactions, account balance effects, or financial-rule changes. Automated regression and documentation are included. Exact-head CI, isolated staging deployment and user iPhone acceptance are still required. Budgets remains the sole active module; Goals, Payments & Recurring and Calendar receive no new work in this phase. PR #238 remains open/draft/unmerged; production remains untouched.


The exact Budgets v2 code head `86ebe1a2bc366213752d894b9aaff067b438b24a` has successfully built and deployed to isolated Next staging preview https://7d7a6271.mymoney-next-staging.pages.dev. Cloudflare's build completed TypeScript and Vite production build. No GitHub Actions run or combined status was returned for this exact head, so ESLint and unit tests remain unverified. Do not start user acceptance until the automated regression gate is verified. Budgets v2 remains In Progress; PR #238 is open/draft/unmerged and production untouched.


### Budgets v2 user acceptance checkpoint — 26 December 2026
The user has passed the iPhone staging checklist for the Budgets v2 experience. This is device acceptance only; automated unit-test and lint verification for the exact current head remains pending. Budgets v2 remains in progress until that check is recorded. PR #238 remains open/draft/unmerged; do not merge without the user's explicit “Merge”. Production remains untouched.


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


## Current FM-01F update — recurring schedule correction (26 December 2026)

Payments & Recurring dark-mode iPhone acceptance is **Passed**. A separate functional issue remains: the user found **Generate next 12 months** not useful and incomplete. The user approved replacing batch generation with read-only, on-demand projection from recurring templates into the selected Calendar month and forecast horizon. Saved payment/partial/missed occurrence history must override projected placeholders, with no duplicate dates and no automatic transaction or balance effects. The correction is being implemented on PR #238; exact-head CI, isolated staging deployment and user device acceptance are still required. Calendar remains parked apart from the narrow projection/forecast integration required by this fix. PR #238 remains draft/open/unmerged; production untouched.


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


## FM-01G Next modernisation checkpoint — 26 December 2026

The new Next FM-01G workstream is active after the FM-01F merge to staging-next. Legacy Phase 4/P4A–P4C was previously completed and production-verified; that historical status does not certify the Next workspace. Draft PR #239 begins the interest-position parity slice, centralising the legacy ±5-day anniversary/month-end logic, simple monthly interest, stored due, actual receipts, unpaid pending and advance credit in a pure domain module. Staging synthetic data only. CI, exact-head preview and user acceptance remain open; borrower statements and Pool movement lifecycle are later slices. Original-principal editing remains separately approval-gated. No production main or backend services changed.


### FM-01G checkpoint — 26 December 2026
- Phase 1 (canonical interest position and repayment calculations): user-accepted on iPhone.
- Borrower PDF/CSV statement parity: implemented on PR #239; automated verification and iPhone acceptance pending.
- FM-01G remains In Progress. Pool movement lifecycle corrections, rollback/audit, reconciliation and integration safeguards remain outstanding.


- Pool lifecycle phase 3 implementation checkpoint: edit/delete manual funding and adjustment movements with before/after audit snapshots; selected-date reconciliation snapshots; source-linked loan/repayment events remain protected. Regression added for audit lifecycle. Await exact-head CI, preview and iPhone acceptance. No merge/production changes.
\n\n## FM-01G current status correction — 26 December 2026\n\nFM-01G Personal Lending & Lending Pool was merged to `staging-next` via PR #239 (merge commit `16c29471157b35b2e46f8c60df68c7fa79317f8c`). The user accepted the core interest position, repayment lifecycle, Pool layout and statement layout slices on iPhone. Draft PR #241 now implements the next borrower-first workflow improvement: repeat-borrower grouping, borrower-level insight, explicit month suggestions, interest-due preview and quick principal shortcuts. Exact-head CI, isolated preview and user acceptance for PR #241 remain pending. PR #240 is a draft documentation-only market/legacy audit. No production `main`, Worker, D1, OAuth, Drive or real user data has been changed.\n

### FM-01G repayment UX refinement checkpoint — 26 December 2026
- PR #241 now includes guided repayment modes, live pre-save review, precise validation, collapsed historical-entry options, and mobile/dark-mode styling.
- Added regression coverage for interest-only repayment without month input and future-date rejection.
- No financial calculation or posting semantics changed.
- User reported device acceptance on 26 December 2026. Exact-head CI is being repaired after one regression assertion failed; isolated preview verification remains pending. FM-01G remains In Progress; no production changes.


### FM-01G borrower workflow refinement checkpoint — 26 December 2026
- PR #241 adds borrower-first grouping, guided repayment and now a collapsed per-loan activity timeline with running principal balances.
- Settlement wording distinguishes principal recovery from interest completion; no automatic write-off or loan closure state is introduced.
- Automated regression tests cover chronological timeline order and outstanding interest visibility.
- Exact-head CI, Worker build, isolated preview and user acceptance are pending. FM-01G remains In Progress; production remains untouched.


### FM-01G borrower activity and settlement clarity — acceptance checkpoint (26 December 2026)
- User passed iPhone staging acceptance for chronological timeline, running principal balances and pending-interest settlement distinction.
- Exact-head commit `f25a76df` passed TypeScript, ESLint, unit tests and production build; isolated Cloudflare Pages preview deployed successfully.
- PR #241 remains open and unmerged to `staging-next`. FM-01G remains In Progress; production remains untouched.


### FM-01G Lending Pool review clarity — PR #241 follow-up
Implemented on the active PR branch: opening baseline visibility, date-grouped Pool activity with canonical end-of-day balance checkpoints, and explicit reconciliation matched/surplus/shortfall states. Presentation-only; reconciliation does not change Pool balance. Await exact-head CI, isolated preview and user iPhone acceptance. FM-01G remains In Progress; PR #241 remains unmerged and production is untouched.

- **26 Dec 2026 acceptance:** Lending Pool activity/reconciliation clarity passed user iPhone testing on staging. PR #241 remains open and unmerged; production is untouched.


### FM-01G opening-baseline correction guard — PR #241 follow-up
Implemented on the active PR branch: preview current versus proposed calculated Pool balance before replacing an existing opening baseline; explicit confirmation with effective-date and historical-snapshot impact; cancellation leaves data unchanged; historical reconciliation snapshots remain immutable. Single-baseline data model retained. Await exact-head CI, isolated staging preview and user iPhone acceptance. FM-01G remains In Progress; no merge or production changes.


### Lending Pool CSV export correction — PR #241 follow-up
Implemented on active PR branch: preserve signed numeric outflows; chronological movement rows; canonical end-of-day Pool balance; separate principal/interest; separate reconciliation counted/calculated/variance columns; spreadsheet-safe text cells. Await exact-head CI, isolated staging preview and user acceptance. FM-01G remains In Progress.


### FM-01G Lending Pool opening-balance cumulative semantics — PR #241 follow-up
The opening amount is treated as an additive seed from its effective date; dated Pool movements are not discarded merely because they predate that date. The reported example is covered: ₹20,000 added via Add funds + ₹15,000 opening amount = ₹35,000. All dated funding, lending, repayment and adjustment movements remain cumulative; future movements remain excluded by the as-of date. Historical records and reconciliation snapshots remain unchanged. Exact-head CI run `51974342190` passed TypeScript, ESLint, unit tests and production build; isolated preview deployed at `https://bfeaca07.mymoney-next-staging.pages.dev/?testData=1`. Await user iPhone acceptance. FM-01G remains In Progress; PR #241 remains unmerged and production untouched.


### FM-01G post-PR #241 status correction — 26 December 2026
PR #241 merged successfully into `staging-next` as `9c8edb0322f5090edc76d33c3942a895adc7454b`. The exact PR head passed TypeScript, ESLint, unit tests and production build; the user passed the final iPhone staging test for the additive Lending Pool opening balance and CSV changes before requesting merge. PR #241 includes borrower-first grouping, guided repayments, timeline/settlement clarity, Pool reconciliation review, guarded opening-baseline correction, corrected Pool CSV and additive opening-balance semantics. Production `main`, Worker, D1, OAuth, Drive and real financial data remain untouched.

FM-01G is not yet formally complete. The remaining P0 parity item is guarded deletion of loans with no repayments but potentially orphaned linked transactions; a follow-up implementation is underway on `feat/fm01g-guarded-loan-deletion`, with an impact preview, dependent-record guard and audit-backed mutation. Exact-head CI, isolated preview and user acceptance are pending. Do not start a new Lending enhancement until this P0 item and the broader integration/rollback checklist are reviewed.



### FM-01G consolidated borrower statement balance correction — 26 December 2026
The All Borrowers ledger now maintains a separate running principal balance per canonical borrower identity (name + normalized phone), rather than incorrectly combining balances across different borrowers. The borrower CSV includes an explicit Borrower column, and the PDF activity rows identify the borrower. Repeat loans for the same borrower remain grouped together. No lending records, interest rules, account postings or Pool rules are changed. Regression coverage added; exact-head CI and staging preview pending. Stacked on PR #242; do not merge without explicit approval.


### FM-01G Pool movement deletion integrity — 26 December 2026
Pool funding and adjustment deletion must respect the additive opening-balance rule across all dates. The current implementation's opening-date cutoff could allow removal of pre-baseline funding even when that funding still contributed to the calculated Pool balance. A shared domain guard now checks the projected balance after removal and fails closed for unavailable projections. Regression tests added; exact-head CI and device acceptance pending.


### FM-01G reconciliation and merge status — 26 December 2026
PR #242 and PR #243 are merged into `staging-next`. PR #243 was reconciled on top of the PR #242 target state, retaining the guarded loan-deletion domain/UI behaviour while applying borrower-specific consolidated statement balances, borrower identification in CSV/PDF exports, and the additive Pool movement deletion guard. The reconciled feature tree is identical to the exact-head tree that passed TypeScript, ESLint, unit tests and production build on `21008a0720c769f7993847fdca802c4f17842cef`; the user had already accepted the feature on iPhone staging. The Pages preview for reconciliation commit `0ec818c0c234d7b0b5d66081d896588e29ea478f` completed successfully at `https://a94dad19.mymoney-staging.pages.dev`. The post-merge `staging-next` Pages deployment for `9120bc05dbb547784380ceab5c5a9ab793a18423` was queued at the time of this update. A Cloudflare Worker build for the earlier feature head reported Failed / Not deployed; no Worker deployment occurred and no backend or Worker code was changed by this batch. Production `main`, Worker, D1, OAuth, Drive and real financial data remain untouched. FM-01G remains In Progress; do not mark the module complete until the remaining roadmap and integration/release checks are reviewed.


### Planning workspaces dark-mode refinement — 26 December 2026

Budgets, Savings Goals and Payments & Recurring are receiving a final shared-shell dark-theme refinement. The first scoped overrides existed, but the shared stylesheet is imported later and still left some nested copy, budget review rows and planning surfaces inconsistent. The new shared-shell rules use the design-system dark tokens and cover surfaces, typography, form controls, status states, secondary actions and focus indicators. This is a visual-only change; financial and scheduling behavior is unchanged. Awaiting exact-head CI and user iPhone staging acceptance.


## FM-01G audit closeout — 26 December 2026

PRs #239–#243 are merged to `staging-next`. The final audit found no remaining P0 parity blocker within the approved FM-01G staging scope: canonical interest position, borrower grouping/analytics, guided repayments, activity/settlement, Pool lifecycle/reconciliation, guarded loan deletion, borrower-specific consolidated statements and Pool movement deletion integrity are implemented and supported by exact-head CI and isolated Pages evidence. User staging acceptance is recorded in the Feature Register and FM-01G audit closeout.

FM-01G remains **In Progress at programme level** because production `main` merge, production deployment and post-release verification remain unauthorised and unperformed. Do not infer production readiness from staging acceptance. Optional due dates/reminders, expanded transaction linking, forgiveness/write-off, receipt attachments and other market ideas remain deferred. The next canonical module is FM-01H Investments & Wealth, but do not begin it until the user explicitly directs the transition after this audit closeout.


## FM-01E staging closeout and next module handoff — 26 December 2026

The FM-01E parity audit has been reconciled against the current `staging-next` source and merged PR history through #237. The former recurring/payment-commitment dependency is now present in the FM-01F staging collections and linked-payment lifecycle; account deletion includes recurring templates, occurrences and payment commitments in its shared reference guard. Historical Cash review, Lending principal Activity/account history, projection/balance breakdowns, Activity/account improvements and mixed-ledger/reconciliation regression coverage are integrated.

The user-accepted dependency deferrals remain unchanged: full Data Health/Audit/Corrections and backup/import parity are assigned to FM-01J; full Reports PDF/CSV and cross-module analytics are assigned to FM-01I. PR #235 remains closed unmerged and is not part of the baseline.

**FM-01E staging scope is reconciled for downstream module work.** Its Feature Register status remains In Progress until the production `main` merge and programme release gates are separately authorised and completed. No production services or real financial data were touched. The next design/audit workstream is FM-01H Investments & Wealth; continue staging-first with synthetic data.


## FM-01H — Investments & Wealth design kickoff — 26 December 2026

Following the FM-01E staging-scope reconciliation in PR #247, the user directed transition to FM-01H. A read-only source audit has been completed against legacy main SHA `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37` and Next staging SHA `3a9d1296dcfc5a619d6e16f1b641ed65f032b107`.

The detailed inventory, source map, Preserve/Improve/Enhance classifications, Next gaps, proposed H1/H2/H3 delivery sequence, financial invariants, scenario matrix and unresolved design decisions are in `FM-01H_INVESTMENTS_WEALTH_AUDIT_DESIGN.md`. The module scope preserves manual MF/stock/EPF/PPF/gold/other holdings, manual valuation and invested-basis edits, SIP contribution/account effects, liabilities and payoff estimates, balance history, recurring EMI association and consolidated Wealth without double counting.

**Current step: discovery/design only.** No runtime implementation, schema, financial rule, migration, backend integration or production change is authorised by this audit. Review the open design decisions before H1 implementation. Keep all future work synthetic-only and staging-first.


## FM-01H H1 visible Investments workspace — 26 December 2026

PR #248's approved design defaults were implemented in H1 on PR #249. The domain layer and local workspace store now cover holdings, dated manual valuations, explicitly linked Investment contributions and independent non-cash invested-basis adjustments. The More → Investments route is no longer a placeholder: users can create/edit holdings, review invested/current/gain-loss totals, record valuations, correct invested basis and link an eligible existing Investment transaction without duplicate posting. Audit history captures investment record changes. Synthetic Mutual Fund, EPF/PPF and Stock holdings plus sample valuations and explicit links are available in the isolated `?testData=1` workspace.

Exact-head Actions run `51983886829` passed TypeScript, ESLint, 376 unit tests and production build at commit `685c213610289d8a81dbf43962dcf76c3e482b14`. Pages preview build succeeded at `https://feat-fm01h-h1-investment-dom.mymoney-staging.pages.dev` (successful deployment commit `95f235fee3108c4d54e58dfb68e51341801d00a7`; same source tree as the later empty CI-trigger commit). The user iPhone acceptance and explicit PR merge remain pending. No Worker/D1/OAuth/Drive or production changes occurred. Continue H1 validation before H2/H3.


## Product-wide modern experience uplift — 27 December 2026

The user has asked for bulk improvements that make My Money more user-friendly, advanced and visually futuristic. Treat this as a cross-module experience direction: premium but calm visual language; mobile-first hierarchy; progressive disclosure; consistent forms, navigation and actions; useful charts and trends; accessible light/dark themes; clear source freshness and transparent data-quality states. Take inspiration from modern fintech/productivity apps without copying branding or adding unnecessary complexity. Preserve financial rules, canonical source records and all existing staging/production approval boundaries.

### Current H3.1 Wealth polish batch
- Correct Wealth completeness so canonical account/ledger projection issues mark the summary as partial, not only unclassified broker-cash accounts.
- Add a compact asset-allocation visual and responsive legend using the same canonical Wealth totals; no new valuation or external market source.
- Improve review-state contrast with theme-aware design tokens.
- Next candidates for subsequent cohesive batches: legacy upcoming-commitment visibility (separate from net worth), source freshness cues, compact holdings/liabilities hierarchy, dashboard-wide visual consistency and form/search usability.
- Historical net-worth trends must wait for reliable dated snapshots; never reconstruct or invent history.

This is an implementation direction, not approval to alter calculations, connect providers, change persistence architecture, or touch production resources.


### Wealth UX correction — 27 December 2026

User feedback rejected the first H3 Wealth UI as overly complicated, plain and documentation-like. The next iteration must be a true modern finance overview, not an accounting report.

- Remove Broker Cash as a visible Wealth category and remove any requirement for the user to classify an Investment account.
- Follow the audited legacy source model: Bank/Cash + Investment holdings + Personal Lending receivable principal + Property/Other assets − liabilities. Investment-type account balances are excluded as a separate source; holdings in Investments are the source of investment value. This avoids double counting and preserves the legacy formula.
- Keep stored broker-classification fields inert for compatibility; no data migration/deletion.
- First screen: prominent net-worth hero, total assets/liabilities, compact allocation and four asset rows (Bank & Cash, Investments, Money lent, Property & other), concise liabilities entry point.
- Move manual asset maintenance and calculation explanation into secondary/progressive-disclosure areas.
- Visual target: premium mobile-first fintech product with strong typography, restrained colour, meaningful depth, responsive layouts and no fake performance/history charts.
- Keep INDmoney as the consolidated-Wealth inspiration and Groww as the investment-holdings presentation inspiration; do not copy brand styling.

### H3.3 Wealth legacy parity — implementation batch
- Combined individual investment holdings and manual Property/Other assets into one Assets list with contextual management actions.
- Restored next-month Upcoming commitments in two groups (one-time and recurring Expense), displaying unpaid remaining amounts and due dates without affecting net worth.
- Corrected app routing so More → Wealth opens the consolidated overview, with direct navigation to Investments and Payments & Recurring.
- Pending: exact-head validation and staging device acceptance. No merge or production release is implied.

- Wealth action contrast refinement: strengthen Add asset, Manage and View details buttons/links in light and dark themes; ensure keyboard focus visibility.


## FM-01H staging reconciliation and next legacy module — 27 December 2026

PRs #249–#251 delivered the Investments, Loans & Liabilities and consolidated Wealth slices to `staging-next`. PR #252 then applied the app-wide visual redesign to implemented workspaces. PRs #253–#255 delivered targeted Calendar, Wealth and Investments visual/accessibility refinements; the user passed iPhone staging checks for those three fixes and authorised their merges. All are staging merges only. Current `staging-next` is `1bb8b2186b3dfbb81099a93bffa6215f1747a2f4`; production `main` remains `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`.

H3.3 legacy Wealth parity is delivered in PR #251: one combined Assets list for investment holdings and manual Property/Other assets; next-month unpaid/part-paid one-time and active recurring Expense commitments; and corrected More → Wealth routing. Upcoming commitments remain planning-only and excluded from net worth. Broker Cash remains removed from the visible Wealth experience; no broker classification workflow or migration is introduced.

**Next canonical legacy workstream: FM-01I — Analytics & Reports.** A read-only audit/design brief is being prepared in `docs/FM-01I_ANALYTICS_REPORTS_AUDIT_DESIGN.md`. The legacy report experience includes selected-month metrics, cash-flow and savings rates, month comparisons, spending categories/uncategorised review, six-month trends, recurring Expense estimate, category drill-down/alerts, and monthly CSV/PDF exports. The Next Reports route is still a generic placeholder. FM-01I must use canonical source records from FM-01E–FM-01H, prevent linked-record double counting, and remain synthetic-data-only. The immediate next step is review of the design and open decisions, followed by a focused pure-selector/test foundation before UI implementation.

Full Data Health/Audit/Corrections and backup/import parity remain FM-01J. Full cross-module Reports PDF/CSV and analytics are FM-01I. No production `main`, Worker, D1, OAuth, Drive, real financial data or cutover changes are authorised.


## FM-01J — Settings & Platform — implementation kickoff (27 December 2026)

**Status: In progress; staging-only implementation branch.** The first Settings slice adds a persistent gear shortcut to the shared top header on every routed page and a dedicated Settings workspace. The existing More → Settings & Backups entry remains; no additional bottom tab is introduced.

- Appearance preferences: Light, Dark and System. The choice is stored locally on the current device; System follows the device colour-scheme preference and updates when the OS setting changes.
- Settings is reachable from the header gear and the existing More menu entry. The gear has an accessible name, visible focus treatment and a compact mobile layout.
- Data & backups is shown as a clearly deferred area only. No export, restore, Google Drive, migration, reset or destructive data action is enabled in this slice.
- Full Data Health/Audit/Corrections remains deferred until the applicable canonical modules and record families are ready. No persistence-contract, schema, backend, Worker, D1, OAuth, Drive or production changes are included.
- Branch: `feat/fm01j-settings-workspace`, based on `staging-next`. Exact-head CI, isolated Pages preview and user iPhone acceptance remain pending. Do not merge until validation and explicit user approval.


### FM-01J interaction refinement (27 December 2026)
- Refined the header gear as a clear toggle: opens Settings from any page and closes it on a second tap, returning to the page from which Settings was opened.
- Appearance is now collapsed by default and expands on demand; the selected Light/Dark/System choice remains visible in the collapsed row.
- Refined the gear artwork, active state, rotation feedback, focus treatment and compact mobile sizing. No new bottom tab; More entry remains.
- Validation of this refinement and its isolated preview is pending; prior intermediate preview is not the acceptance build.


### FM-01I Reports delivery reconciliation — 27 December 2026
The Reports and Spending Analysis implementation has been reconciled onto the latest `staging-next` baseline. Preserve Settings workspace changes and current documentation; verify Reports navigation, analytics calculations, CSV export, print/PDF layout, and mobile/theme presentation before merge. Production remains out of scope.


### FM-01I Reports delivery reconciliation — 27 December 2026
The Reports and Spending Analysis implementation has been reconciled onto the latest `staging-next` baseline. Preserve Settings workspace changes and current documentation; verify Reports navigation, analytics calculations, CSV export, print/PDF layout, and mobile/theme presentation before merge. Production remains out of scope.


### FM-01K — Interactive navigation icon refresh
After FM-01I Reports and FM-01J Settings are integrated, standardise navigation icons across desktop and mobile tabs. Preserve current navigation structure and labels; add subtle interactive states without increasing tab-bar height or creating visual clutter. Validate on the isolated staging preview and iPhone before merge.


### FM-01K More-menu icon consistency follow-up — 27 December 2026
- Extended the shared outlined SVG icon system into all ten More-menu shortcuts, including Settings & Backups.
- Added matching outlined icon containers and hover, focus, press/tap feedback; retained shortcut labels, descriptions, ordering, and existing navigation destinations.
- Reused the same icon artwork in the generic module placeholder and retained reduced-motion support. Added a regression test covering all ten More shortcuts and Reports navigation.
- Exact-head CI and a refreshed isolated Pages preview are required before iPhone acceptance. PR #259 remains open and unmerged; production remains untouched.


### FM-01K More menu icon consistency (27 December 2026)
- Extended the shared outlined SVG icon system to every shortcut card in More, including Settings & Backups, and the workspace identity icon.
- Added matching hover, keyboard-focus, pressed/tap and reduced-motion behaviour without changing shortcut labels, descriptions, destinations or card layout.
- Added regression coverage for all ten More shortcuts and navigation from a shortcut. Exact-head CI and a refreshed isolated staging preview are required before iPhone re-review; keep PR open until that review and explicit merge approval.


## FM-01J bulk implementation checkpoint — 27 December 2026

The user requested the complete FM-01J Data Health, Audit and safe data portability work to be delivered together in one PR. PR #260 is the single consolidated draft against `staging-next` (branch `feat/fm01j-platform-data-safety-bulk`). It includes cross-module read-only Data Health checks, audited review decisions, local JSON export/validated restore with a record-count preview and explicit whole-workspace replacement. This does not create a series of follow-up PRs.

Legacy parity was checked against `main` at `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`, `index.html` Data Health and Settings sections. The new frontend also checks canonical Next-only collections where their records are available. Findings never silently repair, delete or deduplicate financial records.

**Important scope boundary:** local JSON export/restore is implemented for the current versioned Next workspace only. Legacy-format conversion and Google Drive OAuth/automatic backup/Drive restore are not enabled in the public synthetic preview; they require a separate, field-mapped migration and independently verified backend isolation. No Worker, D1, API, OAuth, Drive credential, production data, production Pages or `main` changes are included.

Status: implementation in progress; exact-head TypeScript, ESLint, unit tests, production build, isolated Pages preview and iPhone review remain pending. PR #260 is draft/open/unmerged. Production remains untouched.


## FM-01J validation update — 27 December 2026

- Frontend Next verification passed on application commit `a6ef3718420300044ed27bcb0e92ab83d63d38ca`, workflow run #1165: TypeScript, ESLint, **43 test files / 413 tests**, and production build all passed.
- Dedicated Cloudflare Pages project `mymoney-next-staging` preview deployment `2584a76c-4ec3-4f6e-91ab-9585f482fef6` succeeded for the same application commit: https://2584a76c.mymoney-next-staging.pages.dev
- iPhone Safari / Home Screen acceptance remains pending. PR #260 is open and unmerged; explicit merge approval is still required.
- A separate legacy Worker Builds check ran `npx wrangler preview` and failed because the existing Wrangler configuration has no `previews` block for its D1 binding. No Worker code/configuration was changed and no Worker deployment occurred. Do not add D1 preview configuration as part of this frontend-only PR; retain this as a separate infrastructure task.
- No production `main`, Pages, Worker, D1, API, OAuth, Google Drive or real financial data was changed.


### FM-01J iPhone review usability correction — 27 December 2026
- The first iPhone review found that Data Health appeared empty because the detailed synthetic dataset loader was only reachable from More, while the direct Data Health entry initially used the small baseline workspace. The isolated staging-only Load sample data / Reset sample data controls are now also visible at the top of Data Health.
- All seven Data Health groups remain visible with explicit zero-item states, rather than disappearing when no findings are present.
- Settings now explains that Choose backup file opens the iOS Files picker and that validation counts plus Replace / Cancel appear only after a compatible My Money JSON file is selected; it is not a list of saved backups.
- The usability correction is on the same FM-01J branch/PR #260. Exact-head CI and the refreshed Pages preview are pending; no iPhone acceptance or merge is implied.


### FM-01J corrected Data Health preview — 27 December 2026
- Latest code commit 3fbb6da6e371f5a649a044b80064341878b17b6e passed the dedicated Cloudflare Pages build and deployment: https://52226e3e.mymoney-next-staging.pages.dev (deployment 52226e3e-9c4a-4432-be3b-db4aebeeeb62).
- The earlier code commit b4e85321d7b76d909cb1a968238caea96f3b5dbd passed GitHub Actions workflow 52073555820 (TypeScript, ESLint, unit tests and production build). The later record-count UI refinement has a successful exact-commit Pages build; a separate GitHub Actions run for that exact commit was not exposed.
- Corrected preview now exposes Load sample data / Reset sample data at the top of Data Health, keeps all seven categories visible, and shows record counts alongside finding counts. Settings explains the iOS Files picker restore flow.
- iPhone review remains pending. PR #260 remains open/unmerged; production remains untouched.


## FM-01J staging closeout and FM-01K handoff — 27 December 2026

PR #260 was accepted by the user on iPhone and squash-merged to `staging-next` as `8b7ee5db49237b93274aece5f8c9bfedfd71436a`. It delivers cross-module read-only Data Health, auditable review decisions and current-schema local JSON export/validated restore. The initial iPhone review issue was corrected in the same PR: sample-data controls are visible directly in Data Health, all seven categories show record/finding counts and explicit empty states, and Settings explains the iOS Files restore flow. Production `main`, production Pages, Worker, D1, OAuth, Drive and real financial data remain untouched. The legacy-format migration and cloud backup remain deferred.

**Next canonical workstream: FM-01K — Integration & Release.** A read-only readiness audit is drafted in `FM-01K_INTEGRATION_RELEASE_READINESS_AUDIT.md`. It finds the Next preview is still public/synthetic-only, Cloudflare Access is not enabled, the staging API Worker is a fail-closed 503 placeholder, staging D1 has zero tables, current-schema local JSON portability is not a disaster-recovery plan, and PWA/offline readiness is not verified. Keep FM-01K in audit/planning until the user reviews the open decisions. No infrastructure, backend, migration, cutover or production work is authorised.


**FM-01K follow-up — Stage 1/2 evidence (27 Dec 2026):** User confirmed public, synthetic-only previews; no Cloudflare Access changes. The exact `staging-next` SHA `8b7ee5db49237b93274aece5f8c9bfedfd71436a` has successful Next Pages deployment (`95fe25d2`) and the latest docs-branch preview (`35165e45`). Fresh full GitHub Actions verification on the merged SHA remains pending because no workflow-dispatch action was available in this session. The separate `mymoney-app` Workers Builds trigger failed: its `wrangler preview` command lacks a preview D1 configuration and the shared root Wrangler config describes production resources. Do not add a preview binding to that shared config or change the trigger until staging/production config separation is designed. Legacy strategy confirmed: preserve original legacy app/data untouched, create and verify a separate complete copy, then redesign UI independently; no migration or overwrite yet.


## FM-01K — consolidated backup and migration plan (27 December 2026)

The local backup foundation, remote-backup architecture and legacy-to-Next migration map are being reconciled into one staging integration. The local IndexedDB recovery slice has already passed the user's iPhone review; it remains same-device recovery and does not replace a portable export. Remote backup stays disconnected until legacy migration is completed and accepted. The next engineering gate is exact field-level legacy/Next schema mapping, followed by deterministic synthetic fixtures and a private dry-run reconciliation. No real-data import, Google connection, Worker/D1 change, production deployment or main-branch merge is part of this integration.


## FM-01K — integration closeout (27 December 2026)

The consolidated backup/migration integration PR #265 is merged to staging-next as 79b83fe8a6c8f924952392a72a0412f28cb47cca. Exact-head verification passed TypeScript, ESLint, Vitest and production build (GitHub Actions run 52082170439); the dedicated Next Pages staging deployment also succeeded at https://a897c972.mymoney-next-staging.pages.dev. The previous PRs #262–#264 are closed as superseded, with their distinct code/design deliverables preserved in #265. The local recovery feature remains same-device only. Remote backup connection and legacy migration/import remain gated; no production main, legacy app, Worker, D1, OAuth, Drive or private financial data was changed.


### FM-01K next gate — field-level schema mapping

The next implementation gate is now specified in FM-01K_FIELD_LEVEL_SCHEMA_AUDIT.md. Existing typed legacy adapters cover accounts/transactions, planning records and lending/pool projections, but do not constitute a full import path. Remaining field adapters, raw metadata preservation, deterministic IDs, audit entity aliases and cross-collection one-effect checks must be implemented and tested with synthetic fixtures before a dry-run importer. No real-data import or cloud connection.


### FM-01K — migration candidate implementation (27 December 2026)

The existing field-level audit PR #267 now includes the first pure legacy-to-Next candidate converter and synthetic tests. It maps the principal workspace collections, validates exact money precision and selected cross-collection references, retains a source archive, and quarantines unsupported audit aliases. It does not write storage or import data; `canImport` remains false. Exact-head GitHub Actions run 52083543161 passed TypeScript, ESLint, 419 tests and production build. Staging preview: https://4df87e93.mymoney-next-staging.pages.dev. Further gates: exhaustive fixture coverage, account/Cash/Lending Pool one-effect reconciliation and local-only dry-run UI. Production and legacy services remain untouched.


### FM-01K — local-only legacy dry-run preview (27 December 2026)

The existing PR #267 now adds a Settings dry-run panel that reads a selected legacy JSON file in browser memory, invokes the pure converter, and displays collection counts plus blocking issues/warnings. It does not upload or persist the file, create a checkpoint, alter the current workspace, or import records. The public staging warning explicitly prohibits selecting personal financial data; use synthetic fixtures only. Exact-head CI and Pages deployment for commit 348a023d0eea15fd3e2d6645a719e4fe076d7110 are running. The broader one-effect reconciliation and exhaustive edge-case coverage remain a required gate; import remains disabled.

## FM-01K — local-only migration dry run (27 December 2026)

The single open migration PR #267 now includes a local-only Settings dry-run UI and a pure account/Lending Pool projection report. The selected file is read in browser memory only; no upload, storage mutation, checkpoint, import, Google connection or backend call is made. Exact-head Actions run 52084818001 passed TypeScript, ESLint, 421 tests and production build; Pages preview https://6400646f.mymoney-next-staging.pages.dev. The projection catches invalid/duplicate linked repayment interest but is not a bank/lender statement reconciliation. Remaining gates are expanded Pool/Cash source-pair fixtures and iPhone review with synthetic JSON only. Import remains disabled.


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
- Validate liability/recurring-template links in both directions and enforce one-to-one ownership before a migration candidate can be accepted.
- Validate nested historical liability balance snapshot identity and non-negative balances, including deterministic ID collision checks.
- Synthetic-only diagnostics; import remains disabled pending a separately reviewed atomic import design.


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


## FM-01K — Next D1 schema v1 design (27 December 2026)

PRs #271 (post-merge readiness documentation) and #272 (fail-closed Next Worker source foundation) are merged to staging-next. The next backend engineering slice is the source-controlled D1 schema migration and local SQLite migration tests.

- Schema v1 defines workspace ownership/membership, a versioned JSON record store for every current record collection, workspace-level settings for the singleton Lending Pool opening balance and broker-cash classifications, audit-event storage, and scoped idempotency keys.
- Record payloads remain JSON objects with stable collection/ID identity; Data Health review rows use their stable key. SQL does not round or reinterpret money values.
- The generic record store is an initial persistence boundary, not a claim that all domain foreign-key relationships are enforced by SQL. The future API must validate cross-collection references and financial one-effect rules transactionally before writes.
- Six local Node node:sqlite tests exercise the SQL migration in an in-memory SQLite database. Node >=22.13 is required for this test runner.
- No D1 binding, migration apply, Worker route, deployment, OAuth/Drive integration, real-data import, production or legacy resource change is included. Existing Worker requests continue returning HTTP 503.

Next gates: exact-head CI, schema review, then a separately approved isolated staging D1 binding/migration application. Authentication, membership enforcement, transactional CRUD, backup integration and import remain separate work.


### Staging D1 migration status — 27 December 2026

The dedicated `mymoney-staging-db` (UUID `44c9f8e1-6f03-4bf4-a022-3d43d001a5e3`) was verified empty of application tables before applying `0001_workspace_storage.sql`. Post-apply read-only verification found all six application tables, expected indexes, one migration-ledger entry and zero workspaces. The Next-only Wrangler binding is in PR #274; no Worker deployment or production/legacy change was made. Public staging remains synthetic-only. Next engineering work is the authenticated, workspace-scoped transactional data API with revision checks, cross-collection validation, audit and idempotency enforcement.


## FM-01K — workspace access contract foundation (27 December 2026)

PR #275 adds a pure, locally testable workspace security contract: verified-session principal provenance, workspace/principal membership matching, viewer/editor/owner capabilities, mandatory expected revisions, stable record identity and canonical SHA-256 idempotency request hashes. It is not wired to HTTP routes or D1; the verified-session resolver and transactional persistence remain future work. PR #274's isolated staging D1 binding is merged; the Worker remains HTTP 503 and is not deployed.


## FM-01K backend progress reconciliation — 27 December 2026

PR #273 (D1 schema v1), PR #274 (isolated Next staging D1 binding) and PR #275 (workspace access/write preconditions) are merged to `staging-next`. The dedicated staging D1 migration is applied and verified with zero workspaces. PR #276 adds a pure cross-collection validation foundation for account, transaction, lending/repayment, Lending Pool funding, recurring, liability, commitment and reconciliation references. It is open; exact-head CI is pending. The validator is not wired to D1 or routes. The Worker remains fail-closed (HTTP 503) and undeployed. Cryptographic session verification, atomic transactional CRUD, complete financial one-effect validation, durable idempotency replay and append-only audit enforcement remain open. No production or legacy resources have changed.


## FM-01K atomic write slice — 27 December 2026

A stacked source-only branch now contains an update-only D1 transaction foundation: one guarded D1 batch claims idempotency, rechecks membership and expected revision through migration-v2 triggers, updates one record, appends immutable audit, persists the exact response and clears the guard. It includes local SQLite tests for replay, authorization, concurrency and rollback. This depends on the open PR #276 cross-collection validator; it is not wired to routes, and migration v2 is not applied to Cloudflare D1. Cryptographic session resolution and complete transaction-wide financial validation remain outstanding.


## FM-01K — financial one-economic-effect validation (27 December 2026)

A new source-only slice adds `worker-next/src/workspace-financial-effects.js` and synthetic tests. It validates paired transfer accounts, Account/Cash versus Lending Pool loan and repayment sources, exact linked interest Income identity/amount/date/destination, Pool funding and adjustment modes, non-negative aggregate Pool balance, investment contribution-to-transaction pairing, historical Cash treatment flags and strict paise precision. Reconciliation snapshots, recurring occurrences and pending commitments are explicitly non-posting observations.

This is a pure diagnostic and is not wired to `updateWorkspaceRecord`, D1 or Worker routes. It cannot infer duplicate relationships from unlinked transactions by matching titles/amounts/dates. The next integration gate is a consistent full-workspace D1 snapshot plus cross-record revision protection so structural and financial validation and all resulting writes commit atomically. Worker remains HTTP 503 and undeployed; no migration apply, production/legacy change, OAuth/Drive, backup or real-data import.


## FM-01K backend integration — validated atomic workspace mutations (27 December 2026)

The open PR #278 now includes a source-only multi-record coordinator. It reads a consistent D1 workspace snapshot, checks the caller's expected workspace revision and each target record revision, applies insert/update/delete operations to a candidate copy, then runs both cross-collection structural and financial one-economic-effect validation before writing. Invalid candidates are rejected before durable writes.

Migration `0004_atomic_workspace_mutations.sql` adds mutation-level database guards, applied markers for each changed record, guarded immutable audit events, a single workspace revision advance and idempotency completion. The coordinator commits all effects in one D1 batch. Synthetic tests cover multi-record commit, replay, invalid candidate rejection and a concurrent legitimate writer.

This remains source-only and is not wired to HTTP routes. Migration 0004 is not applied. Cryptographically verified sessions and a trusted issuance path, route authorization/CSRF, broader edge-case verification and a Next-specific isolated Worker build remain open. The Worker stays fail-closed (HTTP 503); no production/legacy change, deployment or real-data import has occurred.


## FM-01K authentication milestone — passkey decision (27 December 2026)

The user selected a single-owner, iPhone-first WebAuthn passkey model (Face ID / Touch ID user verification where supported). Password login and multi-user sharing are out of scope. The authentication design is recorded in docs/FM-01K_PASSKEY_AUTH_DESIGN.md and DEC-070. Next backend work is the cryptographic ceremony/session service, isolated origin/RP configuration, owner bootstrap and tested recovery. The Worker remains fail-closed; no route enablement, Worker deployment, production credential, D1 migration or real-data import is authorised by this decision.


## FM-01K Phase 2 — passkey browser client and route isolation gate (27 December 2026)

The passkey implementation has advanced from design to source-only service and browser client foundations. Server modules now use SimpleWebAuthn for registration/assertion verification, opaque hashed sessions, ceremony-bound challenges, one-time owner bootstrap, expiry/revocation, rate limits and offline recovery-code rotation. Protected workspace snapshot/mutation handlers derive identity only from a verified session. The frontend has a WebAuthn browser adapter, a relative same-origin API client, focused contract tests and a standalone enrollment/login/recovery panel.

**Important boundary:** the panel is not mounted in the main app; the Worker entry point remains HTTP 503 and does not import the auth/workspace route handlers. New regression coverage proves that auth/workspace endpoints remain unavailable even when synthetic D1/auth bindings are passed to the Worker. The browser's relative /auth/* paths are an API contract only; no Pages-to-Worker routing is connected.

At commit 7c24565c3dd1e87819301d1d5022644770f3d7b7, frontend workflow 52104482462 and Worker workflow 52104482465 passed. A follow-up route-denial test and documentation commits are at current branch head e07c4920505e88ab124ba522fb473686cfb05a62; exact source/test tree d5cf4ed6cfa0c704ef5674d4e931ee16766a7064 passed frontend workflow 52104808075 and Worker workflow 52104808043. Later commits through 1e063feff08b799d3d05b8e378478b133af7bced were documentation-only.

**Next sequence:** finish exact-head CI; complete authorised read-only staging resource/privacy review; define exact stable same-origin routing and passkey origin/RP values; only after isolation acceptance and separate explicit staging enablement, connect the Worker routes and run synthetic D1 end-to-end tests. Then integrate the auth panel into the app, complete iPhone acceptance, PWA/offline work and migration rehearsal. No deployment, D1 migration, secret provisioning, OAuth/Drive, real-data import or production/legacy change is authorised.


## FM-01K same-origin Pages-to-Worker proxy foundation (27 December 2026)

A source-only Pages Functions proxy now reserves the frontend's same-origin /auth/* and /api/workspaces/* paths and forwards through a future Service Binding named MY_MONEY_API. It requires an explicit staging marker and exact HTTPS origin match, rejects preview-origin mismatch and cross-origin requests, and fails closed when the binding/configuration is missing or upstream fails. No public Worker URL or production fallback exists.

Exact code head 79b0db0b11475166196663dfa27cc6b40e8481bd passed frontend workflow 52105364870 and Worker workflow 52105364781. This is source and automated-test evidence only: no Cloudflare Service Binding, environment variables, secrets, route or deployment was configured. Before enabling, verify the Pages/Worker resource identities and exercise the real service-binding request/IP/rate-limit behaviour with synthetic data. Staging privacy/access remains unresolved; previews remain synthetic-only.


## FM-01K protected workspace browser client (27 December 2026)

A typed same-origin client now covers workspace snapshot reads and atomic mutation writes. Reads are no-store and same-origin. Writes include the CSRF token, expected workspace revision, changes and idempotency key; client-side validation rejects invalid request envelopes before network access. The client response shape matches the Worker snapshot contract. It remains disconnected from the local store and app modules.

Exact code head ee354d8dc0d1cb684a010abe3402d7ca5054dacf passed frontend workflow 52105915257 (48 files / 470 tests) and Worker workflow 52105915218. No API route is enabled, no D1 migration has been applied, and no real financial data is connected.


Read-only Cloudflare topology review (27 December 2026): the staging Worker remains non-public on workers.dev and no incoming Pages Service Binding was reported. The Pages project recognizes Functions, has production deployments disabled, previews enabled for all branches, and no configured environment variables in the project response. No Cloudflare configuration changed. Treat previews as public/synthetic-only until access protection is evidenced; proxy activation remains blocked pending explicit review.


## FM-01K authenticated workspace sync checkpoint — 27 December 2026

The active Integration & Release workstream has advanced beyond the earlier source-only backend notes. The user approved a dedicated staging-only integration path. This approval does not extend to production, legacy resources, real financial-data migration or cutover.

- PR #278 and #279 are merged to `staging-next`; the dedicated staging Worker is deployed, the Pages Preview Service Binding targets only that Worker, D1 migrations 0001–0006 are applied, and the staging owner/passkey enrolment state was verified.
- PRs #280–#283 are open, draft and unmerged. They implement the frontend workspace adapter, authenticated workspace discovery, atomic settings persistence and the runtime sync connection. Required merge order: #280 → #281 → #282 → #283.
- PR #283 application code head `d606c9016300de2e4ee33c00038e00b476271cd1` plus exact branch head `6b4f8ff886d44db8bd3dd5926a3e6e734f8fef0a` passed frontend workflow run `52118476136` and Worker workflow run `52118476143`. Worker migration/safety and staging bundle checks passed on prior exact-head runs.
- D1 migration 0007 for atomic settings is not yet applied. Live browser verification of the stable Pages → Worker → D1 path and iPhone acceptance of the sync runtime remain outstanding.
- No legacy/local data is automatically imported. The existing local snapshot is archived before remote hydration; remote empty workspace remains authoritative after authenticated bootstrap. Offline queue payloads are encrypted at rest; batches over 100 effects are preserved and not split; same-record conflicts require an explicit server/device choice.
- Remaining work includes server audit-history read/reconciliation, full PWA offline shell, legacy data mapping and pre-import export, atomic import/reconciliation, recovery and rollback rehearsal. These are not represented as completed.
- Production `main`, production Pages/Worker/D1, OAuth/Drive backup and the legacy application remain untouched. No real financial records have been imported or synced.

Detailed implementation, limitations and gates: [FM-01K Workspace Sync Implementation](FM-01K_WORKSPACE_SYNC_IMPLEMENTATION.md). FM-01 remains In Progress; do not mark integration complete or proceed to production without exact-head checks, stable-origin live testing, iPhone acceptance, documented migration/rollback evidence and separate explicit approval.



## FM-01K current checkpoint — 27 December 2026 (supersedes older pending-state notes)

- PRs #280–#283 remain merged to `staging-next`; migration 0007 has since been applied to the dedicated staging D1. A pre-migration time-travel bookmark was captured; seven migrations and 10 triggers were verified. The staging workspace contains no imported personal financial records.
- The user completed the iPhone staging acceptance for passkey/session, sync, refresh persistence, offline save/retry, edit/delete persistence, sign-out, fresh login, restart and private Safari sign-in. Simultaneous multi-session conflict remains unverified; do not claim that manual scenario passed.
- PR #286 adds protected server audit-history reads and is merged as `09dd30badf9d8dd9d86b042b7008d584ce2ad979` after Worker/frontend CI passed.
- PR #285 is still an open draft for automated recovery-code rotation and conflict regression coverage; exact-head Worker/frontend CI passed. It has not been merged.
- PR #287 is the staging-first migration safety milestone: exact-source fingerprinting, privacy-minimised dry-run manifest and verified local rollback/guard checkpoints. Import remains disabled; no personal source backup may be selected in public Pages previews.
- Next migration gate is a private/local rehearsal and a reviewed atomic import transaction. Do not chunk a financial import into multiple writes. A local browser checkpoint is not a rollback for a committed remote D1 transaction.
- Production `main`, production Pages/Worker/D1, legacy app, Google Drive and real financial-data migration remain untouched. Separate explicit approval is required for any real-data import or production cutover.

## FM-01K atomic import preflight reconciliation — 27 December 2026

Continue FM-01K with read-only import preflight and a documented all-or-nothing protocol (reconciled draft PR #290). The current API limits are 100 combined record/settings changes and 256 KiB per request; candidates outside either limit must remain blocked, not chunked into visible writes. Import remains disabled; production and legacy remain untouched.

## FM-01K read-back reconciliation — updated staging base — 27 December 2026

PR #287 and reconciled PR #290 are merged. Reconciled draft PR #291 carries the strict read-back reconciliation helper on the updated staging base. It is read-only and not connected to an import action. A remote financial projection adapter remains outstanding before it can certify any import. Import, D1 migration and production/legacy cutover remain disabled.

## FM-01K financial projection and ambiguous recovery — 27 December 2026

Next implementation batch adds independent projection calculation over candidate and freshly-read remote snapshots using canonical account/Lending Pool posting logic, plus a fail-closed ambiguous-outcome state machine. Import remains disabled. Remaining work: authenticated idempotency lookup, persistent recovery metadata and checkpoint orchestration, blocked-state UI/controller, and only then a separately reviewed atomic commit path.

The implementation batch now includes a read-only idempotency lookup foundation in the isolated Worker route module. It is not connected to the live Worker entry point. Treat a missing lookup row as ambiguous, never as proof of non-commit; preserve the exact request key/body and keep the workspace blocked until a reviewed recovery decision.


### FM-01K import integration gate — 28 December 2026

- [x] Add an explicit exclusive-operation barrier to the authenticated workspace-sync runtime; wait for an in-flight sync drain, pause later outbound drains, preserve queued local snapshots, and require explicit resume.
- [x] Add automated tests for freeze, explicit resume and a retained blocked state.
- [ ] Enforce one shared write/mutation gate across every financial module and all local store mutation entry points; render a clear read-only state while held.
- [ ] Connect the legacy dry-run candidate to the coordinator only after the write gate is comprehensive and the candidate/checkpoint/revision are captured under that gate.
- [ ] Synthetic end-to-end tests for commit, lost response, restart recovery, idempotency lookup, full read-back, audit and financial reconciliation; prove no duplicate submission.
- [ ] Keep personal-data import disabled until the above gates, exact-head CI, isolated staging preview and separately approved validation are complete.

### FM-01K shared write-gate implementation — 28 December 2026

- [x] Add one-owner workspace write lock with observable state and idempotent release.
- [x] Enforce the gate at the central shared commit boundary, local restore/reset paths and authenticated remote hydration.
- [x] Show an app-wide read-only notice while an exclusive operation holds the gate.
- [x] Add synthetic unit and app tests for lock lifecycle, blocked mutations and read-only UI.
- [ ] Add the orchestrator that acquires the write lock first, then freezes sync, and holds both across checkpoint, preflight, submission and reconciliation.
- [ ] Add restart-safe release/recovery rules; unknown outcomes keep both locks held.
- [ ] Connect only a synthetic test-only flow first; personal-data import remains disabled.

### FM-01K exclusive import orchestration — 28 December 2026

- [x] Provide a standard coordinator control adapter that acquires write lock before sync freeze.
- [x] Resume sync before releasing local writes, only after the coordinator proves a terminal result.
- [x] Retain both barriers on ambiguous outcomes and freeze/resume errors.
- [x] Add synthetic tests for ordering and coordinator-level ambiguous recovery.
- [ ] Discover unresolved IndexedDB import journals at startup, before normal workspace editing/sync, and reacquire both barriers after reload.
- [ ] Add reviewed recovery UI/state handling for unknown and manual-recovery journals; no blind retry or unlock.
- [ ] Connect only a synthetic test-only end-to-end path after restart recovery gates pass. Personal-data import remains disabled.

### FM-01K startup recovery barrier — 28 December 2026

- [x] Enumerate durable import journals and identify every non-terminal status.
- [x] Run the scan before authenticated workspace sync/hydration.
- [x] Reacquire the shared write lock and sync barrier for unresolved journals.
- [x] Fail closed when journal storage is unavailable or malformed.
- [x] Release a startup-owned lock only after a clean journal scan and successful sync resume.
- [x] Test unresolved, clear, storage-error and resume-error states, plus scoped trusted hydration.
- [ ] Build reviewed recovery UI to resolve a blocked journal using original checkpoint, exact request, idempotency evidence and fresh remote reconciliation.
- [ ] Only after that recovery UI is verified, connect a synthetic-only import workflow. Personal-data import remains disabled.

### FM-01K recovery evidence — 28 December 2026

- [x] Persist immutable pre-import collection revisions in the durable journal, with strict validation and identity comparison.
- [x] Add a detached, read-only workspace backup parser for verified checkpoint reconstruction.
- [x] Test revision immutability, invalid revision maps and non-mutating checkpoint parsing.
- [ ] Build a recovery preview that reselects the exact source file, verifies source SHA-256 and mapper version, reads the matching checkpoint and reconstructs the exact request hash.
- [ ] Only then allow the existing coordinator to inspect idempotency/read-back evidence; unknown outcomes remain blocked.
- [ ] Keep personal-data import disabled until the recovery preview and complete synthetic end-to-end restart tests pass.

### FM-01K interrupted-import recovery preview — 28 December 2026

- [x] Show unresolved journal statuses in Settings without exposing financial payloads.
- [x] Require exact original source SHA-256 and mapper version match.
- [x] Verify checkpoint ID, scope and SHA-256; parse checkpoint without mutating the active workspace.
- [x] Rebuild the original request using persisted pre-import revisions and idempotency key; require exact request hash and collection counts.
- [x] Offer outcome lookup only for submitted/unknown journals; prepared/manual-recovery journals cannot submit.
- [x] Add synthetic UI tests for matching recovery, prepared-state blocking and source mismatch.
- [ ] Complete synthetic end-to-end tests against a disposable staging workspace, including committed, terminally rejected, expired/in-progress, lost response and reload scenarios.
- [ ] Keep new personal-data import submission disabled until separately reviewed and explicitly approved.

### FM-01K restart/recovery E2E — 28 December 2026

- [x] Exercise durable journal, coordinator, lock adapter, startup gate and sync/write barriers in one synthetic flow.
- [x] Simulate server commit + lost response + browser restart; recover as committed without a second submission.
- [x] Simulate not-found/ambiguous outcome after restart; preserve unknown journal and both barriers without resubmission.
- [ ] Add isolated disposable Worker/D1 integration coverage for atomic mutation, idempotency lookup, audit and read-back; do not reuse the user's staging workspace.
- [ ] Complete security review and separately approve any personal-data import path. New import submission remains disabled.

### FM-01K Worker/D1-compatible integration — 28 December 2026

- [x] Run protected Worker HTTP routes against an isolated SQLite database with migrations 0001–0007.
- [x] Simulate atomic server commit + lost response; verify committed idempotency fingerprint, fresh workspace read and audit event.
- [x] Verify same-key replay does not duplicate records, workspace revision or audit events.
- [x] Verify a different request under the same key is rejected.
- [x] Verify not-found-now, in-progress and expired idempotency states remain distinct.
- [ ] Add a deployed disposable Worker/D1 environment only if local integration coverage leaves a material Cloudflare-specific gap; do not reuse the user's staging workspace.
- [ ] Keep personal-data import submission disabled pending final review and explicit approval.

**EN-SYNC-01 update — 29 December 2026:** The first implementation is under review in PR #346. It adds record/field comparison in Settings, automatic combination of independent field edits, explicit per-field or record-level decisions, and synthetic unit coverage. PR #346 is not merged and is not deployed. CI is the next gate. The established staging-first path remains blocked by the conflicted main-to-staging PR #343; do not merge #346 to production. The feature must be retargeted to `staging-next` and tested on the dedicated synthetic staging workspace after #343 is safely reconciled.


## 29 December 2026 — operational handoff supplement

- PR #347's granular conflict-resolution crash fix is merged to `main` at `5e98818e166c56bae22afc6909a10bc2ee4b20bd`; exact-head frontend CI passed and the production Pages workflow completed. Keep end-to-end conflict-choice persistence, retry, and server read-back as separate runtime acceptance evidence.
- PR #348 is a Settings usability/backup-clarity cleanup, not a new product module or financial feature. It retains device-local recovery and portable JSON export/restore, hides one-time legacy migration controls from normal Settings, and records the local export-download initiation time. No feature milestone status changes are implied.
- README, current staging operations and FM-01K implementation notes now distinguish legacy V1 Google Drive backup from current Next IndexedDB recovery, local JSON export and authenticated workspace sync. Earlier roadmap status snapshots remain historical and must not be treated as today's live branch or deployment state.


## Documentation and sync status checkpoint — 29 December 2026

This checkpoint supersedes older operational status snapshots in this roadmap; prior entries remain historical. PR #346 (granular conflict-resolution work), #347 (runtime correction), and #348 (Settings/backup-clarity cleanup) are merged to `main`. PR #348 merge commit: `910be90f073b9edd752fcd7a4a3c622a6642169b`. Its production Pages workflow completed successfully (run `52447587376`). Deployment status must not be used as a proxy for every device-level sync acceptance scenario.

**Sync development is paused by user direction.** Do not schedule further sync enhancements, protocol changes, or refactoring while the current implementation is working. Reopen only for a confirmed defect or data-safety issue. Historical roadmap entries that describe sync implementation as in progress should be read as dated records, not current instructions to resume development.

The documentation audit found 81 Markdown files on main and 80 on staging-next; `docs/WORKSPACE_CONFLICT_RECONCILIATION_DESIGN.md` is the identified missing path on staging-next. Reconcile this through the established controlled branch workflow. Retain Legacy V1 documentation as reference/history; it is not a current Next product roadmap or user-facing application asset.
