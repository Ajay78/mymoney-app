# My Money — Product Roadmap & Direction

**Document status:** Product direction and development guardrails  
**Roadmap version:** 1.3  
**Last reviewed:** 23 December 2026  
**Repository:** `Ajay78/mymoney-app`

This document is the durable source of truth for the product direction discussed and agreed for My Money. It exists to preserve continuity across development sessions and prevent feature drift. Before proposing or implementing a new feature, read this document and check the current application and open pull requests.

## Read this first — current operating direction

The highest active priority is FM-01, documented in [the My Money Next modernisation plan](FRONTEND_MODERNIZATION_PLAN.md). The legacy roadmap phases below remain preserved but paused; do not resume them without a new explicit user instruction.

**Live FM-01 update — 23 December 2026:** FM-03 foundation, Dashboard PRs #135/#137, design-system PR #138 and main-aligned navigation PR #139 are merged to `staging-next`. PR #139 merge commit: `5fcf12800c425e70ef0501ec34836738f202de33`. The user confirmed the latest navigation preview worked on iPhone before approving that merge. FM-01C iPhone input-focus zoom and dialog/popup checks also passed; desktop/320px and separate Home Screen shortcut checks remain unconfirmed. PR #139 introduced a cross-cutting navigation shell; its historical implementation filename/PR label used FM-01F, but the canonical roadmap workstream IDs remain unchanged: FM-01E is Transactions & Accounts and FM-01F is Budgets, Goals & Recurring. FM-01E implementation is in progress on `staging-next`. The initial mock-only account/transaction slice and Account/Cash payment-mode parity (PR #142) are merged to `staging-next`. PR #143 was merged to `staging-next` as `910305f1aa994b9b9323f515a789b15b423865b8`; it adds transaction details/edit/delete, legacy category dropdown parity, insufficient-balance rejection and same-account transfer validation. TypeScript, ESLint, unit tests and production build passed on the exact synchronised PR head; the exact PR-head Pages Preview and merged `staging-next` deployment both succeeded. The user confirmed the relevant transaction, category and financial-safety scenarios on the PR preview. A separate manual iPhone retest of the merged deployment is not recorded. Account edit/delete follow-up merged to `staging-next` via PR #146 (`1b7f5d9173b72df6e8c99e9df48e0287d5c80f79`); lending-reference deletion protection, account audit history, real cross-module linkage, advanced filters, cash adjustments, reconciliation and dashboard-ledger integration remain open; see `docs/FM-01E_TRANSACTIONS_ACCOUNTS.md`. Current My Money Next app remains synthetic/mock-only, with no backend integration or production data access. PR #143 is merged only to `staging-next`; no `main` merge or production release occurred.

Current operating state (23 December 2026; verify live GitHub state before acting):
- FM-01 is In progress. FM-03, Dashboard #135/#137, design system #138 and navigation #139 are merged to `staging-next`.
- PR #140 documentation reconciliation merged to `staging-next` as `c6ab70ae46670df00cc1b6243ac6643f6cd206e6`. FM-01E feature branch `fm01e-transactions-accounts-2026-12-23` is in progress; recheck open PRs and exact branch SHA before review.
- The latest navigation merge commit is `5fcf12800c425e70ef0501ec34836738f202de33`. Verify the current Pages deployment against the latest `staging-next` SHA before user testing; do not reuse a preview URL from an earlier PR as proof of the merged build.
- The current mobile navigation is Home / Activity / Accounts / More, with a contextual fifth tab for a selected More module. The More hub exposes the ten legacy destinations in their original order.
- FM-01E Transactions & Accounts is the active canonical module. The first mock-only implementation slice is in progress on `fm01e-transactions-accounts-2026-12-23`; detailed scope, deferred items and financial invariants: `docs/FM-01E_TRANSACTIONS_ACCOUNTS.md`.
- FM-01F remains Budgets, Goals & Recurring. The navigation shell is cross-cutting foundation work, not a renumbering of the module sequence.
- The app remains synthetic/mock-only. Do not add API, Worker, D1, OAuth, Drive backup or persistent storage integration without a separately approved isolation/integration plan.
- The separate `mymoney-next-staging` Pages project builds `frontend-next/` to `dist`; Preview branches are `all`, build-watch include is `*`, and production deployments remain disabled. See `docs/CURRENT_STAGING_OPERATIONS.md`.
- Staging backend isolation/Access acceptance remains incomplete. Do not connect the frontend to any backend or production data.
- Branch protection is not confirmed/configured; do not describe branches as technically protected.

Verify all branch, PR, resource and deployment facts against live GitHub/Cloudflare state before acting.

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

**Current direction (23 December 2026):** FM-01 remains the highest active priority; the earlier product-roadmap sequence is paused by DEC-023. FM-03 foundation, Dashboard/design-system/navigation work and the first FM-01E Transactions & Accounts slices are merged to `staging-next`. PR #143 adds transaction details/edit/delete, legacy category parity and ledger-level insufficient-balance/same-account guards; it was merged as `910305f1aa994b9b9323f515a789b15b423865b8`. Continue FM-01E from the merged staging baseline by completing its legacy parity inventory and outstanding account, Activity, Cash, reconciliation and cross-module integration scope before starting FM-01F. The P3 loan-management hold remains in effect; P5A remains Completed and remaining Phase 5 candidates remain paused.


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


## FM-01E Activity audit — 23 December 2026

PR #146 is merged to `staging-next` as `1b7f5d9173b72df6e8c99e9df48e0287d5c80f79`; production `main` remains untouched. The next focused work is the mock-only Activity filter and presentation parity slice, based on the current `main` audit recorded in [FM-01E Section 13](FM-01E_TRANSACTIONS_ACCOUNTS.md#13-activity-legacy-parity-audit--23-december-2026). Implement month/all/custom date period, account/category/min/max amount filters, complete search, clear-all, result count, deterministic ordering and complete details. Lending events, recurring-linked records, audit-event history/rollback and legacy unlinked Cash entries are integration dependencies and must remain documented as deferred until their actual models are available. Do not declare FM-01E complete on basic Activity search/type filtering.


### Activity implementation status — 23 December 2026

PR #147 combines the current-main Activity parity audit with the first mock-only filter implementation. It adds all-time/month/custom date range, account/category/amount/type filters, complete search fields, clear-all, result count and deterministic ordering. Automated tests have been added; exact-head CI, Pages Preview and user iPhone acceptance remain pending. Do not merge or mark the Activity slice complete until those checks pass. Linked Lending/Recurring/Audit events and historical unlinked Cash compatibility remain integration dependencies, not simulated data.


Activity UX refinement in PR #147: compact collapsed filter control (icon + chevron, result count retained) and transaction edit form stacking above the filter panel; no change to financial behaviour.


### FM-01E next implementation slice — 23 December 2026

Account details, Cash Wallet physical-cash adjustments and non-mutating reconciliation comparisons are being restored from the current `main` behaviour in a mock-only feature branch. Adjustment history and reconciliation history are visible per account; adjustments are not ordinary income/expense transactions; reconciliation is comparison-only. Durable storage, audit-event integration, lending/pool movements, exports and the remaining linked-record parity stay open. Do not close FM-01E until the complete parity inventory is accounted for and staging acceptance is obtained.


## Verified FM-01E checkpoint — 23 December 2026

PR #147 and PR #148 are merged to `staging-next`. PR #148 merge commit is `d716900588acf488de0a56913e442dc642957db7`; exact-head TypeScript, ESLint, 57/57 unit tests and production build passed, and the matching `mymoney-next-staging` deployment succeeded. The stable merged staging alias is `https://staging-next.mymoney-next-staging.pages.dev`. Production `main` remains untouched.

Next FM-01E sequence: review the browser-local persistence/audit design in [FM-01E_STORAGE_AUDIT_DESIGN.md](FM-01E_STORAGE_AUDIT_DESIGN.md); after approval, implement versioned origin-scoped persistence for the synthetic workspace, then atomic audit capture and readable audit history. Do not connect APIs, Worker, D1, OAuth, Drive backup or production data. The Pages preview is public and must contain synthetic test data only. FM-01E remains In progress; do not start FM-01F until its core parity and user acceptance gates are met.

## FM-01E update — browser-local persistence and audit implementation (23 December 2026)

The user approved DEC-043's browser-local, synthetic-only staging design. Documentation PR #149 is merged to `staging-next`; implementation is in progress on `fm01e-persistence-audit-implementation-2026-12-23`. Scope includes a versioned localStorage envelope, persisted Accounts/Transactions/Cash adjustments/Reconciliations, atomic before/after audit capture and 250-event retention. Malformed stored data is preserved and failed writes must not publish changes. Exact-head GitHub Actions passed TypeScript, ESLint, unit tests and production build on `55ff33021c4da9bee3b76c20bea66d238d9f676a`; the matching Pages deployment succeeded. Manual user testing remains pending. Audit-history UI and CSV export remain a later slice. No backend, Worker, D1, OAuth, Drive, Cloudflare settings, production data or `main` changes are included.


## FM-01E next slice — audit history presentation (23 December 2026)

PR #150 is merged to `staging-next` as `6cdf624c87974ca162aca4c4dd13222aacc92660`; its matching Cloudflare Pages deployment succeeded and the stable staging alias now serves that merge. The user confirmed the account Edit/Details correction works before merge. Production `main` remains untouched.

The next FM-01E slice is the legacy-aligned audit-history presentation in More → Data Health: readable event history, field-level before/after changes, expandable snapshots, reasons and CSV export. Work is in progress on `fm01e-audit-history-ui-2026-12-23`. Continue to inspect `main` as the functional reference, keep scope to the four existing Next workspace event types, add tests and update the Feature Register/module parity docs. Do not mark FM-01E complete or begin FM-01F until the remaining legacy capabilities are classified and user staging acceptance is obtained.


### FM-01E audit export usability refinement — 23 December 2026

The audit-history PR now includes two CSV formats: a one-row-per-event summary for readability and a field-level detailed export with shared event grouping and stable-within-file record references. Export references are pseudonymous and do not expose raw internal IDs. Automated tests cover summary row cardinality and detailed grouping. Continue to require exact-head CI, matching staging deployment and user iPhone acceptance before merge; production `main` remains untouched.
