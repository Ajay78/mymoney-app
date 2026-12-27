# FM-01K Financial Projection and Ambiguous Recovery

Status: synthetic-only implementation; no importer is wired or enabled.

## Independent financial projection adapter

`legacy-import-financial-projection.ts` accepts a complete `WorkspaceSnapshot`, adapts account, transaction, cash, lending, pool-fund, adjustment and opening-balance records through the existing domain adapters, then calls the canonical `deriveLendingPoolProjection` function. This independently calculates account balances, account postings, lending-pool postings, closing pool balance and projection issues. The as-of date is derived from the latest valid financial event date; an empty/undated workspace fails closed.

The adapter is intended to be run twice: once against the exact mapped candidate and once against a freshly fetched authenticated remote snapshot. Both results are then passed to the existing read-back reconciliation helper. The remote projection is not copied from the candidate or from dashboard totals.

## Ambiguous network recovery

`legacy-import-recovery.ts` adds a pure state machine for prepared → submitted → ambiguous → committed/not-committed/blocked. A commit is classified as complete only when server idempotency lookup says committed, the candidate read-back matches, and full reconciliation passes. A definitive not-found result is considered not committed only when the fresh remote snapshot still matches the pre-import snapshot. Conflicting, incomplete, in-progress or unavailable evidence stays blocked.

The state machine does not issue requests, retry, compensate, unlock editing or persist a checkpoint. It deliberately has no automatic retry transition. A later transport adapter must retain the exact request body and idempotency key, and any permitted retry must reuse both unchanged after definitive proof that no commit occurred.

## Tests and limits

Synthetic tests cover account and pool projection changes, empty-date rejection, state transition guards, positive and negative outcome evidence, and fail-closed ambiguity. No personal backup is used. No API endpoint, D1 migration, Cloudflare resource, real import, production or legacy app is changed.

## Remaining release gates

- Implement and review the authenticated idempotency-result lookup endpoint.
- Implement a transport adapter that persists exact request hash/key and pre-import checkpoint metadata without storing secrets in local storage.
- Wire fresh remote snapshot projection and full reconciliation into a blocked migration controller.
- Add server-side atomic import validation/commit only after the above and existing 100-change/256-KiB constraints are enforced.
- Keep import disabled until explicit user approval.
