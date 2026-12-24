# FM-01E D3 — Lending and Lending Pool pure projection

**Status:** Open for review; PR #174 is not merged. Exact-head CI is pending; the latest commit and run are tracked on PR #174.  
**Date:** 24 December 2026  
**Target branch:** `staging-next`  
**Implementation branch:** `work/fm01e-lending-pool-projection`  
**Scope approval:** User instruction “Proceed” after reviewing proposal PR #173.  
**Prerequisites:** DEC-036, DEC-048, DEC-049; D1 mappings (PR #162); D2 pure-domain foundation (PRs #163–#167); D3 account projection (PR #168); DEC-050 command integration (PR #171).  
**Source map:** [D1 Cash/Lending/Reconciliation mapping](FM-01E_D1_CASH_LENDING_RECONCILIATION_MAPPING.md), [D1 schema/import/date audit](FM-01E_D1_SCHEMA_IMPORT_DATE_AUDIT.md).

## 1. Purpose and boundary

Extend the D3 pure account projection to include the canonical source effects of Personal Lending and the Lending Pool. The implementation is a deterministic, non-mutating read model. It does not persist postings, replace source records, change existing financial formulas, or integrate with the workspace/store/UI.

The current implementation is staging-only and synthetic-data-only. It does not access real financial records or production resources.

## 2. Source contracts and compatibility

`frontend-next/src/domain/lending-pool-postings.ts` adds typed, read-only adapters for:
- Lending loans and their nested repayments;
- Lending Pool funds;
- Lending Pool adjustments;
- a dedicated Lending Pool opening balance; and
- Lending Pool reconciliation snapshots.

Each adapter retains the original raw object, including unknown fields and optional-field presence. Valid rupee values cross into the integer-paise domain only through the D2 decimal-safe adapter. Invalid amounts and dates become null domain values plus explicit adapter issues; they are not coerced to zero or a guessed date. Raw restore helpers return the retained original source object unchanged.

The Pool reconciliation adapter is display/audit-only. Reconciliation snapshots are not accepted as projection inputs and cannot change account or Pool balances.

## 3. Account projection effects

The pure `deriveLendingPoolProjection` function composes the existing D3 account projection with these additional account-side movements:

| Source | Account effect |
|---|---|
| Balance-affecting Account/Cash-funded loan | Debit the selected account by principal. |
| Balance-affecting Account/Cash repayment | Credit the actual receiving account by principal only. |
| Account-funded Pool movement | Debit the source account; the matching Pool credit is emitted atomically. |
| Pool-funded loan or Pool repayment | No bank/Cash account effect. |
| Own-Cash Pool funding | No bank/Cash Wallet account effect. |

The account projection's calculated balance includes these additional signed effects. The existing D3 component breakdown remains unchanged; the separate `accountPostings` collection identifies Lending principal and Pool funding without misclassifying principal as Income or an ordinary Expense.

Cash Wallet activity remains inactive before the wallet opening date. Historical repayment treatment is explicit: `exclude` produces no balance effect; `include` permits a pre-opening repayment to be included once the wallet is active. Account-funded loan principal before Cash opening is not inferred into the wallet.

## 4. Linked interest and exactly-once treatment

A repayment's principal and interest remain separate source effects:
- Account/Cash repayment principal is posted from the nested repayment.
- Its linked Income transaction contributes interest to the actual receiving account, only when the loan/repayment IDs match, the Income amount/date match the repayment interest/date, and the receiving account matches.
- Pool repayment principal and interest are posted to the Pool from the repayment record. Its linked Income record must have no account destination and is not added to an account.
- Principal is never classified as Income.
- Duplicate linked Income records are all suppressed and surfaced as an issue rather than double-counted. Unmatched linked Income is likewise suppressed for review.
- Missing linked Income for a balance-affecting account repayment with interest is surfaced; the projection does not invent a missing transaction.

The projection does not mutate or repair linked source records. Atomic create/update/delete remains a save-command responsibility and is not part of this pure slice.

## 5. Lending Pool projection

Pool balance is derived as:

`Pool = opening balance + funds + Pool repayment principal + Pool repayment interest - Pool-funded principal lent + Pool adjustments`

The output includes signed, source-identified `poolPostings` and an as-of `poolBalanceMinor`. A negative result is surfaced as a strict-safeguard issue, not a user-confirmable Pool debit.

- Account-source funding debits the source account and credits Pool as an atomic pair. If the source account is missing or invalid, neither leg is posted.
- Own-Cash funding credits Pool only.
- Pool-funded principal lent reduces Pool only.
- Pool repayment credits Pool by principal plus interest.
- Pool adjustments affect Pool only.
- A dedicated opening balance is used once; legacy `Opening balance` fund rows are excluded when it exists. Without a dedicated opening balance, legacy opening fund rows remain part of the movement history.
- Pool movements are date-filtered with validated date-only values.
- A negative calculated Pool balance is surfaced as a strict-safeguard issue. This projection does not create a DEC-050 confirmation path or authorize over-lending/over-withdrawal.

## 6. Validation and review outcomes

The adapters/projection surface malformed dates, malformed amounts, unknown payment/source modes, missing account references, unmatched or duplicate linked interest and invalid repayment chronology. No missing account is inferred. Unknown source modes do not receive a guessed destination. The pure functions do not write, mutate, persist or cache any derived posting.

The following remain outside this slice: complete workspace-wide duplicate-ID/reference validation; cumulative repayment-versus-outstanding validation; command-level strict Pool over-lending/withdrawal enforcement; account deletion/reference guards; recurring effects; and save-command atomicity. These remain visible follow-up gates, not completed functionality.

## 7. Tests and acceptance evidence

The new focused test file covers:
1. Account-funded principal, account repayment principal and exactly-once linked interest;
2. Account-to-Pool funding conservation and own-Cash funding;
3. Pool-funded loan principal and Pool repayment principal/interest;
4. Pool adjustments and dedicated opening balance duplicate exclusion;
5. Duplicate linked interest suppression;
6. Historical non-balance-affecting loan and Cash link-only treatment;
7. Explicit historical Cash inclusion after wallet opening; and
8. malformed amount/date review handling;
9. atomic suppression when an Account-source Pool funding record has no valid source account;
10. dedicated Pool opening-date lower boundary for loans, funds and adjustments; and
11. negative Pool balance warning plus intentional suppression of Pool-only linked Income from the account review list.

**Verification status:** The PR is a draft. Exact-head typecheck, lint, full unit tests and production build have not yet been verified. No staging deployment or user acceptance is claimed. Update this section with exact commit/run/deployment evidence before requesting review/merge.

## 8. Explicit exclusions

- No Lending/Pool UI redesign, workspace/store integration, save-command integration or persisted postings.
- No Recurring/Payments occurrences or SIP linking.
- No schema/data migration, real legacy import, production data, backend, Worker, D1, OAuth, Google Drive backup, Cloudflare configuration or production `main`.
- No changes to interest formulas, month-boundary rules, rounding, repayment validation, Pool strictness or historical Cash treatment.
- No account deletion policy change.
- No claim that FM-01E or Personal Lending parity is complete.

## 9. Documentation and release gates

Before merge, reconcile the Feature Register, Product Roadmap, Decision Log, Enhancement Backlog (only if optional scope changes), FM-01E domain design, D3 account projection documentation, legacy parity audit, and PR History Audit. Audit relevant earlier PRs and distinguish merged work from open/closed-unmerged proposals. Run exact-head CI and deploy the exact reviewed head to the approved mock-only Pages staging environment; verify the deployment commit and use synthetic data only. User staging acceptance and explicit merge approval remain required.

## 10. Session handoff — 24 December 2026

- Base: `staging-next` at `17f8995de67ee0c84b3613d8c92727ff516ba9de`.
- Work branch: `work/fm01e-lending-pool-projection`.
- PR: [#174](https://github.com/Ajay78/mymoney-app/pull/174), open/ready for review, not merged; see PR #174 for the current head.
- Scope proposal: [#173](https://github.com/Ajay78/mymoney-app/pull/173), open, documentation-only, not merged.
- User approved implementation scope with “Proceed”; this is not merge approval.
- Files changed so far: new Lending/Pool domain adapter/projection and focused tests; docs are being reconciled.
- Tests/deployment: current-head GitHub Actions verification is pending; no staging URL claimed.
- Data/infrastructure: no personal financial data or Cloudflare/backend resources touched.
- Next permitted action: complete documentation, run exact-head CI, inspect results, then verify exact-head staging deployment and request user testing. Merge only after explicit approval.


## PR #175 UI/store integration checkpoint — 24 December 2026

PR #175 adds the first staging-only Personal Lending/Pool workspace on top of the pure DEC-057 projection in PR #174. It is a partial integration checkpoint, not full feature parity. The user reports the staging workspace is working but has some issues; individual symptoms were not itemised and remain unresolved/unspecified. Do not infer that these issues are fixed or that all runtime scenarios passed.

Exact PR head `1c61a8cab36d837d73c0b465172246c5d0f4e529`; Actions run #241 passed typecheck, ESLint, unit tests and production build. Exact-head Pages preview `https://6b5106e5.mymoney-next-staging.pages.dev` deployed successfully (deployment `6b5106e5-b77f-43ea-83e9-fb7c01efe0bf`). The user confirms it works with issues; detailed defect reproduction and device-specific acceptance remain outstanding.

Delivered workflows are listed in the PR #175 body and Feature Register. Explicitly held: full interest-position calculation/carry-forward and ±5-day month matching; borrower PDF and full statement parity; Pool movement edit/delete/full audit lifecycle; date-specific reconciliation; full account-reference deletion guards; historical Cash include/exclude linked effects; complete cross-module and device regression. Original principal edit remains EN-P4-01 design-only. Do not mark FM-01E or Lending/Pool complete. Follow-up should capture each reported defect, reproduce it with synthetic data, and implement the remaining parity only under a separate approved scope.

This partial staging merge changes no production main, real financial data, backend, schema, backup or Cloudflare infrastructure and makes no new financial-rule decision.
