# My Money Next Worker

Separate Worker for the My Money Next application. This is not the legacy `mymoney-app` Worker.

## Current source behaviour

`src/index.js` dispatches:
- `/auth/*` to `src/passkey-routes.js` (owner bootstrap registration, discoverable passkey login, session status, logout and recovery/re-enrolment).
- `/api/workspaces/*` to `src/workspace-routes.js` (session-protected workspace snapshot and atomic mutation routes).

The handlers are wired in source. This is not an inert HTTP-503 shell. A successful production deployment would activate the implemented route surface, subject to the required D1 schema, environment variables and owner bootstrap state.

## Production configuration

The dedicated production config is `wrangler.production.jsonc`:
- Worker: `mymoney-next-prod-api`
- D1 binding: `DB` → `mymoney-next-prod-db` (UUID `2a483471-c8eb-489a-be50-76e97170fe0f`)
- Auth origin and RP ID: `https://mymoney-next.pages.dev` / `mymoney-next.pages.dev`
- `workers_dev` and preview URLs are disabled.

The production Pages project is `mymoney-next`; its service binding targets `mymoney-next-prod-api`. These are configuration declarations, not evidence of a deployed Worker or Pages build.

## Owner bootstrap contract

First-owner registration requires:
1. Migrations `0001` through `0007` applied in order to the dedicated environment D1.
2. Exactly one `auth_owner` row with owner ID, SHA-256 bootstrap verifier, expiry and creation timestamp.
3. Worker secret `OWNER_BOOTSTRAP_SECRET` containing the matching high-entropy one-time secret. Never store plaintext in D1, Git, tickets, logs or ChatGPT.
4. Owner registration on the exact configured HTTPS origin before expiry. The first credential and bootstrap consumption are committed together; the bootstrap verifier is cleared on consumption.
5. Offline storage of the one-time recovery code returned after enrollment.

The route requires the same bootstrap secret in the `X-MyMoney-Bootstrap` request header and Worker secret. D1 stores only its SHA-256 hash.

### Controlled provisioning procedure

This is a controlled first-owner ceremony, not an automatic deployment step.

- Generate at least 32 cryptographically random bytes on a trusted local machine. Keep plaintext in a short-lived local shell variable only; never paste it into chat or commit it.
- Compute SHA-256 over the exact UTF-8 secret bytes (no newline), but do not provision the verifier row yet.
- Apply migrations `0001` through `0007` to the verified production D1 database, then deploy the Worker using `wrangler.production.jsonc`. At this point the Worker must have no bootstrap secret and the database must have no owner row, so first-owner registration cannot succeed.
- Set the Worker secret interactively using Wrangler's `secret put OWNER_BOOTSTRAP_SECRET`. Do not pass the secret as a command-line argument or expose it in CI logs.
- Immediately insert exactly one `auth_owner` row containing the stable owner ID, the lowercase 64-character SHA-256 digest, `created_at`, and a short UTC expiry (15 minutes recommended). Never store plaintext in D1.
- Verify the deployed Worker points only to the production D1 UUID and exact production origin, the verifier row contains only the digest, and no owner/passkey already exists.
- Complete enrollment immediately from the exact production hostname. Save the recovery code offline. Confirm bootstrap fields are cleared/consumed and exactly one active passkey exists.
- If the ceremony expires or fails, do not weaken expiry or reuse the secret. Reconcile the row and secret deliberately, then issue a fresh one-time secret.

Do not execute this procedure until production deployment and owner-enrollment approval are separately given.

## Migrations

Apply migrations `0001` through `0007` in numeric order only after reviewing their exact contents and confirming the target database UUID. Never use the root legacy Wrangler config. Do not apply production migrations as a side effect of staging verification.

## Release gates still required

- Security review of auth/workspace routes, bootstrap custody, CSRF, rate limits, session lifecycle, workspace authorization and Pages-to-Worker proxy.
- Confirm the production Pages Functions proxy and Service Binding are configured for intended paths and fail closed if the Worker is unavailable.
- Verify the production bundle/configuration without deploying during review.
- Complete a real iPhone/Safari passkey registration, login, logout and recovery rehearsal on the exact stable hostname using a disposable environment first. Synthetic WebAuthn tests do not replace device acceptance.
- Establish an operational recovery procedure and verify the recovery code is saved offline.
- Obtain separate approval for production deployment, D1 migration application and owner bootstrap. Personal financial data import is a later, independent approval gate.

## Environment separation and preservation

- Staging must use its own Worker, D1, RP/origin and synthetic data.
- Production must use only `mymoney-next-prod-api` and `mymoney-next-prod-db`.
- Never repoint, deploy, migrate or otherwise modify legacy `mymoney-app` or `mymoney-db`.
- Do not import a personal backup during authentication or production infrastructure setup.
