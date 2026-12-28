# FM-01E D3 — DEC-050 date-effective balance assessment

**Status:** Pure assessment merged via PR #170; transaction command/UI integration is proposed in PR #171.  
**Date:** 24 December 2026  
**Target:** `staging-next`  
**Decision:** DEC-050  
**Prerequisite:** D3 pure account-posting projection (PR #168).

## Scope

This slice adds a pure, non-mutating assessment function for ordinary outgoing Expense, Investment and Transfer candidates. It derives the source account's available balance from canonical typed records as of the candidate's effective date, using the D3 account-posting projection.

- Previously recorded future-dated income and outflows are included only when effective on or before the candidate date.
- Same-day records are treated as one date bucket; no intra-day ordering is invented.
- Editing excludes every stored version with the candidate transaction ID before assessing the replacement.
- Transfers require two distinct existing accounts and report equal-and-opposite source/destination results.
- A negative resulting source balance returns `confirmation-required`; a non-negative result returns `ready`.
- Missing links, invalid candidates and malformed relevant projection inputs are not silently repaired. Relevant projection issues return `review-required`.

## Boundaries

The function does not save records, persist postings, display UI, ask for confirmation, or bypass other transaction validations. It is a pure decision/read model for a later application-command and UI integration slice. No Lending/Pool/Recurring adapters, schema changes, data migration, Worker, D1, OAuth, Drive backup, Cloudflare configuration or production `main` changes are included.

## Required tests

Focused tests cover insufficient today balance, future income before/after the candidate date, same-day date buckets, edit replacement exclusion, transfer atomicity and combined-cash conservation, invalid transfer links, malformed source events and date-effective projection isolation.

## Remaining DEC-050 integration gates

The later command/UI slice must show available amount, candidate amount and resulting projected balance, require explicit confirmation before saving a negative result, and recompute affected later projections after create/edit/delete. Historical corrections/imports must retain a confirmation path. This pure assessment does not claim the user-facing behaviour is implemented.


## Transaction command and UI integration checkpoint — 24 December 2026

DEC-056 authorises wiring the assessment into the staging Transactions/Activity form. PR #171 proposes:
- date-effective assessment before save for Expense, Investment and Transfer;
- a visible warning showing available-before, transaction amount, projected source-after, effective date and destination-after for transfers;
- a separate confirm action before persisting a negative projected source balance;
- a fresh assessment immediately before confirmed save, with updated figures shown if the projection changed;
- a review-required path for malformed relevant account/transaction/Cash-adjustment source data;
- valid future-dated transactions, with previously recorded future activity included only through the candidate date;
- edit assessment excluding the old transaction version and preserving historical Cash treatment;
- continued store-level audit events and existing linked-record protections.

The integration does not replace the existing current-balance summary selector, persist a second ledger, or integrate Lending/Pool/Recurring. PR #171 remains under review until exact-head CI, Pages preview, scenario tests and documentation reconciliation pass. DEC-050 must not be marked complete until the entire save/confirmation flow and remaining historical correction/import cases are validated.
