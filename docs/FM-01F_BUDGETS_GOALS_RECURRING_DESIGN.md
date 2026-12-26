# FM-01F — Budgets, Goals & Recurring: Legacy Audit and Experience Design

**Status:** Implementation in progress — domain foundation and initial Budgets / Savings Goals screens are on the FM-01F branch  
**Target branch:** `staging-next`  
**Legacy source:** `main:index.html` (audited 26 December 2026)  
**Next source baseline:** current `staging-next` at audit start  
**Data mode:** synthetic test workspace only  
**Product principle:** Preserve the intelligence. Reinvent the experience.

## 0. Delivery sequencing decision — 26 December 2026

The user has directed that FM-01F be delivered one user-facing module at a time, not as parallel feature development. Budgets is the sole active module until it is fully complete and accepted. Goals, Payments & Recurring, and Calendar are parked for new development during this phase. Existing implementation already present in the shared FM-01F branch remains subject to its own later audit and acceptance; it must not be treated as complete by implication. The planned sequence is Budgets → Goals → Payments & Recurring → Calendar/cross-module integration. Do not advance to the next module until the current module's complete acceptance gate is met.

## 1. Purpose and scope

FM-01F brings together three related user jobs without collapsing their financial meanings:

1. **Plan spending:** set monthly overall and category expense limits and understand actual spending against them.
2. **Save toward outcomes:** define savings targets and track manually reviewed progress and contribution plans.
3. **Plan future money events:** manage one-time payment commitments, recurring templates, calendar occurrences and actual payment links.

This is a module modernisation, not a visual port of legacy screens. The Next workspace currently has no live canonical Budget, Goal, Recurring Template, Recurring Occurrence or Payment Commitment collections. Existing More-menu destinations are navigation placeholders. Do not treat route presence, backup inspection labels, or legacy adapters as implemented Next functionality.

FM-01F may proceed because the user explicitly accepted the remaining FM-01E dependency deferrals on 26 December 2026. FM-01E remains In Progress; accepted deferrals do not claim its complete release parity.

## 2. Legacy capability inventory and disposition

### 2.1 Budgets

| Capability | Legacy behaviour observed | Disposition / Next requirement |
|---|---|---|
| Monthly budget period | Select a month; budgets are keyed by month and category. | Preserve date-only month identity; improve month navigation and clear period context. |
| Overall limit | Special `__overall__` budget covers all Expense transactions in the selected month. | Preserve. Overall actual must count each parent Expense once. |
| Category limits | Category budget compares matching transaction category values. | Preserve category identity and legacy/custom labels. |
| Actual calculation | Only `kind === Expense` transactions in the selected month; Transfers and Investment contributions excluded. | Preserve exclusions and exact month boundaries. |
| Status and alerts | 80% to below 100% = near limit; exactly 100% = limit reached; above 100% = over budget. | Preserve thresholds initially; improve concise warning hierarchy. |
| Copy previous month | Copies only missing categories; never overwrites existing target-month limits; user confirms. | Preserve non-destructive merge semantics; preview copied/skipped counts. |
| Edit existing budget | Saving same month/category updates its amount. | Preserve unique month/category identity and predictable edit flow. |
| Delete budget | Explicit confirmation; transaction history is unaffected. | Preserve confirmation and non-destructive semantics. |
| Split expenses | Legacy budget calculation reads the parent category only. Next Expenses can have optional category allocations on one parent transaction. | Improve: category budgets allocate the parent amount across its saved allocations; overall budgets still count the parent once. Do not create child transactions or double-count. |
| Budget data in backup | Legacy records are part of app backup. | Preserve payload compatibility later through FM-01J; no backup/restore implementation in this workstream. |

### 2.2 Savings goals

| Capability | Legacy behaviour observed | Disposition / Next requirement |
|---|---|---|
| Goal details | Name, target amount, saved amount, optional target date and monthly contribution plan. | Preserve fields and optionality; improve goal creation and detail hierarchy. |
| Progress | User manually updates the saved amount. | Preserve manual review; do not infer balances or automatically add transactions. |
| Plan baseline | Plan start date and saved amount are recorded when created or when monthly plan changes. | Preserve baseline reset semantics so ahead/behind is meaningful. |
| Progress calculations | Percent complete, remaining amount, required monthly amount to target date, projected completion from monthly plan, and ahead/behind plan. | Preserve formulas and clearly label estimates. Handle completed goals and missing/expired dates safely. |
| Delete | Confirmation; no account balance or transaction effect. | Preserve. |
| Contributions | No contribution ledger or account movement is created by goal progress updates. | Preserve unless a future, separately approved goal-contribution workflow is designed. |

### 2.3 Recurring templates and occurrences

| Capability | Legacy behaviour observed | Disposition / Next requirement |
|---|---|---|
| Template fields | Name, transaction title, amount, kind (Income/Expense/Investment), category, account, frequency, next due date, start date, end mode/duration/date, notes and active state. | Preserve supported fields and historical optional values; design a clearer guided form. |
| Frequency | Weekly, monthly, quarterly and yearly. Month/year advancement clamps to the last valid day of shorter months. | Preserve exact date-only recurrence rules and test leap years/month-end. |
| Duration | Ongoing, fixed number of months (1–600), or end date on/after next due date. | Preserve bounds and inclusive end-date behaviour. |
| Pause/resume | Template active state controls future generated occurrences; existing history remains. | Preserve; pausing must not erase occurrence/payment history. |
| Due states | Upcoming, overdue, partially paid, paid and missed. | Preserve meanings; distinguish due reminders from actual transactions. |
| Partial payments | Multiple actual payments can be recorded against one occurrence; each has actual payment date and amount; next due pointer advances only when scheduled amount is fully covered. | Preserve. Use explicit linked transaction IDs and derive paid/remaining totals without duplicate effects. |
| Payment transaction | Actual payment creates a transaction linked by `recurringTemplateId` and `recurringDueDate`; partial payments remain attached to the same occurrence. | Preserve one source transaction per actual payment; no transaction is created merely because a reminder becomes due. |
| Missed occurrence | User explicitly marks an eligible due occurrence missed; no transaction or balance change. | Preserve explicit action and non-financial effect. |
| Investment/SIP reminder | User confirms an Investment contribution was already recorded and links it; no duplicate Investment transaction is created. | Preserve duplicate-avoidance and explicit confirmation. |
| Transaction edit/delete | Linked transaction changes must recompute occurrence payment state and may rewind/advance the template pointer consistently. | Core FM-01F requirement; atomic, tested lifecycle integration with Activity. |
| Template deletion | Existing actual transactions remain; linked liability association is detached rather than deleting liability or transactions. | Preserve and strengthen reference-safe deletion/confirmation. |
| Calendar/history | Upcoming occurrences can be opened in Calendar; yearly history summarises paid, partial, missed and overdue records. | Consolidate into Calendar and a compact recurring detail/history view. |

### 2.4 One-time payment commitments

| Capability | Legacy behaviour observed | Disposition / Next requirement |
|---|---|---|
| Fields | Name, amount, due date, category, account, notes, pending/paid status, paid date and linked transaction ID. | Preserve; distinguish planned commitment from actual expense. |
| Pending list | Due/overdue items are ordered before future upcoming payments. | Improve with grouped attention states and a useful due-date horizon. |
| Mark paid | Explicit confirmation creates one Expense transaction using the selected account/category and links its ID; commitment becomes paid. | Preserve exactly-one posting, account validation and atomic rollback on save failure. |
| Edit/delete | Pending commitments can be edited/deleted; deleting a reminder does not delete a transaction. | Preserve; paid commitments must not become a route to deleting their actual transaction. |
| Wealth/forecast | Commitments may be shown as upcoming obligations separately from assets/liabilities. | Preserve separation; do not count a reminder as a liability or actual cash movement. |
| Data Health | Legacy checks amount, due date, account, paid transaction linkage/mismatch and overdue reminders. | Deferred to full Data Health delivery after dependent modules, as explicitly agreed. |

### 2.5 Calendar and cash-flow planning

- Calendar shows the daily transaction timeline and supports month navigation, selected-day details and transaction counts.
- Recurring templates can surface scheduled occurrences in the calendar and link back to the owning template.
- Forecast ranges of 30/60/90 days use recorded reminders and commitments as planning signals. They are not posted transactions or guaranteed cash balances.
- Preserve date-only behaviour, local calendar boundaries, historical occurrences and clear distinction between actual transactions and planned events.
- Improve Calendar as a cross-module timeline rather than a separate source of truth.

## 3. Current Next baseline and integration gaps

- `frontend-next/src/transactions/store.ts` currently persists accounts, transactions, Cash adjustments, reconciliation snapshots, audit events, Cash review decisions, Data Health/duplicate review decisions and Lending collections. It does not yet persist budgets, goals, recurring templates, recurring occurrences or payment commitments.
- `WorkspaceSnapshot` uses a validated versioned envelope. New collections must be additive and backward-compatible with existing version-1 synthetic workspace data; do not reset browser storage or bump schema without a documented migration and explicit approval.
- `TransactionRecord` adapters already preserve optional `recurringTemplateId` and `recurringDueDate` metadata in the raw record round trip. Preserve these fields and test them through create/edit/delete.
- The account-reference registry has adapters for recurring templates and payment commitments, but these are not live Next collections and are not currently passed to the deletion guard. Integrate them when the canonical collections are introduced.
- Budgets and Goals have implemented initial user-facing workspaces on the FM-01F branch: monthly limits, split-allocation actuals, non-overwriting previous-month copy, manual goal progress and plan estimates. The user has accepted the Budgets/Goals UI slice on staging; keep it stable and validate it through cross-module regression rather than redesigning it. Payments & Recurring supports commitment/template CRUD, deterministic occurrence generation with persisted scheduled instances, recurring end conditions, pause/resume, explicit missed status, partial linked payments that create Activity transactions atomically, idempotency by payment reference, and safe reversal of linked payments. Activity protects system-managed planned-payment transactions from ordinary edits/deletes; reversals are performed from the planning workspace so transaction and planning totals change together. Account deletion references include recurring templates, occurrences and commitments. Calendar now uses a monthly grid with selectable dates, Actual/Scheduled markers, selected-day event details and a 30/60/90-day planning forecast; it is a read model and does not create balance projections. SIP-already-recorded linking now attaches an existing Investment transaction without duplicate posting or balance change. Linked-payment changes are managed through a controlled reverse-and-rerecord flow rather than direct Activity edits. Full Data Health recurring/payment findings and complete regression remain pending. Retain the lean Home / Activity / Accounts / More shell; use contextual module navigation, not new permanent bottom tabs.
- Split-expense allocations exist on a single parent Expense. Overall budgets count the parent once; category budgets must sum the appropriate allocation values, falling back to the parent category/amount for ordinary expenses.
- Lending and liability integrations must remain source-linked and non-destructive. Recurring template removal must not delete linked actual transactions, liabilities or repayment records.

## 4. Proposed experience architecture

### A. Planning home (Budgets)

- Lead with selected month, total actual expenses, total planned limits and remaining/over amount.
- Show overall budget and category budgets in a compact, scannable hierarchy.
- Surface near-limit and over-limit warnings with the amount and category; no noisy alerts for every budget.
- Let users open a category to see contributing Activity records and split allocations.
- Copy prior-month budgets through a preview that shows new limits to copy and existing limits that will be left untouched.

### B. Goals workspace

- Show goal progress as a compact collection with target, saved, remaining and target date.
- Goal detail explains monthly plan, amount needed per month, estimated completion and ahead/behind status.
- Make manual saved-amount updates explicit and state that no money moves and no transaction is created.
- Avoid implying that goal savings are a separate bank balance or asset.

### C. Payments & Recurring workspace

- Bring one-time commitments and recurring templates into one clear planning surface with separate semantic groups.
- Give the user an actionable upcoming/due/overdue summary, then the list of commitments and recurring schedules.
- Recurring template detail exposes next occurrence, frequency, end condition, pause/resume, actual payment history and linked transactions.
- Record payment flow shows scheduled amount, already paid, remaining amount, actual date and linked account. Multiple partial payments remain supported.
- Mark-missed and SIP-already-recorded flows are explicit, distinct actions.
- No scheduled reminder automatically creates a transaction, deducts money or changes balances.

### D. Calendar

- A monthly calendar grid combines actual transactions with scheduled recurring occurrences and one-time commitments. Selecting a date reveals that day’s event details.
- Use unmistakable labels for Actual, Scheduled, Due/Overdue and Missed.
- Tapping a scheduled item opens its owning commitment/template; tapping an actual item opens the canonical Activity transaction.
- Calendar is a read model; it does not own duplicate financial records.

## 5. Canonical data and domain contracts to design before runtime implementation

The implementation should add typed, lossless source-record contracts and pure domain functions for:

- Budget: stable ID, month key, category key (including `__overall__`), amount and raw compatibility fields.
- Savings goal: stable ID, name, target, saved amount, optional target date, monthly plan, plan baseline date/amount, notes and raw compatibility fields.
- Recurring template: stable ID, name/title, amount, kind, category, account reference, frequency, next due, start date, end mode/duration/date, notes, active state and raw compatibility fields.
- Recurring occurrence: stable ID, template reference, due date, scheduled amount, status, payment transaction references/amounts, missed/recorded metadata and raw compatibility fields.
- Payment commitment: stable ID, name, amount, due date, category, account reference, notes, pending/paid status, paid date and linked transaction reference, plus raw compatibility fields.

These are source records. Calendar events, budget actuals, goal progress indicators, forecast summaries and occurrence payment totals are deterministic derived read models, not separately authoritative records.

Before coding, settle and test:
1. Identity and uniqueness rules (budget month/category; recurring template/due-date occurrence; commitment-to-payment transaction).
2. Integer-paise money validation and legacy rupee-number round-trip compatibility.
3. Date-only parsing, timezone independence, month-end/leap-year advancement and end-date inclusivity.
4. Missing/deleted account references and safe reassignment/deletion guard behaviour.
5. Exactly-once posting for one-time commitments; recurring transaction link/unlink and partial-payment recalculation.
6. Atomic update/delete of linked transactions and derived occurrence state.
7. Legacy optional/malformed fields: preserve unknown raw properties; never silently normalise or discard.
8. Audit capture for meaningful create/edit/delete/review actions without adding audit noise for derived projections.

Do not introduce automatic rollover, budget carry-forward, goal-account transfers, automatic payment creation, notifications, payment scheduling, or changed financial formulas unless separately approved.

## 6. Delivery sequence

1. **FM-01F-01 — Domain contracts and compatibility:** audit all legacy fields and fixtures; typed adapters, validation and round-trip tests; add the canonical collections compatibly to the synthetic workspace. Foundation implementation is present in PR #238.
2. **FM-01F-02 — Budgets:** monthly/overall/category budgets, split-expense aggregation, near/over-limit states and non-overwriting previous-month copy. Initial workspace implementation is present in PR #238; Budget-to-Activity drill-down now exposes the matching expense transactions, including split-category allocation amounts, and opens the canonical Activity record. Broader cross-module analytics remain FM-01I.
3. **FM-01F-03 — Savings Goals:** goal lifecycle, manual progress, plan calculations and clear estimate labels. Initial workspace implementation is present in PR #238.
4. **FM-01F-04 — Recurring & Payment Commitments:** template and commitment CRUD, occurrence generation/status, partial payment, missed/SIP linking, exact transaction linkage and account-reference protection.
5. **FM-01F-05 — Calendar & Forecast integration:** combined actual/scheduled timeline, 30/60/90-day planning view, links to owning records, no duplicate source data.
6. **FM-01F-06 — Cross-module regression and acceptance:** Activity edit/delete lifecycle, Accounts deletion/reference guards, Wealth upcoming commitments, Dashboard read-only summaries, legacy fixtures, mobile/desktop accessibility and synthetic staging acceptance.

Group related implementation into cohesive batches where safe. Do not split into repetitive documentation-only PRs. Documentation must be reconciled with each implementation batch.

## 7. Acceptance invariants

- Budgets include Expense only; Transfers and Investments remain excluded.
- Overall budget counts every parent Expense once; split category allocations sum to the parent and never create duplicate balance postings.
- Budget copy never overwrites existing target-month entries.
- Goal updates never create a transaction or affect account balance/net worth.
- A due reminder is not an actual payment and never changes a balance.
- A one-time commitment marked paid creates exactly one linked Expense transaction after explicit confirmation.
- Recurring partial payments are actual linked transactions; occurrence remains partially paid until fully covered.
- A recurring next-due pointer does not advance before full payment; missed occurrences and paused templates do not fabricate transactions.
- SIP linking never creates a duplicate Investment transaction.
- Editing/deleting linked transactions updates occurrence state without orphaning or deleting unrelated source records.
- Calendar distinguishes actual from planned events and is derived from canonical source records.
- Account deletion is blocked or requires safe reassignment when any live commitment/template references the account.
- All dates and amounts retain existing date-only and integer-paise/legacy compatibility safeguards.
- All test data remains synthetic and browser-local; production services and real financial data remain untouched.

## 8. Explicitly deferred

- Full Data Health/Audit/Corrections, including payment/recurring findings, duplicate review consolidation and all reference checks: FM-01J, after all applicable canonical modules are deployed.
- Full backup/restore parity: FM-01J.
- Full PDF/CSV Reports and cross-module analytics: FM-01I.
- Budget allocation reporting in Analytics beyond the budget module's own category calculations: FM-01I.
- Automated notifications, bank integrations, automatic bill payment, automatic goal transfers and paid AI features: not approved.


## 9. Mobile usability follow-up (26 December 2026)

- Budgets exposes a clear **＋ Add budget** action. The budget form stays closed until Add or Edit is selected, then opens below the saved monthly limits; Save and Cancel close it.
- Payment and recurring date controls are constrained to their form width. Planning two-column fields collapse to one column on mobile.
- Calendar is a conventional month grid with selectable dates, visible actual/scheduled markers, and a selected-day event list. Month navigation and actual/scheduled filtering remain available; forecast remains separate below the calendar.


## 10. iPhone follow-up fixes (26 December 2026)

- Savings goal create/edit form now has a visible Close action in addition to the form's submit flow.
- Date inputs in planning forms are width-constrained, use a mobile-friendly control size, and their grid labels can shrink without forcing horizontal overflow.
- Budget remaining amount and View transactions action are displayed on separate lines to avoid text/action collision on narrow screens.
- Payment undo actions deduplicate repeated transaction IDs so the same linked payment is not presented twice.


- Budget creation action is positioned above the Monthly limits card. The saved budget list remains inside the card, and the create/edit form opens beneath the saved list within that card.


## 11. Calendar and form usability corrections (26 December 2026)

- Budget create/edit form is positioned directly below the Add budget action and before the Monthly limits card; it no longer appears inside/below the saved-budget list.
- Savings goal Close action sits beside Create goal / Save changes in the form action row.
- A payment commitment with multiple partial payments exposes one **Undo latest payment** action, avoiding a row of identical undo controls while retaining the ability to reverse successive payments.
- Calendar projects active recurring templates into the visible month without requiring the user to generate/persist occurrences first. Existing saved occurrences take precedence, preserving payment, missed and linked-transaction state. Calendar projection is read-only and does not post transactions or mutate planning records.


## 12. Budget width and quarterly duration (26 December 2026)

- Budget creation form has its own full-width layout class and is explicitly stretched to the available content width; the Monthly limits card and form no longer inherit a narrower nested layout.
- Quarterly recurring schedules ask for an exact number of quarters (1–200). The count includes the first due date, so three quarters produce exactly three payment dates spaced three calendar months apart.
- The canonical legacy `durationMonths` field remains supported for existing schedules. New quarterly schedules store `durationQuarters`; occurrence generation and Calendar projection use the same exact-count rule. Other frequencies continue to use duration in months.
- The quarterly count is a schedule boundary only; it does not create transactions or change balances.


## 13. Frequency-specific recurring duration counts (26 December 2026)

- When a recurring reminder ends after a set duration, the duration unit follows its frequency: weekly asks for number of weeks (1–520), monthly for months (1–600), quarterly for quarters (1–200), and yearly for years (1–100).
- Each count includes the first due date. For example, 4 weeks creates four weekly dates; 3 years creates three annual dates.
- Calendar projection and manual occurrence generation share these exact-count limits. Existing legacy schedules with month-based duration remain supported when no frequency-specific count is present.


## 14. Budget-only completion audit — 26 December 2026

Budgets is the only active FM-01F user-facing module. Goals, Payments & Recurring, and Calendar receive no new feature work until the Budget completion gate is met.

- Rechecked legacy `budgetActual`, `saveBudget`, `copyPreviousMonthBudgets` and `renderBudgets` behaviour against `main:index.html`. Preserved monthly category identity, Expense-only actuals, 80% near-limit, exactly 100% limit-reached, and above-100% over-budget states, same-month/category edit semantics, confirmed non-destructive deletion, and copy-only-missing semantics.
- Current Next implementation intentionally improves split-expense category actuals by summing matching allocations while the overall budget counts the parent expense once. Transfers and Investment contributions remain excluded.
- Fixed a parity gap where duplicate source-month category records could be copied more than once. Copy now ignores invalid/non-positive amounts, existing target categories and repeated source categories; the first valid source record wins, matching the legacy duplicate guard.
- Applied the existing full-width Budgets workspace styling by adding the class required by its CSS selector. The Add budget action remains above the form; the form remains directly below the action and before Monthly limits.
- Added an automated regression test for duplicate/invalid previous-month source records. The module remains In Progress pending complete automated regression, exact-head staging deployment, and user iPhone acceptance.


### Budget acceptance update — 26 December 2026

- User accepted the latest Budget staging checks: edit, previous-month copy (including repeat-copy duplicate protection), and confirmed deletion without changing transaction history. Earlier checks also covered form placement/width, create, actuals including split allocations, and 80%/100% alert behaviour.
- Clarified the boundary states: below 80% = on track; 80% to below 100% = near limit; exactly 100% = **Limit reached**; greater than 100% = **Over limit**. The 80% warning threshold is unchanged.
- Exact PR head `55d04a7cd8e10b9887d81a37cce46f16092fa52f`: GitHub Actions run `51915475829` passed TypeScript, ESLint (four existing warnings in TransactionsWorkspace; no errors), 307 tests across 31 files, production build and lockfile artifact upload. Exact-head isolated Pages preview deployed successfully: https://bfaf729e.mymoney-next-staging.pages.dev.
- Budgets' scoped legacy audit, core user journeys, split-allocation calculation, copy/edit/delete semantics, alerts, responsive layout, automated regression, staging deployment and user acceptance are complete. Budgets can now be treated as accepted; this does not complete FM-01F as a whole. Proceed to the next module, Goals, as a separate audit/design/implementation/acceptance phase. Do not expand Payments & Recurring or Calendar while Goals is active.
- PR #238 remains open/draft/unmerged. User acceptance does not authorise merge. Production remains untouched.


## 15. Goals-only legacy parity audit — 26 December 2026

### Legacy behaviour confirmed from `main:index.html`

- Goal fields: name (required, up to 80 characters), positive target amount, non-negative saved amount, optional target date, non-negative monthly contribution plan, plan baseline date/amount, and a notes field retained in records.
- Create sets the plan baseline to today's date and the initial saved amount. Editing resets the baseline only when the monthly contribution amount changes; changing the name, target, saved amount or target date alone does not reset it.
- Saved progress is manual. The dedicated **Update saved** action changes only the saved amount. It does not create a transaction, transfer money or change an account balance.
- Legacy accepts a saved amount above the target; display progress is capped at 100% and remaining amount at zero. Do not introduce a saved<=target restriction as a financial rule.
- Target date is optional. Legacy allows a past date to remain on a goal; the UI should explain that the date has passed rather than rejecting the record.
- Progress displays target/saved, capped percentage, remaining amount, monthly plan, amount needed per month to reach a future target date, estimated completion based on the monthly plan, and ahead/behind variance from the saved plan baseline.
- Goal deletion requires confirmation and has no account/transaction effect. Empty state offers example goal ideas. Aggregate summary shows total targets, total saved, goal count and total remaining.

### Current Next implementation gaps / review items

- The current create/edit validation rejects saved amounts above the target, unlike legacy. Remove this new cap while keeping progress capped at 100% and remaining at zero.
- The current target-date input and save validation reject past dates. Preserve historical target dates and label them as past-due/target date passed; do not force users to rewrite history.
- The current UI only exposes saved amount inside the general create/edit form. Restore a focused **Update saved** action so progress can be reviewed without reopening unrelated goal fields.
- The domain calculates `varianceFromPlan`, but the current UI does not show the amount ahead/behind. Surface it when a monthly plan exists, with clear wording that this is a manual-plan comparison, not a bank balance.
- The current list labels every record count as “active”, including completed goals. Use a neutral goal count and a distinct completed state.
- Add the legacy aggregate summary (total target, total saved, total remaining and count) in a compact responsive form.
- Preserve plan-baseline reset semantics, manual-only progress, optional target date/monthly plan, confirmed deletion and zero transaction/account impact. Do not add automatic transfers, transaction matching, account-linked balances or contribution posting.

### Goals delivery gate

Goals is now the sole active module after Budget acceptance. Complete the above parity corrections and a cohesive responsive UX, add domain/UI regression for over-target saved values, past target dates, plan baseline behaviour, progress-only updates, ahead/behind variance, completed goals and deletion, then deploy an exact-head isolated preview and obtain user iPhone acceptance. Payments & Recurring and Calendar remain parked until Goals is accepted.


## 16. Goals implementation — parity and experience batch (26 December 2026)

The Goals-only implementation now restores the audited legacy behaviour while improving the overview and mobile interaction:

- Accept saved amounts above the target; progress remains capped at 100% and remaining amount at zero. Goal names are capped at 80 characters.
- Preserve optional target dates, including historical/past dates. Past dates are labelled in the goal card instead of rejected.
- Add a focused **Update saved** action that changes only the manual saved amount. It does not create Activity transactions, move money or change account balances.
- Add aggregate target, saved and remaining summaries; neutral total-goal count; distinct completed state; ahead/behind variance against the stored manual plan baseline; and explicit clarification that variance is not a bank balance.
- Preserve plan baseline semantics: creation establishes the baseline; edits to name, target, saved amount or target date do not reset it; changing monthly contribution resets it to the current date and current saved amount.
- Goal deletion remains confirmed and non-financial. No automatic transfers, contribution posting, transaction matching, account links or balance changes are introduced.

Automated regression covers over-target values, past target dates, progress-only updates, transaction non-mutation and plan-baseline reset semantics. Goals remains in staging implementation/verification; do not mark the module accepted until exact-head CI, isolated preview and user iPhone acceptance pass. Payments & Recurring and Calendar remain parked.


## 17. Goals acceptance — 26 December 2026

Goals passed exact-head automated verification and isolated staging deployment at commit `1d54040950c5afc1a3874d8417fdf45d5c283b8f` (TypeScript, ESLint, unit tests and production build successful; Cloudflare Pages build and deploy successful). User completed the short iPhone acceptance checklist and replied **Passed**. Goals is therefore accepted and closed for this migration slice. Do not reopen unless a regression is found. Budgets and Goals are accepted. The next active module is Payments & Recurring; Calendar remains parked until Payments & Recurring is accepted. PR #238 remains open/draft/unmerged pending explicit merge authorisation; production remains untouched.


## 18. Goals v2 — approved activity-ledger enhancement (26 December 2026)

The user approved Goals v2 after accepting the original Goals module. This enhancement supersedes the earlier statement that Payments & Recurring is the next active module. Goals v2 is the sole active module; Budgets v2 is the prioritised next enhancement after Goals v2 staging acceptance. Payments & Recurring and Calendar remain parked.

- Manual ledger entries: contribution, withdrawal, adjustment increase and adjustment decrease. Existing saved totals become a dated opening balance when tracking starts; earlier transactions are not backfilled because they may already be included in the saved total.
- Optional transaction links: user chooses whether an existing eligible Income, Expense, Investment or Transfer counts as a contribution or withdrawal. The link references the full transaction amount/date, does not create another transaction, and one transaction may be linked once. Partial goal allocations remain manual entries in this release.
- Linked source edits update the goal activity amount/date. Deleting a linked source transaction is blocked until the user unlinks or removes the goal activity. Unlinking preserves the last amount/date as a manual entry. Goal activity deletion never deletes the Activity transaction.
- Goal balance is opening balance plus contributions/increases less withdrawals/decreases. Same-day entries are validated as one net daily movement. A dated withdrawal cannot make the running balance negative. Money is calculated in integer paise.
- Monthly plan schedule is anchored to its baseline date with month-end clamping. Expected balance advances only on scheduled due dates; in-between contributions change actual saved balance immediately. Ahead/behind compares actual and expected values as of the same date. Required amount counts only remaining scheduled dates before the target date; completion projection uses future due dates.
- Editing target/name/date does not change the ledger. Only a monthly-plan change resets the plan baseline. The existing saved field is maintained as a compatibility projection of the ledger total.

Implementation on PR #238 adds the optional schema-v1 `goalEntries` collection, backward-compatible normalization, store/audit validation, ledger domain calculations, Goal Activity UI, transaction-link lifecycle safeguards, responsive detail/history and automated regression. Exact-head CI passed at `6fc341fee7f65abb292a11fa29f8fb174a114aee` (TypeScript, ESLint, 323 tests, production build). The exact-head isolated Pages preview build and deploy both succeeded at `https://709ac1b7.mymoney-next-staging.pages.dev`. User explicitly passed the Goals v2 iPhone staging checklist on 26 December 2026. Goals v2 is accepted and closed for this migration milestone. No Worker, D1, OAuth, Drive, production configuration or production data changes.

**Next active module:** Budgets v2 enhancement discovery and implementation. The already accepted Budget baseline remains intact; do not reopen it. Payments & Recurring and Calendar remain parked until Budgets v2 is accepted.


### Goals v2 acceptance — 26 December 2026
User replied **Passed** to the short iPhone staging checklist for Goals v2. Mark Goals v2 accepted/closed for this milestone. Exact-head PR #238 commit `75ed89501a516e3257e0f29c3223bafc2c2a7e7a`; CI run #51921517233 passed TypeScript, ESLint, 323 tests across 33 files and production build. Exact-head isolated Pages deployment `7c9d6239-d204-4f81-af93-4321f5715845` build and deploy succeeded. Budgets v2 is now the sole active module. Original Budget baseline remains accepted. PR #238 remains draft/open/unmerged; no production changes.


## 19. Budgets v2 — approved scope and implementation checkpoint (26 December 2026)

The user approved the five-part Budgets v2 scope after the audit. The original Budget module remains accepted; this is a separate enhancement milestone. Budgets remains the only active user-facing module. Goals, Payments & Recurring and Calendar are parked for new work until Budgets v2 is accepted.

**Approved experience**
- Smarter monthly overview: actual expenses, overall limit, remaining amount and a clearly labelled month-end estimate.
- Spending pace: average recorded spend per elapsed day; current-month estimate extrapolates that average across the month's calendar days. Past months show final recorded actuals; future months do not fabricate a forecast.
- Monthly comparison: recorded Expense actuals versus the immediately previous calendar month, with a clearly labelled percentage and direction. This is not a comparison of budget limits.
- Consolidated attention area for budgets at 80%+, retaining the exact baseline semantics: 80% to below 100% = Near limit; exactly 100% = Limit reached; above 100% = Over limit.
- Category budget cards show actual, limit, remaining/over amount, matching Activity transaction count, expandable transaction detail, and previous-month category comparison where a previous actual exists.
- Previous-month copy first presents a review preview. The user explicitly confirms by pressing Copy; existing month/category limits and duplicate source categories remain untouched.

**Calculation and safety constraints**
- Forecast is an estimate, not a scheduled transaction, cashflow forecast or projected account balance. It uses the selected month's elapsed calendar days and current recorded Expense actual only.
- All comparisons use Expense transactions only. Transfers, Income and Investment contributions are excluded.
- Split-expense category actuals sum matching allocation portions; overall actual counts each parent expense once. Multiple matching allocations for the same category are summed in the drill-down.
- Existing threshold, edit, delete, month navigation and copy semantics remain intact. Deleting a budget never deletes or edits transactions.
- No auto-rollover, automatic limit changes, transaction creation, account/Cash balance changes, financial rule changes, or changes to other modules.

**Implementation checkpoint**
- PR #238 remains the single draft PR targeting `staging-next`; production `main`, production Pages, Worker, D1, OAuth, Drive, configuration and real financial data remain untouched.
- Automated regression covers daily pace/month-end estimate, previous-month comparison, attention thresholds, preview-before-copy, non-overwrite semantics and future/past month forecast labelling. Exact-head CI and isolated Pages deployment must be verified before sharing an iPhone test URL.
- Budgets v2 is not accepted until exact-head automated checks, isolated staging deployment and user iPhone acceptance are complete.


### Exact-head staging build — 26 December 2026

The exact Budgets v2 code head `86ebe1a2bc366213752d894b9aaff067b438b24a` completed Cloudflare Pages preview build and deployment successfully at https://7d7a6271.mymoney-next-staging.pages.dev (deployment `7d7a6271-ed9a-47ff-b034-66ba9ec5af5d`). Cloudflare executed `npm run build`, including `tsc -b` and `vite build`; both completed successfully. GitHub Actions lookup and combined commit status returned no run/status for this exact head, so ESLint and Vitest remain unverified. Do not treat the preview deployment as automated test completion or user acceptance. User iPhone acceptance remains pending.


### Budgets v2 — user staging acceptance (26 December 2026)
The user completed the short iPhone staging checklist and replied **Passed**. This confirms device acceptance of the visible Budgets v2 experience on the isolated preview. Automated unit-test and lint verification for the exact current head remains outstanding; therefore Budgets v2 is not yet fully closed/complete. PR #238 remains draft/open/unmerged. User staging acceptance is not merge authorization. Production remains untouched.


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


## 20. Recurring schedule projection correction — 26 December 2026

The user accepted the corrective design after reporting that **Generate next 12 months** was not useful and incomplete. The batch-generation action is removed. Recurring templates remain the durable schedule definitions; future occurrences are projected on demand for the selected Calendar month and forecast horizon, without writing placeholder rows into the workspace. The Calendar forecast must include these projections as well as one-time commitments and saved occurrence history.

- Persisted occurrence records take precedence over projected placeholders for the same template/date, so partial/paid/missed state is authoritative and never duplicated.
- Existing historical occurrence records are retained. The Recurring screen presents meaningful occurrence history (payment/partial/missed) rather than a wall of unacted future placeholders.
- The recurring template list remains the place to manage amount, type, frequency, next due date, end condition, pause/resume and notes. Calendar is the date-based view of upcoming instances.
- Calendar projection and forecast must pass all frequency-specific duration fields (weekly, monthly, quarterly and yearly), preserve end-date/duration conditions, and remain read-only with respect to transactions and account balances.
- No automatic transaction posting, balance movement, template next-date advancement, or change to payment/link/reversal safeguards is introduced.

Implementation is in progress on PR #238. Payments & Recurring dark-mode device acceptance is separately **Passed**. The recurring schedule correction remains pending exact-head CI, isolated staging deployment and user iPhone acceptance. Calendar changes are limited to the projection/forecast integration required by this correction; no broader Calendar redesign is authorised.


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
