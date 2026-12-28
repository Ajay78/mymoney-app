# FM-01K — Next Worker fail-closed foundation

**Date:** 27 December 2026  
**Branch:** `fm01k-next-worker-safe-foundation`  
**Status:** Source and local safety tests added; not deployed.

## Scope

This change introduces a source-controlled Worker shell for the separate My Money Next backend. It is intentionally inert:

- Every route and HTTP method returns HTTP 503 with a stable `backend_not_ready` response.
- Responses include `Cache-Control: no-store`.
- The Worker reads no request body, stores no data and exposes no environment details.
- Its Wrangler config declares no D1/KV/R2 bindings, secrets, routes or workers.dev hostname.
- OAuth, Google Drive, backup, financial CRUD and health endpoints are not implemented.

The purpose is to establish a reviewed, fail-closed starting point without prematurely exposing an API or binding a public preview to financial storage.

## Public-preview decision

The project owner explicitly declined Cloudflare Zero Trust Access for staging. Treat all Pages previews and aliases as public. This is acceptable only for synthetic/mock content. It is not a privacy boundary and does not authorize real financial data, production credentials, OAuth sessions, Drive backups or user-specific API responses on those hosts.

The Worker shell remains disabled (503) while a suitable access/authentication model for a public staging environment is evaluated. No Access application or policy was created.

## Isolation and preservation

- No Cloudflare resource or configuration was changed.
- No Worker was deployed.
- No D1 database or migration was run.
- No production Worker, D1, Pages project, OAuth, Google Drive, secret or legacy service was read or changed as part of this code change.
- The existing live staging Worker remains the deployed placeholder; this source PR does not claim parity with its exact deployed bytes.
- No frontend API client or backend integration was added.
- No real financial data or credentials are included.

## Verification

The Worker includes Node built-in test-runner coverage for:
- root request fail-closed behaviour;
- API-looking, OAuth and backup routes remaining disabled;
- non-GET methods remaining disabled;
- non-cacheable responses and absence of environment detail.

Run from `worker-next/` with `npm test`. Local execution with Node's built-in test runner completed successfully: 3 tests passed, 0 failed. The GitHub PR workflow list returned no workflow runs for this commit, so CI execution is not confirmed.

## Next gates

1. Agree a public-staging access model before serving user-specific data. Cloudflare Zero Trust is not required by the owner's decision; alternatives must still be reviewed.
2. Complete field-level financial schema/API contracts against the existing migration map and canonical-record/derived-posting decisions.
3. Add versioned D1 migrations and tests; do not apply them to Cloudflare until separately approved.
4. Implement authentication/authorization and route-specific protections before enabling any reads or writes.
5. Keep Google OAuth and Drive backup disabled until an isolated test integration is separately approved.
6. Verify exact staging Worker/D1 identities and bindings before any deployment.
7. Keep production and legacy services untouched until an explicitly approved cutover plan.

## Acceptance boundary

This is a source-code foundation only. It is not a working backend, migration importer, private staging environment, production release or cutover. PR review and merge remain separate from deployment authorization.
