# FM-01K — workspace cross-collection validation

**Status:** Pure validation foundation; not wired to D1 writes or HTTP routes.  
**Branch:** `fm01k-workspace-domain-validation`  
**Scope:** Next-only, synthetic records, no deployment or live data.

## Purpose

The D1 v1 record store preserves JSON payloads without encoding every financial relationship as a SQL foreign key. Before transactional CRUD can be enabled, the write service needs deterministic validation of relationships already documented by the Next domain and migration mapping audit.

Implementation: `worker-next/src/workspace-domain.js`; tests: `worker-next/src/workspace-domain.test.js`.

## Validated relationships

- Transaction account and transfer-destination references; cash adjustment and reconciliation account references.
- Lending loan funding account and nested repayment account references.
- Account-sourced Lending Pool funding references.
- Recurring template account/liability references and reciprocal liability-to-template links.
- Payment commitment account/transaction references.
- Recurring occurrence template and transaction references.
- Repayment-linked transactions must identify both the loan and nested repayment; repayment ownership must match; only one transaction may claim a loan/repayment pair.
- Stable IDs must be present and unique within the validated collections; transfers cannot target the same account.

The validator is pure: it does not mutate payloads, post money, generate transactions, calculate balances or access storage/network resources.

## Important limits

This is not the complete financial one-economic-effect validator. Lending Pool source-event/account-cash reconciliation, historical Cash include/exclude semantics, investment posting pairing and transaction-kind-specific balance rules remain separate requirements. Validation alone provides no authorization, atomicity, revision protection, audit append-only enforcement or idempotency persistence.

It is not connected to the Worker or D1. The Worker remains fail-closed (HTTP 503), undeployed and without API routes. No D1 migration/application, OAuth, Drive, backup, import, production or legacy resource change is included.

## Verification

Run `npm test` from `worker-next` under Node >=22.13. Tests use synthetic positive/negative reference graphs, duplicate identities, self-transfers, nested repayment ownership, duplicate linked repayment postings, reciprocal liability links and malformed collection containers.

## Next

Integrate the validator into a D1 transaction design that proves all preconditions and side effects roll back together. Do not enable routes until cryptographic session verification, workspace membership enforcement, revision checks, idempotency replay, append-only audit tests and financial one-effect tests are complete.
