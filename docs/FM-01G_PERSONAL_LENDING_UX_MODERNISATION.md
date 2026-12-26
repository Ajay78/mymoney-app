# My Money Next — Personal Lending UX Modernisation

**Status:** Staging implementation merged and user-accepted; programme-level FM-01G remains In Progress pending separately authorised production release and post-release verification.  
**Date:** 26 December 2026  
**Scope:** Visual and interaction-hierarchy alignment only; no new financial capability or rule change.  
**Base:** Current `staging-next`; PRs #239–#243 are integrated as recorded in the audit closeout below.  
**User direction:** Bring Personal Lending and Lending Pool into the same experience as the modern Dashboard, Activity and Accounts screens.

## 1. Purpose

The current Personal Lending workspace is functional but visually disconnected from the newer Home, Activity and Accounts experience. It uses an older green hero, compact legacy-style cards and a local Back-to-More action that competes with the shared app navigation.

This slice applies the shared My Money visual language and improves information hierarchy while preserving every existing lending workflow and financial behaviour. It is not a declaration that FM-01G is complete and does not reorder the canonical FM-01E–FM-01K programme.

## 2. Design contract

Use the workspace-backed Dashboard and the integrated Activity / Accounts routes as the visual reference:

- Warm off-white page canvas, deep navy primary surfaces, restrained lime accent, muted slate text and subtle neutral borders.
- Shared typography, compact spacing, restrained radii, clear numeric hierarchy and consistent control states.
- The one shared App shell remains the owner of the brand header, sidebar and Home / Activity / Accounts / More navigation. Lending must not introduce a second global header or a separate primary-navigation system.
- Local Borrowers / Lending Pool tabs are allowed because they switch views within this module; they are not global tabs.
- Mobile-first layouts must avoid clipped amounts, horizontal overflow, inaccessible dialogs and controls hidden behind the fixed navigation.

## 3. Information hierarchy

### Lending overview

1. Page introduction and primary **New loan** action.
2. A single navy overview surface showing total principal outstanding as the primary figure and the available Lending Pool as a clearly separate secondary figure/action.
3. Four concise supporting metrics: principal lent, principal recovered, interest received and active loans.
4. Local Borrowers / Lending Pool switch.
5. Borrower search, Active / All / Settled filters and compact loan cards.

The Lending Pool remains separate from bank accounts and Cash Wallet. The overview must not imply that Pool funds are ordinary spendable account cash.

### Borrower cards

Retain the existing borrower identity, contact/purpose context, status, outstanding principal, original principal, interest received, lending date, funding mode and rate. Keep Edit details, Repayment, Export CSV, Delete (only when no repayments exist), and expandable repayment history available. Improve visual grouping and tap targets without removing actions or changing their permission/availability rules.

### Lending Pool

Retain the existing Pool balance breakdown, Add funds, opening balance, adjustment, reconciliation, activity history, reconciliation history and CSV export. Use the same surfaces, labels, controls and responsive rules as the rest of My Money. Keep reconciliation as a snapshot only.

### Dialogs

Keep existing loan, repayment, funding, opening-balance, adjustment and reconciliation forms and their validation. Match shared control styling and use a mobile bottom sheet with safe-area padding. Preserve visible error and explanatory states.

## 4. Financial and functional invariants — unchanged

- Original principal is not editable in this slice; EN-P4-01 remains a separately documented design-only proposal.
- Monthly simple-interest calculations, elapsed-month matching, ±5-day anniversary tolerance and manual 0.5-month entry remain unchanged.
- Principal and interest remain separate; principal is not Income.
- Only interest actually received is linked to an Income transaction, exactly once.
- Repayment create/edit/delete remains an atomic update of the loan record and its linked interest Income.
- Account, Cash Wallet and Lending Pool source/receiving modes retain their existing semantics.
- Lending Pool over-lending and reductions remain strictly blocked; no DEC-050 warning-and-confirm path is added to Pool operations.
- Historical/non-balance-affecting treatment remains unchanged.
- Account and Pool balances continue to derive from canonical source records and approved projections; no persisted postings or duplicate transaction ledger is introduced.
- No source records, formulas, dates, rounding, account links, interest snapshots, exports or audit semantics are changed by a visual refactor.

## 5. Earlier implementation and parity audit

The following earlier PRs were reviewed before this slice:

- **PR #174:** pure Lending / Pool projection foundation. Retains deterministic read-only account and Pool effects, linked-interest matching and malformed-record issues.
- **PR #175:** Personal Lending / Pool workspace integration. Provides borrower search and Active / All / Settled filters, loan and repayment forms, linked Income updates, Pool funding/opening/adjustment/reconciliation, audit labels and CSV exports. It explicitly leaves interest-position carry-forward, PDF statements, Pool edit/delete, complete audit lifecycle and full account-reference safeguards open.
- **PR #192:** lossless workspace contracts and reference registry; this branch inherits its open dependency and does not change those contracts.
- **PR #193:** synthetic test workspace fixtures; it is not a comprehensive Lending acceptance suite and is not included in this branch.
- **PR #194:** unified read-only account balance projection; this branch is stacked on its current draft head and does not alter its calculations.

The implementation baseline and known limitations are recorded in the PR #175 body, `FM-01E_ACTIVITY_ACCOUNTS_PARITY_AUDIT.md`, `LEGACY_FEATURE_PARITY_AUDIT_2026-12-24.md` and `FM-01_PR_HISTORY_AUDIT.md`.

## 6. Explicitly out of scope / still open

This UI alignment does not close these existing parity gaps:

- Full interest position, unpaid-interest carry-forward and advance-credit parity.
- Borrower PDF and complete chronological statement.
- Pool funding / adjustment edit-delete, complete audit lifecycle and date-specific reconciliation.
- Complete account-reference deletion safeguards across all Lending / Pool records.
- Historical Cash include/exclude review and linked-interest handling.
- Full legacy Data Health and duplicate review.
- Original-principal editing (EN-P4-01) and any recalculation of interest due.
- Full iPhone Safari, Home Screen shortcut, desktop, narrow-width and accessibility acceptance.

These remain open obligations or separately sequenced work; this UI-only slice must not relabel them as completed or silently defer them.

## 7. Acceptance gates

- Exact-head TypeScript, ESLint, unit/component tests and production build pass.
- Exact-head deployment to the isolated `mymoney-next-staging` Pages project.
- Browser verification confirms the shared shell, overview hierarchy, both local views, every existing action and dialog, Pool warning/reconciliation states, and no record mutation during inspection.
- Responsive review at 320–430px, tablet and desktop; verify long INR values, zoom/text scaling, safe-area clearance, keyboard/focus and screen-reader labels.
- Cross-module regression confirms Activity, Accounts, Dashboard, account balances, Lending Pool and linked interest remain unchanged.
- User reviews the exact staging preview. Preview success is not merge approval.
- PR remains open/unmerged until explicit user approval. No production `main`, real financial data, Worker, D1, OAuth, Drive or Cloudflare configuration changes.

## 8. Implementation record

- Branch: `feat/fm01g-lending-ux-modernisation`
- Initial base: PR #194 head `7809128dabf405598204c8ebdbd7c0d31f0f2df1`
- First UI commits:
  - `8c951a3f88ceb881861d1b270d81dbf4c1f2d372` — Lending overview hierarchy and summary figures.
  - `440d818d4d1737493d7e147db9d3418ee5e98404` — use shared App navigation rather than a Lending-local Back-to-More control.
  - `fdecd94e447913d9c4fb0c39a550aee764b74894` — align Lending surfaces and responsive styling with the shared design language.
- Added Pool activity and reconciliation empty states after the first read-only browser smoke test identified blank sections.
- Added component tests for the new overview hierarchy, source-data immutability and both Pool empty states.
- Final branch head `7dce34fe8ba9eff7bd8e7fca7bc6088d8ca2a7f3` deployed to the isolated Cloudflare Pages project `mymoney-next-staging` as deployment `445568bd-50f5-4b03-bc01-1693af35a067`; build and deploy stages both succeeded. Preview: `https://feat-fm01g-lending-ux-modern.mymoney-next-staging.pages.dev`.
- The Pages build runs `npm run build` (TypeScript project build plus Vite production build) and passed on that exact head. GitHub Actions workflow/status checks are not present for this stacked PR head; the new Vitest component tests have been added but are not yet verified as executed.
- The read-only browser smoke test passed the main hierarchy/navigation/search/filter checks on the preceding implementation head and found the two empty-state issues; those are fixed in the final deployed head but have not yet been browser rechecked.
- User iPhone Safari/Home Screen, desktop and accessibility review: pending.


## User review follow-up — four shared-shell gaps — 24 December 2026

After the first Lending preview, the user identified:
1. New loan and Add funds forms did not match the standard design system.
2. Pages opened from More were not being represented correctly in shared navigation.
3. Dark mode was not applied outside Dashboard.
4. Dashboard Customise did not include all modules.

These are treated as cross-cutting architecture corrections rather than Personal Lending-only polish. PR #196 (feat/shared-shell-theme-customise-consistency), stacked on PR #195, adopts shared Dialog/Button/field components for Lending forms, section URL/history and active More navigation, App-owned global appearance, and customisable Dashboard shortcuts for all More modules. The full scope and acceptance gates are in [APP_SHELL_THEME_CUSTOMISATION_UX.md](APP_SHELL_THEME_CUSTOMISATION_UX.md). This does not change Lending financial behaviour or close existing PR #175 parity gaps. Exact-head verification and user acceptance remain pending.


## Consolidated Lending review follow-through — 24 December 2026

The Borrowers list now defaults to **All** so settled loans remain visible alongside active loans; the Active and Settled filters remain available. A component regression test verifies that a fully repaid loan appears in the default view with its Settled status. This is a presentation/default-filter choice only; repayment, outstanding-principal and interest calculations are unchanged. The code is included in consolidated PR #195; exact-head verification remains pending.


## Consolidated source/test verification — 24 December 2026

Exact code/test head `bf577bd5bff4aa18942e347c42b771abaeb34dd7` passed GitHub Actions run `51600517102` (TypeScript, ESLint, all unit tests and production build). This includes the settled-loan default-All regression and shared-dialog/component tests. Isolated `mymoney-next-staging` deployment, manual responsive/theme checks and user iPhone acceptance remain pending; no merge or production release is implied.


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


## Guided repayment refinement — PR #241 follow-up (26 December 2026)

The repayment form is being reorganised around the actual decision the user makes: whether principal, interest, or both were received. This is a presentation/workflow change only.

- Principal only, Interest only and Both are explicit modes. The chosen mode controls input visibility; saved repayment fields remain the existing principal and interest amounts.
- A live review shows principal received, interest received, total cash received and projected remaining principal. The projection restores the original repayment principal while editing an existing record, avoiding double-counting.
- Interest due remains a separate informational calculation; only interest actually received is posted as income.
- Interest-only repayments do not require a month override because no principal is being used for an interest-due calculation.
- Validation messages identify the failing field/rule instead of using one combined message.
- Historical balance treatment is tucked under Advanced options but remains the same persisted flag and accounting behaviour.
- UI uses theme tokens and responsive layout for dark mode and narrow screens.

Financial invariants preserved: simple monthly interest; existing anniversary matching and explicit 0.5-month overrides for principal repayments; no compound interest or fixed instalments; principal is not income; actual interest received is income; account/Cash/Pool posting semantics, historical handling, and Pool safeguards unchanged. Editing a repayment continues to replace the same record and its system-managed interest transaction.

Verification pending: exact-head CI, fresh isolated staging deployment, then user acceptance on iPhone. This refinement does not authorize production, Worker, D1, OAuth, Drive or real-data changes.


## Borrower activity timeline and settlement review — PR #241 follow-up (26 December 2026)

Each loan card now offers a collapsed chronological activity timeline:
- Initial principal lent is the opening event.
- Repayments are sorted oldest to newest, showing principal, interest, total received and principal remaining after each event.
- Existing repayment edit/delete actions remain available in the timeline.
- Timeline is collapsed by default to avoid making borrower cards excessively long.

Settlement wording:
- Active: principal remains outstanding.
- Principal recovered: principal is zero, but interest remains pending.
- Settled: principal is zero and there is no current interest pending.

This does not create a new closure/forgiveness action or alter any saved record. Any future write-off or forgiveness workflow requires explicit approval of its financial and audit semantics. Existing simple-interest, half-month, historical-record, account/Cash/Pool and balance rules remain unchanged.

Verification pending: exact-head automated CI, Worker build and isolated staging preview, followed by user iPhone acceptance.


Acceptance: User passed the iPhone staging test on 26 December 2026. Exact-head commit `f25a76df` passed TypeScript, ESLint, unit tests and production build; isolated Cloudflare Pages preview deployed successfully. PR #241 remains open/unmerged to `staging-next`; production remains untouched.


## Lending Pool activity and reconciliation review — PR #241 follow-up

- Pool activity includes the opening-balance baseline and groups movements by effective date.
- Each date group displays the end-of-day balance from the canonical date-specific Pool projection. It is a checkpoint for the whole date, not a per-row running balance; same-day movements are included together.
- Reconciliation history explicitly distinguishes Matched, Surplus counted and Shortfall counted, and shows counted balance, calculated balance and signed variance.
- Reconciliation remains informational only. No automatic adjustment or source-record mutation occurs.
- Funding, adjustment, lending and repayment posting semantics, strict no-negative Pool safeguards, Cash Wallet linkage and audit lifecycle remain unchanged.
- Regression covers opening-balance visibility and all reconciliation result states. Exact-head CI, isolated preview and user acceptance remain required.

### Device acceptance — 26 Dec 2026
The user tested the Lending Pool opening baseline, dated activity checkpoints, and reconciliation matched/surplus/shortfall presentation on iPhone and replied “Passed”. This is staging device acceptance only; PR #241 remains unmerged pending explicit merge approval.


## Lending Pool opening-baseline correction safety — PR #241 follow-up

The opening-balance form now distinguishes initial setup from correction of an existing baseline. When a baseline exists, the form previews the current calculated Pool balance and the proposed balance using the candidate amount and effective date. Saving requires explicit confirmation showing old/new effective dates and the number of reconciliation snapshots from the affected date range. Cancellation performs no write. Confirmation retains the baseline record identity and uses the existing audited workspace update path.

Reconciliation snapshots are historical records: their originally counted/calculated/difference values are not rewritten or recalculated when the baseline is corrected. The confirmation states this clearly. The model remains one current opening-baseline record; a multi-version baseline ledger and delete/rollback UI are not introduced in this slice. Pool posting semantics, source records, no-negative safeguards and account/Cash linkage are unchanged. Regression covers accepted correction, cancellation and snapshot preservation. Exact-head CI, isolated preview and iPhone acceptance remain pending.


## Lending Pool CSV export correction — PR #241 follow-up

The Pool CSV now preserves negative numeric outflows as numbers (formula-injection protection is applied to text cells, not numeric values). Movements are sorted chronologically, with the canonical end-of-day Pool balance shown for each dated event. Repayment cash inflow is shown as total amount with principal and interest split into separate columns. Reconciliation snapshots have blank movement amount and distinct counted, calculated and variance columns. UTF-8 BOM, CRLF line endings, quoted text and formula protection for text are retained. No Pool accounting or balance rules changed. Regression tests cover signed numeric values, formula-like text and reconciliation fields. Await exact-head CI, isolated preview and iPhone acceptance.


## Lending Pool opening balance is additive — PR #241 follow-up

The user reported that adding ₹20,000 through Add funds and then setting a ₹15,000 opening balance resulted in ₹15,000 instead of the expected ₹35,000. Root cause: the projection used the opening date as a lower boundary for all Pool movements, silently excluding earlier funding and other Pool activity.

Corrected model: the dedicated opening amount is an additional starting amount that becomes active on its effective date. Every dated Pool movement remains cumulative regardless of whether it occurred before or after that date: funding, principal lent, principal repaid, interest received and adjustments. The projection still respects the as-of date, so future movements are not included early. Replacing an existing opening amount continues to use the guarded correction flow; historical reconciliation snapshots remain immutable. No existing records are rewritten and no bank/Cash account or Pool posting amounts are otherwise changed.

Regression coverage includes the reported ₹20,000 + ₹15,000 = ₹35,000 scenario and pre-opening-date lending/funding/adjustments. Exact-head CI run `51974342190` passed TypeScript, ESLint, unit tests and production build on `9dd53eb13e0fbf2c9a9a588550784d105cfd712`; isolated preview deployed at `https://bfeaca07.mymoney-next-staging.pages.dev/?testData=1`. Await user iPhone acceptance. This is a financial projection semantics correction approved by the user for the staging branch only; production remains untouched.


## Guarded loan deletion — follow-up after PR #241 (26 December 2026)

The current UI already limits the Delete action to loans without repayments. This follow-up closes the remaining safety gap by checking for linked transaction records before deletion and refusing to proceed when dependencies remain. The confirmation preview identifies borrower, principal, lending date and funding source, and explains that lending history, borrower totals, calculated balances and reports will be recomputed from remaining records; Pool-funded loans explicitly disclose Pool projection recalculation. The update continues through the shared audited lending-record save path and does not create a bank/Cash posting.

Regression tests cover eligible loans, repayment-history blocking, orphaned linked-transaction blocking and unrelated records. Implementation is in progress; exact-head CI, isolated preview and iPhone acceptance are pending. No production services or real data are touched.


## Consolidated borrower statement balance correction — follow-up batch (26 December 2026)

The consolidated "All Borrowers" statement previously calculated one running principal balance across every borrower. This made the ledger balance on one borrower's row include principal belonging to other borrowers, even though the borrower summary and individual loan balances were separate.

The statement builder now keys running principal by the canonical borrower identity (normalized name plus normalized phone), so repeat loans for the same borrower share one running balance while different borrowers remain independent. The CSV ledger now includes an explicit Borrower column; the PDF activity description includes the borrower name beside each event. Interest totals and the underlying lending records are unchanged.

Regression coverage includes multiple borrowers, repeat loans for one borrower and CSV column presence. Exact-head CI and isolated staging preview remain pending. This change is being stacked on PR #242; PR #242 itself remains unmerged and production is untouched.


## Additive opening-balance Pool deletion guard — 26 December 2026

The Pool activity deletion guard previously treated movements dated before the dedicated opening-balance date as if they were outside the opening baseline. That contradicted the accepted additive opening-balance rule: all dated funding, lending, repayments, interest and adjustments contribute to the current Pool projection, irrespective of whether they predate the baseline date. A pre-baseline funding deletion could therefore bypass the negative-balance guard and leave the Pool projection negative. The guard now evaluates the projected balance after removing the signed movement, without an opening-date cutoff. It also blocks deletion when the current Pool projection is unavailable. Regression coverage includes the ₹20,000 pre-baseline funding + ₹15,000 opening balance example and negative/unavailable outcomes. No posting values or accounting semantics are changed; only an unsafe delete is prevented.


### FM-01G reconciliation and merge status — 26 December 2026
PR #242 and PR #243 are merged into `staging-next`. PR #243 was reconciled on top of the PR #242 target state, retaining the guarded loan-deletion domain/UI behaviour while applying borrower-specific consolidated statement balances, borrower identification in CSV/PDF exports, and the additive Pool movement deletion guard. The reconciled feature tree is identical to the exact-head tree that passed TypeScript, ESLint, unit tests and production build on `21008a0720c769f7993847fdca802c4f17842cef`; the user had already accepted the feature on iPhone staging. The Pages preview for reconciliation commit `0ec818c0c234d7b0b5d66081d896588e29ea478f` completed successfully at `https://a94dad19.mymoney-staging.pages.dev`. The post-merge `staging-next` Pages deployment for `9120bc05dbb547784380ceab5c5a9ab793a18423` was queued at the time of this update. A Cloudflare Worker build for the earlier feature head reported Failed / Not deployed; no Worker deployment occurred and no backend or Worker code was changed by this batch. Production `main`, Worker, D1, OAuth, Drive and real financial data remain untouched. FM-01G remains In Progress; do not mark the module complete until the remaining roadmap and integration/release checks are reviewed.


## FM-01G staging delivery audit and closeout — 26 December 2026

This status supersedes earlier paragraphs in this document that describe PR #241, #242 or #243 as open, pending CI, pending preview or awaiting user acceptance.

- PR #239 merged to `staging-next` as `16c29471157b35b2e46f8c60df68c7fa79317f8c`; canonical interest-position/repayment and borrower statement/Pool lifecycle work passed exact-head CI run `51964224783`. User accepted phase-1 calculations on iPhone and confirmed statement export working.
- PR #241 merged as `9c8edb0322f5090edc76d33c3942a895adc7454b`; exact-head run `51974549831` passed. Borrower-first workflow, guided repayment, activity/settlement, Pool activity/reconciliation, opening-balance correction, CSV and additive opening-balance semantics were accepted on staging.
- PR #242 merged as `da2fd741591cf51437e5a4aaad31624437bb272a`; exact-head run `51975391912` passed. Loan deletion now fails closed for repayment history or linked transactions and provides an impact preview through the audited mutation path.
- PR #243 merged as `9120bc05dbb547784380ceab5c5a9ab793a18423`; accepted feature tree and reconciled tree passed runs `51977708191` and `51978357169`. The merged Pages deployment succeeded at `https://db873c05.mymoney-staging.pages.dev`. Borrower running balances are separated by canonical identity, CSV/PDF exports identify borrowers, and Pool movement deletion checks the resulting projection across all dated movements.

The audit found no remaining P0 parity blocker within the approved FM-01G staging scope. Optional due dates/reminders, expanded transaction linking, forgiveness/write-off, receipts, shareable borrower reminders, alternative interest conventions and multi-currency remain deferred pending separate design/approval.

**Programme status remains In Progress.** The staging implementation and user acceptance are recorded, but production `main` merge, production deployment and post-release verification have not been authorised or performed. The production branch remains at `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`. No Worker, D1, OAuth, Drive, configuration or real financial data changes occurred. An earlier separate Worker build reported Failed / Not deployed; no Worker code changed or deployed in this batch.
