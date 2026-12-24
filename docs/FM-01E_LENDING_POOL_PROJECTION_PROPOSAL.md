# FM-01E next-slice proposal — Lending and Lending Pool account projection

**Status:** Proposal only; no implementation authorised by this document.  
**Date:** 24 December 2026  
**Target branch:** `staging-next`  
**Prerequisites:** DEC-036, DEC-048, DEC-049; D1 mapping/oracle (PR #162); D2 pure-domain foundation (PRs #163–#167); D3 ordinary account projection (PR #168); DEC-050 command integration (PR #171).  
**Related source map:** [D1 Cash/Lending/Reconciliation mapping](FM-01E_D1_CASH_LENDING_RECONCILIATION_MAPPING.md), [D1 schema/reference/import/date audit](FM-01E_D1_SCHEMA_IMPORT_DATE_AUDIT.md).

## 1. Why this is the next dependency

The current D3 projection supports Account opening positions, ordinary Income/Expense/Investment/Transfer and Cash adjustments, including historical Cash treatment. It explicitly excludes Lending principal/repayments, linked interest income and Lending Pool movements. The parity audit identifies these as required inputs to a complete account balance model. Implementing more screens before this shared model would risk inconsistent balances and double counting.

The D1 source trace is complete for the relevant legacy lifecycle paths. The next dependency is therefore to add loss-preserving domain contracts/adapters for Lending and Pool source records, then extend the pure projection with the documented legacy effects. This proposal does not change the legacy formulas or payment rules.

## 2. Proposed scope (requires explicit approval)

### Slice A — typed source contracts and compatibility adapters
- Add standalone typed views/adapters for Lending loan records and nested repayments.
- Add typed views/adapters for Lending Pool funds, movements/adjustments and reconciliation snapshots where required by the projection.
- Preserve unknown fields, optional-field presence, IDs, linked IDs, historical flags and raw malformed values.
- Report malformed/unknown values for review; never coerce missing values, infer accounts or silently discard records.
- Keep adapters pure and non-mutating.

### Slice B — pure Lending and Pool projection
- Account/Cash-funded, balance-affecting loan principal reduces the selected account; Pool-funded principal reduces Pool only.
- Historical loans with `balanceAffecting === false` remain visible but do not affect account or Pool balances.
- Account/Cash repayment principal credits the actual receiving account; linked interest Income credits that same account exactly once.
- Pool repayment credits Pool by principal plus interest; linked interest Income must not also credit an account.
- Repayment principal is not Income.
- Account-to-Pool funding debits the source account and credits Pool atomically; own-Cash funding affects Pool only.
- Pool adjustments affect Pool only. Pool reconciliation remains a snapshot and never creates a posting.
- Preserve strict Pool over-lending/over-withdrawal safeguards; DEC-050 ordinary transaction confirmation must not weaken them.
- Preserve date-only effective-date and Cash opening-date semantics from the D1 mapping.

### Slice C — tests and parity evidence
- Add differential fixtures against the D1 reference oracle for account-funded and Pool-funded principal, account and Pool repayments, linked interest create/update/delete, historical non-balance-affecting records, Cash include/exclude, Pool funding source modes, adjustments and reconciliation exclusion.
- Assert principal and interest are never double-counted; transfers/funding conserve value across destinations; linked repayment/interest effects are atomic.
- Cover malformed IDs, missing accounts, invalid dates/amounts and duplicate linked IDs as review-required or invalid outcomes, never guessed postings.
- Run exact-head typecheck, lint, full unit tests and production build; deploy exact reviewed staging head and validate with synthetic data.

## 3. Explicit exclusions

- No Recurring/Payments occurrences or SIP linking in this slice; those remain a separate dependency.
- No Lending or Pool UI redesign, save-command/store integration, persisted postings or cached ledger.
- No schema/data migration, real legacy import, production data access, backend, Worker, D1, OAuth, Google Drive backup, Cloudflare configuration or production `main`.
- No change to interest formulas, month-boundary rules, rounding, payment validation, Pool strictness or historical Cash treatment.
- No account deletion policy change. The full reference registry/deletion safeguards remain a separate acceptance gate.
- No claim that FM-01E is complete after this slice.

## 4. Acceptance criteria

1. Existing ordinary account projection and DEC-050 tests remain unchanged and pass.
2. Existing D1 source semantics are represented in explicit fixtures before implementation.
3. Every Lending/Pool source field and linked effect is classified Preserve / Improve / New / Change / Deferred; no unapproved Change or silent omission.
4. Account and Pool balances match the legacy reference oracle for all valid fixtures.
5. Principal and interest have distinct classifications and destinations, with exactly-once linked interest treatment.
6. Malformed or ambiguous history is surfaced, not guessed.
7. No writes or mutations occur in the pure adapters/projection.
8. Exact-head CI and staging preview pass; user tests the exact preview.
9. Feature Register, Roadmap, Decision Log, domain design, parity audit, implementation docs and PR history are reconciled before merge.
10. Merge requires separate explicit user approval.

## 5. Approval boundary

This is a dependency and scope proposal only. Creating or merging this document does not authorise Slice A, Slice B, UI/store integration, migration or production work. The user must explicitly approve the proposed implementation scope before code changes begin.
