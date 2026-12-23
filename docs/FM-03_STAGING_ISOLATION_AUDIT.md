# FM-03 — Live staging isolation audit

**Audit date:** 23 December 2026  
**Target branch:** `staging-next`  
**Scope:** Read-only review of frontend source and live Cloudflare configuration, plus committing the previously generated dependency lockfile.  
**Production impact:** None intended; no production code, database, secrets, OAuth settings, or production deployment configuration was changed by this audit.

## Executive result

The My Money Next frontend foundation is successfully built and deployed as a Cloudflare Pages **preview**. The frontend source remains mock-only, and the dedicated staging Worker and D1 are separate resources. However, the environment is **not fully private or end-to-end accepted**: Cloudflare Access is not configured, the legacy Pages project remains broad, and branch protection is unconfirmed. Keep all preview data synthetic and do not connect the frontend to any backend.

## Verified evidence

| Area | Observed state | Result |
|---|---|---|
| Frontend source | `frontend-next/src/` contains the static React shell and rendering test; no API client, fetch/XHR, local persistence, real financial records, OAuth or backup integration found in the reviewed app source | Pass for mock-only scope |
| Build configuration | New Pages project root `frontend-next`, build `npm run build`, output `dist`; path include `frontend-next/**` | Pass |
| Pages preview | `https://2c21ccb5.mymoney-next-staging.pages.dev`; branch `staging-next`; commit `99d9ff025e23cd5ed75516328fe2f2b68c4220fe`; build and deploy stages succeeded | Pass |
| Pages production | New project production branch `main`; production deployments disabled; preview deployments set to all branches | Pass, with public-preview caveat |
| Staging D1 | `mymoney-staging-db`, UUID `44c9f8e1-6f03-4bf4-a022-3d43d001a5e3`; zero application tables | Pass |
| Staging Worker | `mymoney-next-staging-api`; only binding is `DB` to the dedicated staging D1; script returns HTTP 503 and `Cache-Control: no-store` | Pass as uninitialised fail-closed placeholder |
| Worker hostnames | workers.dev and Worker preview subdomains disabled | Pass |
| Production Worker | Existing `mymoney-app` remains bound to production D1 and retains its production secrets/configuration | No change made |
| Lockfile | `frontend-next/package-lock.json` committed; lockfile v3; 317 package entries | Included in this PR |

## Outstanding risks and acceptance gaps

1. **Cloudflare Access is not configured.** The new Pages preview and its aliases must be treated as publicly reachable. Do not place private or real financial data there.
2. **Legacy Pages project remains broad.** The old `mymoney-staging` project still points at repository root, watches all paths/branches, and has production deployments enabled on `main`. It is distinct from `mymoney-next-staging`; avoid using its URLs to validate the new frontend. No legacy setting was changed in this audit.
3. **Branch protection is unconfirmed.** Earlier GitHub API inspection showed `main` and `staging-next` as unprotected; branch-protection detail access returned 403. Do not claim enforced protection or required reviews.
4. **No staging backend integration test has been performed.** The Worker is deliberately a 503 placeholder; D1 is empty. This audit proves resource separation by configuration, not application-level API isolation.
5. **iPhone verification is partial.** The user supplied a screenshot showing the preview landing page rendered on iPhone Safari. Full navigation, accessibility, error-state and interaction testing remains open.
6. **The new Pages project's `fail_open` setting is true.** This is not an Access policy and must not be mistaken for access enforcement.

## Required next actions before any backend integration

- Decide whether to configure Cloudflare Access for the new Pages hostname and all preview aliases, or explicitly accept public preview exposure while using synthetic data only.
- Decide how to retire or constrain the old `mymoney-staging` preview workflow; make no change without separate approval.
- Verify branch controls through an administrator-capable path or explicitly record the limitation.
- Run the next CI workflow using committed lockfile and `npm ci`.
- Complete mobile/desktop smoke tests and record results.
- Obtain separate explicit approval before adding any API client, staging Worker routes, D1 schema, credentials, OAuth, backup or real data.

## Change inventory for PR #133 (historical)

- Added `frontend-next/package-lock.json`.
- Updated `docs/FM-03_FRONTEND_FOUNDATION.md` to reflect the merged foundation and live preview.
- Updated `frontend-next/README.md` to document the committed lockfile and current preview status.
- Added this audit record.
- No Cloudflare settings, production source, production Worker, production D1, secrets, OAuth, backup or live financial records changed.
