# My Money Next Worker — fail-closed foundation

This is the source-controlled safety shell for the separate My Money Next Worker.

## Current behaviour

- Every request returns HTTP 503 with a stable `backend_not_ready` response.
- Responses are explicitly non-cacheable.
- The Next-only Wrangler config declares only the dedicated staging D1 binding; this shell does not read or write it. No KV, R2, auth secrets, OAuth, Google Drive or production binding is configured.
- No request body is read or persisted.
- No CORS allowlist is configured because no browser API is enabled.
- No financial records, sessions, tokens or backup data are served.

The shell intentionally does not implement health, authentication, financial CRUD or backup routes. It cannot be used as a backend yet.

## Local safety tests

From this directory:

```sh
npm test
```

The tests use Node's built-in test runner and do not need external services.

## Deployment boundary

Do not deploy this configuration as part of this PR. The live Cloudflare staging Worker remains a separately provisioned placeholder and must be inspected before any deployment. This source/config is a reviewed implementation foundation only.

Before enabling any route:
1. Complete the public-staging threat model and decide how to prevent anonymous access to user-specific data.
2. Keep staging synthetic-only; never use production records or production credentials.
3. Approve the D1 schema and migrations independently; bind only the dedicated staging D1.
4. Add authentication, authorization, CSRF/CORS controls, request validation, rate limits, idempotency and audit behaviour appropriate to each route.
5. Add route-level tests and verify the exact Worker/D1 binding before deployment.
6. Keep Google OAuth and Drive backup disabled until a separate test integration is approved.

The absence of Cloudflare Zero Trust is an intentional project choice. It does not make public previews private; this Worker remains inert until a safe access model is implemented.


## D1 schema v1 — source-only migration contract

The first reviewed schema migration is in worker-next/migrations/0001_workspace_storage.sql.

- It defines workspace memberships, versioned JSON workspace records, workspace settings, audit events and idempotency keys.
- Every current Next record collection is allowlisted. Records retain their full JSON payload and use stable IDs (Data Health reviews use their stable key).
- The migration uses SQLite constraints for JSON validity, record identity, workspace scoping, unique keys and supported collection/role values.
- Domain relationships spanning collections are intentionally not encoded as SQL foreign keys in this first persistence boundary. A future API must validate those relationships and the one-economic-effect rules inside the same D1 transaction as each write.
- Local migration tests use Node's built-in node:sqlite module (Node >=22.13) and an in-memory database; run with npm test.

Not enabled: no D1 binding is present in Wrangler config; this migration has not been applied to any Cloudflare database; Worker routes remain HTTP 503. Do not add production bindings or use the root legacy Wrangler config. A separately reviewed staging-only binding and migration-apply step is required before any database is changed.


## Isolated Next staging D1 binding

The Next-only Wrangler config now declares `DB` against the dedicated Cloudflare database `mymoney-staging-db` (UUID `44c9f8e1-6f03-4bf4-a022-3d43d001a5e3`) and uses `migrations/` as its migration directory. This binding is not present in the root legacy Wrangler config. The Next Worker remains undeployed and fail-closed; adding a binding to source does not deploy it or enable API routes. Apply migrations only through a separately reviewed staging-only operation. Never use the root config for this Worker.


## Workspace access contract foundation

The pure contract helpers and tests live in `src/workspace-access.js` and `src/workspace-access.test.js`. They are not route handlers and do not authenticate requests by themselves. The future session resolver must verify the session cryptographically and construct the trusted principal; never accept principal identity from request data. D1 membership checks and all write side effects must be performed in one transaction. The Worker remains fail-closed until those pieces and route-level tests are complete.


## Workspace cross-collection validation foundation

PR #276 adds the pure validator in `src/workspace-domain.js` and synthetic tests in `src/workspace-domain.test.js`. It checks documented account, transaction, cash, lending/repayment, Lending Pool funding, recurring, commitment and liability/template references. It is not yet connected to D1 or HTTP routes and does not complete financial one-economic-effect validation. Keep the Worker fail-closed until verified sessions, transactional membership/revision checks, idempotency replay, append-only audit and route-level tests are complete.


## Guarded atomic record update (source-only)

The stacked FM-01K branch adds `src/workspace-write.js` and migration `0002_atomic_record_updates.sql` for one update-only D1 batch. It uses database triggers to recheck membership, idempotency and expected revision; append audit immutably; and complete idempotency only after the audit event exists. It is not wired to routes, and migration v2 has not been applied. It depends on the cross-collection validator in PR #276. Keep the Worker fail-closed until verified-session cryptography, full domain/one-effect validation and route-level tests are complete.


## Financial one-economic-effect validation foundation

The pure diagnostic in `src/workspace-financial-effects.js` and synthetic tests in `src/workspace-financial-effects.test.js` cover transfer pairing, Account/Cash versus Lending Pool loan and repayment sources, exact linked interest Income matching, Pool funding/adjustments and aggregate balance, investment contribution links, Cash include/exclude treatment and paise precision. Reconciliations, recurring occurrences and pending commitments are observations/reminders, not cash postings.

This is not wired to D1 or HTTP routes. It cannot infer duplicates from unlinked transactions. The future write coordinator must validate a consistent workspace snapshot and protect all related record revisions in the same atomic transaction. Worker remains fail-closed (HTTP 503), undeployed; no migration v3 or D1 change is part of this slice.


## Single-owner passkey authentication decision

The approved authentication model is one owner, iPhone-first WebAuthn passkeys with required user verification; no password login or multi-user sharing. See docs/FM-01K_PASSKEY_AUTH_DESIGN.md and DEC-070 for the complete threat model, origin isolation, bootstrap, session, CSRF and recovery requirements. No auth route is implemented or enabled by this decision. The Worker remains HTTP 503. Do not accept temporary preview origins, wildcard origins, caller-supplied principals or anonymous registration. Do not deploy or apply auth migrations until separately reviewed and tested.
\n\n## Single-owner passkey persistence (source-only migration v5)\n\n`migrations/0005_passkey_auth.sql` adds a single immutable owner row, passkey credential public keys, ceremony-bound one-time challenges, hashed opaque sessions and hashed one-time recovery verifiers. It stores no private keys or biometric data. Synthetic schema tests live in `src/passkey-schema.test.js`. This migration has not been applied to D1. No WebAuthn ceremony verification, session issuance, recovery route or browser API is implemented yet; the Worker remains fail-closed HTTP 503. Do not deploy or apply this migration until full cryptographic verification, route security and isolated staging review are complete.\n

## Passkey engine dependency and isolated bundle verification

The Worker package pins `@simplewebauthn/server` at 14.2.1 and Wrangler at 4.177.0. The package targets Node.js >=22.19.0 for local tooling. The verification workflow installs dependencies in `worker-next/`, runs the existing synthetic Node/SQLite suite, and runs a Wrangler **dry-run bundle only** using `wrangler.auth-check.jsonc`.

The auth-check entry point imports the four server-side WebAuthn ceremony functions so the actual package is bundled for the Cloudflare Workers runtime. It is a separate no-binding configuration and is never deployed. It returns HTTP 503 by design. This is build-compatibility evidence only; it is not an authentication endpoint and does not change the fail-closed `src/index.js` Worker.

The CI job generates `worker-next/package-lock.json` from the exact direct dependency versions and uploads it as a short-lived artifact for review. The lockfile must be reviewed and committed before authentication implementation proceeds. No Worker deployment, D1 migration, secret provisioning, or route enablement is part of this build setup.


## Passkey service foundation (source-only)

- `src/passkey-auth.js` uses `@simplewebauthn/server` for platform-first owner registration and discoverable-credential login, with user verification required.
- Registration is gated by a deployment bootstrap secret plus its one-time D1 hash; the bootstrap is consumed with the first credential insert.
- Challenges are stored as SHA-256 hashes, expire after five minutes and are consumed once. Their ceremony, RP ID and exact HTTPS origin are checked before the library verifies the attestation/assertion.
- Successful verification issues a random 256-bit opaque session. Only its SHA-256 hash is stored. Session reauthentication revokes the previous active session; sessions have a seven-day idle and 30-day absolute lifetime. Cookie helpers produce a Secure, HttpOnly, SameSite=Strict `__Host-` cookie.
- Exact-Origin and hashed fixed-window rate-limit helpers are implemented. Migration `0006_auth_rate_limits.sql` is source-only.
- Dependencies are pinned in `package.json` and `package-lock.json`. CI uses `npm ci`, runs the synthetic Node/SQLite suite and bundles the complete auth service using Wrangler dry-run config `wrangler.auth-check.jsonc`.

**Current verification:** exact PR head `4fc4eedc07f6d46153434ab7004c9f744df990d3`; GitHub Actions run 52100406387 passed **72 tests, 0 failures**. Wrangler 4.177.0 bundled the service successfully (732.23 KiB, 135.22 KiB gzip); dry run reported no bindings and exited without deployment.

**Still incomplete:** no valid hardware/browser-generated attestation or assertion happy-path fixture yet (success orchestration tests use an injected verifier; real-library malformed-attestation and invalid-signature rejection tests are present); no HTTP route wiring, CSRF token layer, bootstrap provisioning workflow, recovery-kit/re-enrolment flow, credential-management UI or iPhone login review. `src/index.js` remains HTTP 503. Migration v5/v6 are unapplied. No Worker deployment, secret provisioning, production/legacy changes or real-data import.


## Passkey route handler foundation (source-only)

`src/passkey-routes.js` adds an isolated request handler for first-owner registration, discoverable login, minimal session status and logout. It applies exact-origin checks, a bounded streamed JSON body reader, per-IP hashed rate limits, host-only Secure cookies, a double-submit CSRF cookie/header on logout, generic error responses and no CORS. `src/passkey-routes.test.js` covers the route boundary, origin/IP rejection, body limits, cookie handling, token non-disclosure, CSRF and session status.

This handler is **not imported by `src/index.js`** and no route is enabled. The auth-check bundle imports it only to verify Worker compatibility. The handler currently covers first-owner registration and login/logout; recovery, additional credential management, verified-browser happy-path fixtures and workspace authorization remain pending. Do not deploy, provision secrets or apply migrations as part of this source-only work.


**Latest route-handler verification:** exact PR head `e7ea229089c6c3e90c5eaa8d962c8dd008d52070`; GitHub Actions run `52101303489` passed **78 tests, 0 failures**. Wrangler 4.177.0 dry-run bundled the auth service and route handler successfully (742.76 KiB; 137.68 KiB gzip), found no bindings and exited without deployment. `src/index.js` remains unchanged and HTTP 503.

 
### Offline passkey recovery (source-only)
- First-owner registration and successful recovery return a one-time 256-bit recovery code. Store it offline, separately from the iPhone; it is not shown again.
- Only a SHA-256 verifier is stored in D1. New issuance invalidates prior unused codes; each code expires after one year.
- Recovery requires a valid unused code plus a fresh WebAuthn platform passkey registration. Completion consumes the code, revokes all prior sessions and credentials, enrolls the replacement credential, rotates the recovery code and issues a new session.
- The isolated handler exposes `POST /auth/recovery/options` and `POST /auth/recovery/verify`, both rate-limited and exact-origin protected. It is not wired to the Worker entry point.
- Synthetic tests exercise recovery code hashing/rotation, expiry, replay, credential/session revocation and route response behavior. This is not yet browser/authenticator happy-path or iPhone UI acceptance.


**Recovery milestone verification:** exact PR head `6c0af9728da0e14fee91faa814a21b3b8de715f8`, GitHub Actions run `52101835661`: **79 tests passed, 0 failed**. Wrangler 4.177.0 dry-run bundled the auth service and recovery routes successfully (750.60 KiB; 138.45 KiB gzip), found no bindings and exited without deployment. This verifies synthetic service/route tests and Worker bundling only; no real authenticator happy-path or iPhone acceptance is claimed.


**Real-verifier cryptographic fixture:** the auth tests now construct a synthetic P-256 authenticator credential, a CBOR `fmt=none` registration attestation and a signed WebAuthn assertion, then pass both through the real SimpleWebAuthn registration and authentication verifiers. Exact implementation head `323441db26e6e30a64e88cc7b3790400e93fcf39`, GitHub Actions run `52102002061`: **80 tests passed, 0 failed**. Wrangler 4.177.0 dry-run bundle succeeded (750.60 KiB; 138.45 KiB gzip), found no bindings and exited without deployment. This is valid cryptographic library integration coverage, not a browser or iPhone authenticator test.


**Latest route hardening verification:** exact implementation head `609ecc1c7c55195bf0c8a6369b3c0f9bd0066169`, GitHub Actions run `52102210132`: **81 tests passed, 0 failed**. Per-IP plus per-bootstrap/recovery-code/per-credential rate limits and expired-bucket cleanup are covered; Wrangler 4.177.0 dry-run bundle succeeded (751.38 KiB; 138.58 KiB gzip), found no bindings and exited without deployment. This remains source-only; the Worker entry point returns HTTP 503.


## Protected workspace API boundary (source-only)

- `src/workspace-routes.js` exposes a protected snapshot read (`GET /api/workspaces/:workspaceId`) and atomic multi-record mutation (`POST /api/workspaces/:workspaceId/mutations`).
- Caller identity is resolved only from the verified passkey session cookie. Workspace membership and viewer/editor/owner capabilities are enforced by the existing snapshot/mutation services; client-supplied principal IDs are never accepted.
- Reads require same-origin browser context; writes require exact Origin, double-submit CSRF, JSON content type, a bounded streamed body and per-IP rate limits. Responses are no-store and no CORS is enabled.
- The isolated auth-check bundle imports the workspace route module to verify Worker bundling. Synthetic route-boundary tests cover origin/session/CSRF/body handling.
- **Not enabled:** `src/index.js` remains HTTP 503 and does not import any route. No Worker deployment or D1 migration apply is part of this source change. Exact-head CI and Wrangler dry-run evidence must be recorded before any release decision.


**Protected workspace API exact-head verification:** commit `ea762e187e4f9b6b433dd439ccbc4ae308262b30`, GitHub Actions run `52103008061`: **86 tests passed, 0 failed**. Wrangler 4.177.0 dry-run bundled the auth and workspace route modules (804.34 KiB / 150.55 KiB gzip), found no bindings and exited without deployment. This verifies synthetic route tests and bundling only; it does not establish real D1 staging behavior, browser/iPhone passkey UX, security review or route enablement. `src/index.js` remains HTTP 503.


## Passkey and workspace route modules — source-only

The repository now includes:
- `src/passkey-auth.js`: SimpleWebAuthn-backed registration/authentication verification, hashed challenges and sessions, expiry/revocation, rate limits and one-time offline recovery.
- `src/passkey-routes.js`: isolated owner enrollment, login, session, logout and recovery request handlers.
- `src/workspace-routes.js`: protected snapshot and atomic workspace mutation handlers.
- `src/passkey-bundle-check.js`: no-binding dry-run bundle entry point for dependency/runtime compatibility.
- `src/index.js`: intentionally unchanged fail-closed entry point; every request still returns HTTP 503.

The browser client uses relative same-origin API paths, but the Pages/Worker routing is not configured and the route modules are not imported by the Worker entry point. A regression test verifies auth/workspace paths still return 503 even if synthetic D1/auth environment bindings are supplied. No D1 is accessed by the disabled entry point.

Do not connect routes until the exact stable staging origin/RP ID, Pages-to-Worker routing, staging privacy/isolation, owner bootstrap custody and synthetic D1 acceptance have been reviewed. Do not deploy, apply migrations or provision secrets under this source-only milestone. See [FM-01K Phase 2 passkey client and route gate](../docs/FM-01K_PHASE2_PASSKEY_CLIENT_AND_ROUTE_GATE.md).
