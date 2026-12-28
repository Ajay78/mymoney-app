# My Money Next — Personal Lending Design Notes

**Status:** Design approved for documentation/planning only; implementation not yet authorised.  
**Date:** 24 December 2026  
**Related feature:** FM-01 Personal Lending within the My Money Next modernisation programme.  
**Enhancement:** EN-P4-01 — Edit original loan principal safely.  
**Legacy reference:** `main/index.html`, especially `openEditLendingDetails` / `saveLendingDetails` and the lending balance, interest, repayment and pool-ledger helpers.

## 1. Purpose

Add a safe way to correct the **original principal lent** on an existing loan. The current legacy edit workflow supports borrower name, mobile number, purpose, monthly interest rate and notes, but does not expose the original principal amount. This is a new improvement, not a claim that the legacy app already supports principal editing.

The feature must fit the compact Lending experience: an **Edit loan** action belongs with the relevant loan's actions. It must not require users to recreate a loan or delete/re-enter repayment history.

## 2. Scope classification

| Capability | Classification | Initial scope |
|---|---|---|
| Edit original principal lent | **New** | Add to existing loan-details edit workflow |
| Edit borrower name, phone, purpose, rate and notes | Preserve | Retain legacy edit behaviour |
| Recompute outstanding principal | Preserve + Improve | Derive from edited original principal less recorded principal repayments |
| Reflect correction in Account/Cash/Lending Pool balances | Improve | Apply the principal delta once through the existing loan/pool ledger model |
| Preview financial impact and confirm | New | Show old/new principal, delta, outstanding principal and affected balance/pool |
| Audit before/after correction | Preserve + Improve | One understandable correction event, linked to the loan |
| Edit lending date, funding mode or funding account | Deferred from this slice | Keep existing values unchanged; assess separately after domain-model review |
| Edit/delete repayment records | Preserve | Existing separate repayment workflows remain authoritative |
| Change interest already received | Out of scope | Never rewrite actual receipts |

## 3. User experience and validation

The loan details editor should include:
- Borrower name, mobile number, purpose, monthly interest rate and notes (existing fields).
- **Original principal lent (₹)**, prefilled with the saved original amount.
- A read-only summary of total principal already repaid and the resulting outstanding principal.
- A change preview before commit: old principal, new principal, increase/decrease, revised outstanding principal, and the affected Account/Cash Wallet or Lending Pool balance treatment.
- A clear confirmation when changing principal would alter accrued/unpaid interest calculations.

Validation rules:
1. Principal must be a finite positive amount, stored to the application's currency precision (two decimal places).
2. New original principal must be at least the sum of all recorded principal repayments. Reject a value that would make cumulative principal repaid exceed the original principal.
3. Recalculate outstanding principal as edited original principal minus the sum of recorded principal repayments. Do not edit, remove, duplicate or rewrite repayment amounts.
4. Preserve the loan's existing lending date, payment mode, source account and historical/current-balance treatment in this first slice.
5. A no-op save must not create an audit event or ledger movement.
6. Require explicit confirmation after showing the calculated impact; do not silently save a financially material correction.

## 4. Financial and linked-record invariants

Let `P_old` be the saved original principal, `P_new` the proposed principal, `R` the sum of recorded principal repayments, and `Δ = P_new − P_old`.

- Revised outstanding principal is `P_new − R`; it must never be negative.
- For a loan funded from a bank account or Cash Wallet, the existing loan record remains the source of the principal outflow. Changing principal changes that same derived balance effect by `−Δ`, subject to the loan's existing historical inclusion rules. Do not create an ordinary Expense or Income transaction for principal.
- For a loan funded from Lending Pool, the pool's net principal-lent effect changes by `−Δ`. The pool movement history must show an auditable principal-correction delta linked to the loan (or an equivalent traceable before/after event) without counting the same delta twice.
- If the loan is historical/non-balance-affecting, retain that treatment. Editing its principal must not unexpectedly change today's Account/Cash balance or current pool balance.
- Principal is never income. Interest received remains represented by the existing linked Income transaction and must not be duplicated.
- Keep all repayment IDs, dates, principal received, interest received, payment modes, account destinations, historical flags and actual receipt transactions unchanged.
- If borrower name is changed in the same edit, update the descriptive title/notes of linked interest-income transactions using the established legacy behaviour; do not change their amount, date, account or identity.

### Interest treatment

Changing original principal changes the principal base used by the loan's interest calculation. Before saving, use the canonical lending-domain calculation to preview the effect on accrued interest and unpaid interest/credit. Preserve actual interest amounts received and their linked Income transactions exactly.

The implementation must explicitly define and test how recalculated interest-due snapshots are updated for each repayment date. It must not silently overwrite historical snapshots or change actual receipts. The confirmation must disclose the before/after interest-due impact. If the domain model cannot safely distinguish derived due values from actual receipts, stop and extend the model/design rather than guessing.

## 5. Atomicity, audit and failure handling

The principal correction, derived balance/pool effect, any pool correction movement, recalculated derived interest snapshots and audit event must be committed as one logical operation. If validation, storage or any linked update fails, retain the complete pre-edit state; never leave a loan changed while its pool/audit/interest state remains stale.

Audit should capture one user-facing **Loan principal corrected** event with:
- borrower/loan context;
- original principal before and after;
- principal already repaid and outstanding principal before and after;
- source type (Account, Cash Wallet or Lending Pool) and whether the existing historical treatment excluded current-balance impact;
- interest-due preview before and after when recalculation applies.

Do not expose raw internal IDs, JSON snapshots or duplicate linked-record rows in the ordinary audit CSV. Technical snapshots may remain available in the detailed audit view under existing policy.

## 6. Acceptance and regression scenarios

1. Edit an unrepaid bank-funded loan: increase and decrease principal; verify account balance delta is applied exactly once.
2. Edit an unrepaid Cash-funded loan: verify Cash Wallet delta and historical treatment.
3. Edit a Lending Pool-funded loan: verify pool balance and movement ledger show one correction delta, not a duplicate principal movement.
4. Edit a loan with multiple partial principal repayments: cumulative repayments remain unchanged and outstanding principal derives correctly.
5. Attempt principal below cumulative principal repaid: reject without any state/audit/balance change.
6. Edit a loan with interest-only repayments, partial interest receipts, unpaid interest and advance credit: preserve actual receipts and verify the recalculated due/credit preview.
7. Edit a loan with later-dated repayments: calculate the impact as of each repayment date without changing event dates/order.
8. Edit a historical/non-balance-affecting loan: no current Account/Cash/Pool movement is introduced.
9. Change borrower name and principal together: linked interest Income descriptions update once; amount/date/account/ID remain unchanged.
10. Save without changing values: no audit or pool movement is created.
11. Force a storage/linked-update failure: loan, repayments, linked Income, balances, pool ledger and audit all remain at the pre-edit state.
12. Reopen the loan and borrower statement/PDF/CSV: original principal, running principal balance, outstanding principal and interest summaries agree.
13. Run cross-module regressions for account deletion protection, Activity linked events, Data Health, borrower statements and Lending Pool CSV export.

## 7. Delivery gates and boundaries

- First complete the Lending domain/ledger design and source-to-domain mapping; do not implement this as a form-only patch.
- Reuse one canonical principal/interest calculation and one authoritative balance/pool movement model.
- Add unit, component, integration and regression tests before requesting iPhone staging review.
- Keep Next data synthetic and isolated. No production data, backend/API, Worker, D1, OAuth, Google Drive backup, Cloudflare settings or production deployment changes are included.
- This design note and the user's “Proceed” instruction authorise documentation and design work only. Implementation requires a separate explicit go-ahead after the design is reviewed; merge and production release each require their own approval.

## 8. Open technical questions

- Identify the exact legacy historical flag/field and all current-balance inclusion branches before mapping it into the Next domain model.
- Decide whether pool correction is represented as an immutable adjustment event or a versioned loan movement correction; it must be auditable and counted once.
- Separate derived interest-due snapshots from actual interest receipts in the Next model before enabling recalculation.
- Confirm whether any existing legacy records contain cumulative principal repayments greater than original principal; such records require Data Health review, not automatic repair.


## 9. FM-01G Next legacy interest audit and implementation checkpoint — 26 December 2026

### Legacy source contract confirmed

Read-only inspection of main/index.html (legacy helpers lendingAnniversaryDate, lendingMonthMatch, lendingCalculatedInterest, lendingInterestPosition, lendingPendingMonthsEquivalent, previewLendingRepayment, saveLendingRepayment and borrower statement builders) confirms:

- Flexible borrower-initiated repayments; no fixed instalment schedule or mandatory due date.
- Simple monthly interest is calculated on the principal amount returned using the loan's rate and total elapsed months from the original lending date, rounded to two decimal places.
- The automatic month matcher uses an anniversary ±5-day window. When the anniversary falls on day 1, the legacy inclusive window is the 25th of the previous month through the 5th of the anniversary month. Anniversary dates clamp to the last day of shorter months.
- Outside the automatic window, the user chooses total elapsed months in 0.5 increments. The legacy UI suggests a starting value but does not silently decide it.
- Each repayment stores its interest-due snapshot separately from actual interest received. The outstanding-principal position adds current accrued interest on remaining principal to stored due snapshots, subtracts all actual interest receipts, and reports positive pending or positive advance credit separately.
- Interest-only receipts do not reduce principal. Partial principal returns reduce the remaining principal base for current accrual. Interest actually received alone creates linked Income; principal remains a receivable movement.
- Future-dated repayments are excluded from an as-of interest position. Historical/undated legacy records are not silently discarded.

### Next workspace gap found

The previous Next helper used local JavaScript date construction for a simple month difference, which did not reproduce the special day-1 anniversary window or reliably clamp month-end dates. The repayment save path duplicated the interest formula inline. The overview showed actual interest received but omitted due, pending and advance-credit totals. The existing screen already supported principal/interest fields, repayment edit/delete and half-month manual entry; these controls are retained.

### PR #239 implementation checkpoint

A pure module, frontend-next/src/domain/lending-interest.ts, now centralises valid date handling, UTC anniversary clamping, legacy month matching, simple interest calculation, as-of interest position, pending/advance-credit split and outstanding principal. The workspace uses this module for month matching, principal outstanding and saved interest-due calculation; the overview and borrower cards expose due, pending and advance credit. Unit tests cover the anniversary window (including day 1), month-end/leap-year clamping, paise precision, interest-only receipts, partial principal, carry-forward, advance credit, future repayments and editing-exclusion behaviour.

This is a staging-only implementation checkpoint, not completion or acceptance. Exact-head CI, isolated Pages preview and iPhone review remain required. It does not change DEC-020, Account/Cash/Pool posting semantics, historical Cash treatment, strict Pool safeguards or any backend/production service. Borrower PDF/CSV statement parity and Pool movement edit/delete remain subsequent slices. EN-P4-01 original-principal editing remains out of scope and separately approval-gated.


## 10. FM-01G phase 1 device acceptance and borrower statements — 26 December 2026

The user accepted phase 1 on iPhone: canonical interest position and repayment calculations, including anniversary matching/manual month selection, interest-only receipts and partial-principal repayment behaviour. Acceptance is recorded on PR #239; the PR remains unmerged.

### Borrower statement parity audit

Read-only comparison of the legacy statement builders in main/index.html with the Next workspace found:

- Legacy supports borrower-specific CSV and PDF statements. CSV includes a generated/as-of date, principal and interest summary, pending/advance-credit position, chronological movements, running principal balance, account/payment mode and historical-balance treatment, plus loan and repayment detail.
- Legacy PDF includes a visual summary, chronological principal statement, borrower/loan details, repayment history, interest due versus received, historical-entry notes, and page numbering/private-record footer.
- Before this slice, Next exposed only a simplified CSV with repeated loan-level values and no borrower PDF. It did not provide the full summary/event/repayment parity.

### PR #239 implementation checkpoint

Added frontend-next/src/domain/lending-statements.ts with a shared borrower statement model, safe CSV serialization (including spreadsheet-formula injection protection), and a paginated PDF builder. The Next borrower card now offers CSV and PDF exports. Statements group all loans for the selected borrower, preserve undated events, order same-day lending before repayments because event times are not stored, and distinguish principal from interest due/received. Interest due is not treated as income; advance credit and pending interest remain separate. This work is staging-only and does not alter source records, balance posting, Cash, Lending Pool, or backend services.

Automated regression, exact-head staging preview and user iPhone acceptance are still required for this statement slice. Pool movement correction/rollback and broader integration checks remain subsequent FM-01G work. EN-P4-01 original-principal editing remains out of scope and separately approval-gated.


### Borrower PDF presentation refinement — 26 December 2026

The initial PDF was judged too basic by the user and was replaced before device acceptance. The revised PDF uses a branded My Money masthead, borrower/date identity block, financial snapshot panels, a structured principal movement ledger, loan-wise repayment tables, interest due/received separation, historical-entry notes, and consistent confidential footer/page numbering. The CSV remains a detailed data export. PDF presentation is still pending automated verification and user iPhone review; do not mark statement phase accepted until both are complete.


### iPhone feedback and test-data expansion — 26 December 2026

The first borrower-card review found that the three interest-position figures ran together on narrow screens. The card now presents Interest Due, Interest Pending and Advance Credit as separate labelled facts in a wrapping three-column grid, with dark-mode contrast preserved.

The first PDF review found a repayment row orphaned onto page 2 without its table heading and excessive unused page space. The PDF snapshot was compacted to recover vertical space, loan sections reserve room for their heading and first repayment row, and continuation pages repeat the repayment table header.

The isolated `?testData=1` fixture is expanded with a repeat borrower (two loans), interest-only receipt, partial principal repayment, advance-credit case, settled loan, and Lending Pool-funded loan. A regression test checks that these representative cases remain present. The fixture is synthetic and uses the dedicated test-workspace storage key; it does not seed the normal staging workspace or production data.

These are implementation changes awaiting exact-head CI, preview and user iPhone acceptance. PR #239 remains open and unmerged.


### Lending Pool lifecycle corrections — PR #239 phase 3 checkpoint

The Lending Pool workspace now supports editing and deleting manually entered Pool funding and manual Pool adjustments. Each change is committed through the existing workspace transaction and audit mechanism, retaining before/after snapshots and the supplied reason. Funding edits continue to validate the source account and projected available balance; manual decreases remain guarded against taking the calculated Pool balance below zero. Deleting a movement is blocked when its reversal would make the current Pool balance negative. Linked loan principal and repayment movements remain controlled by their original loan/repayment records and are not independently editable from Pool history.

Reconciliation now accepts a selected date and calculates the Pool projection as of that date before storing the counted/calculated/difference snapshot. A reconciliation remains informational and never changes the Pool balance. Automated store regression covers create/update/delete audit snapshots for Pool funding and adjustments.

This checkpoint is still awaiting exact-head CI, staging preview and user iPhone acceptance. No DEC-020, balance-engine, Cash, Pool posting, historical-treatment, Worker, D1, OAuth, Drive or production rules are changed. PR #239 remains open and unmerged.


### PDF ledger spacing and export placement acceptance — 26 December 2026

The user accepted the PDF spacing correction on iPhone. The explanatory text below “Principal Movement Ledger” now has additional vertical separation before the table header to prevent overlap. Export actions are grouped with their relevant workspace areas: all-lending CSV and all-borrowers PDF in the Borrowers tab, and Pool CSV in the Lending Pool tab; there is no global export row. This records user review of the visible layout only; exact-head CI and a fresh staging deployment must still be verified before treating the changes as fully validated. PR #239 remains open and unmerged.


## FM-01G — borrower-first workflow improvement (PR #241)

**Status:** In progress; draft PR against `staging-next`. This is an additive workflow improvement informed by public product patterns from Wallet by BudgetBakers, MoneyFlux and specialist lending trackers.

### Implemented in the current branch
- Repeat loans are grouped by borrower using normalized name and phone identity. Indian +91 prefix is normalized against a 10-digit number; same-name borrowers with different phone numbers remain separate. Loan records and their own repayment histories remain distinct within each group.
- Borrower groups show combined outstanding principal and pending interest; overview adds borrower count and principal recovery rate.
- Individual borrower statement exports now use the same borrower identity as grouping, avoiding accidental combination of unrelated people who share a name.
- Outside the automatic anniversary window, the repayment form offers a calendar elapsed-month suggestion. It is explicitly optional and must be applied by the user; it never silently changes the saved interest-month override.
- Repayment entry includes an interest-due snapshot preview, explicitly distinguished from interest actually received.
- Quick principal shortcuts offer 25%, 50% and full outstanding principal; amounts remain editable before save.
- Borrower grouping and elapsed-month suggestion helpers have focused unit tests.

### Preserved boundaries
No change to DEC-020 monthly simple-interest formula, ±5-day anniversary matching, first-of-month special window, month-end clamping, half-month manual overrides, due/received/advance-credit treatment, or account/Cash/Lending Pool posting. No mandatory due dates, automatic reminders, compound interest, fixed instalments, forgiveness/write-off, or transaction linking introduced. No production services or real user data touched.

### Validation still required
Exact-head CI, exact-head isolated Pages preview, mobile and dark-mode acceptance, repeat-borrower grouping, same-name disambiguation, manual month suggestion, repayment preview, quick amount editing, and regression for linked interest income and Pool/Account/Cash balances.
