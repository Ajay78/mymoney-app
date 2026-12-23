# FM-02 — My Money Next Staging Isolation Remediation Design

**Status:** Approved design; documentation-only proposal. Implementation is not authorised.  
**Programme:** FM-01 — My Money Next premium frontend and PWA modernisation  
**Work item:** FM-02 — Staging isolation remediation design  
**Approval:** User approved all nine design decisions on 23 December 2026.  
**Repository:** `Ajay78/mymoney-app`

## 1. Purpose and governing boundary

This document defines the target isolation architecture and the evidence required before My Money Next may use a real staging backend. It follows the read-only FM-01B inspection documented in [the Cloudflare Infrastructure Audit](CLOUDFLARE_INFRASTRUCTURE_AUDIT.md).

**The current staging/production isolation is not verified.** In particular, the existing production Worker's Preview `DB` binding was observed pointing to the production D1 database `mymoney-db`. Cloudflare Access protection for the existing Pages previews also remains unverified. Do not use that Preview Worker for new staging backend tests.

This is a design, not an execution record. Approval of this document authorises documenting the design in a reviewable PR only. It does not authorise any Cloudflare or GitHub settings changes, resource creation, secret changes, application code, frontend scaffold, deployment, production data access, or PR merge. Each implementation stage requires a separate explicit approval.

## 2. Approved decisions

The project owner approved all nine decisions below on 23 December 2026:

1. Preserve the existing production path and configuration unchanged.
2. Leave the existing `mymoney-staging` Pages project untouched; do not repurpose it for My Money Next.
3. Use a separate Pages project for My Money Next staging.
4. Use a dedicated staging Worker and a dedicated staging D1 database. The staging Worker must bind only to the staging D1 database.
5. Use synthetic test records only. Never seed staging by copying production financial records or backups.
6. Disable Google OAuth and Google Drive backup in staging initially.
7. Use staging-only credentials and protect staging and preview URLs with Cloudflare Access before treating them as private.
8. Separate staging and production deployment branches/triggers so staging work cannot deploy the production site or Worker.
9. Require the isolation acceptance checks in Section 9 to pass before creating the new frontend scaffold or connecting it to a staging backend.

## 3. Existing production path — protected

The following path remains the production baseline:

`GitHub Pages (ajay78.github.io/mymoney-app) → production Worker (mymoney-app) → production D1 (mymoney-db)`

The following are explicitly out of scope for FM-02 implementation unless a future, separate approval names the exact change:

- Existing GitHub Pages production source, currently observed as branch `main`.
- Existing production Cloudflare Worker `mymoney-app`, its routes, runtime configuration, secrets, bindings and deployments.
- Production D1 `mymoney-db`, schema, records and backups.
- Production Google OAuth application, credentials, redirect URI and Google Drive `appData` storage.
- Production PWA manifest, service worker, cache/storage scope, domain and URL.
- Existing `mymoney-staging` Pages project and its current configuration.

Do not use production Worker endpoints such as `/health` or `/db-check` as test probes. The source audit found schema setup can run before normal route handling.

## 4. Target My Money Next staging topology

The proposed independent path is:

`Dedicated My Money Next Pages project → dedicated My Money Next staging Worker → dedicated staging D1 database`

Suggested resource names are provisional and must be checked for availability before any future creation:

| Resource | Suggested name | Requirement |
|---|---|---|
| Pages project | `mymoney-next-staging` | Separate from existing `mymoney-staging`; build root limited to the new frontend when it exists |
| Worker | `mymoney-next-staging-api` | Separate Worker; no production API fallback |
| D1 database | `mymoney-staging-db` | New empty database; staging Worker binds only to this database |
| Integration branch | `staging-next` | Dedicated staging deployment branch, subject to branch-protection capability and review |
| New Worker source directory | `worker-next/` | Proposed isolated source/config location; do not alter current Worker source |

Names and paths are design proposals, not evidence that these resources or directories exist.

### 4.1 Environment binding rules

- The staging Worker Production environment must bind `DB` only to the dedicated staging D1 database.
- Any staging Worker Preview environment must either bind only to the same dedicated staging D1 database or have no database binding. It must never bind to `mymoney-db`.
- No staging Pages Function or runtime variable may reference the production Worker URL or production D1 credentials.
- No environment may silently fall back to production when a staging URL, binding or secret is missing. Fail visibly and safely.
- Keep the production Worker Preview binding issue recorded as a separate legacy risk. FM-02 does not authorise changing it.

### 4.2 Data rules

- Use generated synthetic users, accounts, transactions, loans and lending records only.
- Never copy, export, import, restore or anonymise production financial records as a staging seed.
- Staging data must be disposable without affecting production.
- Label the environment clearly as STAGING in the UI and test instructions.
- Ensure any future sample-data reset is scoped exclusively to the staging database and requires an explicit, documented test action.

## 5. Secrets, encryption and external integrations

- Create a new staging-only encryption key if the staging backend requires one. Never reuse `APP_ENCRYPTION_KEY` from production.
- Do not copy production `GOOGLE_CLIENT_ID` or `GOOGLE_CLIENT_SECRET` into staging.
- Google OAuth and Google Drive backup remain disabled in the initial staging release.
- Do not invoke production OAuth start/callback, session or backup routes from staging.
- If Google integration becomes necessary later, first prepare a separate test Google Cloud OAuth application, staging-only redirect URI, isolated test account/storage and explicit consent/approval. Document the exact scopes and deletion/retention behaviour before implementation.
- Never place secrets in source control, build logs, client-side variables or PR descriptions. Client-visible configuration may contain only non-secret public values.

## 6. Access protection and preview privacy

Cloudflare Access coverage was not established during FM-01B; the Zero Trust interface showed a “Get started” screen. Treat all current and future preview URLs as potentially public until effective protection is verified.

Target requirements:

1. Protect the staging Pages production hostname.
2. Protect branch/PR preview hostnames as well, not only the primary staging hostname.
3. Require an approved identity before serving the staging app or API.
4. Prefer fail-closed behaviour for access enforcement where the platform supports it; do not interpret an application runtime “fail open” setting as an Access policy.
5. Verify an unauthenticated request is denied and an authenticated owner session is allowed.
6. Verify API routes cannot be reached through an unprotected alternate hostname.
7. Use synthetic data even after Access protection is active; Access is an additional boundary, not permission to use production data.

Do not begin Zero Trust onboarding or change Access policies under this documentation-only approval.

## 7. Git branches, builds and deployment separation

### 7.1 Branch model

Proposed workflow:

- `main` remains the existing production source branch for GitHub Pages.
- `staging-next` is the dedicated integration/deployment branch for My Money Next staging, if repository controls support the required review gates.
- Short-lived feature branches merge into `staging-next` through reviewed PRs.
- Do not merge staging work into `main` as a way to test it.
- Verify branch protection and required review controls before relying on them. The audit did not establish that `main` is protected.

If a dedicated integration branch cannot be protected or Cloudflare cannot target it independently, stop and present an alternative deployment design before implementation.

### 7.2 Build roots and path filters

- The new Pages project must build only the new frontend directory (proposed `frontend-next/`) and publish only its own output directory.
- The new staging Worker must have its own source/configuration root (proposed `worker-next/`) and its own D1 binding configuration.
- Use narrow allowlisted watch paths for each project. Do not copy the current broad `*` watch configuration into the new projects.
- A frontend-only change must not deploy either production or staging Worker unnecessarily.
- A staging Worker-only change must not deploy GitHub Pages production.
- Changes to shared documentation must not deploy production application assets or Worker code.
- Inspect actual Cloudflare build/deploy behaviour and GitHub Pages publishing behaviour after configuration; do not infer isolation from branch names alone.

No existing project's build root, watch paths or deployment settings are to be edited under this design approval.

### 7.3 Production release boundary

A staging deployment is not a production release. No automatic cutover, domain change, production URL replacement, production Worker integration or merge of the complete new frontend into `main` is authorised by FM-02.

## 8. PWA and browser-storage separation

- Give My Money Next staging its own manifest, icons, application name and service worker.
- Keep the staging service-worker scope on the staging origin/path only.
- Use staging-specific cache names and browser storage keys.
- Do not register, unregister, overwrite or clear the existing production service worker or caches.
- Do not share localStorage/IndexedDB namespaces with production.
- Same-origin production cutover, storage migration, cache migration and service-worker handover require a separate migration design and explicit approval.

## 9. Isolation acceptance checklist

No frontend scaffold, staging API integration or staging backend test may begin until the applicable checks below are evidenced and reviewed.

| Check | Pass condition | Evidence to retain |
|---|---|---|
| Resource identity | Separate Pages project, Worker and D1 exist | Dashboard names/IDs, with secrets omitted |
| Worker production binding | Staging Worker `DB` points only to staging D1 | Binding screenshot/export |
| Worker preview binding | Staging Preview points only to staging D1 or has no DB binding | Preview binding evidence |
| No production references | Staging runtime/build configuration contains no production Worker/D1 endpoint or credential | Configuration review |
| Secrets separation | No production secret is present in staging; staging key is independently generated | Secret-name/scope inventory only; never values |
| Data isolation | Synthetic test records can be created/read in staging without touching production | Staging-only test evidence and before/after staging metrics |
| Access protection | Unauthenticated requests are denied for primary and preview URLs; authenticated owner access succeeds | Access policy evidence and request results |
| OAuth/backup disabled | Staging cannot invoke production OAuth or Drive backup | Configuration and route-level negative tests |
| Build separation | Pages and Worker use their own roots and narrow path filters | Build configuration and trigger test evidence |
| Branch separation | Staging deploys from its designated branch; production remains on `main` | Branch and deployment records |
| PWA separation | Manifest, service worker, caches and storage are staging-origin scoped | Manifest/scope/cache review |
| Failure behaviour | Missing staging config fails closed; no production fallback occurs | Negative configuration test |
| Rollback | Staging deployment can be disabled/reverted without changing production | Documented rollback rehearsal |

A screenshot of a binding is not enough by itself if another environment or inherited binding could override it. Verify effective runtime configuration for each deployed environment. Never run tests that may mutate production.

## 10. Implementation phases and approval gates

The following sequence is a future proposal. Each phase requires separate explicit user approval before its actions begin.

| Phase | Proposed work | Gate |
|---|---|---|
| FM-02A | Reconfirm live repository and Cloudflare configuration; check resource naming, account capabilities, Access and deployment options (read-only) | Approval to perform fresh read-only preflight |
| FM-02B | Create dedicated staging D1, Worker and Pages resources; configure staging-only bindings and credentials | Separate explicit infrastructure implementation approval |
| FM-02C | Configure Access, branch controls, build roots and deployment triggers | Separate approval for access/deployment configuration |
| FM-02D | Run isolation acceptance tests and document evidence | Explicit approval for test actions; synthetic data only |
| FM-03 | Create the React/TypeScript/Vite frontend foundation in a separate branch/directory | Separate scaffold approval, only after isolation passes |

If the preflight reveals a platform limitation, cost, account-tier restriction, unavailable feature or unsafe configuration, stop and present the trade-off. Do not substitute an unisolated shortcut.

## 11. Rollback and incident containment

- Stop staging deployments and disable the staging project/Worker if isolation evidence fails.
- Revert staging-only configuration or deploy the last known-good staging revision.
- Keep production Pages, Worker, D1, OAuth, Drive backup, service worker and URL unchanged.
- Never restore production from staging or use staging data to repair production.
- If a production resource is discovered in staging configuration, treat the staging environment as unsafe, stop testing, remove the connection only after separate approval, and document the finding.
- Re-run production checks through the normal application path where feasible. Do not use production Worker endpoints known to have schema side effects as health probes.

## 12. Explicit non-goals and current status

This FM-02 design does not:

- Create or configure Cloudflare resources.
- Change Cloudflare Access, Pages, Worker, D1, DNS, secrets, bindings, build settings or deployment triggers.
- Change GitHub Pages, repository branch protection or GitHub Actions.
- Create `frontend-next/`, `worker-next/`, a package manifest or application code.
- Deploy any project or run any Worker/D1 test.
- Access, copy, migrate, reset or inspect production financial records or backups.
- Enable OAuth, Google Drive backup or production API integration in staging.
- Authorise a merge, release or production cutover.

**Current status:** FM-01B read-only inspection is documented; staging/production isolation remains **NOT VERIFIED**. FM-02 design is approved. Implementation has not started and is not authorised by this document. The next action is review of the documentation PR; after it is merged, seek a separate user decision on whether to begin FM-02A read-only preflight.

---
*This document is an approved target design, not evidence that any proposed resource, setting, policy or test currently exists or has been completed.*


## 13. FM-02B provisioning status update — 23 December 2026

The project owner approved FM-02B infrastructure creation on 23 December 2026. The three resource shells have now been created:

- Pages: `mymoney-next-staging` (`mymoney-next-staging.pages.dev`), project ID `a93fd758-4f95-40fc-9c73-c434d3bcc259`, production branch value `staging-next`; no Git source or deployment is configured yet.
- Worker: `mymoney-next-staging-api`; it currently contains only a fail-closed HTTP 503 placeholder and binds `DB` exclusively to the new staging D1. Its `workers.dev` and preview subdomains are disabled.
- D1: `mymoney-staging-db`, UUID `44c9f8e1-6f03-4bf4-a022-3d43d001a5e3`, created in APAC and verified empty (0 tables at creation/verification).

No staging application secret was created because the application source and exact secret contract are not yet available. Production credentials and data were not copied. Cloudflare Access remains disabled; the Pages hostname must be treated as potentially public and must not host sensitive content. No frontend scaffold, app API, branch connection, build triggers, or production changes were made.

**Updated status:** FM-02B resource provisioning is **partially complete**. Remaining deployment/access configuration is governed by FM-02C; synthetic-data isolation acceptance is FM-02D; frontend scaffold remains a separate FM-03 approval gate. The original design approval boundaries and production protections remain in force.


## 14. FM-02C preflight update — 23 December 2026

The dedicated Git branch `staging-next` has been created from reviewed `main` commit `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`. GitHub branch metadata reports both `main` and `staging-next` as unprotected. The connected GitHub integration cannot read branch-protection detail (HTTP 403); repository administration access is needed to establish and verify branch/ruleset protections. Do not rely on branch naming alone.

The Pages project remains disconnected and undeployed. This is intentional: the isolated `frontend-next/` source root does not exist yet, and connecting the project against the current repository root could publish the existing application rather than My Money Next. Likewise, the staging Worker remains a fail-closed 503 placeholder with its staging-only D1 binding; its public and preview subdomains remain disabled because a dedicated `worker-next/` source/configuration root is not yet available.

Cloudflare Access remains disabled (fresh API read returned `access.api.error.not_enabled`). No Access onboarding or policy was created. A separate explicit approval is required before enabling Access. Until authenticated and unauthenticated access tests pass, all staging hostnames remain potentially public and must not receive sensitive data.

**FM-02C status:** Readiness preflight complete; deployment and Access configuration deliberately deferred. Required order: establish branch/ruleset protection with repository admin access; create isolated frontend/Worker source roots under separately approved FM-03; connect Pages/Worker deployments with narrow root/path/branch filters; obtain separate Access approval and test full hostname coverage. No production resource or configuration was changed.
