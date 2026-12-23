# FM-03 — My Money Next mock-only frontend foundation

**Date:** 23 December 2026  
**Programme:** FM-01 — My Money Next  
**Status:** Mock-only foundation merged to `staging-next`; preview deployed; isolation audit recorded; backend integration remains unauthorised  
**Feature branch:** `fm03/frontend-foundation-mock-only-2026-12-23`  
**Integration/base branch:** `staging-next`

## 1. Approval and scope

The user explicitly approved creating the isolated `frontend-next/` scaffold using mock data only, in a reviewable GitHub PR, with no deployment or production changes.

This is a narrow exception for local, mock-only frontend development. It does **not** mean staging/production isolation is proven and does not authorise backend integration, Cloudflare deployment, production data access or release.

Included:
- React + TypeScript + Vite application under `frontend-next/`.
- Strict TypeScript, ESLint, Vitest and Testing Library starter configuration.
- Responsive placeholder shell, with no financial dashboard or financial calculations.
- One rendering test proving the mock-only status is visible.
- Local developer instructions and safety boundaries.

Excluded:
- Changes to root legacy application files, root Wrangler configuration or existing PWA/service worker.
- API clients, network calls, local persistence, financial domain models or real account/transaction/loan data.
- Cloudflare Pages/Worker/D1 settings, secrets, OAuth, Google Drive backup, DNS, GitHub Pages or Actions/deployment workflows.
- Staging deployment, production deployment, data migration, cutover or PR merge.

## 2. Isolation and data rules

The app is a standalone static frontend. The reviewed `frontend-next/src/` application code contains no API client, fetch/XHR calls, local persistence, financial domain records, production endpoint, Cloudflare binding or backup integration. The Vite build output is confined to `frontend-next/dist/`; Cloudflare Pages is configured with root `frontend-next`, build command `npm run build`, and output `dist`.

Live Cloudflare inspection on 23 December 2026 confirmed the dedicated `mymoney-next-staging` Pages project is connected to `Ajay78/mymoney-app`, watches `frontend-next/**`, creates previews for all branches, and has production deployments disabled. The successful preview is `https://2c21ccb5.mymoney-next-staging.pages.dev`, built from `staging-next` at `99d9ff025e23cd5ed75516328fe2f2b68c4220fe`. All Cloudflare deployment stages (queue, initialize, clone, build, deploy) reported success.

The dedicated `mymoney-staging-db` currently has zero application tables. The `mymoney-next-staging-api` Worker source is a fail-closed 503 placeholder and its only binding is the dedicated staging D1. Its workers.dev and preview subdomains are disabled. This is resource-level separation evidence, not end-to-end integration acceptance.

Important remaining limitations: Cloudflare Access is not configured; staging and preview URLs must be treated as public. The new Pages project's runtime `fail_open` flag is true, but this is not an Access policy. The old `mymoney-staging` Pages project remains connected to the repository root, watches all paths/branches, and still has production deployments enabled for `main`; it is legacy and must not be confused with the new project. Branch protection for `staging-next` has not been confirmed. Keep the new app mock-only until these gaps are resolved or explicitly accepted in a separate risk decision.

The existing production application, production Worker/D1, existing Pages project, OAuth and Google Drive backup are outside this PR's change scope.

## 3. Local verification

Run from `frontend-next/` using the committed lockfile:

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run build
```

The committed `frontend-next/package-lock.json` uses lockfile version 3 and records 317 package entries. GitHub Actions run 51281615044 passed lockfile generation, install, typecheck, lint, unit tests and production build on the foundation PR head. The Cloudflare preview build and deployment also passed. The current CI workflow generated the lockfile temporarily at the time of that run; the committed lockfile now enables deterministic `npm ci` for subsequent runs.

## 4. Acceptance gates

- [ ] Review confirms all application files remain under `frontend-next/`.
- [ ] No legacy root application, Worker, D1, OAuth, backup, PWA or deployment file is changed.
- [x] Dependency lockfile committed; subsequent CI must verify `npm ci`.
- [x] TypeScript check, lint, Vitest and production build passed in GitHub Actions run 51281615044.
- [x] Cloudflare Pages build root/output configured as `frontend-next/` → `dist`; preview deployment succeeded.
- [x] Initial iPhone Safari preview rendering confirmed by user screenshot; full interaction/accessibility smoke testing remains pending.
- [x] PR #132 was reviewed and merged to `staging-next` as `99d9ff025e23cd5ed75516328fe2f2b68c4220fe`. This historical merge does not authorise backend integration, production access or cutover.

The mock-only foundation was merged into `staging-next` via PR #132. This does not authorise backend integration, production access or cutover. See `docs/FM-03_STAGING_ISOLATION_AUDIT.md` for the live infrastructure audit and remaining acceptance gaps.
