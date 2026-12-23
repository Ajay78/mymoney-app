# FM-03 — My Money Next mock-only frontend foundation

**Date:** 23 December 2026  
**Programme:** FM-01 — My Money Next  
**Status:** Implementation authorised for a mock-only source scaffold; reviewable PR only  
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

The app is a standalone static frontend. It contains no production URLs, credentials, tokens, API calls, persistent storage, Cloudflare bindings or backup integration. The Vite build output is confined to `frontend-next/dist/`; the legacy repository root is not used as an output directory.

The dedicated My Money Next Pages project remains disconnected from Git and undeployed. The staging Worker remains a fail-closed placeholder. Staging/production isolation and Access protection are not represented as complete. The app must remain mock-only until the applicable isolation acceptance evidence and separate integration approval exist.

The existing production application, production Worker/D1, existing Pages project, OAuth and Google Drive backup are outside this PR's change scope.

## 3. Local verification

Run from `frontend-next/` after installing dependencies:

```sh
npm install
npm run typecheck
npm run lint
npm test
npm run build
```

The source scaffold and test are added in this PR. Dependency installation and executable checks have not been run by the GitHub source-editing integration. No lockfile is generated in this change; after reviewing resolved package versions, install dependencies locally and commit the generated lockfile before relying on reproducible builds.

## 4. Acceptance gates

- [ ] Review confirms all application files remain under `frontend-next/`.
- [ ] No legacy root application, Worker, D1, OAuth, backup, PWA or deployment file is changed.
- [ ] Dependency installation succeeds and a lockfile is committed.
- [ ] TypeScript check, lint, Vitest and production build pass.
- [ ] Build output is confirmed to be only `frontend-next/dist/`.
- [ ] iPhone Safari and desktop local-preview smoke checks pass.
- [ ] User reviews the PR and separately approves any future merge.

No deployment or merge is authorised by this record. The next step after review is to run the local verification checklist and address findings in this same PR.
