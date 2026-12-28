# FM-01K — atomic D1 record update foundation

**Status:** Source-only transactional foundation; not wired to Worker HTTP routes.  
**Branch:** `fm01k-atomic-record-update`  
**Dependency:** PR #276 cross-collection validation foundation.  
**Data:** Synthetic local SQLite fixtures only.

## Scope

This slice implements one operation: update an existing workspace record with an expected revision. It composes the verified-principal contract, role membership, idempotency hash, a guarded D1 batch, an audit event and exact response persistence.

Files:
- `worker-next/src/workspace-write.js`
- `worker-next/migrations/0002_atomic_record_updates.sql`
- `worker-next/src/workspace-write.test.js`

## Transaction sequence

1. Validate the principal marker, workspace, payload identity, expected revision, idempotency key and timestamps.
2. Read membership and require editor/owner write capability.
3. Look up the scoped idempotency key. Same hash + completed state replays the exact stored response; a different hash conflicts.
4. Read the current record and check its revision.
5. Submit one D1 `batch()` containing: processing-key claim, database-validated write guard, revision-conditional record update, audit append, idempotency completion with exact response, and guard cleanup.
6. D1 batch atomicity plus migration-v2 triggers ensure a failed precondition or audit insert rolls back the record, audit and idempotency writes together.

The database triggers recheck membership, idempotency state and expected revision at batch time; enforce revision increments; require a matching audit event before completing idempotency; and make audit rows append-only. A concurrent duplicate key can be retried to replay the winner's completed response.

## Explicit limits

- This is an update-only foundation. Create/delete, settings writes, collection-wide domain validation inside the transaction, and complete one-economic-effect rules are not implemented.
- The pure validator in PR #276 is not yet invoked by this operation. A later integrated write service must validate a consistent workspace snapshot and protect the relevant cross-record revisions in the same transaction.
- `requireVerifiedPrincipal` checks the issuer contract only. The cryptographic session resolver is not implemented; callers cannot safely construct this principal from request data.
- No Worker route calls this module. Worker stays fail-closed (HTTP 503).
- Migration v2 is source-only and has not been applied to Cloudflare staging D1.
- No deployment to Workers, production or legacy; no OAuth, Drive, backup or import.

## Verification

Tests use Node's SQLite in-memory database with a D1-compatible `prepare/bind/first/batch` adapter. They cover successful atomic update, exact idempotency replay, key/hash mismatch, stale revision, viewer denial, membership revocation between preflight and batch, rollback on audit failure, append-only audit triggers and a concurrent revision change.

## Next

Before enabling any route, build the cryptographic session resolver and a complete domain-aware transaction coordinator. Integrate cross-collection validation against a consistent workspace snapshot, test financial one-economic-effect rules, add route-level security tests, and verify all writes are atomic. Do not deploy or import real data as part of this work.
