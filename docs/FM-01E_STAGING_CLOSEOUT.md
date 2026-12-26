# FM-01E Transactions & Accounts — staging-scope closeout

**Date:** 26 December 2026  
**Repository:** `Ajay78/mymoney-app`  
**Target:** `staging-next`  
**Audited baseline:** `bc721eba21ab41d785b382ab6c332b07dd06b339`  
**Disposition:** Staging scope reconciled for downstream module work; programme Feature Register status remains **In Progress** until production release gates are separately authorised and completed.

## 1. Scope reviewed

The audit reconciled the FM-01E parity inventory, current Next source, relevant PR history, accepted deferrals, and the dependency handoff to FM-01F. It does not treat a merged screen or a closed PR as proof of full legacy parity.

## 2. Delivered staging baseline

| Capability | Evidence / current state |
|---|---|
| Lossless account/transaction contracts and reference registry | PRs #192/#195; unknown/optional legacy fields are retained without guessing. |
| Canonical derived account balances and projection diagnostics | PRs #194/#195/#199/#200; component breakdown is exposed without creating a second persisted ledger. |
| Account deletion safeguards | Shared `findAccountReferences` registry covers transaction source/destination, Cash adjustments, reconciliations, Lending loans/repayments, Account-funded Pool funds, historical Cash review wallets, recurring templates, recurring occurrences and payment commitments. |
| Historical Cash review | PR #197; explicit Link only / Link and include / Leave unlinked decisions, date-effective preview, linked-interest consistency and atomic audit/storage update. |
| Lending Activity/account detail integration | PR #198 and #209/#211/#214/#215 follow-ups; principal events are read-only and linked interest is not duplicated. |
| Activity and Account workflows | PRs #215–#231 and #232; includes date grouping, search/filter improvements, account history, transaction productivity and optional split-expense allocations. |
| Legacy-oracle and cross-surface regression | PRs #233/#234/#236/#237; dated balance matrix, mixed-ledger consistency and immutable reconciliation snapshots. |
| Recurring/payment commitment dependency | FM-01F canonical collections are present. Account deletion supplies all collections to the shared reference guard. Store commands `recordPlannedPayment`, `linkExistingRecurringInvestment` and `removePlannedPayment` maintain linked transaction and planning state together and avoid duplicate posting. |

PR #236 merged at `706141f4172475264412970a0dc420a35b9c99eb`; PR #237 merged at `ea2f91fc4255b83d8ddce0802403fd928554d474`. Their exact test, staging and acceptance evidence is recorded in the PRs and the append-only parity/PR history documents.

## 3. Accepted deferrals

These are accepted dependency assignments, not removed requirements:

- **FM-01I:** full Reports PDF/CSV and cross-module analytics.
- **FM-01J:** full Data Health/Audit/Corrections after all relevant canonical record families exist, and full backup/restore plus legacy JSON import parity.
- **PR #235:** closed unmerged. Its proposed duplicate-pair direct-delete UX is not delivered and is not counted in the baseline; broader Data Health remains intentionally deferred to FM-01J.

Do not reopen the full Data Health scope piecemeal in FM-01E, invent substitute recurring/payment records, or silently repair/delete historical financial data.

## 4. Financial and data-safety invariants retained

- Canonical source records remain authoritative; balances are derived projections.
- Reconciliation snapshots are observations and never post or retroactively rewrite money.
- Lending principal and linked interest remain distinct; linked interest is represented once.
- Cash include/exclude choices are explicit; no wallet is inferred.
- Account deletion is blocked while any registered source record references the account.
- Planned/recurring payments create one linked transaction; existing SIP linking does not post again; reversal updates both sides.
- No financial rule, posting formula, DEC-050/DEC-054 interpretation or data migration is changed by this documentation closeout.

## 5. Completion status

FM-01E staging scope is reconciled and sufficiently stable for dependent module work. Do **not** set the Feature Register to Completed: its definition requires merge to production `main` and release acceptance. FM-01E remains In Progress at programme level until the separately authorised integration/release gates are met.

The staging workspace remains synthetic and browser-local. This work does not authorise production `main`, production Pages, Worker, D1, OAuth, Drive, Cloudflare production configuration or real-data migration.

## 6. Next handoff

Proceed to the source-level audit and domain/experience design for **FM-01H Investments & Wealth**, preserving existing product capabilities and using the staging-first, synthetic-only workflow.
