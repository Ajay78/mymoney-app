# FM-01K — Integration & Release Readiness Audit

**Audit date:** 27 December 2026  
**Target:** `staging-next`  
**Previous accepted workstream:** FM-01J, PR #260, squash merge `8b7ee5db49237b93274aece5f8c9bfedfd71436a`  
**Scope:** Read-only release-readiness assessment of the current Next frontend, staging resources and documented operating controls.  
**Release status:** Not ready for production cutover. No production or infrastructure changes are authorised by this audit.

## 1. Executive assessment

FM-01J is now merged and accepted on staging. The application has a substantial set of canonical frontend workspaces, local audit history and current-schema JSON export/restore. However, the current environment is still a public, synthetic-data-only frontend preview with no operational backend integration. This is appropriate for continued staging review, but it is not evidence of production readiness.

**Recommendation:** Keep FM-01K in audit/planning. Do not start production cutover, real-data migration, OAuth/Drive activation, Worker/D1 integration, DNS changes, service-worker scope changes or Pages production enablement. First close the release gates below with explicit decisions and evidence.

## 2. Verified current state

### Frontend and deployment
- Repository: `Ajay78/mymoney-app`; integration target is `staging-next`.
- Dedicated Pages project: `mymoney-next-staging`, project ID `a93fd758-4f95-40fc-9c73-c434d3bcc259`.
- Live Pages configuration: repository source `Ajay78/mymoney-app`; root `frontend-next`; build `npm run build`; output `dist`; preview deployments enabled for all branches; path include `*`; no environment variables; Pages Functions not used.
- Live configuration reports `production_deployments_enabled: false`. Keep this disabled.
- The project currently has a preview deployment triggered from the FM-01J merge commit; the deployment was building during this audit. Do not use that as final deployment evidence until its deploy stage succeeds.
- The frontend entrypoint is React/TypeScript/Vite. `main.tsx` mounts the app and showcase routes; the reviewed entrypoint has no service-worker registration. `frontend-next/index.html` has no manifest link. `package.json` has no PWA plugin. Treat install/offline behaviour as unverified and not an accepted release capability.
- The frontend remains browser-local and mock/synthetic. The current app has no approved live API integration.

### Cloudflare Access and preview privacy
- A live Cloudflare Access API read returned `access.api.error.not_enabled`: Access is not enabled for this account.
- The Pages project therefore remains publicly reachable; preview URLs and aliases must be treated as public.
- Synthetic-only data is mandatory. Never enter personal financial data or use personal backup files in these previews.
- The separate legacy Pages project `mymoney-staging` is not the Next staging project. Existing documentation records that its production deployment configuration is broader; it must not be changed as part of this audit.

### Worker and D1
- The deployed `mymoney-next-staging-api` Worker source returns HTTP 503 with the message that the staging API is not initialized. It is a fail-closed placeholder, not an operational app backend.
- The dedicated staging D1 database is `mymoney-staging-db`, UUID `44c9f8e1-6f03-4bf4-a022-3d43d001a5e3`; live account listing reports zero tables.
- The production Worker and production D1 are separate named resources. No application integration was attempted and no resources were changed.
- Historical Worker Preview build automation has failed due to token/configuration issues. It is not required for frontend-only Pages review, but must be independently resolved before any Worker release workflow relies on it.

### Data portability and recovery
- FM-01J adds versioned local JSON export and validated restore for the current Next workspace schema, with record-count preview and explicit whole-workspace replacement.
- It does not provide legacy-format migration, Google Drive/OAuth backup, automatic cloud backup, cross-device restore, or verified disaster recovery.
- Restore must remain limited to synthetic staging data until field mapping, isolation, encryption/retention and rollback are separately approved and tested.

### GitHub governance
- PR #260 is merged to `staging-next`; no open feature PR was returned by the current open-PR search apart from the now-closed #260 stale result.
- Branch protection / required-review enforcement has not been independently verified in this audit. Do not claim that merge protections are enforced.
- Every feature still requires exact-head CI, a successful isolated Pages deployment, iPhone acceptance and explicit user merge approval.

## 3. Release-readiness gate matrix

| Gate | Current evidence | Status |
|---|---|---|
| Frontend module integration | FM-01E–FM-01J workspaces are present on staging; cross-module regression still needs one consolidated run | In progress |
| Production/staging isolation | Separate Pages project, Worker and D1 identities; Pages production deployment disabled; public preview | Partial pass; privacy caveat |
| Access control | Cloudflare Access is not enabled | Blocked for private preview use |
| Backend integration | Staging Worker returns 503; staging D1 has zero tables; no frontend API client | Not started / intentionally blocked |
| Backup/recovery | Current-schema local JSON export/restore only | Partial; not disaster recovery |
| Legacy data migration | No field-mapped legacy importer or migration rehearsal | Not started |
| PWA/offline compatibility | No manifest link or service-worker registration in reviewed entrypoint | Not verified |
| Browser/device compatibility | Individual iPhone staging acceptance exists; consolidated cross-module device matrix is absent | Partial |
| Accessibility | Per-feature checks exist; consolidated keyboard/screen-reader/contrast audit is absent | Partial |
| Automated verification | Per-PR checks exist; a fresh post-FM-01J full-suite run on the merged staging head is still required | Pending |
| Rollback/recovery | No production cutover plan, backup restore rehearsal or rollback rehearsal approved | Not started |
| Production release approval | No release/cutover approval | Not authorised |

## 4. Required FM-01K work sequence

1. **Staging baseline and full regression:** verify exact staging commit and deployment; run typecheck, lint, all tests and production build; test cross-module source links, one-event-one-effect, audit traceability, totals, theme, navigation and responsive layouts with synthetic data.
2. **Isolation and access decision:** decide whether public previews remain acceptable for synthetic-only work or whether Cloudflare Access is required. Do not enable Access or change Pages settings without explicit approval.
3. **Compatibility and PWA decision:** inspect desired install/offline scope, service-worker caching/update rules, URL/base-path handling, iOS Home Screen behaviour and browser support. No service worker should be added without an explicit cache/data-safety design.
4. **Backup and migration design:** map every legacy field/collection and unknown/optional field; define duplicate/omission reports, dry-run preview, atomicity, rollback, backup integrity and restore rehearsal. Google Drive/OAuth is a separately gated integration.
5. **Backend isolation design:** if the user later approves backend work, prove the staging Worker can only bind to staging D1 and cannot reach production resources; define auth/secrets, CORS, rate limits, logs, data retention and failure behaviour before implementation.
6. **Release and rollback plan:** define versioned release artifact, pre-release backup, smoke checks, rollback trigger, rollback owner/process, data compatibility and post-release verification. Production deployment remains a separate approval.

## 5. Explicit non-goals and protected boundaries

This audit does not authorise:
- Enabling Cloudflare Access or changing any Cloudflare settings.
- Worker/D1/API implementation, production bindings, secrets, OAuth or Google Drive.
- Legacy JSON conversion, real-data import, data migration or cutover.
- Enabling Pages production deployments, changing DNS/domains, service-worker scope or production GitHub Pages.
- Merging to production `main`, changing production data or deploying a production release.

Continue using synthetic data only. Keep `mymoney-next-staging` production deployments disabled.

## 6. Review decisions needed before implementation

The user should review the following decisions before any implementation work:
1. Is public, synthetic-only Pages preview exposure acceptable for the remaining staging work, or should access-control design be prioritised?
2. Should FM-01K remain a frontend-only integration/release-readiness programme for now, with Worker/D1/Drive work explicitly deferred?
3. Is PWA/offline capability a required release gate, or should release target remain online-only browser/Home Screen shortcut use?
4. Should legacy data migration and Google Drive backup be treated as a separate future project after the frontend release gates?

No assumption is made on these decisions. Until they are explicitly resolved, keep the current synthetic-only frontend boundary.

## 7. Evidence sources

- Live Cloudflare Pages project configuration for `mymoney-next-staging`, read 27 December 2026.
- Live Cloudflare Access API response: Access not enabled, read 27 December 2026.
- Live deployed source of `mymoney-next-staging-api`: HTTP 503 fail-closed placeholder, read 27 December 2026.
- Live D1 database listing: dedicated `mymoney-staging-db` reports zero tables, read 27 December 2026.
- `docs/CURRENT_STAGING_OPERATIONS.md` (historical operating facts; revalidation caveats retained).
- `docs/FM-03_STAGING_ISOLATION_AUDIT.md` (23 December 2026 isolation audit; stale items are not silently promoted to current evidence).
- `docs/FM-01J_PLATFORM_DATA_SAFETY_AUDIT.md` and PR #260 (FM-01J scope and local portability boundary).
- `frontend-next/package.json`, `frontend-next/index.html`, `frontend-next/src/main.tsx`, `frontend-next/vite.config.ts` (current frontend entry/build structure).

**Status:** Audit drafted on a documentation-only branch for review. No implementation, configuration change, release, merge or production action is included.
