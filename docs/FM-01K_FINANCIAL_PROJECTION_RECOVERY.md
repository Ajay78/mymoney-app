# FM-01K Financial Projection and Ambiguous Recovery

Status: synthetic-only implementation; no importer is wired or enabled.

## Independent financial projection adapter

`legacy-import-financial-projection.ts` accepts a complete `WorkspaceSnapshot`, adapts account, transaction, cash, lending, pool-fund, adjustment and opening-balance records through the existing domain adapters, then calls the canonical `deriveLendingPoolProjection` function. This independently calculates account balances, account postings, lending-pool postings, closing pool balance and projection issues. The as-of date is derived from the latest valid financial event date; an empty/undated workspace fails closed.

The adapter is intended to be run twice: once against the exact mapped candidate and once against a freshly fetched authenticated remote snapshot. Both results are then passed to the existing read-back reconciliation helper. The remote projection is not copied from the candidate or from dashboard totals.

## Ambiguous network recovery

`legacy-import-recovery.ts` adds a pure state machine for prepared → submitted → ambiguous → committed/not-committed/blocked. A commit is classified as complete only when server idempotency lookup says committed, the candidate read-back matches, and full reconciliation passes. A missing idempotency row is only a point-in-time observation: the original request may still commit after the lookup, so `not_found_now` remains ambiguous even when the remote snapshot still matches the pre-import state. Only an explicit terminal rejection plus an unchanged pre-import snapshot can classify the attempt as not committed. Conflicting, incomplete, in-progress or unavailable evidence stays blocked.

The state machine does not issue requests, retry, compensate, unlock editing or persist a checkpoint. It deliberately has no automatic retry transition. A later transport adapter must retain the exact request body and idempotency key, and any permitted retry must reuse both unchanged after definitive proof that no commit occurred.

## Tests and limits

Synthetic tests cover account and pool projection changes, empty-date rejection, state transition guards, positive and negative outcome evidence, and fail-closed ambiguity. No personal backup is used. No API endpoint, D1 migration, Cloudflare resource, real import, production or legacy app is changed.

## Remaining release gates

- Implement and review the authenticated idempotency-result lookup endpoint.
- Implement a transport adapter that persists exact request hash/key and pre-import checkpoint metadata without storing secrets in local storage.
- Wire fresh remote snapshot projection and full reconciliation into a blocked migration controller.
- Add server-side atomic import validation/commit only after the above and existing 100-change/256-KiB constraints are enforced.
- Keep import disabled until explicit user approval.

## Protected idempotency lookup foundation

The Worker source now includes a read-only lookup helper and GET route under the existing protected workspace route module. It scopes lookup by authenticated principal, workspace and exact key, validates stored metadata, returns only the mutation response metadata (never the original financial payload), is no-store and rate-limited. The route module is still not wired to the live Worker entry point, so no live route has been enabled. A missing row is explicitly named `not_found_now`, not a definitive no-commit result; this avoids a race where the original request commits after the lookup.
