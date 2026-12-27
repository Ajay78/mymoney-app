# FM-01K Phase 2 — passkey client and fail-closed route gate

**Date:** 27 December 2026  
**Status:** Source implementation and automated verification in progress; browser/iPhone acceptance and staging isolation are not complete.  
**Branch:** `fm01k-financial-one-effect-validation` → `staging-next`  
**Current boundary:** Synthetic fixtures and source-only tests. No Worker deployment, D1 migration application, secret provisioning, OAuth/Drive connection, real-data import, production or legacy change.

## 1. Delivered browser client

The Next frontend now contains a browser WebAuthn adapter, typed same-origin API client and standalone React passkey panel.

- `passkey-client.ts` converts server-provided WebAuthn creation/request options to browser `navigator.credentials.create/get` calls and serializes attestation/assertion responses for server verification.
- `passkey-api.ts` calls only relative `/auth/*` paths, uses `credentials: "same-origin"` and `cache: "no-store"`, and does not accept a configurable remote API base URL.
- The client supports session status, passkey login, one-time-bootstrap owner enrollment, offline-code recovery with replacement passkey and CSRF-protected sign-out.
- `PasskeyAuthPanel.tsx` presents those flows and keeps a newly issued recovery code in component state until the user confirms it was saved offline.
- The panel remains standalone and is not mounted in `App.tsx` or the main application navigation. The app therefore continues to use its existing synthetic browser-local workspace.

## 2. Browser API contract tests

`passkey-api.test.ts` verifies:

- Session checks use same-origin credentials and no-store caching.
- Login requests server ceremony options, invokes the browser assertion and sends the response with its challenge ID.
- The bootstrap secret is attached only to the owner enrollment ceremony.
- Enrollment and recovery reject a nominal success response that omits the one-time recovery code.
- Recovery sends the code and replacement attestation through the expected same-origin endpoints.
- Non-success server responses surface a safe message and are not treated as authenticated success.

These are mocked browser-client contract tests. They do not prove a real iPhone authenticator flow or a deployed API connection.

## 3. Worker entry point remains deliberately inert

The source-only authentication and workspace route handlers exist, but `worker-next/src/index.js` still returns HTTP 503 for every request.

The entry-point regression suite now explicitly covers:
- `/auth/session`, login and owner-enrollment endpoints;
- workspace snapshot and mutation endpoints;
- root, backup, OAuth and generic API-looking routes;
- requests made even when synthetic-looking D1 and authentication environment bindings are supplied.

The test D1 binding throws if touched. This proves that merely adding bindings/configuration cannot activate any route. The route modules remain disconnected from the deployed entry point.

## 4. Same-origin integration design

The browser client deliberately uses relative paths. A future staging deployment must serve the frontend and its `/auth/*` and `/api/workspaces/*` requests on one exact staging origin, with the Worker receiving only the intended API path routes. The exact routing mechanism and effective hostname must be reviewed against the isolated Pages/Worker topology before any route is connected.

Required before integration:
1. Confirm the dedicated staging Pages project, Worker and D1 identities and effective bindings using an authorised read-only infrastructure review.
2. Resolve staging privacy: previews are public unless access protection is actually configured. The previous audit found Cloudflare Access unavailable/not enabled; do not treat a secret URL or a hidden UI as privacy protection.
3. Define and verify the exact stable staging hostname, `AUTH_ORIGIN` and matching `AUTH_RP_ID`. Temporary PR preview origins must not be accepted for passkey ceremonies.
4. Confirm a staging-only owner identity, bootstrap verifier and independent secret custody process. Do not place a bootstrap secret in source control, build output, browser bundle, PR text or client-visible variables.
5. Review cookie scope, Pages-to-Worker path routing, CSRF behaviour, request methods, error handling, cache policy and denial behaviour end-to-end.
6. Only after those checks and a separate explicit staging enablement decision, connect the route handlers to the Worker entry point and run synthetic D1 integration tests.

No route should be enabled by a permissive default. Missing, mismatched or incomplete configuration must continue to fail closed.

## 5. Current exact-head CI evidence

The API-client test addition at commit `7c24565c3dd1e87819301d1d5022644770f3d7b7` passed:
- Frontend workflow `52104482462`: typecheck, ESLint, unit tests and production build.
- Worker workflow `52104482465`: Worker tests, D1 migration tests and no-binding Wrangler dry-run bundle.

The route-denial test was added at `0a5cd9c352d500dcc56f2cf4e0af0afa32c2022d`. Exact source/test tree at `d5cf4ed6cfa0c704ef5674d4e931ee16766a7064` passed frontend workflow `52104808075` (typecheck, ESLint, unit tests, production build and lockfile artifact) and Worker workflow `52104808043` (Worker/D1 tests and no-binding Wrangler dry run). Subsequent commits through `1e063feff08b799d3d05b8e378478b133af7bced` changed documentation only; no source files changed after the verified code tree.

## 6. Explicitly not complete

- No physical iPhone/browser passkey enrollment, login, logout or recovery acceptance.
- No passkey UI integration into the main app.
- No same-origin Pages/Worker route wiring.
- No staging D1 migration has been applied by this slice; migrations remain source-only.
- No owner bootstrap secret or recovery kit has been provisioned for a live environment.
- No staging Access/privacy protection or branch-protection acceptance has been evidenced.
- No live D1 read/write, authenticated workspace API or end-to-end financial mutation.
- No PWA/service-worker/offline-data integration.
- No personal backup, Google OAuth/Drive, production credentials, production resources or production cutover.

## 7. Next batch

1. Complete exact-head CI and fix any failures.
2. Add focused tests for route dispatch/configuration denial and same-origin client behaviour where not already covered.
3. Complete an authorised read-only staging topology/isolation review; stop if any resource identity or privacy boundary is uncertain.
4. Prepare a reviewable, non-deployed Pages/Worker same-origin routing proposal with explicit fail-closed checks.
5. Only after staging isolation is accepted and the user separately approves enablement, wire routes and run synthetic D1 integration tests.
6. Integrate the auth screen and protected workspace loading into the main app only after the API passes those gates.
7. Complete iPhone review, then proceed to the remaining PWA/offline and migration rehearsal milestones.

**Release rule:** PR #278 stays open and unmerged until the user explicitly says “Merge”. No Worker deployment, D1 migration apply, secret provisioning, production/legacy change or real-data import is authorised by this document.


## 8. Pages Functions same-origin proxy — source-only implementation

The Next Pages project now contains two route handlers:
- `functions/auth/[[path]].ts` proxies `/auth/*`.
- `functions/api/workspaces/[[path]].ts` proxies `/api/workspaces/*`.

Both call the shared `functions/_shared/staging-api-proxy.ts`. It uses a Pages Service Binding named `MY_MONEY_API` and forwards the original Request internally. It fails closed unless:
- `MY_MONEY_API_ENV` is exactly `staging`;
- `MY_MONEY_API_ORIGIN` is an exact HTTPS origin with no path, credentials, query or fragment;
- the request origin exactly matches that configured stable origin;
- the Service Binding exists; and
- the browser request is same-origin.

Missing configuration/binding and upstream exceptions return a generic non-cacheable HTTP 503. Cross-origin requests return 403. Requests outside the allowed path family are not forwarded. There is no public Worker URL fallback and no production target fallback.

The frontend TypeScript project now includes the Pages Functions source so the proxy handlers are typechecked. Tests cover missing binding, non-staging environment, preview-host mismatch, cross-origin denial, malformed/insecure origin, path allowlisting, original Request forwarding and safe upstream failure.

**Exact-head verification:** code head `79b0db0b11475166196663dfa27cc6b40e8481bd` passed frontend workflow `52105364870` (typecheck, ESLint, unit tests, production build and lockfile artifact) and Worker workflow `52105364781` (Worker/D1 tests and no-binding Wrangler dry-run bundle).

**Not configured:** no Pages Service Binding, Pages environment variable, Worker environment variable, Worker route or secret has been added in Cloudflare. The proxy code is inert until the missing binding/configuration is deliberately supplied. Public preview hostnames are rejected when they differ from the exact configured origin.

Before live activation, perform a synthetic end-to-end test that verifies the original browser IP/rate-limit behaviour through the Pages Service Binding; do not assume IP headers survive all same-zone/cross-zone service paths unchanged. Cloudflare documents that Worker subrequest `CF-Connecting-IP` behaviour depends on whether the call is same-zone or cross-zone: https://developers.cloudflare.com/fundamentals/reference/http-headers/.


## 9. Protected workspace browser client — source-only

The frontend now has `src/auth/workspace-api.ts` with typed snapshot and atomic-mutation calls:
- Snapshot reads use relative same-origin `/api/workspaces/:workspaceId`, same-origin credentials and no-store caching.
- Mutations use `/api/workspaces/:workspaceId/mutations`, include the CSRF token from the host-only cookie, and send the expected workspace revision, changes and idempotency key.
- Client-side checks reject invalid workspace IDs, non-positive revisions, empty change arrays and missing/invalid idempotency keys before sending.
- The response contract matches the Worker snapshot shape: `collections`, `settings`, `revisions`, role, workspace revision and diagnostics.

The client is not wired into the app's existing local store or any module. No authenticated D1 read/write is enabled.

**Exact code head:** `ee354d8dc0d1cb684a010abe3402d7ca5054dacf` passed frontend workflow `52105915257` (TypeScript, ESLint, unit tests, production build and lockfile artifact) and Worker workflow `52105915218` (Worker/D1 tests and no-binding Wrangler dry-run bundle). Frontend tests: 48 files, 470 tests passed.


## 10. Read-only Cloudflare topology review — 27 December 2026

A live read-only inventory was completed after the source-only proxy work:
- The dedicated staging Worker remains deployed with workers.dev disabled. Its architecture inventory did not report an incoming Pages Service Binding.
- The dedicated Pages project is `mymoney-next-staging`, with the stable project hostname `mymoney-next-staging.pages.dev`. Its Git integration points at this repository, production branch is `main`, production deployments are disabled, and preview deployments are enabled for all branches.
- The Pages project reports `uses_functions=true`, so the new Functions routes are recognized by the project. The project response showed no configured environment variables. The current preview deployment for this branch was still in its build stage at the time of inspection.
- The Worker inventory reports no public workers.dev endpoint and no incoming Service Binding. No Cloudflare configuration was changed during this review.

This confirms that the new Pages proxy source is not connected to the staging Worker yet. The broad preview setting plus lack of evidenced Access protection means all PR previews must continue to be treated as public/synthetic-only. Do not provision owner credentials or enter personal financial data.

Before enabling the proxy, separately review the exact Pages Service Binding target, Pages preview/production binding separation, stable-origin variables, Worker AUTH_ORIGIN/RP ID, D1 identity and client-IP/rate-limit behaviour. No production deployment, Worker route, binding, secret, D1 migration or Access change was made.
