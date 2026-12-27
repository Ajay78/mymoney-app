# FM-01K — workspace access and write contract

**Status:** Pure, locally testable security-contract foundation. Not wired to HTTP routes or D1.
**Branch:** `fm01k-workspace-access-contract`
**Scope:** Next-only; no deployment, live database access or user data.

## Trust boundary

- The only accepted principal shape is emitted by the future verified-session resolver and carries the internal issuer marker. Request JSON, query parameters and client-supplied principal/workspace IDs must never be used to construct it.
- The session resolver itself is not implemented in this slice. A marker is an internal code contract, not a substitute for cryptographic session verification.
- Every workspace operation must load membership from D1 using the verified principal ID and the requested workspace ID, then authorize the action. A client-provided workspace ID selects a resource; it does not grant access.
- Roles: viewer = read; editor = read/write; owner = read/write/manage-members/settings.
- Missing or mismatched membership fails closed.

## Write preconditions

- Every update/delete must supply a positive integer expected revision.
- A stale revision returns a conflict (409); missing/invalid precondition returns 428.
- Record payload identity must match the storage key. Data Health reviews use `key`; all other record collections use `id`.
- Idempotency request hashes use SHA-256 over canonical JSON containing the operation and request body. Object key order is normalized; array order remains significant.
- The future D1 transaction must atomically: verify membership/role, claim or replay the scoped idempotency key, check revision, validate domain references and one-economic-effect rules, mutate record(s), append audit event, and store the exact response. Any failure rolls back all effects.

## Deliberately not implemented

- Verified session creation/validation, cookies, OAuth, CSRF/CORS, rate limiting and route handlers.
- D1 queries/transactions, membership provisioning, CRUD, cross-collection relationship validators and audit append-only enforcement.
- Idempotency persistence/replay and response serialization.
- Worker deployment, D1 binding activation, frontend API calls, backups or migration/import.

## Tests

`worker-next/src/workspace-access.test.js` covers principal provenance, workspace/principal membership matching, role capabilities, revision preconditions, record identity, canonical JSON and SHA-256 request hashing. Run with `npm test` under Node >=22.13.

The Worker remains fail-closed (HTTP 503). Do not deploy or enable routes from this branch.
