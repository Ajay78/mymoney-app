# FM-01K — My Money Next D1 schema v1

**Status:** Source-controlled schema proposal with local migration tests. Not applied to Cloudflare D1.
**Date:** 27 December 2026
**Scope:** Next-only; synthetic schema tests; no legacy or production resources.

## Design goals

1. Preserve every current Next workspace record without dropping fields not yet promoted to typed columns.
2. Make workspace ownership and membership explicit so future API operations can be tenant-scoped.
3. Preserve stable collection and record identity, exact JSON payloads and optimistic revision metadata.
4. Support auditable changes and idempotent write requests before any financial CRUD endpoint is enabled.
5. Keep DDL in versioned migrations; never run schema setup on every Worker request.

## Migration inventory

File: worker-next/migrations/0001_workspace_storage.sql

| Table | Purpose |
|---|---|
| workspaces | Workspace identity, display name and schema version. |
| workspace_memberships | Opaque authenticated principal membership and owner/editor/viewer role. |
| workspace_records | Versioned JSON record store, keyed by workspace + collection + record ID. |
| workspace_settings | Workspace singleton settings: broker cash account IDs and Lending Pool opening balance. |
| workspace_audit_events | Workspace-scoped immutable event payloads and actor reference. |
| idempotency_keys | Request hash/state/response per workspace, principal and idempotency key. |

### Record collections covered

The SQL allowlist includes all current WorkspaceSnapshot record-array collections: accounts, transactions, cash adjustments, account reconciliations, Cash legacy reviews, Data Health reviews, duplicate reviews, lending loans, Lending Pool funds/adjustments/reconciliations, budgets, goals, goal entries, recurring templates/occurrences, payment commitments, investment holdings/valuations/contributions/basis adjustments, liabilities and manual assets.

Data Health review rows use key as their stable identity because the current Next shape does not define an id field. The Lending Pool opening balance and broker-cash account ID list are workspace settings, not record arrays.

## Integrity and transaction contract

- JSON payloads must be valid JSON objects. SQL requires payload.id or payload.key to equal the primary record ID.
- Collection names, membership roles and setting keys are allowlisted. Broker-cash classifications must be JSON arrays; the Lending Pool opening balance must be a JSON object or null.
- Foreign keys cascade only within a workspace; deleting one workspace cannot delete another workspace's rows. The positive schema-version constraint allows later migrations to advance a workspace's version.
- Audit events and idempotency keys are scoped by workspace. Audit append-only behaviour is an API invariant to be implemented and tested with the write service; the initial SQL table does not claim to make rows physically immutable. Idempotency keys also include principal and operation identity.
- Money values remain in the current Next payload representation (integer minor units where the Next domain uses them). SQL does not convert rupees, round values or calculate balances.
- Cross-collection references (transaction→account, repayment→loan, liability↔recurring template, investment contribution→holding/transaction, etc.) are deliberately validated by the future domain/API layer, not inferred by this generic JSON storage table. Every future write must validate references, one-economic-effect posting rules, authorization and audit/idempotency state in one D1 transaction.
- A future API must check the authenticated principal's membership and role for every read/write. A workspace ID supplied by a client is never proof of access.

## Migration test coverage

File: worker-next/src/schema.test.js. It applies the SQL to an in-memory SQLite database using Node's built-in node:sqlite module and checks:

1. All six tables are created.
2. ID-based records and key-based Data Health reviews persist with revision metadata.
3. Unknown collections, malformed/non-object JSON and mismatched payload identity are rejected.
4. Duplicate memberships, unsupported roles and missing workspaces are rejected.
5. Workspace settings, audit events and completed idempotency responses are stored with the expected scope/state constraints.
6. Workspace deletion cascades only to that workspace's rows.

Local verification on Node 22.16: 6 passed, 0 failed. Node currently emits an experimental warning for node:sqlite; tests use no network, Cloudflare account or live database.

## Explicit non-goals / safety boundary

- No D1 binding was added to worker-next/wrangler.jsonc.
- The SQL migration was not applied to staging or production D1.
- No Worker route or health endpoint was enabled; the Worker remains fail-closed (HTTP 503).
- No authentication, OAuth, Google Drive, backup, data import, financial CRUD or frontend API client was implemented.
- No root Wrangler config, legacy Worker, production D1, production Pages, main, secrets or personal financial data were touched.
- Public staging remains synthetic-only; Cloudflare Zero Trust remains intentionally unused.

## Next gates

1. Review this schema contract and exact-head CI.
2. Separately approve adding only the dedicated Next staging D1 binding to the isolated Next Wrangler config.
3. Apply this migration to the dedicated staging D1 only, then verify the D1 migration ledger and schema inventory read-only.
4. Implement authenticated workspace membership enforcement and transactional, revision-checked/idempotent CRUD with cross-collection validation and audit tests.
5. Keep backup/restore and legacy import disabled until separate versioned, atomic, pre-backup and rollback designs are accepted.


## Dedicated staging D1 resource check (27 December 2026)

The Cloudflare account lookup found exactly one database named `mymoney-staging-db`, UUID `44c9f8e1-6f03-4bf4-a022-3d43d001a5e3`. A read-only `sqlite_master` query showed only Cloudflare's internal `_cf_KV` table before schema application; no application tables or financial records were present. The Next-only Wrangler config is updated in PR #274 to bind `DB` to this exact database and set `migrations_dir` to `migrations`. No root/legacy Wrangler config is changed and no Worker deployment is included.


## Staging migration application — 27 December 2026

**Applied successfully** to the isolated `mymoney-staging-db` database after confirming the database contained no application tables or records. The migration was submitted through Cloudflare's D1 query API as a multi-statement batch, with the migration ledger table and `0001_workspace_storage.sql` entry written alongside the schema. This was not a production database and no financial/user data was imported.

Read-only post-apply verification confirmed all six application tables (`workspaces`, `workspace_memberships`, `workspace_records`, `workspace_settings`, `workspace_audit_events`, `idempotency_keys`), their expected indexes, and ledger row `0001_workspace_storage.sql`. Workspace count is **0**. The only other table is Cloudflare's internal `_cf_KV` table. The Worker remains undeployed and returns HTTP 503; the D1 binding is source-configured in PR #274 but is not live in any deployed Worker.

The schema migration is applied to staging, but schema-v1 API semantics, authentication, membership enforcement, transactional CRUD, audit append-only enforcement, idempotency handling and cross-collection validation are not yet implemented.
