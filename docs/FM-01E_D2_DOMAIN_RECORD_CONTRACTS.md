# FM-01E D2 — Typed domain record contracts and legacy adapters

**Status:** Implemented on a focused feature branch; awaiting PR review and staging acceptance.  
**Depends on:** D1 closure (PR #162), money/date primitives (PR #163), DEC-036, DEC-048, DEC-049 and revised DEC-050.  
**Scope:** Read-only typed contracts and lossless legacy adapters for Accounts, Transactions, Cash Adjustments and Reconciliation snapshots.

## Contract and compatibility rules

- Domain amounts use integer minor units through the D2 money primitives. Existing persisted records remain rupee-number based.
- Effective dates are validated `DateOnly` values. Missing/blank optional account opening dates remain null; invalid dates are reported, never guessed.
- Legacy Account `bank` maps to domain `institution`; `opening` maps to `openingBalanceMinor`. Other user-controlled values retain their meaning.
- Transactions preserve optional/missing `accountId`, `toAccountId`, `paymentMode`, `notes`, historical `cashBalanceTreatment`, recurring links (`recurringTemplateId`, `recurringDueDate`) and Lending links (`lendingLoanId`, `lendingRepaymentId`).
- Cash adjustments remain separate signed-direction source records. Reconciliation remains a dated observation/snapshot, never a posting.
- Each adapter retains a copy of the complete raw source object. Unknown fields, absent-vs-empty optional fields and malformed original values survive restoration. Invalid values are returned as null in the normalized view with field-level issues for review.
- Restoration starts from retained source fields and overlays only successfully normalized fields. It does not invent dates, account references, metadata or amounts.

## Validation coverage

Tests cover account field renaming, blank opening dates, absent vs empty notes, transaction linked/history metadata, historical unlinked Cash records, malformed amount/date preservation, Cash adjustment round trips, reconciliation snapshot round trips, and unknown-field retention.

## Explicit non-goals

No storage integration, schema migration, workspace mutation, UI changes, balance/posting calculation, DEC-050 command behaviour, import/export workflow, Lending/Pool/Recurring implementation, or production/Cloudflare changes. This contract slice does not certify full legacy parity or close FM-01E.

## Review evidence

CI and Pages preview evidence must be recorded against the exact PR head before acceptance. The adapters are intentionally standalone until the next separately reviewed integration step.
