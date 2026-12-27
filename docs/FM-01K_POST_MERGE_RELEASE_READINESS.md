# FM-01K — Post-merge release-readiness checkpoint

**Date:** 27 December 2026  
**Base:** `staging-next` at `41c61f6a813e590fefcaced3fb575a6e5dabeb33` (PR #270 squash merge)  
**Scope:** Read-only post-merge audit. This document does not authorise deployment, Worker/D1 changes, real-data handling, import, rollback execution or production release.

## 1. Current verified state

- PR #270 is merged to `staging-next`; its exact reviewed head passed TypeScript, ESLint, 448 tests across 44 files and production build.
- The PR preview deployment for exact head `7274d80b3b6825063a5c132ff155dff546e5780a` completed successfully. User confirmed iPhone review passed before merge.
- Legacy migration candidate remains dry-run only. `canImport` remains false.
- No production `main`, legacy app/service, Worker, D1, OAuth, Drive or personal financial backup was changed as part of PR #270.

## 2. Browser regression gate — blocked, not passed

A read-only browser regression was attempted against the exact PR preview:

`https://79e74d4e.mymoney-next-staging.pages.dev`

The installed Website QA skill requires the `website-qa` skill identifier to be passed to its browser runner. The connected runner's published input schema rejects that identifier as unsupported. The run therefore did not start; no browser journey or rendered-layout observation was obtained.

**Status:** Blocked by tool integration mismatch. This is not a product failure and not a successful browser test. No substitute Fetch-only/static check is represented as visual or functional QA.

Required follow-up when the runner supports the required skill:
- Read-only signed-out landing/dashboard load.
- Top-level navigation and return-to-dashboard paths.
- Visible layout checks for clipping, overlap, broken labels, blank sections and excessive scrolling.
- Record actual viewport/device coverage. Do not infer iPhone coverage from desktop.

No test records were created.

## 3. Worker/D1 isolation — source-level finding

Read-only source inspection of `staging-next` found:

- Repository-root `wrangler.jsonc` identifies the legacy Worker `mymoney-app` and binds its `DB` binding to the existing production D1 database.
- There is no separate repository-root staging Wrangler configuration in the inspected root inventory.
- The legacy Worker source calls `ensureSchema(env.DB)` before route dispatch. A seemingly harmless request can therefore attempt D1 schema writes; do not probe this Worker as part of a read-only staging test.
- The legacy Worker source contains OAuth/session and Google Drive backup routes. It is not the Next frontend's staging API placeholder.
- Existing release-readiness documentation identifies a separate `mymoney-next-staging-api` Worker and dedicated staging D1 as distinct resources, with the API currently fail-closed and the staging D1 previously observed empty. This does not make the legacy Worker safe to deploy.

**Status:** Not ready for Worker build/deploy. Do not run Wrangler preview/deploy against the shared root config, do not edit its production binding, and do not add guessed D1 identifiers or preview bindings.

Safe design required before any backend implementation:
1. Inventory live Worker names, routes, bindings and D1 IDs read-only.
2. Create an explicitly separate staging Wrangler config referencing only a verified staging Worker and verified staging D1.
3. Add automated guardrails that fail if the staging config contains production resource identifiers or production routes.
4. Review secrets, OAuth redirect URIs, CORS origins, authentication, rate limits, logs and retention separately.
5. Prove the staging Worker cannot access production D1 or Drive credentials before any deployment or schema operation.

No Worker, D1, secret, route or Cloudflare configuration was changed in this checkpoint.

## 4. Next frontend PWA/offline inventory

The Next frontend remains a Vite app:
- `frontend-next/index.html` does not link a web app manifest.
- `frontend-next/src/main.tsx` does not register a service worker.
- `frontend-next/vite.config.ts` has the React plugin only; no PWA plugin is configured.
- `frontend-next/public` contains bank-logo assets only in the inspected tree; no Next-specific manifest or service worker is present.
- Root `manifest.webmanifest` and `sw.js` belong to the preserved legacy app and must not be reused or moved into the Next app without a separately reviewed cache and scope design.

**Status:** Next PWA/offline support is not implemented. The iPhone Home Screen shortcut experience is not evidence of offline capability.

Before implementation, define:
- Whether the goal is installability only, offline app-shell launch, or offline financial-data access (these have materially different data-safety risks).
- Cache allowlist and explicit exclusions for financial API responses, backup files, OAuth/session content and user data.
- Versioned cache invalidation, update prompt/activation behavior and rollback strategy.
- iOS Safari/Home Screen limitations and a real-device test matrix.
- Offline read/write semantics; no queued financial writes should be introduced implicitly.

No PWA files, service worker, cache rules or build plugins were added.

## 5. Rollback and recovery rehearsal

**Status:** Not performed.

A safe rehearsal must use a separate synthetic environment and must not use the user's personal backup, production browser storage, production Worker/D1 or Google Drive. It should verify:
- A known-good release artifact and its checksum.
- A pre-change synthetic snapshot.
- Reversible deployment/configuration rollback steps.
- Data-schema compatibility and recovery from a failed migration candidate.
- A documented stop condition and post-rollback smoke test.

The existing local recovery feature is same-device recovery; it is not a verified disaster-recovery or production rollback plan.

## 6. Gate summary and sequence

| Gate | Status | Boundary |
|---|---|---|
| FM-01K field-level migration audit | Merged; exact-head CI and iPhone review passed | Import remains disabled |
| Browser visual/functional regression | Blocked by browser tool schema mismatch | No browser pass claimed |
| Worker/D1 staging isolation | Not ready; shared legacy config points at production resources | No Wrangler preview/deploy or D1 mutation |
| Next PWA/offline | Not implemented; scope needs decision | No cache/service-worker changes |
| Rollback/recovery rehearsal | Not performed | Synthetic environment only |
| Production release/cutover | Not authorised | No production action |

Recommended next sequence:
1. Restore a supported browser QA runner and complete the read-only browser regression.
2. Complete the Worker/D1 isolation design and verify live resource identities without deploying.
3. Agree the PWA/offline target and data-cache boundaries before implementation.
4. Design and rehearse rollback using synthetic data only.
5. Keep migration import disabled until a separately reviewed atomic import, pre-import export and rollback design exists.

**Guardrails:** `staging-next` only; public previews remain synthetic-data-only; preserve the frozen legacy app and its data; no personal backup upload; no Worker/D1/Drive/OAuth mutation; no production merge or release.
