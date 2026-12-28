# FM-01E D3 — Pure account-posting projection

**Status:** First D3 implementation slice; merged to `staging-next` via PR #168 (merge commit `84a5f1bb01b1f156c770b760801b3aee3b63280e`).  
**Date:** 24 December 2026  
**Target branch:** `staging-next`  
**Decision:** DEC-054  
**Prerequisites:** D1 source mapping/oracle (PR #162); D2 pure-domain foundation (PRs #163–#165; D2 closeout PR #167).

## 1. Scope

This slice implements a deterministic, pure projection from canonical Account, ordinary Transaction and Cash Adjustment source records to signed account postings and a per-account balance breakdown as of a supplied date.

It is deliberately not a workspace integration or a complete account command system. It does not change existing UI behaviour or persistence.

## 2. Implemented source effects

| Source | Posting rule |
|---|---|
| Account opening | Positive opening position; Cash opening balance is inactive until its valid opening date. |
| Income | Positive amount to its source/receiving account. |
| Expense | Negative amount to its paying account. |
| Investment contribution | Negative amount to its paying account; classification remains distinct in the source record. |
| Transfer | Equal-and-opposite source debit and destination credit, each tied to the same transaction ID; malformed/missing links suppress both legs, and historical Cash opening treatment is evaluated atomically. |
| Cash adjustment | Signed increase/decrease, only against a Cash Wallet, subject to the Cash opening date. |

The projection uses the D2 integer-paise domain representation and date-only comparisons. It includes only events effective on or before the requested as-of date. Re-running for a later date naturally includes previously recorded future-dated events without changing the earlier projection.

## 3. Historical and compatibility behaviour

- A transaction explicitly marked `cashBalanceTreatment: "exclude"` contributes no posting.
- A Cash transaction before the Cash opening date is included only when explicitly marked `include`.
- A Cash adjustment before Cash opening is excluded.
- Missing/invalid transaction or adjustment dates are surfaced as undated references; their amounts are not posted.
- Missing/malformed/non-positive transaction and adjustment amounts are surfaced and not converted to zero.
- Unknown transaction kinds are retained and surfaced as review warnings; for legacy balance compatibility, non-Income, non-Transfer kinds follow the legacy outflow treatment. This is not a reclassification of the source record.
- Unsupported Cash adjustment directions are surfaced and not assigned a guessed sign.
- Unknown source account references and historical unlinked transactions are surfaced. No missing account is inferred or assigned.
- Reconciliation snapshots and audit events are not accepted as posting inputs and cannot change the projection.

## 4. Tests added

The focused D3 suite covers:
1. Opening, Income, Expense, Investment, transfer-in/out and Cash adjustment arithmetic.
2. Cash opening-date activation and explicit historical include/exclude.
3. Transfer equal-and-opposite invariant and combined-account cash conservation.
4. As-of filtering and future-dated activity.
5. Invalid dates and malformed amounts surfaced without guessed values.
6. Invalid transfer links create no one-sided posting; historical Cash pre-opening transfer treatment remains atomic.\n7. Reconciliation/audit exclusion from the posting input contract.

The D1 reference oracle remains test-only and is not imported into runtime. These tests validate the supported D3 slice; they do not claim Lending/Pool/Recurring parity.

**Exact-head verification and merge evidence:** GitHub Actions run #175 for reviewed commit `9182a2f8ec80bf642da64f8a3e5c3c3757702077` passed TypeScript typecheck, ESLint, the unit-test step and production build. Cloudflare Pages deployed that exact commit successfully at https://91191952.mymoney-staging.pages.dev. PR #168 was squash-merged to `staging-next` as `84a5f1bb01b1f156c770b760801b3aee3b63280e`. The separate `mymoney-app` Worker build failed and was not deployed; Worker/backend work was outside this slice and no Worker or Cloudflare configuration was changed.

## 5. Explicit exclusions and remaining gates

Not implemented in this slice:
- Lending principal/repayments, linked interest income, Lending Pool funding/movements or Pool balance projection.
- Recurring occurrences or linked transaction lifecycle.
- Workspace-wide duplicate-ID/reference validation, account deletion guards or DEC-050 transaction command confirmation.
- Integration with existing Account list/detail, Activity, Dashboard, reports, reconciliation UI or current store.
- Persisted postings, cached ledger, schema change, data migration, backend, Worker, D1, OAuth or Drive backup.
- Production `main`, deployment or Cloudflare configuration changes.

DEC-050 is runtime-enforced in the staging Activity save flow for Expense, Investment and Transfer through PR #171, merged as `7f673e87bd97aead7a70c5338bc31e50776792e3`. This command/UI integration does not complete FM-01E parity; historical correction/import workflows, linked-module effects and broader differential regression remain open.

## 6. Review and release gates

- Exact-head TypeScript typecheck, ESLint, full unit tests and production build must pass.
- Staging Pages preview must deploy from the exact reviewed head; inspect the preview without using production data.
- Review the complete diff for accidental UI, persistence, schema or infrastructure changes.
- Reconcile Feature Register, Roadmap, Decision Log, FM-01E design, D2 closeout and PR history before merge.
- No merge without explicit user approval for this PR.



## 7. D3 follow-up — DEC-050 date-effective assessment

PR #170 adds the next pure D3 slice in [FM-01E D3 DEC-050 Assessment](FM-01E_D3_DEC050_ASSESSMENT.md). The assessment uses the shared account projection at the candidate effective date, includes previously recorded future events through that date, excludes the old candidate ID during edits, and treats same-day events as one date bucket. Transfers are assessed as equal-and-opposite atomic legs. It returns a confirmation-required result when the source would become negative, without saving or mutating anything.

This is not the DEC-050 user-facing implementation. PR #170 merged the pure assessment as bb580c4ef2f7d7064095b06262d57b6485a59cbc. Transaction command enforcement and confirmation UI are proposed separately in PR #171; do not mark DEC-050 runtime enforcement or FM-01E complete until that integration and the remaining historical correction/import scenarios are validated.


## 8. Transaction command integration follow-up — PR #171

After PR #170 merged the pure DEC-050 assessment, DEC-056 authorises wiring it into the staging Transactions/Activity save command. PR #171 implemented and merged this command/UI integration as `7f673e87bd97aead7a70c5338bc31e50776792e3`:
- adapt existing legacy workspace records through the loss-preserving D2 adapters and assess Expense, Investment and Transfer candidates against the D3 projection;
- show an explicit warning with date-effective source balance before/after, transaction amount, effective date and transfer destination projection;
- save a negative projected result only after a distinct user confirmation;
- re-assess immediately before confirmation is committed;
- stop for review when relevant source records cannot be interpreted safely;
- allow future-dated transaction entry so recorded future income/outflows can be considered in date order;
- preserve edit exclusion, Cash treatment, linked-record protections and existing audit-store writes.

This is command/UI integration, not persisted posting storage. The existing account summary selector remains unchanged and must continue to represent today's actual balance, not a future projection. No schema/data migration, Lending/Pool/Recurring integration, Worker, D1, OAuth, Drive backup, Cloudflare configuration or production main changes are included. PR #171 is merged after exact-head CI passed and the user confirmed the staging warning behaviour works. Remaining D3/FM-01E work is tracked separately; this merge does not establish full module parity.


## 9. D3 Lending and Lending Pool follow-up — PR #174

DEC-057 authorises the pure Lending/Pool projection slice, implemented in open PR #174. See [D3 Lending and Pool projection](FM-01E_D3_LENDING_POOL_POSTINGS.md) for the source contracts, account and Pool posting rules, linked-interest guardrails, tests and exclusions. The existing ordinary account projection and DEC-050 command remain unchanged; Lending/Pool effects are composed as a separate read model. Exact-head CI is pending (the current head/run are tracked on PR #174); the change is not yet staged or user-accepted. No UI/store integration, persisted postings, Recurring, schema/data migration, backend or production resource changes are included.


## Broader legacy-oracle validation — PR #203 (25 December 2026)

The new FM-01E-08 differential suite compares the workspace balance read model with the independent D1 oracle across mixed transaction components, both ordinary-account transfer legs, Lending and Pool movements, Cash opening-date/include/exclude behaviour, adjustments, future events and undated references. The D1 oracle's undated transaction count now follows the exact legacy breakdown ordering: count linked invalid-date references before checking the valid-date Cash exclusion flag.

Two approved contracts remain explicit exceptions to strict legacy matching: DEC-054's atomic historical Cash-opening transfer treatment, and PR #198's explicit Cash Wallet-funded Pool contribution debit/credit. Do not change either contract under a test-only parity expansion. PR #203 remains draft pending exact-head CI, preview and user acceptance; it changes tests only.


## PR #203 verification — 25 December 2026

Test-only differential legacy account-balance matrix final head `08b10fcefff2eb8f86c5a4289a96af2edd33bad4` passed Actions run `51767907587` (typecheck, ESLint, unit tests, production build) and exact-head isolated Pages deployment `https://13756230.mymoney-staging.pages.dev` succeeded. The earlier test failures were corrected in the final head; no application code or financial behaviour changed. User device acceptance remains pending and PR #203 remains draft/open/unmerged. Keep FM-01E In Progress; no FM-01F or production changes are authorised.
