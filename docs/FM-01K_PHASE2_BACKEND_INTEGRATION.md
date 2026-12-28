# FM-01K Phase 2 — backend integration

**Status:** In progress; source-only backend and passkey foundations are implemented and exact-head CI is being maintained. Staging API integration is deliberately gated.  
**Branch:** `fm01k-financial-one-effect-validation`  
**Target:** `staging-next`  
**Safety:** synthetic fixtures only; no Worker deployment, live D1 mutation, personal backup, OAuth/Drive, real-data import, production or legacy service change.

## Objective

Build a secure and coherent backend before connecting the Next frontend:
- Read supported workspace collections/settings in one consistent D1 snapshot.
- Enforce membership and role-based authorization.
- Preserve per-record and workspace-wide revisions.
- Validate structural references and financial one-economic-effect invariants against the same snapshot.
- Commit multi-record mutations, audit events, idempotency and revision advancement atomically.
- Derive identity only from a cryptographically verified server-side passkey session.
- Keep the Worker fail-closed until the staging environment, origin and route boundary are independently accepted.

## Delivered backend foundations

- `readWorkspaceSnapshot` reads membership, records, settings and workspace revision in one D1 batch; validates supported collections, JSON, identity and revisions; returns role, record revisions and structural/financial diagnostics.
- `mutateWorkspace` validates the complete candidate workspace and commits inserts/updates/deletes, per-record audit events, idempotency response and one workspace revision advance atomically.
- Migrations `0002`–`0004` add guarded record updates, workspace revision protection and atomic multi-record mutation guards. They remain source-only and unapplied.
- Structural cross-collection validation and financial one-economic-effect validation cover linked account/cash/lending/pool/investment effects and paise precision.
- Synthetic SQLite tests cover snapshot shape, membership denial, corrupt storage, stale revisions, atomic writes, idempotent replay, validation rejection and rollback on a concurrent workspace revision.

## Delivered passkey authentication foundation

- The owner selected a single-owner, iPhone-first WebAuthn passkey model with Face ID/Touch ID user verification; no password login or multi-user sharing.
- `@simplewebauthn/server` is pinned and bundled in a no-binding Wrangler dry run.
- `passkey-auth.js` implements server-side registration/authentication verification, one-time hashed challenges, exact RP/origin checks, opaque hashed sessions, expiry/revocation, rate limits and offline recovery-code rotation.
- `passkey-routes.js` contains isolated owner enrollment, login, session, logout and recovery handlers with origin/CSRF/body/rate-limit protections.
- Synthetic P-256 authenticator fixtures exercise real SimpleWebAuthn registration and assertion verifiers. This is cryptographic library integration coverage, not physical iPhone/browser authenticator acceptance.
- `workspace-routes.js` contains protected workspace snapshot and atomic mutation handlers; identity derives from the verified passkey session, not client-supplied principal fields.

## Delivered browser passkey client

- `frontend-next/src/auth/passkey-client.ts` provides the browser WebAuthn adapter.
- `passkey-api.ts` uses relative same-origin `/auth/*` requests with same-origin credentials and no-store caching.
- `passkey-api.test.ts` verifies session, login ceremony, one-time bootstrap enrollment, recovery-code rotation requirements and safe error handling.
- `PasskeyAuthPanel.tsx` provides a standalone sign-in/enrollment/recovery screen and one-time recovery-code save confirmation.
- The panel is not mounted in the main app. No browser API is connected to the Worker.

## Critical security and staging gates

1. **Staging isolation and privacy:** confirm Pages, Worker and D1 identities and effective bindings; public previews remain synthetic-only. Prior audit found Cloudflare Access unavailable/not enabled and branch protection unverified. Do not treat secret URLs or a hidden UI as privacy.
2. **Stable same-origin routing:** frontend calls relative `/auth/*` and `/api/workspaces/*` paths. Define and verify the exact stable staging hostname and Pages-to-Worker path routing before route wiring. Temporary preview URLs must not be passkey origins.
3. **Passkey environment:** configure exact staging `AUTH_ORIGIN` and `AUTH_RP_ID`; separate staging owner identity, bootstrap verifier, secrets, credentials and database from production. No wildcard or production fallback.
4. **D1:** test migrations locally and apply only to the dedicated staging D1 after a separately approved staging operation. Never use the legacy production database.
5. **Route enablement:** derive principals only from verified sessions; preserve CSRF, exact Origin, request bounds, rate limits, membership/role enforcement, idempotency, revision protection and atomic audit behaviour.
6. **End-to-end tests:** prove read/write denial, stale revision, replay, concurrent update, audit rollback, financial invariant rejection and workspace isolation against synthetic D1.
7. **Frontend integration:** mount the auth screen and connect workspace loading/mutations only after route and environment acceptance.
8. **PWA/offline and migration:** complete PWA/cache scope and recovery design; then finish legacy mapping, pre-import export, atomic import, reconciliation and rollback rehearsal.
9. **Documentation:** update feature register, roadmap and PR history when a milestone reaches acceptance.

## Explicitly not complete

- Worker entry point remains HTTP 503 and does not import auth/workspace route handlers.
- No staging D1 migration beyond `0001_workspace_storage.sql` has been applied; migrations `0002`–`0006` remain source-only.
- No staging bootstrap secret or owner credential is provisioned.
- No same-origin Pages/Worker routing, live API, or authenticated D1 read/write is enabled.
- No physical iPhone/browser enrollment, login, logout or recovery acceptance.
- No main-app auth integration, PWA/service worker, offline financial data or remote backup.
- No personal backup, Google OAuth/Drive, production/legacy change or real-data migration.

## Verification record

- At commit `7c24565c3dd1e87819301d1d5022644770f3d7b7`, frontend workflow `52104482462` passed typecheck, ESLint, unit tests and production build; Worker workflow `52104482465` passed Worker/D1 tests and no-binding Wrangler dry-run.
- The fail-closed Worker regression test was added after that verified head. Exact source/test tree `d5cf4ed6cfa0c704ef5674d4e931ee16766a7064` passed frontend workflow `52104808075` and Worker workflow `52104808043`; all steps succeeded. Subsequent commits through `1e063feff08b799d3d05b8e378478b133af7bced` changed documentation only. See [FM-01K Phase 2 passkey client and route gate](FM-01K_PHASE2_PASSKEY_CLIENT_AND_ROUTE_GATE.md).

## Next milestone sequence

1. Complete exact-head CI for the latest fail-closed regression tests.
2. Complete read-only staging topology/privacy review and document evidence.
3. Prepare same-origin Pages/Worker routing and configuration proposal; keep routes disconnected.
4. After isolation acceptance and separate explicit staging enablement, wire the API and run synthetic D1 end-to-end tests.
5. Integrate the frontend and complete iPhone acceptance.
6. Finish PWA/offline, migration/import/reconciliation and rollback rehearsals.
7. Request separate explicit approval for any production cutover.

**Release boundary:** PR #278 remains open/unmerged until the user explicitly says “Merge”. No Worker deployment, D1 migration apply, secret provisioning, production/legacy changes or real-data import are authorised by this document.


## Same-origin Pages-to-Worker proxy foundation (source-only)

The Next Pages source now contains Pages Functions handlers for `/auth/*` and `/api/workspaces/*`, forwarding through a Service Binding named `MY_MONEY_API`. The shared proxy requires an exact configured HTTPS origin and explicit staging marker, rejects mismatched preview origins and cross-origin requests, and returns generic no-store 503 when the binding/configuration is missing or upstream fails. It never falls back to a public Worker URL or production target.

Exact code head `79b0db0b11475166196663dfa27cc6b40e8481bd` passed frontend workflow `52105364870` and Worker workflow `52105364781`. The frontend TypeScript project includes and typechecks the Pages Functions routes. No Cloudflare Service Binding, environment variable, secret, route or deployment was configured. Live service-binding IP/rate-limit behaviour remains an end-to-end acceptance gate.


## Protected workspace browser client foundation

Added a typed browser client for consistent workspace snapshot reads and atomic mutation requests. It uses same-origin relative paths, no-store caching and same-origin credentials; mutation writes include the double-submit CSRF header and the expected workspace revision, changes and idempotency key. Client-side validation prevents malformed mutation envelopes before network access. It is not wired into the local store or UI.

Exact code head `ee354d8dc0d1cb684a010abe3402d7ca5054dacf` passed frontend workflow `52105915257` (48 files / 470 tests, typecheck, lint and build) and Worker workflow `52105915218`. Live API and D1 remain disabled.


## Live staging topology checkpoint (read-only, 27 December 2026)

The live Cloudflare inventory confirms that the staging Worker still has workers.dev disabled and no incoming Pages Service Binding reported. The Pages project is the dedicated mymoney-next-staging project; production deployments are disabled while preview deployments are enabled for all branches. Pages reports Functions support enabled, but no environment variables were configured in the project response. The branch preview was in its build stage during inspection. No Cloudflare configuration was changed.

Treat PR previews as public/synthetic-only until access protection is evidenced. The Pages proxy remains unconnected. Exact service-binding target, environment separation, stable origin/RP ID, D1 identity and client-IP/rate-limit behaviour remain pre-enable gates.
