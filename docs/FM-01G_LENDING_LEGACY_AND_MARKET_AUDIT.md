# FM-01G Personal Lending — Legacy and Market Benchmark Audit

**Status:** Audit only; no feature implementation authorised by this document  
**Date:** 26 December 2026  
**Baseline:** `staging-next` after PR #239 merge (`16c29471157b35b2e46f8c60df68c7fa79317f8c`)  
**Legacy reference:** `main/index.html` at `c63bcd0cebf38544ae50e2ac38f7edeae6a7240f`  
**Scope:** Borrower loans, repayment lifecycle, interest position, Lending Pool, statements, mobile UX and integration semantics.

## 1. Executive summary

The Next lending module has a stronger canonical calculation boundary, more explicit Pool controls, a redesigned overview, reusable isolated test data, and substantially improved borrower PDF/CSV statements. It preserves the core legacy lending model: flexible repayments, simple monthly interest, anniversary matching, manual half-month overrides, interest-only receipts, partial principal returns, separate interest due/received, and distinct account/Cash/Pool posting.

However, the migration has several visible legacy-parity gaps and opportunities from specialist lending products. The most important gaps are not compound-interest calculators or fixed schedules. They are borrower-first organisation, a clear repayment preview, borrower-level portfolio insight, and controlled loan lifecycle actions. The module should remain purpose-built for irregular borrower-led repayments rather than becoming a generic EMI/loan-servicing system.

## 2. Legacy → Next parity review

| Area | Legacy baseline | Current Next baseline | Finding |
|---|---|---|---|
| Borrower organisation | Groups loans by borrower identity (name + normalized phone); shows borrower-level active/settled state and loan count | Filters/searches loan records and renders each loan as its own card | **Parity gap:** repeat borrowers can appear as separate cards. Restore borrower grouping with expandable loan rows while preserving per-loan calculations. |
| Flexible repayment | No mandatory instalment schedule; borrower-initiated partial or full repayments | Preserved | Keep. Do not add mandatory schedules or due dates. |
| Interest rules | Simple monthly interest; ±5-day anniversary window; special day-1 window; month-end clamping; manual 0.5-month override outside window | Canonical `lending-interest.ts` module and tests preserve these rules | **Parity retained and improved** through a shared domain helper. |
| Repayment guidance | Legacy suggests a starting month count outside the automatic window and shows a clear hint; previews due interest, pending position and remaining accrual | Next requires a manual month count when no automatic match is found, but the prior suggested-month helper and contextual preview are absent | **Parity gap:** restore an explicitly labelled suggestion (never auto-accept it) and a pre-save preview. |
| Interest position | Due snapshots, received interest, pending amount, advance credit, current accrual on remaining principal | Canonical position and overview/borrower metrics | **Parity retained.** Verify the same as-of date and rounding are used in cards, exports and Pool-linked records. |
| Pending-month insight | Legacy derives a pending-month equivalent in eligible cases | No corresponding helper/display found in Next | Candidate secondary insight; only show when mathematically meaningful (positive rate, no partial principal history, positive pending). |
| Borrower analytics | Legacy shows recovery rate, borrower count, active loans, received/pending interest and top outstanding borrowers | Next shows aggregate lent/recovered/outstanding and interest due/received/pending/advance credit/active loans | **Parity gap:** recovery rate and borrower ranking/count are missing. Add concise analytics, not a new navigation tab. |
| Loan deletion | Legacy allows deletion only when no repayments exist, with confirmation and audit/reversal behaviour | No equivalent delete-loan action found in Next UI | **Parity gap:** provide guarded deletion for loans without repayments; loans with repayments must use a separate, reviewed correction/closure path. |
| Repayment edit/delete | Legacy supports repayment correction and deletion with linked interest-income rollback | Next supports edit/delete and removes the linked interest-income transaction in the same workspace commit | Retained; preserve atomicity and regression coverage. |
| Statements | Legacy CSV/PDF with borrower totals, chronology, principal running balance, due/received interest and payment treatment | Next adds styled PDF, individual borrower CSV/PDF and all-borrowers PDF | **Next improvement.** Keep improving pagination, readable labels and data parity. |
| Lending Pool | Legacy opening balance, funds, adjustments, reconciliation and CSV ledger | Next adds edit/delete for manual funding/adjustments, date-specific reconciliation and audit coverage | **Next improvement**, with remaining rollback/integration safeguards still to be tested. |

## 3. Market benchmark

The comparison uses public product documentation and App Store feature disclosures, not hands-on testing of competitor apps. “Leading” means useful product reference points, not a claim that every product is a market leader.

### Wallet by BudgetBakers — mainstream personal-finance benchmark
- Supports lent and borrowed personal debts, due dates and reminders, repayment records, remaining balance, active/closed history, editing, deletion and forgiving a debt.
- Can associate a debt with a transaction/account record.
- Important limitation: its own help article says the Debt feature is not available on iOS or Web; the documented workflow is Android-focused.
- **Lesson for My Money:** optional expected-return date, gentle reminder, deliberate forgiveness/closure, and clear active/closed history are useful. Do not make a due date mandatory.

Sources: [Wallet — Setting up Debts and Loans](https://help.budgetbakers.com/wallet/a/setting-up-debts-and-loans-7149520322706).

### MoneyFlux — modern commitments workflow reference
- Supports both lending and borrowing, optional due dates, open-ended loans without false overdue status, progress bars, quick 25%/50%/full repayment actions, and linking an existing transaction rather than recording it twice.
- Supports forgiveness as a deliberate close-out while retaining history; it can optionally record a write-off as an expense.
- Its public article is vendor-authored product guidance, so treat these as design patterns rather than independently verified performance claims.
- **Lesson for My Money:** transaction linking and clear progress are high-value; forgiveness must be explicit, auditable and must not silently alter bank/Cash balances.

Source: [MoneyFlux — Keep Track of Money Lent to Friends](https://moneyflux.app/blog/track-money-you-lent-to-friends/).

### YNAB — accounting and debt-model reference
- YNAB's guidance for money lent to friends/family is a workaround: scheduled transactions for expected regular receipts or a tracking asset account for longer-term loans. It explicitly cautions against using its loan planner for money owed to you.
- **Lesson for My Money:** My Money's dedicated borrower-led module is a genuine strength. Preserve receivable semantics and never model principal returned as income or confuse a receivable with a liability loan.

Sources: [YNAB — Tracking Loans to Family and Friends](https://support.ynab.com/en_us/tracking-loans-to-family-and-friends-rkOkPvYPgx), [YNAB — Account Types](https://support.ynab.com/en_us/account-types-an-overview-BkmGM0qCq).

### LendWise — specialist IOU/lending benchmark
- Public App Store listing describes daily/monthly/yearly interest, partial repayments, due-date reminders, WhatsApp/SMS/call reminders, receipt attachments, archive/restore, PDF/CSV export, multi-currency and multilingual support.
- It is a specialist app with a small public rating sample; use it as a feature reference, not as proof of broad market leadership.
- **Lesson for My Money:** receipt/document attachments and borrower-friendly reminder/share actions may add value later, but should follow core parity and privacy design.

Source: [LendWise — App Store listing](https://apps.apple.com/in/app/lendwise-money-tracker/id6764729120).

### Spendigo — India-focused product reference
- Public feature page describes friend-wise lent/borrowed balances, partial repayments, full history and optional settlement reminders.
- **Lesson for My Money:** simple friend-wise outstanding and reminders are familiar expectations in the Indian personal-finance context.

Source: [Spendigo — Features](https://spendigo.in/features).

## 4. Prioritised gap list

### P0 — restore parity and reduce daily friction
1. **Borrower-first grouping:** group multiple loans under one borrower (stable identity using normalized name + phone where available); show borrower total outstanding, pending interest, active/settled status and loan count. Expand to individual loan cards.
2. **Repayment preview:** show automatic anniversary match or a suggested manual month count, clearly labelled as a suggestion; preview principal after payment, interest due snapshot, actual interest entered, pending/advance credit after payment, and the resulting outstanding principal. Never silently choose an out-of-window month count.
3. **Restore concise analytics:** principal recovery rate, borrower count, active loan count, and top outstanding borrowers. Keep secondary metrics collapsible to avoid crowding the mobile overview.
4. **Guarded loan deletion:** allow deletion only when no repayments or dependent linked records exist, with explicit impact preview, atomic rollback and audit. Otherwise block and explain the safe correction path.

### P1 — modern workflow improvements
5. **Optional expected-return date and reminders:** entirely optional; no date means open-ended, never overdue. Reminders are local to the user unless a future explicit sharing action is approved.
6. **Transaction-to-loan linking:** convert an existing eligible transaction into a loan or link an existing repayment without creating a duplicate balance movement. Show a clear “link only” versus “link and include” decision where historical records are involved.
7. **Quick repayment amounts:** 25%, 50%, remaining principal/full-settlement shortcuts, always editable before save. Keep interest entry separate from principal.
8. **Forgive/write-off workflow:** preserve history and require explicit confirmation; optionally post a write-off expense only after separate product/accounting design and approval. Never silently change cash or account balances.
9. **Receipts and supporting evidence:** optional receipt/document attachment per loan or repayment, with clear storage, backup and privacy boundaries.

### P2 — later differentiation
10. Borrower-facing shareable payment/statement reminder text (WhatsApp/share sheet only after explicit user action; never auto-contact a borrower).
11. More flexible interest conventions only if real user demand exists. Do not add compound, daily, weekly or annual compounding merely to match competitor feature checklists.
12. Multi-currency only if My Money's broader account/transaction model supports it end-to-end; do not bolt it onto Lending alone.

## 5. Recommended next delivery sequence

1. Complete a focused P0 design and edge-case audit, especially borrower identity/grouping and linked transaction semantics.
2. Implement P0 as one cohesive borrower-workflow batch on a new branch from `staging-next`.
3. Add domain/component/integration regression, including legacy fixtures and linked Account/Cash/Pool effects.
4. Verify exact-head CI and isolated Pages deployment.
5. Give the user a short iPhone test with synthetic lending data.
6. Reconcile roadmap, feature register and enhancement backlog in the same PR.

## 6. Non-negotiable boundaries

- Preserve DEC-020 interest rules, simple monthly calculation, ±5-day matching, first-of-month exception, month-end clamping and manual half-month overrides.
- No fixed repayment schedule or mandatory due date.
- Principal returned is not income; only actual interest received is linked as Income.
- Preserve Account, Cash Wallet and Lending Pool posting semantics, historical treatment and strict Pool non-negative guards.
- Never double-count a linked transaction.
- No original-principal editing until its separately approval-gated design is reviewed.
- No backend, Worker, D1, OAuth, Drive, production `main`, production deployment or real user-data changes.
- This document is an audit/recommendation only. No P0/P1/P2 feature implementation is authorised by it.


## Post-implementation reconciliation — 26 December 2026

This section supersedes the original P0 gap list and recommended delivery sequence above as the current FM-01G audit result. The original findings were used to guide the staging implementation; they must not be read as still-open defects after the following merged work.

### P0 parity findings resolved on staging-next

- **Borrower-first organisation and analytics:** PR #241 groups repeat loans by canonical borrower identity (normalized name + phone), adds borrower-level outstanding/pending-interest summaries, borrower count and principal recovery rate, and retains per-loan histories.
- **Guided repayment:** PR #241 adds optional elapsed-month suggestions outside the anniversary window, an interest-due preview, editable 25%/50%/full-principal shortcuts, explicit Principal only / Interest only / Both modes, and a pre-save receipt/principal review. Suggestions remain user-applied; no interest or posting rule changed.
- **Borrower activity and settlement:** PR #241 adds a collapsed chronological activity timeline with principal/interest split and running principal balance, and distinguishes principal recovered with interest pending from fully settled.
- **Guarded loan deletion:** PR #242 blocks deletion when repayments or linked transaction records remain, previews the borrower/principal/date/funding source and derived-history impact, and uses the audited workspace mutation path.
- **Consolidated statements:** PR #243 keeps running principal balances separate per canonical borrower identity, adds the Borrower CSV column and borrower names to PDF activity rows.
- **Lending Pool lifecycle/integrity:** PRs #239 and #241 provide audited manual funding/adjustment edit-delete, date-specific informational reconciliation, opening-baseline correction preview/confirmation, additive opening-balance semantics and corrected Pool CSV. PR #243 evaluates the post-delete projected Pool balance across all dated movements, including pre-opening-baseline movements, and fails closed when the projection is negative or unavailable.

### Verification evidence

- PR #239 exact head `c583cbb85d9a714745910bd4efea9683532813f4`: GitHub Actions run `51964224783` passed.
- PR #241 exact head `c8a55c256e1ace754025715387ceb694f13ee406`: run `51974549831` passed.
- PR #242 exact head `889deb3b00f595b68a364e0e01476777a378dc56`: run `51975391912` passed.
- PR #243 accepted feature head `21008a0720c769f7993847fdca802c4f17842cef`: run `51977708191` passed. Reconciled commit `0ec818c0c234d7b0b5d66081d896588e29ea478f` retained the same feature tree and independently passed run `51978357169`.
- PR #243 merge commit `9120bc05dbb547784380ceab5c5a9ab793a18423` deployed successfully to the isolated Pages preview `https://db873c05.mymoney-staging.pages.dev`.
- Latest documentation-only staging commit `9c522300e52f158106e32f51fb32cdb49b38e3ee` deployed successfully to `https://f3b5554b.mymoney-staging.pages.dev`; build and deploy stages both succeeded.

### User acceptance and remaining boundaries

The user accepted the phase-1 interest/repayment calculations, borrower-first workflow and repayment refinement, activity timeline/settlement clarity, Lending Pool activity/reconciliation and opening-balance/CSV corrections, guarded loan deletion, and the consolidated borrower statement/Pool deletion safeguards on iPhone staging. The statement export was also explicitly confirmed working.

The audit found **no remaining P0 parity blocker within the approved FM-01G staging scope**. Optional ideas remain deferred and are not completion blockers: expected-return dates/reminders, additional transaction-linking workflows, forgiveness/write-off, receipt attachments, borrower-facing share text, alternative interest conventions and multi-currency.

FM-01G remains **In Progress at programme level** because production `main` merge, production deployment and post-release verification have not been authorised or performed. The current `main` head remains `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`; production, Worker, D1, OAuth, Drive and real financial data remain untouched. An earlier separate Worker build reported Failed / Not deployed; this FM-01G batch changed no Worker code and made no Worker deployment.

The original PR #240 audit branch was based on the earlier PR #239 baseline. Its P0 findings are now resolved by PRs #241–#243; do not merge its original draft unchanged. This reconciliation records the actual delivered outcome without authorising optional features or production release.
