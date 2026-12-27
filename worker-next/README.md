# My Money Next Worker — fail-closed foundation

This is the source-controlled safety shell for the separate My Money Next Worker.

## Current behaviour

- Every request returns HTTP 503 with a stable `backend_not_ready` response.
- Responses are explicitly non-cacheable.
- No D1, KV, R2, secrets, OAuth, Google Drive, production URL or other binding is declared.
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
