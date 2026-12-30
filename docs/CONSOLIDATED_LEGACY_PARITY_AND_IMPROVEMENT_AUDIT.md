# My Money — Consolidated Legacy Parity & Improvement Audit

**Audit baseline:** main at 1e4ca4ab7d6a6a50cbaa183311a694e4a2b0fec6 (29 December 2026)  
**Related review:** PR #363 — Dashboard, Investments, Payments & Recurring  
**Purpose:** Reconcile earlier module audits, identify remaining cross-module correctness and UX checks, and define the next audit sequence.  
**Scope:** Documentation and source review only. No runtime code, schema, financial records, infrastructure or deployment changes.

## 1. How to read this register

This consolidates existing FM-01E through FM-01K audit/design records and a targeted review of current main source. It is not a claim that every module has passed fresh end-to-end device acceptance.

- **Recorded / implemented:** prior audit or merged implementation documents the capability. Revalidate only where a dependency or cross-module risk remains.
- **Re-audit required:** older source baselines, incomplete parity evidence, or user-visible preview behaviour needs checking against the current PR preview.
- **Confirmed improvement:** current source or an explicit user requirement identifies a concrete improvement.
- **Deferred:** existing scope decision remains in force; do not silently reactivate it.

The legacy application remains the functional parity reference. Existing financial semantics are preserved unless the user explicitly approves a change. Do not infer completion from a route, design document, or passing build alone.

## 2. Consolidated module register

| Module | Existing audit / delivery record | Current disposition | Next audit focus |
|---|---|---|---|
| App shell & navigation | FM-01C, FM-01F navigation, app-wide design consistency | Shared navigation and design-system work is recorded; More remains the last primary tab and subpages use the More slot. | Verify current PR preview on iPhone: navigation consistency, header/settings access, safe areas, back/More-slot behaviour, light/dark and keyboard/dialog usability. |
| Dashboard | FM-01D, Dashboard prototype/blueprint, PR #362, PR #363 | PR #362 is merged to main. Dashboard reads account balances, portfolio holdings and upcoming unpaid commitments/recurring reminders. | Reconcile full legacy dashboard inventory: Goals/Budget progress, net-worth context vs account balances, recent lending/activity coverage, due/overdue distinctions, six-item upcoming preview and source drill-through. |
| Activity & Accounts | FM-01E parity, ledger/domain contracts, account postings, Cash and reconciliation records | Extensive ledger and account safeguards are recorded; FM-01E still has known parity/acceptance deferrals in older register. | Check current source and preview for all account references, linked payment/recurring edits, historical Cash review, reconciliation inclusion of Lending/Pool, date-effective balances, transfer symmetry and account removal guards. |
| Budgets | FM-01F audit/design and implementation history | Budget domain/workspace is present in current source. Do not treat every historical acceptance item as freshly revalidated. | Compare legacy thresholds, month boundaries, copy-previous-month non-overwrite, split-expense allocations, category identity, actual vs forecast and Dashboard/Reports consistency. |
| Savings Goals | FM-01F and Goals V2 activity-ledger design | Manual goal ledger with optional transaction links is the agreed model; preserve no-double-count semantics. | Validate plan baseline resets, monthly plan vs dated contributions, progress/ahead-behind formulas, completion, entry edits/deletes and linked Activity effects. |
| One-time Payments | FM-01F, PR #363 | Current Payments workspace and posting lifecycle exist. Legacy explicit Mark paid action is documented in PR #363. | Validate the action is discoverable; pending save does not post; paid action creates exactly one linked Expense; partials/reversals, actual payment source, history and overdue grouping work. |
| Recurring | FM-01F, PR #363 | Templates, occurrences, partial payments, missed states and SIP linking are represented in current source. Legacy Record payment action is documented in PR #363. | Validate action discoverability, partial/full payment lifecycle, source-account selection, month-end/leap-year rules, end-date inclusivity, pause/resume, missed occurrence and Activity edit/delete pointer updates. |
| Calendar & Forecast | FM-01F | Current Calendar workspace projects reminders and commitments separately from actual transactions. | Verify no scheduled item changes balances; no duplicate actual/planned rows; partial remaining amounts, filters, date boundaries and source navigation are correct. |
| Personal Lending & Pool | FM-01G and lending UX audit | Core borrower-led interest/repayment and Pool semantics are documented and implemented in prior work. | Revalidate borrower grouping, suggested-but-not-autoaccepted interest months, repayment preview, partial principal/interest, Pool reconciliation, safe loan deletion and statement parity. |
| Investments | FM-01H, PRs #358–#360, PR #363 | Holdings, valuation history and free on-demand AMFI/NSE/indicative gold refresh are in main. | Validate contribution/SIP workflow, return percentage, holding removal impact preview, valuation source/date/staleness, provider-specific CRED/SafeGold handling and no account double-posting. |
| Wealth & Liabilities | FM-01H H1/H2, PRs #249/#250 and later visual work | Liabilities and Wealth projections are recorded; source audits define payoff and net-worth rules. | Cross-check all asset/liability sources, no double counting of investment accounts/holdings, manual balance snapshots, estimates vs actuals, recurring EMI link lifecycle and source drill-through. |
| Reports & Analytics | FM-01I audit/design | Reports workspace exists in current source; FM-01I defines the legacy formulas and reporting inventory. | Compare every report formula, period selector, category split, unclassified expenses, six-month trends, spending drill-down and CSV/PDF output against legacy and live workspace records. |
| Data Health, Audit & Settings | FM-01J, FM-01K migration/safety audits | Broad data-health and recovery foundations are recorded; older FM-01J status is historical and must not be mistaken for current completion. | Verify every current record type and linked reference, review decision auditability, backup/import compatibility, checkpoint recovery, rollback and readback reconciliation. Respect the migration scope freeze. |
| App-wide design & accessibility | Design-system foundation/implementation and app-wide consistency audit | Shared design tokens and coordinated module styling are recorded. | One compact visual regression pass across all modules in light/dark, iPhone Safari and Home Screen PWA; focus on contrast, overflow, input zoom, dialogs, empty/loading/error states. |

## 3. Confirmed cross-module financial invariants

These are correctness requirements, not optional polish:

1. A planned reminder or commitment is not an actual transaction and never changes a balance merely because it becomes due.
2. Each actual payment/contribution creates or links exactly one financial event. Reversing/editing it updates the owning planning record and all projections atomically.
3. Funding/reserve account, actual payment source/method and eventual settlement account are distinct concepts when the real-world flow requires them.
4. Transfers between a bank account, Cash Wallet or card settlement must not be counted as new income or expense in addition to the underlying purchase.
5. Account balances, Cash Wallet, Lending Pool, investment holdings and liability balances retain their separate financial meanings.
6. Dashboard, Calendar, Wealth and Reports derive from the same canonical records and clearly distinguish actuals from plans, estimates and valuations.
7. Historical corrections use effective dates and explicit review; future-dated projections include applicable future inflows/outflows without silently posting them.
8. No linked record is silently deleted, duplicated, relabelled or orphaned. Destructive or balance-affecting actions show the impact before confirmation.
9. Manual investment valuations and liability balance observations do not create bank/Cash transactions.
10. No production deployment, real-data import, Cloudflare configuration change or merge is implied by this audit.

## 4. Confirmed improvement: funding account vs actual payment source

**User-provided example:** Health insurance is funded by a dedicated bank account into which money is accumulated monthly, but the insurer charges a credit card quarterly.

The recurring template's assigned account can represent the **funding/reserve account**. It must not be silently treated as the actual payment source.

### Current-source observation

In frontend-next/src/transactions/PaymentsWorkspace.tsx, startPayment currently preselects the payment form's paymentAccountId from the planning record's accountId (falling back to the first eligible account). The payment form uses this selected value when it calls recordPlannedPayment.

In frontend-next/src/transactions/store.ts, recordPlannedPayment creates the linked transaction using the request's accountId. Therefore, although the payment form permits selecting a different account, the assigned account is currently the default actual posting source. The concepts are not explicitly modelled or labelled separately.

### Required design contract for a future implementation

- Rename/clarify the template's existing account field as **Funding account** or **Set-aside account**; it is a planning reference, not an instruction to debit it.
- When recording a payment, ask for the **Actual payment source** independently. Do not silently post against the funding account.
- **Current limitation:** My Money does not currently have a Credit Cards module or a credit-card liability/account ledger. Do not present a credit card as an available account source or imply that card settlement can already be tracked.
- Before implementation, define a minimal safe interim behaviour: optionally record an external payment method/reference (for example, “Credit card — tracked outside My Money”) without debiting the funding account or pretending a card balance was updated. Clearly disclose that the card liability and later bill settlement are not tracked by this interim record.
- Treat a full Credit Cards feature as a separate product/module design decision. It must define card purchases, statement cycles/due dates, outstanding balance, repayments/settlement transfers, refunds/fees and how card purchases link to the original expense without double-counting.
- Preserve the underlying expense exactly once. When a future card bill is settled from the bank, represent settlement as a transfer/payment of the card liability—not a second insurance expense.
- Show both references in the payment history: funded from/reserved in (if supplied) and actually paid via.
- Keep the source explicit for every partial payment; a single recurring occurrence may be paid in multiple instalments or through different sources.
- For legacy records, preserve their existing account meaning during import/readback; do not reinterpret old accountId values without an explicit mapping decision.
- If the app cannot yet represent a credit-card liability safely, do not fake it by debiting the reserve account. Provide an explicit payment-method record with no false bank-account posting, and defer full card-ledger integration until its accounting contract is designed.

### Acceptance scenarios

1. Health-insurance template: funding account = dedicated insurance savings account.
2. Quarterly payment: actual source = credit card. Record payment; insurance savings account balance remains unchanged.
3. Current limitation: because no Credit Cards ledger exists, the interim workflow must not claim to track the card liability or settlement. A future card-module acceptance test must verify bank-to-card settlement does not create a second insurance expense.
4. Partial quarterly payment: each payment can specify its own actual source/method; remaining scheduled amount is correct, without inventing an in-app card balance.
5. User explicitly chooses the funding bank account as actual source: only then is that bank account debited.
6. Edit/reverse a payment: actual source posting and recurring occurrence/payment history are updated together.
7. Calendar, Dashboard and Reports show the expense once and do not count the reserve contribution as an insurance expense.

**Classification:** Confirmed financial-workflow improvement; do not change financial behaviour in this documentation PR.

## 5. Prioritised next audit plan

### P0 — Financial correctness and linked-record integrity
- Reconcile the funding-account vs actual-payment-source model, including an explicit interim path while no Credit Cards ledger exists.
- Cross-module exactly-once posting/reversal for Payments, Recurring, Activity and Accounts.
- Verify account deletion/reassignment guards across every linked module.
- Verify transfer, Cash Wallet and Lending Pool semantics. Mark credit-card settlement as unsupported until a dedicated card-ledger contract is designed.
- Reconcile Dashboard/Wealth/Reports totals against canonical source records.

### P1 — Legacy parity gaps and incomplete workflows
- Dashboard goals/budget/net-worth context and drill-through.
- Payments Mark paid and Recurring Record payment action visibility/history.
- Lending borrower grouping, repayment preview and Pool reconciliation.
- Investment contribution flow, return percentage and provider-specific valuation protection.
- Reports formula/export parity and Data Health record/reference coverage.
- Calendar occurrence deduplication and actual-vs-planned distinctions.

### P2 — UX, accessibility and insight improvements
- Consistent action hierarchy, contextual history and mobile-safe forms.
- Better empty/loading/error states, accessible contrast and dark-mode parity.
- Budget pacing, goal progress insight, borrower ranking, portfolio return and clearer report explanations.

### P3 — Optional future enhancements
- Credit Cards module discovery/design: card purchase capture, statement generation/cycles, due dates, outstanding liability, payment/settlement transfers, refunds/fees, and expense deduplication. This is a new capability, not legacy parity; assess scope and accounting rules before implementation.
- Additional reminders, forecasting scenarios, richer charts and convenience automation only after correctness and parity gates are met.

## 6. Audit method and evidence required

For each module, the next audit must record:
- Legacy field/action/calculation and its source location.
- Current main implementation and exact source files/functions.
- Classification: Preserve, Improve, New, Change (explicit approval required) or Deferred (with reason).
- Evidence: automated tests, current PR preview/device result, or clearly marked unverified.
- Linked-record/balance effects and rollback/reversal behaviour.
- Finding severity, recommendation, dependency and proposed implementation grouping.

A source-code observation is not device acceptance. A passing build is not financial-parity evidence. Use synthetic data in PR previews. Do not use real financial data for public preview testing.

## 7. Protected boundaries and next step

- This register is documentation-only.
- No feature implementation, schema change, migration, production main release, Worker/D1/Cloudflare configuration, OAuth/Drive, or real-data import is authorised by this audit.
- Preserve the user's migration scope freeze: no new migration features/tests/docs; only minimum safeguards, actual migration, destination readback verification and discrepancy fixes.
- Keep implementation work grouped by coherent dependency and user-visible workflow; avoid micro-PRs and repeated documentation-only churn.
- The next implementation proposal must follow the completed audit and require explicit user approval. No PR merge occurs without the user's explicit **Merge** instruction.


## 7. Current-main source audit — highest-priority financial workflows

**Review date:** 29 December 2026  
**Baseline:** current `main` at the time of review (PR #363 base).  
**Method:** inspected current source and existing focused tests through GitHub. This is a source/test-coverage review, not a live-browser or iPhone preview acceptance run. No test suite was executed during this review.

### 7.1 Payments — source findings

| Check | Current source evidence | Finding |
|---|---|---|
| Planning-only save | `PaymentsWorkspace.tsx` saves commitments through `setSharedPlanningRecords`; success notice says no transaction posted. | **Supported by code.** |
| Record a payment | Payment form calls `recordPlannedPayment`; store creates one linked transaction and updates commitment paid amount/status in the same commit. | **Supported by code.** |
| Partial/full and overpayment | Store validates positive two-decimal amounts and rejects amounts above remaining commitment value. | **Supported by code.** |
| Duplicate submission | Store returns the existing transaction for a repeated `paymentId`. | **Idempotency guard present.** |
| Reverse payment | `removePlannedPayment` removes the linked transaction and recalculates paid amount/status; UI requires confirmation. | **Supported by code; device confirmation still required.** |
| Legacy Mark paid affordance | One-time commitments expose **Record payment**, not a distinct **Mark paid** action. The default amount is the remaining amount, so a full payment can complete the commitment through the record-payment form. | **Functional path exists; exact legacy action/discoverability parity is not present.** |
| Payment history | Commitment UI shows aggregate paid amount and an Undo latest payment action; it does not render a complete per-payment history with date/source/amount. | **Improvement required.** |
| Due-state grouping | Commitment list is a single due-date-sorted list; explicit Upcoming / Due soon / Overdue groupings are not shown in this workspace. Calendar derives overdue/due/scheduled states. | **Cross-screen parity gap.** |

### 7.2 Recurring — source findings

| Check | Current source evidence | Finding |
|---|---|---|
| Template save/pause/resume | Templates are saved as planning records; pause/resume changes active state and retains existing occurrence history. | **Supported by code.** |
| No automatic posting | Saving a template does not create a transaction or account balance change. Calendar projects future dates without persisting placeholders. | **Supported by code and focused tests.** |
| Record payment | Saved occurrence history exposes Record payment; store records each payment against that occurrence and recalculates paid amount/status. | **Supported for existing occurrence records.** |
| Partial/full and overpayment | Store uses occurrence payment state and rejects a payment above remaining amount. | **Supported by code and focused tests.** |
| Missed occurrence | Only due, unpaid occurrences can be marked missed; a paid/partial or future occurrence is rejected; no transaction is posted. | **Supported by code and focused tests.** |
| Existing SIP linking | Existing unlinked Investment transactions can be attached to an occurrence without a second transaction; unlink restores the original transaction. | **Supported by code and focused tests.** |
| Occurrence action discoverability | The template list itself exposes Pause/Resume, Edit and Delete, but not Record payment. Record payment is exposed on persisted occurrence-history rows. Calendar also displays projected occurrences and opens the planning workspace. | **Preview validation required:** verify users can reliably reach the occurrence action for each due template; do not assume a projected Calendar event is itself a persisted occurrence. |
| Schedule advancement and boundary rules | Calendar calls the recurring occurrence generator for visible dates; the focused workspace tests do not establish month-end/leap-year, inclusive end-date or next-due-pointer correctness across all frequencies. | **Needs dedicated date-boundary tests and preview confirmation.** |
| Activity edit/delete lifecycle | The inspected payment tests cover payment reversal and SIP unlinking. They do not comprehensively prove that editing/deleting a linked Activity transaction repairs the owning occurrence/template pointer and payment history. | **Needs cross-module regression coverage.** |

### 7.3 Funding account vs actual payment source — confirmed P0 defect

- `PaymentsWorkspace.tsx` initialises `paymentAccountId` from the planned record's `accountId` (or first eligible account).
- The form labels this field **Paid from** and requires an account selection.
- `savePayment` passes that selection as `accountId`; `recordPlannedPayment` uses it to create the account-backed transaction.
- The planning form separately stores `accountId` without clarifying whether it is a reserve/funding reference or a payment source.

**Conclusion:** the current implementation can debit the insurance reserve account by default when the insurer actually charges a card. The user can manually change the selected account, but there is no safe credit-card source option because no Credit Cards ledger exists.

**Required before release of any payment-source change:** explicitly distinguish funding account from actual source; until a card ledger exists, offer a clearly labelled external payment method/reference that does not debit the reserve account and does not claim to track card liability or settlement. Do not add a fake credit-card account type or treat the card purchase and later bank settlement as two expenses.

### 7.4 Activity, account balance and exactly-once posting

- `recordPlannedPayment` creates a single linked transaction with `plannedPaymentId`, plus the commitment/occurrence reference.
- The store commits the transaction and updated planning record together.
- Repeated requests with the same payment reference return the existing transaction.
- `createTransaction` validates the selected source account, payment mode, effective date/opening date and available balance (unless the user explicitly confirms the negative-balance override).
- The focused `planned-payments.test.ts` verifies partial commitment posting, duplicate idempotency, full completion, reversal and balance restoration; it also verifies recurring partial-payment rejection and existing SIP link/unlink without balance change.
- `ledger.ts` calculates account balances from dated transactions; the test assertions demonstrate the source account decreases and is restored on reversal.

**Conclusion:** the core account-backed exactly-once path has useful unit coverage. It does not validate the distinct reserve-vs-card scenario, because the data model has no external/card payment source. A card charge cannot be safely represented as a normal bank-account posting in the current model.

### 7.5 Dashboard, Calendar and Reports cross-check

- Dashboard selector uses remaining unpaid commitment amounts and active recurring templates/occurrences, excludes fully paid and missed items, and sorts by due date. Its focused test covers partial commitments, fully paid commitments, active recurring templates and paused templates.
- Calendar keeps actual transactions separate from commitments and recurring occurrences; it calculates partial remaining amounts, shows overdue/due/paid/missed states, and projects templates without saving placeholder occurrences. Its tests cover actual-vs-scheduled filtering and duplicate suppression when a saved occurrence exists.
- Calendar forecast aggregates remaining planned income, expenses and investments separately from actual transactions.
- Reports source exists, but this review did not execute its formulas against a shared financial fixture or compare exported CSV/PDF output with Dashboard and Calendar.

**Conclusion:** Dashboard and Calendar selectors have focused tests for key no-duplicate/remaining-amount cases. A full canonical fixture reconciliation across Dashboard, Calendar, Activity and Reports remains outstanding.

### 7.6 Preview acceptance status and next actions

**Source-review findings are recorded above. Live preview acceptance remains unverified.** TinyFish browser automation was unavailable and no paid service will be used. A source review cannot establish iPhone Safari layout, real rendered control discoverability, keyboard behaviour, or live integration behaviour.

The next free preview pass should verify only these high-value scenarios:

1. Create an unpaid one-time commitment; confirm no Activity transaction or balance change.
2. Record a full payment; confirm one Expense, paid state, and matching account balance change. Repeat only with a fresh synthetic test record to check no duplicate on repeated submit.
3. Record a partial payment, then a second payment; verify remaining amount, payment dates/history, and reversal.
4. Create a recurring monthly template; verify no transaction is created just by saving or by the due date arriving.
5. Open the due occurrence from Calendar/Recurring; record a partial and then full payment; verify exactly one transaction per payment and correct remaining amount.
6. Mark an unpaid due occurrence missed; verify no transaction or balance change.
7. Use the insurance example: funding account is the reserve account, actual source is external credit card. Until the interim source flow is implemented, do not record this scenario as a successful card payment or let the reserve account be debited.
8. Confirm Dashboard, Calendar and Reports show each recorded expense once and exclude paid/missed items from unpaid forecasts.

**Audit disposition:** P0 source defect confirmed for funding/payment-source conflation; legacy Mark paid affordance and payment history are parity improvements; recurring date boundaries and Activity edit/delete lifecycle require additional evidence. No runtime changes, financial data changes, deployment or merge are part of this audit.


## 8. Validation refresh against latest main — 29 December 2026

**Current main:** `cc9d0338b2c72bd8856b6c4bc2f7457cccf31213`. The audit PR's original base is `1e4ca4a`; main is now nine commits ahead. Those intervening commits are the Personal Lending workstream (#364, #366–#371, #373 and #374). Personal Lending is frozen by the user and is excluded from this active audit refresh; do not change or re-audit it unless the user reopens that scope.

### Automated-test coverage inspected (source review only; tests were not executed in this audit pass)

| Area | Existing coverage confirmed | Remaining evidence gap |
|---|---|---|
| Payments store | Partial payments, duplicate payment-ID idempotency, completion, reversal and account-balance reconciliation. | Actual-source/funding-account separation, one-tap legacy Mark paid parity, per-payment history and due-state grouping. |
| Recurring store/UI | Partial payment and overpayment rejection, missed occurrence without posting, existing SIP link/unlink without duplicate posting or balance movement, template save without posting. | Month-end/leap-year/end-date boundary matrix; Activity edit/delete and next-due pointer lifecycle; visible source distinction; full occurrence payment-history review on device. |
| Dashboard | Effective-date filtering, Lending/Pool separation, investment holding totals without investment-account double count, unpaid commitment and active recurring reminder selectors; widget/theme/privacy UI tests. | Live Goals/Budget progress parity, full recent-event coverage and cross-module canonical fixture reconciliation. |
| Investments | Dated valuation/contribution ordering, invalid-date and contribution validation, non-cash basis correction, investment-account anti-double-counting. | A complete create-contribution-from-holding flow with exactly-one Activity posting; headline return percentage and safe archive/removal acceptance. |
| Wealth | Canonical asset/liability aggregation, investments counted from holdings, Pool and planned commitments excluded from net worth. | Full live source drill-through and reconciliation against the same fixture in Dashboard and Reports. |
| Reports | Income/expense/investment/transfer separation, split and uncategorised expenses, six-month trends, recurring normalisation and CSV row export. | Rendered PDF/CSV acceptance and formula reconciliation against Dashboard/Calendar on a common fixture. |

### Preview and deployment evidence

- PR #363's Cloudflare Pages previews completed successfully for `mymoney-staging` and `mymoney-next-staging`. These are build/deployment checks, not iPhone acceptance.
- The PR's separate Cloudflare Workers build check failed. PR #363 changes documentation only, so this failure does not demonstrate a regression in the audited app code; it remains a check failure and must not be described as a passing build.
- No test suite was executed as part of this audit refresh. No live browser or iPhone Safari acceptance was performed. Do not mark those checks complete based on source inspection or Pages deployment.
- **Production deployment boundary observation:** after the already-merged #374 change reached main at `cc9d033`, GitHub Actions reported successful `Build production frontend` and `Deploy production Pages project` steps, and a successful GitHub Pages deploy. This audit refresh did not trigger those jobs. This is evidence that the current main-branch workflow can deploy production automatically on merge; it should be treated as a release-control risk against the staging-first requirement. Do not merge further PRs until the production-deploy trigger/guard is reviewed and explicitly authorised.

### Updated priority and disposition

1. **P0 — Payments source correctness:** funding/reserve account must not be silently debited when a payment is made externally. Design and implement a clearly labelled actual-source choice; until a card ledger exists, external-card recording must not claim to track card liability or settlement and must not post against the reserve account.
2. **P0 — Exactly-once lifecycle:** complete source-selection, payment edit/reversal and linked-record checks across Payments, Recurring, Activity and Accounts.
3. **P1 — Legacy parity:** restore clear one-time Mark paid affordance; add payment-level history and overdue/due-soon/upcoming grouping; validate recurring date boundaries and lifecycle; complete the holding contribution workflow and return display; decide/implement Dashboard Goals/Budget parity; finish Reports export/formula reconciliation.
4. **P2 — Device/accessibility:** one compact iPhone Safari and Home Screen PWA pass for forms, dialogs, keyboard, contrast, overflow and action discoverability.

**Still outstanding:** live iPhone/preview acceptance and full cross-module fixture reconciliation. This audit is therefore not yet complete. Personal Lending remains frozen. No application code, financial records, schema, Cloudflare configuration or production deployment was changed by this audit refresh. PR #363 remains open and unmerged pending the user's review and explicit approval.

## 9. Payments source fix and Cloudflare legacy Worker deployment audit — 29 December 2026

**Current main:** `b5959b2b23931c84a47637b1cb791634982f25d8` (PR #375 merged).

### Payments source separation — implementation prepared, not merged

- P0 root cause remains confirmed: the optional account on a planned payment is a funding/reserve planning field, but the current payment form reused it as the actual posting account.
- PR #376 proposes an explicit actual payment source. A My Money account must be deliberately selected and is the only path that posts an Activity transaction and updates an account balance.
- The external expense option records the payment against the bill and its payment history without posting an Activity transaction or changing any My Money account balance. It does not create a credit-card liability or settlement record.
- The planning account is relabelled as a funding/reserve account and is no longer preselected as the actual source. Undo handles external payments and keeps account-linked reversals/history consistent.
- Regression tests cover external payment idempotency, unchanged account balance, reversal and UI source selection.
- PR #376 GitHub checks passed: TypeScript typecheck, ESLint, unit tests and production build. Both Pages staging previews passed: `mymoney-staging` and `mymoney-next-staging`.
- No iPhone Safari acceptance has been performed. PR #376 remains open and unmerged.

### Cloudflare Workers Builds — legacy production trigger confirmed

Read-only Cloudflare API inspection established that the legacy `mymoney-app` Worker has a separate Workers Builds configuration, independent of GitHub Actions workflows:

- Production build trigger watches branch `main`, includes all repository paths (`*`), has auto-build enabled, and runs `npx wrangler deploy`.
- This trigger ran after PR #375 was merged. Build `0f763e8e-1d81-4217-a6db-507b3a435e9a` completed successfully for commit `b5959b2` and deployed Worker version `64ebf2bd-1b7f-4b2d-b2ea-a8264cbacdfe` to the legacy production Worker.
- PR #375 changed only the Next production workflow triggers; it did not modify the legacy Worker source. Nevertheless, the legacy Worker was redeployed as a result of the main-branch push.
- This means PR #375 protects Next production Pages/Worker only. It does not provide full production-deploy protection for the legacy Worker.
- PR #376's separate branch-preview build failed because its `npx wrangler preview` command requires a `previews` block in root `wrangler.jsonc`. No branch preview was deployed. Do not add the suggested preview D1 binding with the production database ID; a preview needs an isolated staging database.
- No Cloudflare build trigger/settings, Worker configuration, D1 data/schema, secrets or bindings were changed during this audit.

### Updated release-control disposition

- Treat the legacy Workers Builds main trigger as a P0 release-control gap. Any merge to main—including a frontend-only PR—currently starts a legacy Worker production deployment.
- Keep PR #376 unmerged until the user explicitly authorises how to address the Cloudflare Workers Builds main trigger. Changing that trigger is a Cloudflare configuration change and must not be performed without approval.
- Do not merge PRs under the assumption that PR #375 blocks all production deployments; it only blocks the two Next GitHub Actions deploy workflows.

**Audit status:** still incomplete. The source fix is proposed in PR #376 but awaits user review, legacy Worker release protection requires explicit approval, and live iPhone Safari acceptance plus cross-module fixture reconciliation remain outstanding. Personal Lending remains frozen. No production rollback, Worker configuration edit, Cloudflare setting change, or D1 mutation was performed.


## 10. Legacy Worker release guard completed — 30 December 2026

**User authorisation:** the user explicitly approved disabling the legacy Worker automatic main-branch deployment trigger.

- Deleted the Cloudflare Workers Builds trigger for the legacy `mymoney-app` Worker that watched `main` and all repository paths and ran `npx wrangler deploy`.
- Read-after-write verification returned an empty trigger list for the legacy Worker build script tag. The associated automatic-build configuration was no longer present.
- The change was limited to that legacy production trigger. No Worker source, Worker version, D1 database/data/schema, bindings, secrets, domains, authentication, or other Cloudflare resources were changed. No deployment or rollback was initiated.
- The already deployed production Worker version remains the version deployed at commit `b5959b2`; this trigger change does not roll back or alter that version.
- The legacy Worker will no longer auto-deploy from main through this Workers Builds trigger. A deliberate manual deployment is required for future releases. The separate Next production workflows remain manual-only under PR #375.

### Updated PR disposition

- PR #376 is no longer blocked by the legacy main-branch auto-deploy trigger. Its Worker branch-preview check remains failed because the root Wrangler configuration lacks an isolated preview D1 binding; no production D1 binding should be reused to fix that. Its GitHub CI and both Pages staging previews passed, but iPhone Safari acceptance remains outstanding.
- PR #363's earlier statements that the legacy trigger remains active are superseded by this section. It remains a documentation audit with live iPhone acceptance and cross-module fixture reconciliation outstanding.
- Neither PR #376 nor PR #363 is merged. No merge is implied by this Cloudflare change.

**Current release-control status:** the unexpected legacy Worker auto-deploy path is disabled and verified. Production deployment remains manual. Personal Lending remains frozen.


## 11. Payment-source iPhone acceptance and linked-record lifecycle review — 30 December 2026

### PR #376 device acceptance

- User confirmed the iPhone staging workflow is working.
- Acceptance covers the three paths exercised on staging: an explicitly selected My Money account payment, an external payment that does not change My Money balances or create an Activity transaction, and Undo.
- This closes the previously outstanding iPhone acceptance gate for the PR #376 payment-source change. PR #376 remains open and unmerged; user approval to merge has not been given.

### Cross-module lifecycle source review

- Ordinary Activity edit/delete paths reject system-managed or linked transactions. Bulk Activity actions operate on the eligible transaction set rather than exposing linked planned-payment rows.
- The dedicated `removePlannedPayment` path reverses a commitment payment or recurring occurrence payment in a single workspace commit, updating the linked transaction and planning totals/history together. Existing SIP links are unlinked without deleting the original Investment transaction or changing its balance.
- The Payments UI prevents deleting a commitment with recorded payments and preserves recurring occurrence history when a recurring template is removed. Pausing/resuming a template also preserves occurrence history.
- Remaining lifecycle gap: payment history is not yet fully reviewable at payment level in the UI; the current Payments/Recurring views expose the latest linked payment's Undo/Unlink action rather than a complete per-payment history with individual reversal controls. Cross-module source-level fixture reconciliation is also still outstanding.
- Additional hardening to assess: central store-level validation of payment-to-commitment/occurrence references, so generic workspace setters cannot persist orphaned or mismatched link metadata even if a future caller bypasses the current UI guards. No such hardening was applied in this audit update.

### Updated status

- The PR #376 iPhone staging acceptance gate is complete.
- The exact-once lifecycle source review found working atomic reversal paths and UI guards, but payment-level history and central link-integrity validation remain open audit items.
- The consolidated audit is **not complete** until payment-level history/link-integrity disposition and cross-module fixture reconciliation are resolved. Personal Lending remains frozen. No application code, financial records, schema, Cloudflare configuration or production deployment was changed by this documentation update.


## 12. Payment history and link-integrity hardening prepared — 30 December 2026

- PR #376 now includes an expandable, payment-by-payment history for one-time commitments and recurring occurrences. Each available payment reference has its own Undo/Unlink action.
- Existing transaction-ID-only history is also surfaced, including legacy linked Activity transactions when those transactions remain available. Legacy rows are not rewritten or discarded.
- The workspace store now checks changed payment records and transaction updates for mismatched payment references, missing linked transactions, missing target records, and orphaned payment-history references.
- Direct Activity edits/deletions of linked planned-payment transactions are rejected; the supported Payments & Recurring Undo/Unlink operation remains the coordinated path that updates both sides together.
- Regression tests have been added for multiple visible payment entries, individual reversal controls, direct edit/deletion protection, and mismatched payment-reference rejection.
- The supported existing SIP unlink path is explicitly preserved; unlinking removes the occurrence link while retaining the original Investment transaction.
- The latest PR #376 commit is \`4994618e90bc85e628d63977219e478aafc4b999\`. TypeScript typecheck and ESLint passed on the preceding CI attempt, but that attempt was cancelled during unit tests after a newer commit arrived. CI run 1621 is queued for the latest commit. Cloudflare Pages staging build is in progress for the latest commit; no successful deployment is claimed yet.
- No production deployment, Cloudflare configuration, D1 data/schema, or Personal Lending changes were made.

**Updated audit disposition:** the user's iPhone acceptance for payment-source separation is complete. Payment-by-payment history and store-level link-integrity safeguards are implemented in the open PR #376 but await latest CI and staging-preview completion. Cross-module fixture reconciliation remains outstanding, so the consolidated audit is still incomplete.

## 13. Payment history iPhone acceptance completed — 30 December 2026

- User confirmed the latest PR #376 staging checks passed on iPhone, including expandable payment-by-payment history and the individual Undo/Unlink controls.
- This completes the device-acceptance gate for PR #376's payment-source separation, payment history, and linked-record lifecycle safeguards.
- PR #376's latest recorded CI run (#1622) passed TypeScript typecheck, ESLint, unit tests and production build. The latest `mymoney-staging` Pages preview deployed successfully at https://8a70cc60.mymoney-staging.pages.dev.
- The separate legacy Worker branch-preview check remains failed/not deployed because it requires an isolated previews D1 binding. Production D1 must not be reused.
- PR #376 remains open and unmerged. User approval to merge has not been given.
- The audit's remaining material gap is cross-module fixture reconciliation across Dashboard, Calendar, Activity, Wealth and Reports, plus any outstanding module-specific parity evidence in the register. This confirmation does not mark the full consolidated audit complete.
- Personal Lending remains frozen. No production data, Worker source/config, D1, secrets, authentication or production deployment was changed by this acceptance.


## 14. Cross-module source reconciliation — first pass — 30 December 2026

**Source baseline reviewed:** current `main` at the time of this pass. This is a read-only source audit; no runtime code or financial data was changed. The PR #376 payment-source/history changes remain on their separate unmerged branch and are not assumed to be present in `main`.

### Reconciliation paths reviewed

- Canonical account and transaction records: `frontend-next/src/transactions/ledger.ts` and `store.ts`.
- Dashboard totals, account projections, upcoming payments, recent activity and category selectors: `frontend-next/src/dashboard/selectors.ts`.
- Calendar actual/scheduled event and forecast projections: `frontend-next/src/transactions/CalendarWorkspace.tsx`.
- Wealth aggregation: `frontend-next/src/domain/wealth.ts` and `domain/investments.ts`.
- Reports month totals, category allocations, trends and exports: `frontend-next/src/transactions/reports.ts` and `ReportsWorkspace.tsx`.
- Shared deterministic synthetic dataset: `frontend-next/src/transactions/test-fixtures.ts`; existing focused tests in Dashboard selectors and Reports.

### Confirmed cross-module discrepancies / risks

**CM-01 — Current-month future-dated transactions are treated differently (P1, correctness).**

- Dashboard `inPeriod` excludes any transaction whose effective date is after its supplied as-of date, including for the Overall period.
- Reports `periodRows` filters only by month and valid date. It therefore includes a future-dated transaction in the selected current month in monthly totals, category totals, trend, alerts, CSV and PDF.
- Calendar includes all dated transaction records in the visible month and labels them as Actual.
- Result: a future-dated transaction can appear as an actual Calendar event and contribute to Reports while being excluded from Dashboard totals and recent activity until its effective date. This is not a reconciled cross-module rule.
- **Required disposition:** define one shared policy for future-dated saved transactions (scheduled vs recorded-but-not-yet-effective) and apply it consistently to Dashboard, Reports and Calendar. Do not silently change the canonical transaction or account-balance rules as part of an audit-only change.
- Existing Reports tests cover transaction-kind separation and split allocations but do not cover a future-dated row in the current month. Dashboard tests do cover future-date exclusion. No shared cross-module assertion currently proves parity.

**CM-02 — Split-expense category allocation is not consistent across Dashboard and Reports (P1, reporting accuracy).**

- Reports allocates a split Expense across each `allocations[]` category and counts the overall expense amount once in the month total.
- Dashboard's `selectDashboardExpenseCategories` uses only the transaction's top-level `category` and full transaction amount; it does not distribute `allocations[]`.
- Reports CSV export also emits the top-level category only, rather than the split allocation detail. The transaction detail PDF likewise uses the top-level category field.
- Result: the same split purchase can be fully attributed to one category in Dashboard, distributed across categories in the Reports chart, and exported without its category split. Overall expense totals remain once-only, but category drill-down/export semantics disagree.
- **Required disposition:** preserve the transaction total once, but define a consistent split-aware category projection/export format. If CSV remains one row per transaction, add a clear allocation-detail column or export allocation rows with a documented exactly-once total convention. Keep original transaction data unchanged.

### Existing controls confirmed by source

- Ledger account balances distinguish transfers (source decrease and destination increase) from income/expense/investment postings; transfers are excluded from Dashboard income/expense/investment flow and Reports flow totals.
- Wealth excludes Investment-type account balances from its bank-and-cash subtotal and separately adds recorded holding values, preventing the common portfolio double count.
- Wealth deliberately excludes Lending Pool and planned commitments from net worth; planned commitments are surfaced separately as upcoming cash-flow items.
- Dashboard and Wealth use the same Dashboard account projection for account balances. Wealth adds holdings, lending principal receivables, manual assets and liabilities as separate components.
- Calendar keeps actual transactions separate from commitments and recurring occurrences and describes forecast values as planning signals rather than guaranteed balances.

### Evidence limitations / next audit step

- This was source inspection, not execution of a single shared fixture through all five modules. Existing tests are module-focused; the current synthetic fixture is broad but no dedicated reconciliation test asserts the same transaction's Dashboard/Calendar/Wealth/Reports treatment side by side.
- The current synthetic fixture contains a variety of transactions, transfers, cash entries, investments, lending and planned items, but does not itself exercise a split expense or a future-dated current-month transaction.
- Next coherent validation should add one synthetic cross-module fixture assertion covering: future-dated transaction policy; split-expense category allocation and export; transfer neutrality; one-time/recurring payment actual-vs-planned separation; holding vs investment-account no-double-counting; and planned commitments excluded from net worth.
- Do not use real financial data. Keep Personal Lending frozen; any fixture use of lending is read-only and must not modify the lending model.
- **Audit disposition:** cross-module reconciliation is partially complete. CM-01 and CM-02 need an explicit product-rule decision and a grouped implementation/test proposal before the full audit can be marked complete. No changes to production, Cloudflare, D1, authentication, migration scope or financial records were made.


## 15. CM-01 / CM-02 implementation in progress — PR #377

**Implementation PR:** https://github.com/Ajay78/mymoney-app/pull/377  
**Branch:** `fix/reporting-effective-dates-split-categories`  
**Status at documentation update:** implementation branch created; code and focused regression tests added; CI and staging evidence pending.

### Agreed product rules

- A transaction whose effective date is after the current India-local date is not yet an actual for Dashboard flow/category totals, Reports month/lifetime/trend totals, or report exports.
- The future-dated record remains visible in Calendar on its effective date and is explicitly labelled **Future-dated**. It is not deleted, rewritten, or silently posted.
- Split-expense allocations are the category-level source of truth in Dashboard and Reports. The transaction's overall expense remains counted once at its full amount.
- CSV and PDF exports retain allocation details alongside the original transaction row; they do not expand a split transaction into multiple rows that could be mistaken for multiple cash events.

### Implementation and regression coverage added

- Dashboard expense-category selector now sums allocation amounts per category, with the original category/amount as the fallback for non-split expenses.
- Reports month rows, six-month trend buckets and lifetime totals exclude records dated after the supplied as-of date. Historical month totals remain complete.
- Report CSV output includes an allocation-details field; PDF transaction detail includes the same allocation breakdown while preserving one transaction row and its full amount.
- Calendar continues to show future-dated transaction records and assigns the explicit **Future-dated** status.
- Focused tests cover Dashboard split-category allocation, Reports future-date exclusion and export detail, and Calendar future-date visibility/status.

### Validation still required

- Run CI for PR #377 and inspect the actual results; no passing status is implied by code or test additions.
- Deploy and inspect the Pages staging preview, then complete the short iPhone acceptance pass.
- Confirm the shared fixture covers these two rules with existing transfer, payment-plan and Wealth no-double-count assertions. Until this is verified, the broader cross-module fixture reconciliation remains open.
- Update this audit's disposition only after CI and staging evidence are recorded. PR #377 must remain unmerged until explicit user approval.


## 16. PR #377 CI and staging validation — 30 December 2026

- Latest PR #377 commit: `d57e774ea46d021989ae1ac83ebceee700c72ce2`. The follow-up commit only adds the missing `buildLifetimeTotals` test import; no product behaviour changed in that fix.
- GitHub Actions run #1623 passed: TypeScript typecheck, ESLint, unit tests and production build.
- Cloudflare Pages deployment for `mymoney-staging` passed: https://6c43724b.mymoney-staging.pages.dev
- Cloudflare Pages deployment for `mymoney-next-staging` passed: https://a3bc93d3.mymoney-next-staging.pages.dev
- User confirmed iPhone staging acceptance for future-dated transaction visibility/status and split-expense category/export behaviour on 30 December 2026.
- The shared cross-module fixture reconciliation was added in PR #377 and passed CI; see section 18. The new fixture exercises Activity, Dashboard, Calendar, Wealth and Reports together.
- PR #377 remains open and unmerged. No production deployment, D1/schema, Cloudflare configuration, authentication, migration or real financial data changes were made. Personal Lending remains frozen.

**Updated audit disposition:** CI, both Pages staging deployments and user iPhone acceptance are complete. The shared cross-module fixture reconciliation remains outstanding before the consolidated audit can be marked complete.
 
## 17. Recurring payment action gap found during acceptance follow-through — 30 December 2026

- User reported that recurring reminders still had no visible **Mark paid / Make payment** action.
- Source review confirmed the gap: Calendar projected recurring dates, but the Payments & Recurring workspace only listed saved templates and already-persisted occurrence history. The UI had no actionable queue for generated due dates. A regression test explicitly asserted that future occurrence placeholders were not persisted.
- PR #376 now materializes due and near-term occurrences individually (overdue dates plus the next 90 days) and adds **Make payment** and **Mark missed** actions for each open occurrence.
- The payment form supports partial payments and an explicit actual payment source. Selecting an external source records bill payment/history only and does not post an Activity transaction or debit a My Money account. Account payments require choosing the account that actually paid; the reminder's funding/reserve account is not preselected.
- New regression coverage verifies occurrence materialization, Make payment / Mark missed availability, and external payment completion without an Activity transaction.
- GitHub Actions run #1628 passed typecheck, ESLint, unit tests and production build for commit `3089d83304f8a3821b3b2565f30a0a5aba723758`.
- The corresponding `mymoney-staging` Pages preview deployed successfully: https://46a5fcf8.mymoney-staging.pages.dev. The new recurring action workflow still requires user iPhone staging acceptance.
- The legacy Worker branch-preview check remains failed/not deployed because the isolated previews D1 binding is not configured; production D1 must not be reused.
- PR #376 remains open and unmerged. No production deployment, D1/schema, Cloudflare configuration, authentication, migration or real financial data changes were made. Personal Lending remains frozen.

**Audit disposition:** Recurring payment actions are implemented and automated validation/staging deployment are green; iPhone acceptance remains pending. The shared cross-module fixture reconciliation is now complete; see section 18.

## 18. Shared cross-module fixture reconciliation — 30 December 2026

- Added `frontend-next/src/transactions/cross-module-reconciliation.test.ts` to PR #377, using the deterministic synthetic workspace fixture plus a split expense, a future-dated expense and a transfer.
- The same synthetic records are exercised across all five surfaces:
  - **Activity:** future-dated and split transactions remain visible as single saved transaction records; split details are identified in the activity row.
  - **Dashboard:** future-dated expense is excluded from actual totals until its effective date; split allocations are attributed to Groceries and Household without duplicating the ₹1,000 overall expense; transfers do not enter income/expense/investment flow totals.
  - **Calendar:** the future transaction remains on its effective date and is labelled **Future-dated**.
  - **Reports:** the future row is excluded from as-of month totals; split category totals match Dashboard and CSV allocation details remain on one transaction row.
  - **Wealth:** bank/cash reconciles to Dashboard bank plus cash; asset components reconcile with investment holdings and lending receivables without including Investment-type account balances as bank cash; adding upcoming one-time/recurring plans does not change net worth.
- GitHub Actions run #1634 on commit `95506c570aed296ce1192360a3e0656315758c03` passed TypeScript typecheck, ESLint, all unit tests and production build.
- Latest `mymoney-staging` Pages deployment for the fixture commit succeeded: https://0cd0c7f7.mymoney-staging.pages.dev.
- The two reporting scenarios were already accepted by the user on My Money Next staging on 30 December 2026.
- PR #377 remains open and unmerged; the shared-fixture addition is test-only and does not change product runtime behaviour.
- The new recurring Make payment / Mark missed workflow in PR #376 still requires iPhone staging acceptance. Its CI and Pages staging deployment are green; see section 17.

**Audit disposition:** The cross-module shared-fixture reconciliation is complete. The consolidated audit's remaining acceptance gate is the new recurring occurrence payment workflow in PR #376. No production deployment, D1/schema, Cloudflare configuration, authentication, migration or real financial data changes were made. Personal Lending remains frozen.


## 19. Dashboard goals and budget effective dates — 30 December 2026

- PR #382 connects the Dashboard Goals section to the canonical Goals ledger (workspace.goals and workspace.goalEntries). Goal cards show saved amount, target, percentage progress and plan status without mutating goal records.
- Removed hard-coded “Staging workspace” and “staging projection” labels from Dashboard copy so production does not describe itself as staging.
- Budget actuals now accept an explicit as-of date. The Planning workspace supplies the current app date, so future-dated transactions remain visible in Calendar but do not inflate current or prior budget actuals before their effective date.
- Added regression tests for canonical goal progress and read-only behaviour, Dashboard goal rendering, and budget actuals on either side of a future transaction's effective date.
- Initial PR #382 commit e75f6a8e4bc83c83a8d4883c3086488a0835a50a passed GitHub Actions run #1652 (TypeScript, ESLint, unit tests and production build).
- User requested merge and production deployment on 30 December 2026. PR #382 was squash-merged as `dbba2fb0764987c20265ffbf08342999d558e032` after CI and both staging Pages checks passed. The audit follow-up documentation commit is `13e766a648d054524baf4b29e9165b5dcb0b8f8a`.
- Next production Pages deployment completed successfully via manual workflow run [#52713346375](https://github.com/Ajay78/mymoney-app/actions/runs/52713346375), event `workflow_dispatch`, on `main` at commit `13e766a648d054524baf4b29e9165b5dcb0b8f8a` on 30 December 2026. Production URL: https://mymoney-next.pages.dev. No Worker or D1 deployment was performed.

**Audit disposition:** Dashboard Goals and budget effective-date parity are implemented; CI and both staging Pages checks passed; PR #382 is merged; Next production Pages deployment is verified successful. No Worker or D1 deployment was performed.
