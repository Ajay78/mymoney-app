# My Money Next — Legacy Feature Parity Audit

**Audit date:** 24 December 2026  
**Status:** Read-only source comparison completed; implementation parity is not established.  
**Reference:** Production baseline branch `main` (read only).  
**Compared implementation:** `staging-next/frontend-next`.  
**Related decision:** DEC-036 — My Money Next preserves the existing product and improves its UI/UX; it is not a feature-reduction rewrite.

## 1. Purpose and scope

This document records the first complete functional inventory of the legacy My Money product against the current My Money Next frontend. It is intended to be usable by a developer or AI agent without relying on chat history.

The audit inspected the legacy application source in `main`, including its transaction/account balance logic, Data Health checks, Personal Lending and Lending Pool calculations, recurring/payment workflows, investments, assets/liabilities, budgets, goals, Dashboard, Calendar, reports, exports and backup/recovery functions. It also inspected the current Next navigation, Dashboard, TransactionsWorkspace, ledger/store and AuditHistory implementation on `staging-next`.

This was a read-only source audit. No application code, production data, Cloudflare resource, Worker, D1 database, OAuth configuration, Google Drive backup or production deployment was changed. No production `main` changes were made.

**Evidence limitation:** This audit verifies source-level behaviour and current code presence. It does not claim that every legacy path has been re-executed in a live browser, nor that current Next financial parity has passed runtime regression tests. A source inventory is the starting point for tests, not a substitute for them.

## 2. Current Next implementation baseline

The current Next app has a navigation shell for Home, Activity, Accounts and More, with destinations for Investments, Personal Lending, Payments & Recurring, Reports, Budgets, Savings Goals, Calendar, Wealth, Data Health and Settings & Backups.

Current implementation status:

| Area | Current Next status | Parity assessment |
|---|---|---|
| Dashboard | Visual dashboard using synthetic/static sample totals, activity and upcoming items | Visual prototype; not ledger-integrated |
| Accounts | Partial account workspace; create/edit, purpose/notes, Cash Wallet, cash adjustments and reconciliation slices | Partial; full legacy balance behaviour and linked-record safeguards not established |
| Activity | Partial transaction workspace with filters, create/edit/delete, transfers, Cash mode and CSV | Partial; linked Lending/Recurring events and full legacy workflow parity absent |
| Data Health | Audit-history slice for account, transaction, cash adjustment and reconciliation records | Not equivalent to legacy Data Health |
| Personal Lending | Navigation destination only | Not implemented |
| Payments & Recurring | Navigation destination only | Not implemented |
| Investments | Navigation destination only | Not implemented |
| Wealth / Liabilities | Navigation destination only | Not implemented |
| Budgets | Navigation destination only | Not implemented |
| Savings Goals | Navigation destination only | Not implemented |
| Calendar | Navigation destination only | Not implemented |
| Reports | Navigation destination only | Not implemented |
| Settings & Backups | Navigation destination only | Not implemented |

The current Next workspace is synthetic and browser-local. Its limited data model covers accounts, transactions, cash adjustments, reconciliations and a bounded audit-event history. It is not yet the complete legacy financial model and must not be treated as a real-data migration target.

## 3. Capability classification

Use these classifications for every legacy capability:

- **Preserve:** Existing behaviour is core product functionality and must remain.
- **Improve:** Preserve the behaviour while improving usability, clarity, reliability or presentation.
- **New:** A separately scoped capability that does not replace existing behaviour.
- **Change:** A behavioural change requiring explicit user approval before implementation.
- **Deferred:** Not delivered in the current module; the reason, dependency and revisit milestone must be recorded and accepted. Deferral is not deletion.

A module cannot be declared complete while a legacy capability is unclassified, silently omitted, or deferred without an accepted reason.

## 4. Accounts and Activity

### 4.1 Legacy capabilities to preserve

- Multiple accounts, including bank/other accounts and a separate Cash Wallet.
- Account identity, institution, account type, purpose, opening balance, opening date where applicable, notes and display details.
- Income, Expense, Investment and Transfer transactions with amount, date, description, category, account, destination for transfers and notes.
- Cash payment mode mapped to the Cash Wallet rather than being treated as an ordinary bank account.
- Search and filters including period/month, custom date range, transaction type, account, category and amount range.
- Transaction details, edit and delete workflows.
- Transfer source/destination handling; transfers move value between accounts and are not income or expenses.
- Account statement-date balance calculation, reconciliation snapshots and transparent differences.
- Cash Wallet physical cash adjustments with date, direction, reason and historical balance constraints.
- Historical Cash treatment, including the distinction between linking an old record and linking it while including it in current balance calculations.
- Account deletion protection when transactions or lending records still reference the account.

### 4.2 Financial balance invariant

The legacy account balance is not a transaction-only sum. Its source calculation includes:

Opening balance  
+ income  
− outflows  
+ transfer-in  
− transfer-out  
− principal lent from the account  
+ principal repayments received into the account  
− transfers/funding from the account into Lending Pool  
+ cash adjustments.

The calculation is date-aware and includes opening-date and historical Cash treatment rules. Linked interest receipts are represented separately as Income transactions, so interest increases the receiving account through the normal income path while principal is accounted for through the lending repayment path.

**Preserve:** the complete balance semantics, statement-date behaviour and linked-record effects.  
**Improve:** clearer balance breakdowns, readable reconciliation and safer edit/delete experiences.  
**Approved Change (DEC-050):** the Next transaction flow adds a date-effective balance safeguard for ordinary outgoing transactions. When the transaction would make the source balance negative, the user receives a clear warning and must explicitly confirm before saving; the system must not silently permit the negative result. This is an intentional, user-approved behavioural change, not legacy parity. Future-dated transactions use the projected balance on their effective date, including previously recorded activity through that date. Historical corrections/imports retain a warning/confirmation path. Preserve all other legacy balance semantics and linked effects.

### 4.3 Current Next gaps and safeguards

The Next workspace has a useful partial ledger, Cash Wallet distinction, filters, reconciliation and basic edit/delete safeguards. However, its current balance model does not yet account for all legacy Lending, Lending Pool, historical Cash and linked-module effects. Account deletion currently checks transaction references; it must also protect every dependent legacy reference, including lending loan/repayment records and other linked records before parity can be claimed.

### 4.4 Required regression scenarios

- Opening balance plus income, expense and transfers, including transfer destination and source.
- Cash Wallet opening date, pre-opening transactions and include/exclude historical Cash treatment.
- Lending principal and repayment effects on account balances.
- Lending Pool bank funding and cash adjustments.
- Interest income as a single linked Income event, not a duplicate repayment.
- Account deletion with transaction, loan, repayment, pool-funding, cash-adjustment and reconciliation references.
- Editing/deleting transactions linked to recurring occurrences.
- Reconciliation on current and historical statement dates, including invalid/undated records and positive/negative differences.

## 5. Data Health, duplicate review and audit

### 5.1 Legacy Data Health coverage

Legacy Data Health checks include:

- Invalid transaction amounts and dates.
- Missing transaction accounts and transfer destinations.
- Invalid lending principal, lending dates and optional due dates.
- Missing/duplicate repayment IDs, invalid repayment amounts/dates, repayments before the loan date and repayments exceeding principal.
- Missing lending/repayment account references.
- Missing, duplicate or mismatched linked interest-income transactions, including amount, account and date mismatches.
- One-time payment records with invalid amount/date/account and paid reminders whose linked Expense transaction is missing or inconsistent.
- Recurring templates with invalid amount, missing/invalid next due date, missing frequency, unavailable account, paused status and overdue reminders.
- Suspected duplicate transactions, with explicit human review rather than automatic deletion.
- Historical Cash review and linking choices.

Findings can link to the affected record. A user can mark a finding expected, dismiss it, revisit reviewed findings and show a finding again. Duplicate candidates are handled separately and support comparing both entries, editing, confirmed deletion or keeping both when intentional.

### 5.2 Audit behaviour

Legacy audit coverage includes more than the current Next audit timeline. It includes linked lending repayment and interest transaction snapshots, recurring template/payment changes, liability links, pool adjustments/reconciliations and other record changes. Audit output should explain the user-visible financial event rather than overwhelm the user with raw IDs, unchanged fields, duplicate linked-record rows or technical JSON.

### 5.3 Current Next gaps

Current Next AuditHistory is a limited audit slice. It is not full Data Health, duplicate review, safe correction/rollback or cross-module audit parity.

**Preserve:** all meaningful legacy checks, review states, record navigation, duplicate safety and linked event history.  
**Improve:** readable event summaries, concise change exports and safe, reversible correction workflows.  
**Required:** define correction/rollback semantics and tests before implementing any automatic repair. No automatic deletion or silent balance correction.

## 6. Personal Lending and Lending Pool

### 6.1 Loan and interest rules

- Loans are grouped by borrower and retain principal, lending date, monthly interest rate, payment mode, account reference, phone, purpose, notes and repayments.
- Monthly simple interest is calculated as principal × monthly rate × elapsed months ÷ 100, rounded to two decimal places.
- Automatic elapsed-month matching uses the agreed ±5-day anniversary window, including special handling around month boundaries.
- Outside that window, the user enters the total elapsed months manually in 0.5-month increments.
- Month count means total elapsed months since the original lending date, not months since the last repayment.
- Partial principal repayments calculate interest on the principal returned; remaining principal continues accruing.
- Interest-only repayment fixes principal at zero.
- Only interest actually received is income. Unpaid interest carries forward; excess receipt becomes advance credit against future interest.
- Existing saved interest due/month counts are retained during edits unless the relevant fields are changed.
- Repayment edits and deletions update the associated linked interest-income transaction and include rollback protection if saving fails.

### 6.2 Balance effects and linked transactions

| Event | Account / Cash Wallet | Lending Pool | Income |
|---|---|---|---|
| Loan funded from account or Cash | Principal outflow | No effect | None |
| Loan funded from pool | No account effect | Principal decreases | None |
| Principal repayment to account/Cash | Principal increases | No effect | None |
| Repayment to pool | No account effect | Principal + interest increases pool | Interest separately recorded |
| Interest received to account/Cash | Interest increases receiving account through linked Income transaction | No effect | Actual interest only |
| Historical/non-balance-affecting entry | Current balance unchanged | Current pool balance unchanged where excluded | Historical linked-interest semantics retained |

The linked interest Income transaction is one representation of the interest component, not a second repayment. Principal must never be counted as income.

### 6.3 Lending Pool

Preserve opening balance, own-cash/bank funding, bank-to-pool internal transfer treatment, principal lending deductions, full principal-plus-interest receipts, pool adjustments, dated reconciliation snapshots, historical exclusions, movement ledger and CSV statement. Prevent pool lending/withdrawal beyond the available balance. Bank-to-pool funding must reduce the source account and increase the pool without being categorised as an expense.

### 6.4 Borrower experience and exports

Preserve borrower search/grouping, active/all/settled views, principal and interest due/received/pending, advance credit, repayment history, edit/delete repayment, interest-only action, borrower PDF/CSV statements and chronological principal running-balance statement. Preserve the accepted compact UI direction: pool balance and Add Balance first, two prominent overview figures, borrower list immediately below, and pool activity/analytics collapsed.

### 6.5 Current Next status

Personal Lending is a navigation placeholder. No Next Lending domain model, interest calculation, repayment workflow, pool ledger, linked Activity events, statements or exports are implemented.

## 7. Payments and Recurring

These are two distinct legacy systems and must not be collapsed into a generic reminder list.

### 7.1 One-time commitments

Preserve name, amount, due date, category, account and notes; create/edit/delete unpaid reminders; mark paid; retain completed history. Marking paid creates one Expense transaction in Activity and updates the selected account. The inspected one-time commitment workflow records a full payment; partial-payment capability belongs to recurring occurrences.

### 7.2 Recurring templates and occurrences

Preserve Income, Expense and Investment templates; weekly/monthly/quarterly/yearly frequencies; ongoing, fixed-month and fixed-date end modes; pause/resume/edit/delete; occurrence history; upcoming/overdue/partial/paid/missed states; actual payment dates; multiple partial payments; remaining amount; duplicate transaction matching/linking; SIP-recorded linking without duplicate creation; and next-due advancement only after full payment or an explicit missed status.

The relationship is bidirectional: editing or deleting a linked Activity transaction recalculates its recurring occurrence and can move the template pointer back when an occurrence becomes unpaid. Prevent payments from exceeding the scheduled occurrence amount. Preserve audit and rollback behaviour.

### 7.3 Calendar, forecast and alerts

Calendar includes actual transactions, lending events and planned recurring occurrences. Planned events expose payment/SIP actions. Cash-flow forecasting combines unpaid one-time commitments and recurring occurrences over 30/60/90 days, uses liquid bank/Cash balances, includes expected income and outflows, excludes investment accounts from available cash, and shows upcoming/overdue alerts and projected negative-cash risk.

### 7.4 Current Next status

Payments & Recurring is a navigation placeholder. Next Activity does not yet implement linked recurring records or occurrence synchronisation.

## 8. Investments, Wealth and Liabilities

### 8.1 Investments

Preserve manually maintained holdings, investment type, invested amount, current valuation, gain/loss and percentage, SIP contribution recording, independent current-value updates and independent invested-total edits. A SIP contribution increases invested value and creates an Investment transaction. No live market dependency is required. Do not double-count a holding when presenting Wealth.

### 8.2 Wealth

Legacy net worth combines bank/Cash balances, manual assets, investment valuations and outstanding personal lending receivables, less outstanding liabilities. The breakdown must use one authoritative source for each asset and avoid duplicated holding values.

### 8.3 Liabilities and loan planning

Preserve liability type, name, outstanding amount, rate, EMI, remaining tenure, optional extra monthly and annual prepayment assumptions, estimated payoff time, interest saved and dated balance-history tracking against the projected schedule. The loan payoff calculation models monthly interest, EMI, monthly extra and annual extra. Preserve progress baseline and variance reporting.

Liabilities can link to an Expense recurring template for EMI. Preserve the relationship safely when either side is edited or deleted; avoid duplicate EMI reminders or orphaned links.

### 8.4 Current Next status

Investments and Wealth/Liabilities are navigation placeholders. No Next holdings, manual valuation, SIP, liability, payoff or net-worth calculation is implemented.

## 9. Budgets and Savings Goals

### 9.1 Budgets

Preserve monthly overall expense limits and category limits, actual spending from Expense transactions for the selected month, remaining/over-budget values, 80% near-limit warnings, 100% over-budget warnings, month selection and copy-previous-month behaviour that does not overwrite existing destination limits.

### 9.2 Savings Goals

Preserve goal name, target amount, saved amount, optional target date, planned monthly contribution, completion percentage, remaining amount, required monthly amount, estimated completion and actual-vs-plan status. Goals are planning records: changing saved progress must not silently move money or create transactions.

### 9.3 Current Next status

Budgets and Savings Goals are navigation placeholders. No Next implementation or parity tests exist.

## 10. Dashboard, Calendar, Reports and exports

### 10.1 Dashboard

Legacy Dashboard includes live-derived Financial Health, income/expense trends, wealth breakdown, upcoming payments, goals, budgets, investment, liability and personal lending widgets. Widget order/visibility preferences and collapsible sections are persisted locally. Dashboard figures must ultimately derive from the authoritative domain/ledger state, not hard-coded sample values.

Current Next Dashboard is a synthetic visual prototype. Its sample figures and activity are not connected to a financial ledger.

### 10.2 Calendar

Preserve month navigation, selected-day transaction detail, daily income/expense/investment totals, Lending events and planned recurring occurrences, including payment actions.

### 10.3 Reports and analytics

Preserve monthly income, expenses, investments and free surplus; monthly comparisons; category spending analysis; daily average spending; trend periods; smart observations; and PDF/CSV transaction reports. Transfers are excluded from income/expense totals. Distinguish savings rate (income less expenses divided by income) from free surplus (income less expenses and investments).

### 10.4 Current Next status

Calendar and Reports are navigation placeholders. Dashboard is not ledger-integrated.

## 11. Settings, backup and recovery

### 11.1 Local data

Preserve complete JSON export, import/restore with explicit replacement confirmation, invalid-file handling and explicit clear-data confirmation. Import/restore replaces local records and must be clearly distinguished from cloud operations.

### 11.2 Google Drive

Preserve connect/session handling, upload, automatic backup scheduling, manual backup, pending-upload flush, read-only inspection of available backups, latest-backup preview with record counts/timestamp, and separately confirmed restore.

The following actions are distinct and must remain explicit:
1. Keep local device records.
2. Restore cloud backup into this device (replaces this device's records).
3. Replace cloud backup with this device's records (replaces cloud copy).

Inspection is read-only. Preview does not restore. Reconnect must not silently restore or overwrite. Restore must not upload. A local export should be available before replacement. Failure must preserve local records and report the correct state.

### 11.3 Current Next status

Settings & Backups is a navigation placeholder. No Next JSON export/import, Google Drive connection, inspect/preview/restore or backup scheduling implementation exists. Do not connect Next to production backup services without separate approval and proven isolation.

## 12. Cross-module invariants

1. Record a financial event once; present it consistently in every relevant view without double counting.
2. Transfers are internal movements, not income or expenses.
3. Loan principal is not income; only interest actually received is income.
4. Lending Pool funding is an internal transfer; pool repayment adds principal plus interest, while interest remains separately classified.
5. Cash is a distinct wallet, not a bank account.
6. Historical records can remain visible without changing current balances when explicitly marked non-balance-affecting.
7. Editing/deleting a linked record must update dependent records atomically or roll back fully.
8. Deletion safeguards must check all dependent references, not only Activity transactions.
9. Forecasts must distinguish actual transactions from planned occurrences and must not silently create transactions.
10. Dashboard, reports, wealth and balances must derive from authoritative records and must reconcile to each other.
11. Backups/restores must be non-ambiguous, non-destructive until explicit confirmation, and isolated from production.
12. Preserve precision, date boundaries, historical fields, IDs and optional values through any future migration.

## 13. Required delivery and test sequence

Do not start by implementing screens independently. Establish the full legacy data/domain mapping and shared financial invariants first.

| Order | Workstream | Required evidence before module acceptance |
|---|---|---|
| 1 | Complete account/transaction ledger and compatibility model | Balance calculation parity, historical Cash, transfers, lending/pool effects, reconciliation and linked deletion tests |
| 2 | Full Data Health and audit | Every legacy check inventoried; review/duplicate workflow; linked event history; safe correction/rollback tests |
| 3 | Personal Lending and Lending Pool | Interest/date-boundary scenarios, partial principal, interest-only, partial/advance interest, pool funding/repayment, linked income, statements and account balance tests |
| 4 | Payments & Recurring | Frequency/end-date scenarios, partial payments, duplicate matching, SIP linking, pointer rollback, Calendar and forecast tests |
| 5 | Investments, Wealth and Liabilities | SIP/valuation/invested edits, net-worth reconciliation, payoff/extra payment and recurring EMI link tests |
| 6 | Budgets and Goals | Monthly/category totals, thresholds, copy-without-overwrite, goal plan and no-money-movement tests |
| 7 | Dashboard, Calendar, Reports and exports | Cross-module totals reconcile; planned vs actual; all report/export contents and date scopes tested |
| 8 | Settings and recovery | JSON round trip, malformed backup, Drive inspect/preview/restore/upload separation, failure/rollback and staging isolation tests |

The canonical feature IDs and roadmap sequence remain governed by the Product Roadmap. This dependency sequence is a technical parity prerequisite, not an unapproved change to the approved roadmap.

## 14. Open decisions and risk items

- **Outgoing balance handling (DEC-050 supersedes the earlier open item):** The user approved a date-effective warning and explicit confirmation before an ordinary Expense, Investment contribution or Transfer makes the source account negative. Future-dated transactions include previously recorded future activity through the candidate date; historical corrections remain recordable with confirmation. The legacy save path did not impose a general negative-balance rejection or future-date cutoff. Implementation remains incomplete until the assessment is wired into the transaction command/UI and exact staging scenarios pass.
- **Legacy account deletion protection:** Next currently checks transaction references, while legacy protects lending references too. Expand safeguards to every dependent record before acceptance.
- **Historical Cash:** Preserve both link-only and link-and-include behaviour; exact UI/ledger semantics and rollback scenarios require dedicated tests.
- **Lending interest:** Reproduce the legacy formula and saved historical due values exactly; do not replace with a different accrual convention.
- **Backup migration:** Next's current synthetic browser-local store is not a compatible replacement for legacy data or Drive backup. A complete mapping, versioning, import preview, migration and rollback plan is required before any real-data use.
- **Approval boundary:** No new financial rule, feature removal, deferral of agreed functionality, backend integration, production data access, infrastructure change, production deployment, merge or cutover is approved by this audit.

## 15. Completion definition

This audit completes the first source-level legacy capability inventory. It does **not** complete FM-01E, certify financial parity, approve scope reductions, or authorise implementation against real data.

Before a module can be accepted:
- Every legacy capability is classified Preserve / Improve / New / Change / Deferred.
- Change items have explicit user approval.
- Deferred items have a reason, dependency/revisit point and user acceptance.
- All Preserve/Improve behaviour is implemented.
- Financial invariants and linked-record tests pass.
- Cross-module regressions pass.
- The user tests the exact isolated staging preview.
- Documentation is reconciled before merge.
- The exact merge, deployment and post-merge verification evidence is recorded.

Production `main` remains the functional reference and must remain untouched unless the user separately authorises a production action.


### 6.6 New improvement: edit original loan principal (EN-P4-01)

The user identified that the legacy loan-details editor cannot change the original principal lent. Source inspection confirms that legacy `openEditLendingDetails` / `saveLendingDetails` edits borrower name, phone, purpose, monthly rate and notes, but not principal. Record this as a **New** My Money Next improvement, not as a missing legacy parity item.

The selected design allows principal correction while preserving repayment records and actual interest receipts. It requires cumulative-principal-repaid validation, a before/after outstanding-principal and balance/pool preview, correct handling of the loan's existing historical treatment, controlled recalculation of derived interest due, and atomic audit/ledger updates. The first slice keeps lending date, funding mode and source account unchanged. Full rules and acceptance scenarios are in [Personal Lending Design Notes](FM-01_PERSONAL_LENDING_DESIGN.md).

**Status:** Prioritised for design/documentation only under DEC-046. No application implementation is authorised yet.


## 6.7 FM-01E D1 schema and compatibility findings — 24 December 2026

The detailed source findings are recorded in [FM-01E D1 Schema, References, Import/Export and Date Audit](FM-01E_D1_SCHEMA_IMPORT_DATE_AUDIT.md). For Accounts/Transactions parity, preserve legacy Account and Transaction fields plus Cash historical-treatment, Recurring and Lending link metadata. Current Next interfaces do not yet model all of these fields. The legacy and Next account-deletion guards are both incomplete against the observed account-reference registry. Legacy JSON backup/import and CSV export behaviours are distinct contracts; date-only effective dates must not be conflated with UTC timestamps.

These are **Preserve** requirements and compatibility blockers, not permission to change financial behaviour. D1 is closed following PR #162 merge (49839e7f9a58627fc91c9125429f294e58818571). Source-level Lending/Pool precision rules are documented, the 17-case fixture matrix is classified and the nine-test reference oracle passed CI. This closes source discovery, not the wider FM-01E parity requirements.


## 6.8 DEC-050 implementation checkpoint — 24 December 2026

PR #170 merged as `bb580c4ef2f7d7064095b06262d57b6485a59cbc`, adding a pure date-effective balance assessment for outgoing ordinary transaction candidates. It reuses the D3 posting projection, includes previously recorded events on or before the candidate date, excludes the prior candidate version during edits, follows date-bucket same-day semantics and assesses transfers atomically. The pure result distinguishes ready, confirmation-required, review-required and invalid. It does not implement the save command or confirmation UI. DEC-056 authorises that separate staging integration in PR #171; preserve DEC-050 as an open parity requirement until the complete user-facing flow and remaining historical correction/import behaviour are integrated and tested.


### 6.9 DEC-050 transaction command/UI integration — 24 December 2026

PR #170 merged the pure date-effective assessment as bb580c4ef2f7d7064095b06262d57b6485a59cbc. DEC-056 authorised its integration into the staging Transactions/Activity command and confirmation UI in PR #171. Exact-head CI passed on `440e9325b1eba0a1505b7bed5e824f7e6e8055cd`; the user tested the runtime preview at https://ea9230b4.mymoney-staging.pages.dev (runtime commit `def2ac660134bdb5e5ff326da081d689059e18e7`) and confirmed the warning behaviour works. The exact PR head differs only by a test-only commit; an exact-head Pages deployment is not claimed. Preserve the existing source-record model, edit/delete safeguards, Cash historical treatment and audit events. Future-dated activity is evaluated only through the candidate date; the existing account summary remains today's balance. Keep DEC-050 open until historical correction/import behaviour and cross-module compatibility are validated.


## Personal Lending and Lending Pool projection status — 24 December 2026

The D1 source inventory remains the legacy behaviour reference. DEC-057 now authorises a pure Lending/Pool projection slice, currently in open PR #174. This is partial domain-foundation progress only: it does not deliver the Lending/Pool UI, save-command lifecycle, atomic persistence of repayment plus linked Income, recurring effects, account deletion/reference guards, exports, reports or full module parity. Do not mark Personal Lending or Lending Pool as complete. Exact-head CI is pending (the current head/run are tracked on PR #174); staging deployment and user acceptance for PR #174 remain pending.


## Personal Lending / Lending Pool partial staging checkpoint — 24 December 2026

PR #175 delivers the initial Next staging workspace. The user reports it is working but has some issues; individual issue details were not itemised and remain unresolved pending a reproducible defect-triage pass. This is not full parity acceptance.

Implemented: borrower search/status filters; loan creation and borrower-detail/rate editing; repayment create/edit/delete with linked interest Income updated atomically in the workspace commit; Account/Cash/Pool modes; projection-derived Pool balance; initial Pool funding/opening/adjustment/reconciliation creation; borrower/Pool CSV; audit event labels; backward-compatible optional browser-local Lending/Pool collections. Exact PR-head Actions run #241 passed on `1c61a8cab36d837d73c0b465172246c5d0f4e529`; exact preview deployment succeeded at `https://6b5106e5.mymoney-next-staging.pages.dev`.

Deferred/held: exact legacy interest position and carry-forward (including pending/prepaid/advance credit), ±5-day/month-end matching; borrower PDF and complete statements; Pool movement edit/delete and full audit lifecycle; date-specific reconciliation; all account-reference deletion guards; historical Cash include/exclude linked effects; complete module/cross-module and device acceptance. EN-P4-01 original-principal edit remains design-only. No feature is Completed and no financial behaviour has been redefined. Follow-up requires explicit issue reproduction and a separately scoped staging implementation.


## 16. Activity & Accounts runtime comparison follow-up — 24 December 2026

The detailed post-integration comparison is now recorded in [FM-01E Activity & Accounts Parity Audit](FM-01E_ACTIVITY_ACCOUNTS_PARITY_AUDIT.md), using legacy `main` `index.html` and Next `TransactionsWorkspace` at staging baseline `b3086f67f6d7f8ce6d28219a94032f445beffbfa`.

The audit confirms that PR #190 is merged and the initial Activity/Accounts presentation slice is implemented. It also confirms the source-level inventory is not sufficient to declare runtime parity: account deletion lacks Lending reference checks; balance/reconciliation views do not yet compose all approved Cash/Lending/Pool projections; historical unlinked Cash decisions are not available in Next; optional/null legacy record cases are not representable in the current store contract; Lending events and recurring-linked lifecycle are not integrated into Activity; Data Health and export contracts remain incomplete.

These are open Preserve/Improve requirements, not approved deferrals. Keep full JSON backup/import under FM-01J and reports under FM-01I. Do not connect real data or mark FM-01E complete.


## FM-01E current implementation reconciliation — 24 December 2026

The current Next staging baseline now includes the lossless optional/null Account/Transaction contract, current-source account-reference registry, unified account-balance projection and isolated synthetic test workspace through merged PRs #192 and #195. The user confirmed the merged staging app is working. Draft PR #197 restores historical unlinked Cash review in Next (Link only / Link and include / Leave unlinked, linked-interest atomicity, preview and audit); it is not merged or user-accepted yet. The remaining parity inventory is unchanged for linked Lending Activity/account-detail events, recurring lifecycle, broader Data Health findings, exports, full backup/import and cross-module/device regression. FM-01E remains In Progress.


## FM-01E-04 / FM-01E-05 current status — 24 December 2026

PR #197 has merged to `staging-next` at `8b6628d985e4a86b58a7ef536c26d7fb147632c9`, adding the historical Cash review decisions and atomic linked-interest/audit handling. PR #198 is draft and implements the next required parity slice: Lending principal disbursements and repayments in Activity/account detail, sourced from the canonical projection. Principal is not Income or Expense; linked interest remains one Income record; Lending Pool events stay in the Pool module. The PR is not merged and its exact-head automated checks, isolated Pages preview and iPhone acceptance remain pending. Recurring lifecycle, broader Data Health, exports and full FM-01E differential/regression acceptance remain open. FM-01E is In Progress.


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


## FM-01E latest staging reconciliation — 25 December 2026

The historical Cash review (PR #197 / FM-01E-04) and Lending principal Activity/account-detail events (PR #198 / FM-01E-05) are merged into `staging-next`. The user confirmed the post-merge staging check passed. Latest merge commit `0499a759128066e3898c3b29b49dd09356d2d2aa` deployed successfully to the isolated modern staging Pages project. This supersedes earlier draft/unmerged notes for PRs #197 and #198. No production `main`, Worker, D1, OAuth, Drive or real financial data changed.

FM-01E remains In Progress. Outstanding legacy parity includes differential account-balance/reconciliation breakdown tests, visible projection issue diagnostics, broader Data Health duplicate/reference/date/amount review, complete audit/export coverage, and recurring-linked lifecycle when canonical FM-01F records are available. The active issue-visibility slice is on `feat/fm01e-02-projection-issue-visibility`; it is diagnostic/presentation-only and has not yet passed exact-head CI or staging acceptance.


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

Draft PR #203: https://github.com/Ajay78/mymoney-app/pull/203. This test-only slice compares the workspace account-balance read model against the D1 legacy `accountBalanceBreakdown` oracle across mixed Income/Expense/Investment/unknown-kind activity, ordinary-account transfer legs, Lending principal/repayments, non-balance-affecting records, Account-funded Pool contributions, Cash opening dates, historical include/exclude, Cash adjustments, future activity and undated references. The test oracle now counts linked invalid-date transaction references before applying valid-date Cash exclusion, matching the exact legacy breakdown order.

**Approved exceptions are not mislabelled as parity:** DEC-054 explicitly requires atomic historical Cash-opening transfer treatment, which differs from the legacy breakdown's per-account treatment when one endpoint is a not-yet-open Cash Wallet. PR #198 also approved explicit Cash Wallet-funded Pool contributions as a two-sided Cash Wallet/Pool movement, while legacy account breakdown only counted Account-source Pool funds. Preserve both documented contracts; do not silently change financial behaviour.

PR #203 changes tests only; no application source, financial formula, source record, UI, schema, Worker, D1, OAuth, Drive, production configuration or production `main` is changed. Exact-head CI, Pages deployment and device acceptance are pending. FM-01E remains **In Progress**; FM-01F remains blocked pending remaining FM-01E gates or explicit deferral/acceptance.


## PR #203 exact-head verification checkpoint — 25 December 2026

The final PR head `08b10fcefff2eb8f86c5a4289a96af2edd33bad4` passed GitHub Actions run `51767907587`: TypeScript typecheck, ESLint, full unit tests and production build all succeeded. The exact same commit deployed successfully to the isolated `mymoney-staging` Pages project at https://13756230.mymoney-staging.pages.dev (deployment `13756230-7723-4375-bca6-7535422e45aa`). The earlier failed run exposed incorrect test expectations/fixture setup; these were corrected in the final head. No application source or financial behaviour changed. User iPhone/device review remains pending; PR #203 remains draft/open/unmerged. Browser automation has not been claimed as passed. Production `main`, Worker, D1, OAuth, Drive, API, production configuration and real financial data remain untouched.


## PR #203 merge reconciliation — 25 December 2026

This checkpoint supersedes earlier PR #203 draft/open/unmerged and pending-user-acceptance statements in this document. The user explicitly accepted the exact final docs-updated preview and then authorized merge. PR #203 is no longer draft: it was merged into `staging-next` only. Merge commit: `d8c8e4229f7b2a277e0edb9b36c81f287f104579`; final PR head: `608eb92766bc4b0c14f7bc53ce1db9d116bdecdb`. GitHub confirms the `staging-next` branch now points to the merge commit. Final exact-head CI (TypeScript, ESLint, unit tests, production build) passed, and the same final docs-updated head deployed successfully to isolated Pages preview `https://50e13ce8.mymoney-staging.pages.dev`; user staging acceptance: Passed. The PR changes tests only; no application behaviour or financial rules changed. The unrelated Cloudflare Worker build notification failures are not frontend CI failures and no Worker deployment was part of this PR. No production `main`, production Worker/D1/OAuth/Drive/API, production configuration, or real financial data was changed.

FM-01E remains **In Progress**. PR #203 closes only its broader legacy account-balance oracle test slice; it does not close complete cross-surface/device regression, remaining Data Health parity decisions, or full audit/export parity. Payment-commitment and recurring Data Health checks remain deferred until their canonical Next modules/collections exist. FM-01F remains blocked until all remaining FM-01E gates are closed or explicitly deferred/accepted. Preserve DEC-054 atomic historical Cash-opening transfer treatment and PR #198 explicit Cash Wallet-funded Pool movement as approved contracts/extensions, not strict legacy-oracle mismatches.

## FM-01E-09 — account deletion safety coverage — 25 December 2026

The current Next deletion guard is now covered at workspace level for the live transaction, Cash adjustment, reconciliation, Lending loan/repayment, Account-funded Pool and historical Cash-review reference families, including transfer destination and a conditional Cash-sourced Pool negative case. This is regression coverage only; the guard's existing block-on-reference policy is unchanged.

Recurring templates and one-time payment commitments remain a known legacy and Next integration gap: the pure registry can describe them, but Next does not yet hold these collections and the legacy delete guard does not check them. Keep this gap visible in the parity inventory; do not mark account deletion or FM-01E complete from this test slice.

## PR #205 exact-head verification — 25 December 2026

PR #205 is open as a draft against `staging-next`; no merge or production release is implied. Final head: `3ce241c30a4ca5aac50a00233e44b0294827da22`. GitHub Actions run #560 (ID `51771072665`) passed TypeScript typecheck, ESLint, all unit tests and production build. The exact same head deployed successfully to isolated Pages previews: `https://b901a8db.mymoney-staging.pages.dev` (deployment `b901a8db-d594-4cf7-a4b1-a79619df7062`) and `https://8e5700e5.mymoney-next-staging.pages.dev` (deployment `8e5700e5-5c3b-4e89-ae2b-1cd951d5c877`). The initial test attempts exposed test-selector ambiguity only; selectors were corrected and the final exact-head run is green. Two automatic Cloudflare Workers Builds checks for unrelated Worker services failed; they are separate from the frontend Actions workflow and Pages deployments. PR #205 changes only tests and documentation; no Worker source/configuration, D1, OAuth, Drive, production service, real data, app runtime or financial rule is changed. User staging acceptance and explicit merge approval remain pending.

## PR #205 staging acceptance — 25 December 2026

The user reviewed the exact-head isolated staging previews `https://3f1f73aa.mymoney-staging.pages.dev` and `https://a06dc675.mymoney-next-staging.pages.dev` and explicitly confirmed **Passed**. This closes the user staging/device acceptance gate for PR #205 head `718e1c64980fa06b0be2a21856faa514ff463089`. GitHub Actions run #564 passed typecheck, lint, unit tests and build; both Pages previews succeeded. The two unrelated Cloudflare Workers Builds checks failed and are not frontend or Pages failures. PR #205 remains open and unmerged; explicit merge authorization is still required. Production remains untouched. FM-01E remains In Progress; recurring-template and payment-commitment deletion-reference gaps remain open, and FM-01F remains blocked.


## PR #205 merge reconciliation — 25 December 2026

This entry supersedes the earlier PR #205 checkpoints above that describe the PR as draft/open/unmerged, staging acceptance pending, or explicit merge approval pending. The user reviewed the isolated staging previews and explicitly accepted them (**Passed**), then authorized merge. PR #205 was successfully merged into `staging-next` only. Final PR head: `08e76e3206fcf4ac01814fc30b5a1c51df860303`; merge commit: `2c88af501c81743c2b9efdaf1e48de5505cda1af`. GitHub confirms `staging-next` points to that merge commit. The PR adds workspace-level regression coverage for live account-deletion reference families and is test-only; it changes no runtime behaviour, financial rule, schema, persisted data, Worker, D1, OAuth, Drive, production service, or production `main`. The four GitHub Actions checks (TypeScript typecheck, ESLint, unit tests, production build) passed on the exact PR head. The two automatic Cloudflare Workers Builds failures were for separate Worker services and are not frontend Actions or Pages test failures. The accepted previews were `https://3f1f73aa.mymoney-staging.pages.dev` and `https://a06dc675.mymoney-next-staging.pages.dev`. The final documentation-updated head was separately deployed to the two Pages projects; its deployment state is tracked in the PR conversation and must not be conflated with the earlier accepted code preview.

Recurring-template and payment-commitment references remain unresolved until their canonical Next collections and linked workflows are integrated. FM-01E remains **In Progress**; FM-01F remains blocked. No production release is implied.


## Product transformation interpretation and Data Health deferral — 25 December 2026

The parity audit is a record of capabilities and financial behaviour, not a requirement to reproduce legacy presentation. For each audited capability, the target Next disposition must be explicit: Preserve, Improve, Enhance, Consolidate, Retire (only with explicit approval), or Defer (with reason/dependency/revisit milestone). The migration objective is to preserve financial intelligence and useful outcomes while materially improving information architecture, usability, visual design and cross-module experience. Legacy screens, navigation and technical limitations are not binding design constraints.

**Data Health:** the current Next Data Health implementation remains provisional. Full Data Health/Audit/Corrections is deferred until all dependent canonical Next modules and collections are deployed. Do not implement isolated payment/recurring findings or other partial parity patches in advance. At that point, refresh this source-level comparison and deliver a complete, coherent improved experience covering all relevant legacy checks, review states, duplicate decisions, historical Cash review, audit history, correction/navigation and linked-reference safeguards. No capability is retired by this deferral. Financial rules and historical data meaning remain unchanged unless separately approved.


## PR #207 merge reconciliation — 25 December 2026

PR #207 (product transformation roadmap refresh) is merged into `staging-next`. Final PR head: `35c664700e8c4ddaae37bcfca8f1d5242dba7fca`. Merge commit: `6000145f5a02eec3dd46ae17e9ca83efd28fefbb`. User reviewed the staging previews and explicitly accepted them (“Passed”), then authorised merge (“Merge”).

The merged documentation establishes **“Preserve the intelligence. Reinvent the experience.”**, the six capability dispositions (Preserve / Improve / Enhance / Consolidate / Retire with explicit approval / Defer with dependency and revisit milestone), the research/design-first module workflow, and dependency-aware sequencing without changing canonical FM-01E–FM-01K definitions. Full Data Health/Audit/Corrections remains deliberately deferred until all applicable canonical Next modules and record collections are deployed; the current Next slice is provisional.

PR #207 was documentation-only. No runtime code, financial rules, schema, persisted data, Worker, D1, OAuth, Drive, production configuration or production `main` changes were made. The two Pages preview deployments were still queued at the last direct deployment check; user acceptance was explicitly provided. The unrelated Cloudflare Worker build check for `docs-fm03-isolation-audit-2026-12-23` failed and is not a frontend test result. Do not describe it as a Pages or application failure. FM-01E remains In Progress and FM-01F implementation remains gated on FM-01E closeout.



## PR #208 / #209 merge reconciliation — 25 December 2026

PR #208's six-document product-direction reconciliation is merged to `staging-next` (head `ad7b3c5efaff89fd5f21be4748f3bcf98c2e5e01`; merge `aab3963687bc313be5d7848f03acc7818bbb1839`).

PR #209's FM-01E-10 integration test is merged to `staging-next` (head `db34c998bf3e69cbc5f6fc5be22d0d432a9dc7a6`; merge `50ab6c27f2ddfb8720b281d83443c74a9e3dc448`). It verifies the Activity surface includes Lending principal events, preserves linked interest as one ordinary Income event, exposes source details, and applies Lending type/account/minimum-amount filters. This closes a focused test gap, not full legacy parity or complete device regression.

Exact-head frontend CI and both exact-head Pages deployments succeeded. Separate Worker build notifications failed for unrelated Worker services and are not frontend/Pages failures. The user instructed both PRs to merge; no separate PR #209 staging “Passed” statement is claimed. No financial rule or runtime code changed. FM-01E remains In Progress; FM-01F remains gated. Production remains untouched.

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
