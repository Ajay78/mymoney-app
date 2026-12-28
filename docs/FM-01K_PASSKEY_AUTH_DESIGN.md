# FM-01K — My Money single-owner passkey authentication design

**Decision date:** 27 December 2026  
**Status:** Approved design; source-only WebAuthn/session/recovery service, isolated route handlers, browser client and Pages proxy foundation implemented; live route wiring/configuration, staging isolation, browser/iPhone acceptance and independent security review pending  
**Target:** `staging-next`  
**Owner model:** One person, one private financial workspace, iPhone-first  
**Authentication:** WebAuthn passkeys; no password login

## Product decision

My Money will use a single-owner account. There is no public registration, family sharing, invitation flow, editor/viewer account or password fallback in this milestone. The owner signs in with a platform passkey and confirms with Face ID / Touch ID where the device/browser supports it.

The frontend remains a web app/PWA. Passkey prompts are provided by the operating system/browser through WebAuthn; the app does not receive or store biometric data.

## WebAuthn policy

- Require user verification for registration and authentication (`userVerification: required`).
- Prefer platform authenticators and discoverable credentials for the iPhone-first experience.
- Verify challenge, ceremony type, origin, RP ID hash, credential ownership, signature and authenticator counter/backup metadata on the server.
- Challenges are cryptographically random, short-lived (five minutes), single-use and bound to the exact ceremony, RP ID and allowed origin.
- Never trust a credential ID, owner ID, origin, RP ID, challenge result or principal supplied by the browser without server verification.
- Store credential public keys and metadata only; never store private keys, Face ID data or biometric templates.
- Require explicit owner bootstrap for the first credential. Registration is never open to anonymous visitors. Bootstrap authorization is high entropy, server-side, one-time and rate-limited.
- New passkey enrolment and credential removal require a fresh verified owner ceremony.

## Origin and environment isolation

WebAuthn credentials are scoped to a relying-party ID and origin. Production and staging are different security environments and must use different RP IDs, allowed-origin lists, credentials, owner records and D1 data.

- Production RP ID/origin must be set from the final production hostname, not guessed from the legacy GitHub Pages path.
- Staging RP ID/origin must use the stable staging hostname only. Temporary deployment preview hostnames are not accepted for owner authentication.
- Exact HTTPS origins are configured per environment; wildcard origins and wildcard RP IDs are prohibited.
- If the app hostname changes, treat it as an authentication migration requiring explicit design and re-enrolment. Do not silently broaden RP scope.
- Staging uses synthetic data and staging-only passkeys. It cannot authenticate to production.

## Sessions and request protection

- After a successful WebAuthn assertion, issue a cryptographically random opaque session token; store only its SHA-256 hash server-side.
- Session cookie: `__Host-mymoney_session`, Secure, HttpOnly, Path=/, SameSite=Strict, with no Domain attribute.
- Rotate session tokens on reauthentication and periodically; enforce idle and absolute expiry, server-side revocation and logout.
- Derive the principal only from the verified server-side session. Never accept principal/workspace identity from request JSON.
- Require exact Origin validation and CSRF protection on state-changing cookie-authenticated requests. No wildcard CORS.
- Apply per-IP and per-credential rate limits to challenge, assertion, bootstrap and recovery routes. Return generic authentication errors.
- Require a fresh passkey assertion for high-risk actions such as recovery, credential replacement and account security changes.

## Recovery

iCloud Keychain passkey synchronisation may help restore access on a replacement Apple device, but it is not the only recovery assumption.

- Offer a one-time, high-entropy recovery kit after first enrolment. Store only salted/hashed recovery verifiers server-side; show the secret once and instruct the owner to keep it offline and separate from the iPhone.
- Recovery is a restricted ceremony, not a password or ordinary login. It must be rate-limited, auditable, notify the owner and require passkey re-enrolment before normal access resumes.
- A recovery event revokes all existing sessions and requires fresh session issuance.
- Do not use Google Drive app backup, browser local storage or a public staging preview as an authentication recovery channel.
- Recovery policy and usability tests are a release gate; do not ship a login system that can permanently lock out the sole owner.

## Proposed persistence model (source-only until reviewed)

- `auth_owner`: one immutable owner identity and bootstrap-consumed state.
- `passkey_credentials`: credential ID, public key, sign counter, transports, authenticator/backup metadata, created/last-used/revoked timestamps.
- `auth_challenges`: challenge hash, ceremony, RP ID, exact origin, expiry and consumed timestamp.
- `auth_sessions`: session-token hash, owner ID, created/last-seen/expiry/revocation metadata.
- `auth_recovery_verifiers`: one-time recovery verifier hashes, used timestamps and audit linkage.

Use STRICT tables, unique constraints, owner foreign keys, bounded expiry and immutable audit events where appropriate. Store no raw bootstrap or recovery secrets. Schema changes remain unapplied until a separate staging migration review.

## Persistence implementation status (source-only)

Migration `worker-next/migrations/0005_passkey_auth.sql` now defines the single-owner row, passkey public-key records, ceremony-bound challenge records, hashed opaque sessions and hashed one-time recovery verifiers. Constraints enforce a single immutable owner identity, immutable credential public keys, revocation rather than hard deletion, bounded expiry and challenge consumption. The schema is not applied to any D1 database. Synthetic SQLite tests are in `worker-next/src/passkey-schema.test.js`. This migration does not verify WebAuthn assertions, issue sessions, implement recovery or enable any HTTP route.

## WebAuthn and session service implementation status (source-only)

Implementation lives in `worker-next/src/passkey-auth.js` and synthetic orchestration tests in `worker-next/src/passkey-auth.test.js`.

- `@simplewebauthn/server` 14.2.1 provides the server-side registration and assertion verification; Wrangler 4.177.0 is pinned for Cloudflare Workers bundling. The generated `package-lock.json` is committed and CI uses `npm ci`.
- First registration is gated by a high-entropy bootstrap secret that must match both a Worker secret and the one-time hash provisioned in `auth_owner`. First credential insert and bootstrap consumption are committed in one D1 batch.
- Registration prefers a platform authenticator, discoverable credential and required user verification. Login uses discoverable credentials without disclosing credential IDs in options.
- Challenges are five-minute, single-use records bound to ceremony, exact RP ID and origin. The server extracts the client challenge, matches its hash and consumes the challenge before calling the library verifier.
- Session tokens contain 256 bits of randomness; only SHA-256 hashes are persisted. A new successful login revokes the previous active session in the same D1 batch. Sessions use seven-day idle and 30-day absolute expiry. Cookie helpers emit Secure, HttpOnly, SameSite=Strict, Path=/ host-only cookies.
- Exact-Origin and hashed fixed-window rate-limit helpers are implemented. Migration `0006_auth_rate_limits.sql` stores only hashed buckets.
- CI exact head `4fc4eedc07f6d46153434ab7004c9f744df990d3`, run `52100406387`: **72 tests passed, 0 failed**. The Wrangler 4.177.0 dry-run bundled the auth service successfully (732.23 KiB; 135.22 KiB gzip), found no bindings in the isolated build-check config and exited without deployment.

**Important limits:** service helpers are not wired to HTTP routes. Orchestration success tests use an injected verifier; tests also exercise real SimpleWebAuthn rejection of malformed attestation and invalid assertion data, but a valid browser/authenticator-generated registration and assertion fixture remains pending. Recovery-kit generation and re-enrolment, bootstrap provisioning, explicit CSRF token design, route-level rate-limit enforcement, and iPhone acceptance remain release gates. The Worker entry point still returns HTTP 503. Migrations 0005 and 0006 are source-only and unapplied.

## Routes to implement and test

1. `POST /auth/register/options` and `POST /auth/register/verify` — owner-bootstrap-gated first credential and authenticated additional credentials.
2. `POST /auth/login/options` and `POST /auth/login/verify` — discoverable passkey login and session issuance.
3. `GET /auth/session` — return only minimal authenticated state, never credential/session secrets.
4. `POST /auth/logout` — revoke current session and clear cookie.
5. `POST /auth/recovery/start` and `POST /auth/recovery/complete` — restricted recovery and mandatory re-enrolment.
6. Owner-only credential list/revoke operations protected by a fresh passkey assertion.

No route is enabled until the implementation verifies the full WebAuthn ceremony cryptographically and all route, origin, CSRF, rate-limit, replay, expiry, session-revocation and workspace-isolation tests pass.

## Acceptance tests

- Valid iPhone platform passkey registration and assertion.
- Reject wrong challenge, replayed challenge, expired challenge, wrong ceremony, wrong origin, wrong RP ID, bad signature, unknown/revoked credential and invalid counter policy.
- Reject missing user verification and malformed authenticator data.
- Reject anonymous registration, second-owner creation and attempts to change the immutable owner.
- Reject staging credential use against production and preview-host authentication.
- Reject missing/foreign Origin and CSRF attempts on writes.
- Verify cookie flags, token hashing, rotation, idle/absolute expiry and revocation.
- Verify recovery is one-time, rate-limited, audited, revokes sessions and forces passkey re-enrolment.
- Verify workspace membership and role are derived from the authenticated owner inside each transaction.
- Keep all fixtures synthetic; no production credentials, financial records, Worker deployment or real-data import.

## Delivery sequence

1. Add schema and tested WebAuthn ceremony/session service with a maintained WebAuthn server library compatible with Cloudflare Workers.
2. Add isolated staging environment configuration and tests; keep Worker fail-closed.
3. Add route handlers and browser WebAuthn client integration only after cryptographic tests pass.
4. Add iPhone registration/login/recovery UI and test the exact stable staging hostname.
5. Reconcile security documentation and obtain user review. Production origin, credentials, D1 and deployment require separate approval.

## Explicit non-goals

No password login, email magic link, SMS OTP, social login, shared/family accounts, Cloudflare Access dependency, production deployment, production D1 migration, real financial data or Google Drive authentication backup.


## Route-handler foundation (source-only, not enabled)

`worker-next/src/passkey-routes.js` now contains an independently testable request handler for first-owner registration options/verification, discoverable login options/verification, minimal session status and logout. It enforces exact Origin for POST ceremonies, same-origin context for session reads, bounded streamed JSON bodies, required Cloudflare client-IP input for hashed fixed-window rate limiting, generic error bodies, no CORS, Secure host-only session and CSRF cookies, and double-submit CSRF validation before logout. Opaque session tokens are never returned in JSON; registration responses expose only authenticated state. The route tests cover origin/IP rejection, body limits, cookie flags, token non-disclosure, CSRF and session status.

The route module is deliberately **not wired to `src/index.js`**. It is imported only by the no-binding dry-run bundle-check entry point. The production-facing Next Worker continues returning HTTP 503. These are route-handler source tests, not end-to-end browser or real-authenticator acceptance. Recovery/re-enrolment, additional credential management, valid WebAuthn happy-path fixtures, bootstrap provisioning, workspace membership authorization and iPhone review remain gates. No migration is applied and no Worker is deployed.


**Latest route-handler verification:** exact implementation head `e7ea229089c6c3e90c5eaa8d962c8dd008d52070` passed GitHub Actions run `52101303489`: **78 tests, 0 failures**. Wrangler 4.177.0 dry-run bundled the auth service and route handler (742.76 KiB; 137.68 KiB gzip), reported no bindings and exited without deployment. Subsequent documentation-only commits preserve the same tested implementation. The Worker entry point remains HTTP 503.

 
## Recovery service implementation (source-only, not enabled)

The auth service now creates a 256-bit random offline recovery code after first-owner passkey enrollment and after every successful recovery. Only its SHA-256 verifier is stored in `auth_recovery_verifiers`; the plaintext code is returned once in the registration/recovery response. Issuing a replacement invalidates every previously unused recovery verifier. The code expires after one year and must be stored offline, separately from the iPhone.

- `createRecoveryRegistrationOptions` accepts a valid unused code and creates a five-minute challenge bound to the exact staging RP ID and origin with platform authenticator and user verification required.
- `verifyRecoveryRegistration` validates the WebAuthn create ceremony using the same server verifier, atomically consumes the one-time code, revokes every existing session and passkey, installs the replacement credential and rotates the recovery verifier. It then issues a new session.
- A recovery code is not a login password and cannot create a normal session by itself. A valid new passkey registration is mandatory.
- Routes `POST /auth/recovery/options` and `POST /auth/recovery/verify` are implemented and rate-limited. The new recovery code is exposed once in the successful registration/recovery response; the opaque session remains only in the HttpOnly cookie.
- Synthetic tests cover verifier hashing, one-time rotation, expired/unknown codes, replacement credential enrollment, old credential/session revocation, challenge expiry and route response behavior.

**Important:** This is source-only implementation. The route handler remains disconnected from the Worker entry point; no migration is applied and no live auth is enabled. The code is not yet surfaced through a finished iPhone UI with a deliberate offline-save/confirmation step. A valid browser/authenticator-generated WebAuthn happy-path fixture and independent security review remain release gates.


**Recovery milestone exact-head verification:** implementation head `6c0af9728da0e14fee91faa814a21b3b8de715f8`, GitHub Actions run `52101835661`: **79 tests passed, 0 failed**. Wrangler 4.177.0 dry-run bundled the auth service and recovery routes (750.60 KiB; 138.45 KiB gzip), found no bindings and exited without deployment. This is synthetic service/route and bundling verification only; no valid browser/authenticator-generated happy-path fixture or iPhone acceptance is claimed.


**Cryptographic happy-path fixture:** `passkey-auth.test.js` now creates a synthetic P-256 key pair and a CBOR `fmt=none` attestation containing RP ID hash, user-presence/user-verification flags and attested COSE public key. It then creates an ECDSA-signed WebAuthn assertion over authenticator data and the client-data hash. Both registration and assertion are accepted by the actual SimpleWebAuthn server verifier (not an injected fake). Exact implementation head `323441db26e6e30a64e88cc7b3790400e93fcf39`, run `52102002061`: **80 tests passed, 0 failed**; Wrangler dry-run bundle 750.60 KiB / 138.45 KiB gzip, no bindings. This validates cryptographic library integration with a synthetic authenticator, not browser/iPhone UX or a physical authenticator. Routes remain disabled.


**Latest rate-limit hardening verification:** exact implementation head `609ecc1c7c55195bf0c8a6369b3c0f9bd0066169`, GitHub Actions run `52102210132`: **81 tests passed, 0 failed**. Auth route limits are scoped separately to client IP and the bootstrap secret, recovery verifier or credential identifier; expired buckets are pruned. Wrangler 4.177.0 dry-run bundle 751.38 KiB / 138.58 KiB gzip, no bindings. No routes are enabled and the Worker entry point remains HTTP 503.


## Implementation status update — 27 December 2026

The design has advanced to source-only implementation:
- Server-side SimpleWebAuthn registration and assertion verification is implemented, with synthetic P-256 authenticator registration/assertion fixtures accepted by the real verifiers.
- Owner bootstrap, exact RP/origin binding, hashed single-use challenges, opaque hashed sessions, expiry/revocation, rate limits and one-time offline recovery-code rotation are implemented in source.
- Isolated route handlers cover owner enrollment, login, session status, logout and recovery. Protected workspace route modules derive identity only from the verified session.
- The frontend has a WebAuthn browser adapter, relative same-origin API client and standalone passkey panel. The panel is not mounted in the main app.
- Pages Functions source now provides a fail-closed same-origin proxy through a future Service Binding. It requires an explicit staging marker and exact HTTPS origin; no Cloudflare binding/configuration is set.

The Worker entry point remains HTTP 503 and does not import the route modules. No D1 migration has been applied, no bootstrap secret or live owner credential has been provisioned, and no browser/iPhone authenticator ceremony has been accepted. The staging preview is public unless access protection is verified; keep it synthetic-only. No production/legacy changes or deployment have occurred.

Exact source/test code head `79b0db0b11475166196663dfa27cc6b40e8481bd` passed frontend workflow `52105364870` and Worker workflow `52105364781`. See `FM-01K_PHASE2_PASSKEY_CLIENT_AND_ROUTE_GATE.md` for implementation detail and the remaining gates.


## Production wiring and bootstrap clarification — 28 December 2026

This section supersedes older status statements above that say the Worker entry point is HTTP 503 or that the route modules are disconnected. The current `main` source at promotion commit `7eeb58be4436f19063dde0848acdf9f6a7119b56` has a dispatch entry point:
- `src/index.js` dispatches `/auth/*` to `passkey-routes.js`.
- `src/index.js` dispatches `/api/workspaces/*` to `workspace-routes.js`.
- The passkey handler includes first-owner registration, discoverable login, session status, logout, and recovery registration/re-enrolment.
- The workspace handler exposes protected snapshot and atomic mutation operations.

This is source wiring, not proof of deployment or production readiness. A deployed Worker with a correctly bound D1 would expose these routes. Do not rely on the previous inert-Worker descriptions.

### Exact production bootstrap contract

The production config declares Worker `mymoney-next-prod-api`, D1 `mymoney-next-prod-db` (UUID `2a483471-c8eb-489a-be50-76e97170fe0f`), `AUTH_ORIGIN=https://mymoney-next.pages.dev`, and `AUTH_RP_ID=mymoney-next.pages.dev`.

The first-owner ceremony requires a D1 `auth_owner` row and Worker secret `OWNER_BOOTSTRAP_SECRET`. The route compares the supplied bootstrap secret with that Worker secret and its SHA-256 digest with `auth_owner.bootstrap_verifier_hash`. It also checks that bootstrap is unconsumed, unexpired and no active credential already exists. The first credential insert, recovery verifier insert, session issuance and bootstrap consumption are committed through the registration flow; the bootstrap verifier and expiry are cleared on consumption.

Provisioning must be performed locally by an authorized operator:
1. Generate at least 32 random bytes locally; do not transmit or paste plaintext into chat, GitHub, tickets, logs or source.
2. Compute lowercase SHA-256 hex over the exact secret bytes without a trailing newline.
3. Insert one owner row with that digest, a short UTC expiry (15 minutes recommended) and a creation timestamp only after migrations have been applied to the verified production D1.
4. Set the matching Worker secret interactively using Wrangler secret management. Never store plaintext in D1 or pass it in a logged command argument.
5. Verify Worker-to-D1 binding, hostname, RP ID and exact origin before enrollment. Complete enrollment before expiry and store the returned one-time recovery code offline.
6. Confirm bootstrap consumption and exactly one active owner credential. If setup expires, issue a fresh secret; do not extend/reuse an old one.

This procedure is documented for review only. No production secret, owner row, passkey, migration or Worker deployment has been provisioned by this documentation change.

### Remaining release gates

- Production Worker does not yet exist in Cloudflare; production D1 is empty and has no migrations applied.
- Production Pages project exists and its service binding is configured, but it has no deployment.
- Production bootstrap secret and owner row are absent.
- Verify the passkey enrollment UX and Pages Functions proxy against the production API contract; source-level route tests do not prove the complete iPhone flow.
- Complete independent security review and disposable-environment iPhone/Safari acceptance before production activation.
- Production deployment, production D1 migration application, owner bootstrap and personal-data import are four distinct approval/verification gates.

The legacy Worker and D1 remain outside this release and must not be modified.
