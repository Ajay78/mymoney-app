# FM-01K — My Money single-owner passkey authentication design

**Decision date:** 27 December 2026  
**Status:** Approved design; persistence schema added as source-only migration 0005; ceremony/session implementation and security verification pending  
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

## Persistence implementation status (source-only)\n\nMigration `worker-next/migrations/0005_passkey_auth.sql` now defines the single-owner row, passkey public-key records, ceremony-bound challenge records, hashed opaque sessions and hashed one-time recovery verifiers. Constraints enforce a single immutable owner identity, immutable credential public keys, revocation rather than hard deletion, bounded expiry and challenge consumption. The schema is not applied to any D1 database. Synthetic SQLite tests are in `worker-next/src/passkey-schema.test.js`. This migration does not verify WebAuthn assertions, issue sessions, implement recovery or enable any HTTP route.\n\n## Routes to implement and test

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
