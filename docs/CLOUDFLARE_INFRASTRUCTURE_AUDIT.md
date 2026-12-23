# Cloudflare Infrastructure Audit

**Audit date:** 23 December 2026  
**Purpose:** Preserve the Cloudflare configuration observed during My Money frontend-modernisation discovery. This is a read-only snapshot, not a complete account-wide security audit.

## 1. Scope and safety

This record is based on Cloudflare dashboard screenshots and text transcriptions supplied by the project owner, plus repository/Worker source inspection recorded during the same discovery.

- No Cloudflare settings, secrets, bindings, deployments, databases, or code were changed during the audit.
- No secret values, OAuth tokens, database rows, or financial records were requested or inspected.
- No Worker endpoints were called.
- **Do not use `/health` or `/db-check` as harmless probes.** Source inspection found `ensureSchema()` executes before normal route handling and can create D1 schema objects.
- Values not visible in the evidence are marked unverified; do not infer them.

## 2. Hosting and project inventory

| Component | Observed identity | Role / notes |
|---|---|---|
| Existing production frontend | GitHub Pages: `ajay78.github.io/mymoney-app` | Current live frontend; production frontend is not Cloudflare Pages. |
| Production Cloudflare Worker | `mymoney-app` — `mymoney-app.aixenon7.workers.dev` | Backend for OAuth/session and Google Drive `appData` backup; has a D1 binding. |
| Cloudflare Pages staging project | `mymoney-staging` — `mymoney-staging.pages.dev` | Separate Pages project used for staging. |
| Git repository | `Ajay78/mymoney-app` | Observed as connected repository for staging Pages and Worker. |

## 3. Cloudflare Pages: `mymoney-staging`

### 3.1 Overview and deployments

- Project name: `mymoney-staging`.
- Connected Git repository: `Ajay78/mymoney-app`.
- Production branch shown: `main`.
- Automatic deployments were shown as enabled.
- Latest successful deployment visible in the screenshot used commit prefix `a581d54`; the full main commit recorded in project context is `a581d54a2f1abfacf48760023feeb39eb0c03968`.
- Preview deployments were enabled; multiple branch preview deployments were visible.

### 3.2 Build configuration

| Setting | Observed value |
|---|---|
| Root directory | `.` (repository root) |
| Build command | Blank |
| Build output directory | `.` |
| Build watch paths | `*` (broad include pattern) |

**Assessment:** This is not configured as a dedicated `frontend-next` build. The broad watch path means repository changes can trigger staging builds; exact trigger behaviour should be verified against Cloudflare's build settings before relying on path isolation.

### 3.3 Runtime, preview access, and bindings

- Pages Functions runtime section showed Placement, Compatibility date, and Compatibility flags, but actual values were not visible in the supplied evidence.
- Fail open/closed setting was shown as **Fail open**.
- Preview access notice stated preview deployments are public by default unless protected with Cloudflare Access.
- The staging Pages settings screenshot showed no Pages bindings and no environment variables/secrets listed. This describes the displayed Pages configuration only; it does not prove there are no external integrations or account-level policies.
- The screenshots did not establish whether Cloudflare Access policies are configured for this project.

## 4. Production Worker: `mymoney-app`

### 4.1 Git/build configuration

- Connected Git repository: `Ajay78/mymoney-app`.
- Production branch was not visible in the captured settings text.
- Build watch paths showed **Include paths: `*`**.
- Builds section stated: **No build variables or secrets configured**.
- No deploy hooks were defined.
- No cron triggers were configured.
- No queue consumers were configured.
- No email routing rules were configured.
- Build command, deploy command, and root directory values were not supplied in the captured settings text.

### 4.2 Runtime D1 binding — critical finding

**Production binding observed**

- Binding name: `DB`
- D1 database: `mymoney-db`

**Preview binding observed under Worker Bindings → Previews (Base)**

- Binding name: `DB`
- D1 database: `mymoney-db`

**Critical isolation finding:** Worker Preview is configured with the same D1 database target as Production. Preview Worker deployments therefore have a configuration path to the production D1 database. Treat this as a blocker for staging backend tests until a separate staging Worker and staging D1 database are established and verified.

This finding does **not** prove that preview code has accessed or modified production records.

### 4.3 Runtime variables and secrets

| Type | Name | Observed purpose / note |
|---|---|---|
| Secret | `APP_ENCRYPTION_KEY` | Application encryption key; value was encrypted/hidden and not inspected. |
| Variable | `GOOGLE_CLIENT_ID` | Google OAuth client identifier. |
| Secret | `GOOGLE_CLIENT_SECRET` | Google OAuth client secret; value was not inspected. |

**Important distinction:** “No build variables or secrets configured” appeared in the Builds section. It does not contradict the separately observed runtime Variables and Secrets inventory above. Keep production credentials in Production only; do not copy them into staging.

## 5. D1 database: `mymoney-db`

The D1 Overview screenshot identified the database as `mymoney-db` and showed the following metrics for the selected **Last 24 hours** window:

| Metric | Observed value |
|---|---:|
| Total queries | 413 |
| Rows read | 74 |
| Rows written | 0 |
| Current storage used | 45.06 kB |
| Number of tables | 4 |
| Displayed region | Asia Pacific (APAC) |

**Interpretation limits:** These are dashboard metrics for the selected time range. They do not identify which deployment generated the queries, establish who initiated them, or prove that the database has never been written to. No SQL was run and no table contents were opened.

## 6. Risk register

| Risk | Evidence | Priority | Required treatment |
|---|---|---|---|
| Preview Worker shares production D1 | Production and Previews (Base) both show `DB → mymoney-db`. | **Critical** | Do not use this Preview Worker for staging tests. Establish a separate staging Worker and D1 database, then verify both environments. |
| Staging previews public by default | Pages preview-access notice says previews are public unless Cloudflare Access protects them. | High | Review/configure Access protection before using previews with anything sensitive; use synthetic data regardless. |
| Broad Pages build watch | Include paths: `*`. | Medium | Design and verify path filters so unrelated changes do not trigger inappropriate builds. |
| Broad Worker build watch | Include paths: `*`. | Medium | Separate Worker build triggers from frontend-only work and verify exact build/deploy behaviour. |
| Staging build uses repository root | Root `.`; build command blank; output directory `.`. | High | Do not repurpose current staging Pages settings without a deliberate migration plan. Prefer a separate Next Pages project/root. |
| Staging runtime/access policies incompletely evidenced | Compatibility values and actual Access policy were not shown. | Open | Inspect exact settings before approving staging architecture. |

## 7. Recommended target isolation

Preserve the existing production path:

`Production frontend (GitHub Pages) → Production Worker → Production D1`

Establish an independent staging path for My Money Next:

`Dedicated staging Pages project → Dedicated staging Worker → Dedicated staging D1`

Requirements:

1. Use synthetic test data only in staging.
2. Do not point the new frontend at the production Worker or production D1.
3. Do not copy production `APP_ENCRYPTION_KEY` or Google OAuth secrets into staging.
4. Disable Google OAuth/Drive backup in staging unless a separate, explicitly approved test OAuth application and isolated test storage are established.
5. Protect preview deployments with Cloudflare Access before treating them as private.
6. Use a separate PWA manifest/service-worker scope and staging URL to avoid interfering with production.
7. Keep production deployment triggers and build outputs isolated from `frontend-next` work.
8. Verify effective bindings and environment scopes after any future configuration change.

## 8. Outstanding verification checklist

- [ ] Inspect actual Cloudflare Access policies for the staging Pages project and preview URLs.
- [ ] Verify Pages project environment bindings and confirm no production Worker URL or production credentials are supplied to staging at runtime.
- [ ] Record exact Worker Production and Preview binding configuration after the remediation plan is approved.
- [ ] Verify Worker production branch and full build configuration.
- [ ] Verify Pages and Worker deployment trigger/path-filter behaviour.
- [ ] Confirm a dedicated staging D1 database exists before any staging backend integration.
- [ ] Confirm the existing GitHub Pages production deployment remains unaffected by new frontend work.

## 9. Project decisions and approval boundary

**Approved roadmap direction:** Establish the technical foundation and prove staging/data isolation first; then make the Dashboard the first major visual milestone.

**Approval boundary at the time of this audit:** Read-only infrastructure discovery only. The project owner had not approved creating projects/databases, changing bindings or Access policies, changing build settings, creating a frontend scaffold, deploying code, or modifying production.

Proceed only after explicit approval of the relevant implementation step and review of the isolation design.

---

*Evidence note: This record reflects the Cloudflare dashboard screenshots and text transcriptions shared on 23 December 2026, together with previously inspected repository/Worker source details recorded in the project discussion. Where a value was not visible, it is explicitly marked unverified rather than inferred.*


## 10. FM-01B follow-up verification — 23 December 2026

This section records additional dashboard evidence supplied after the initial snapshot. Where newer observations are provided here, they supersede corresponding earlier “not visible” or outstanding-check statements.

### 10.1 Staging Pages — build settings

The project owner inspected `mymoney-staging` → Settings → Builds & deployments:

| Setting | Observed value |
|---|---|
| Connected repository | `Ajay78/mymoney-app` |
| Root directory | `.` |
| Build command | Blank |
| Build output directory | `.` |
| Production branch | `main` |
| Automatic deployments | Enabled |
| Build watch include paths | `*` |
| Build system version | Version 3 |

### 10.2 Production Worker — build settings

The project owner inspected `mymoney-app` → Settings → Builds & deployments:

| Setting | Observed value |
|---|---|
| Connected repository | `Ajay78/mymoney-app` |
| Production branch | `main` |
| Build watch include paths | `*` |
| Build command | Blank |
| Deploy command | Blank |
| Root directory | Not populated in the supplied text |

The Builds screen displayed separate **Production** and **Previews (Base)** sections. Their presence alone does not establish the complete preview deployment configuration or prove that a preview was deployed.

### 10.3 Cloudflare Access — inspection outcome

The project owner navigated to Cloudflare Zero Trust. The interface displayed a **“Get started”** onboarding screen rather than an existing Applications inventory.

**Outcome: Access protection remains unverified.** This is consistent with Zero Trust onboarding not having been completed in the account context shown, but it does not conclusively establish whether another Access application, policy, or protection mechanism covers the staging hostname or preview URLs. No onboarding or configuration action was taken.

Treat staging preview URLs as potentially public until protection is independently confirmed. Do not enter sensitive data or rely on privacy of preview URLs.

### 10.4 GitHub Pages — production publishing source

The project owner inspected repository Settings → Pages. GitHub displayed:

- Site live at `https://ajay78.github.io/mymoney-app/`.
- Publishing source: **Deploy from a branch**.
- Publishing branch: **`main`**.
- The page reported a recent deployment by the repository owner.

This confirms the production frontend is published from `main`. It does not establish branch protection, required reviews, workflow approval gates, or the full deployment history. Those controls remain unverified.

### 10.5 Updated interpretation and risk status

1. Both Cloudflare staging Pages and the production Worker are connected to the same repository and use `main` as their production branch.
2. Both inspected Cloudflare build configurations use the broad include path `*`. This indicates broad build watching, but does not by itself prove that every commit causes a deployment or that staging can deploy production.
3. GitHub Pages also publishes from `main`. A change merged to `main` is therefore within the source branch used by the production site; exact deployment timing and approval controls were not established by the Pages settings screen.
4. The confirmed Preview Worker binding to `DB → mymoney-db` remains the critical isolation blocker. No evidence in this follow-up changes that finding.
5. The Zero Trust “Get started” screen is not proof of an Access policy protecting staging. Access protection remains unverified and should be treated as absent for operational safety until proven otherwise.

### 10.6 FM-01B inspection checklist status

- [x] Identify production frontend, production Worker, and staging Pages project.
- [x] Inspect staging Pages branch, automatic deployment, root/build configuration, and watch paths.
- [x] Inspect production Worker branch, build/deploy command fields, and watch paths.
- [x] Inspect GitHub Pages publishing source and branch.
- [x] Attempt to inspect Cloudflare Access Applications; record outcome as inconclusive because the interface showed “Get started”.
- [x] Record the shared production D1 Preview binding as a confirmed critical risk.
- [ ] Confirm an effective Cloudflare Access policy covers the staging Pages hostname and preview URLs.
- [ ] Verify the complete effective Worker Preview environment and its bindings before any preview backend use.
- [ ] Establish and verify a dedicated staging D1 database before any staging backend integration.
- [ ] Verify branch protection / review requirements and exact deployment approval controls for `main`.

**FM-01B result:** Read-only inspection is complete for the dashboard areas the owner could access and provide. **Staging/production isolation is NOT verified and must not be described as safe or complete.** The critical shared-D1 Preview binding and unresolved Access protection are blockers for staging backend tests. No Cloudflare setting, secret, binding, deployment, database, or application code was changed as part of FM-01B.

### 10.7 Approval boundary

This follow-up documents observed settings only; it does not authorize remediation. Any future change to Cloudflare Access, D1 bindings, Worker environments, Pages settings, deployment triggers, GitHub branch protection, or production deployment configuration requires separate explicit approval from the project owner. Until then, avoid production Worker endpoint probes and use synthetic data only.


## 11. Direct Cloudflare API verification — 23 December 2026

**Verification method:** Read-only Cloudflare account API inspection using the connected Cloudflare integration. This section supplements (and does not erase) the dashboard evidence above. No settings, bindings, secrets, resources, deployments, or database contents were changed or queried.

### 11.1 Account identity and account security

| Setting | Live API observation | Assessment |
|---|---|---|
| Account | Aixenon7 Gmail account's Cloudflare account | Connected account confirmed |
| Account type | Standard | Observed |
| Enforce two-factor authentication | `false` | Security hardening recommendation: enable account-level 2FA after reviewing access impact; no change made |
| API access enabled | `null` | Not interpreted as enabled or disabled |
| Account creation | 15 December 2026 | Observed |

### 11.2 Pages project — `mymoney-staging`

The live API confirms the project is still present and connected to `Ajay78/mymoney-app`.

| Setting | Live API observation |
|---|---|
| Project URL | `https://mymoney-staging.pages.dev` |
| Production branch | `main` |
| Git deployments | Enabled |
| Production deployments | Enabled |
| Preview deployment setting | All branches |
| Preview branch include | `*` |
| Preview branch exclude | None |
| Build watch include | `*` |
| Build watch exclude | None |
| Root directory | Repository root (empty API value) |
| Build command | Blank |
| Output directory | `.` |
| Build image major version | 3 |
| Compatibility date | `2026-12-17` |
| Compatibility flags | None |
| Pages Functions | Not used by this project (`uses_functions=false`) |
| Preview and production environment variables | API returned null at project configuration level; latest deployment returned an empty environment-variable object |

**Latest deployment observed:** successful deployment `0f00c760-de9a-45e9-be9a-7b7d9809ea27`, URL `https://0f00c760.mymoney-staging.pages.dev`, triggered by a push to `main` at commit `b04a6a21ae2c541ffadd0efc55594f055a0912f7`. Cloudflare classifies this deployment as environment `production` for the Pages project. This is the existing project's production deployment slot; it does not make this project the approved My Money Next staging environment.

**Interpretation:** This live state confirms the earlier concern: the existing Pages project is not a branch-isolated staging lane. It deploys from `main`, allows all preview branches, and watches all repository paths. Per the approved FM-02 decision, leave this project unchanged and do not repurpose it for My Money Next.

### 11.3 Production Worker — `mymoney-app`

| Setting | Live API observation |
|---|---|
| Worker name | `mymoney-app` |
| workers.dev hostname | `mymoney-app.aixenon7.workers.dev` (enabled) |
| Preview URL observed | `https://275c91fa-mymoney-app.aixenon7.workers.dev` |
| Compatibility date | `2026-12-15` |
| Compatibility flags | None |
| Usage model | Standard |
| Observability | Enabled |
| Log persistence | Enabled |
| Invocation logs | Enabled |
| Log head sampling rate | 1.0 (100%) |
| Query-string redaction | Disabled (`redact_query_string=false`) |
| Trace collection | Disabled |
| Logpush | Disabled |
| Cron schedules | None observed |
| Routes/custom domains | No Worker routes/custom domains returned by the architecture inspection |

**Security/privacy recommendation (not an instruction to change now):** review whether query strings can contain OAuth codes, tokens, identifiers, or other sensitive values. With query-string redaction disabled and persisted invocation logs enabled, avoid putting secrets or personal/financial data in URL query parameters. Evaluate enabling redaction as a separately approved security change. Do not disable or alter logging as part of this documentation update.

### 11.4 Worker resource binding and preview exposure

The live Worker architecture inspection identifies the Worker preview endpoint and a D1 resource binding named `DB` targeting `mymoney-db`. The database identifier matches the production D1 database recorded below and in `wrangler.jsonc`.

This is consistent with the previously captured dashboard evidence that the Worker Preview binding also targets the production database. **Treat the preview Worker as production-connected and unsafe for staging backend tests.** The architecture diagram is a configuration snapshot, not proof that the preview endpoint has been invoked or that any production records were changed.

### 11.5 D1 database — `mymoney-db`

| Setting | Live API observation |
|---|---|
| Database name | `mymoney-db` |
| Database ID | `cb2338d7-94ed-4934-8e63-f23972adc1a3` |
| Created | 15 December 2026 |
| Jurisdiction | None specified in returned metadata |
| Reported table count | 0 |
| Reported file size | 45,056 bytes |

**Important discrepancy:** The earlier Cloudflare dashboard screenshot showed 4 tables and approximately 45.06 kB of storage, while the current database-list API response reports 0 tables and 45,056 bytes. The storage figure is broadly consistent, but the table-count difference is unresolved. No SQL, schema inspection, export, or data query was performed. Do not infer that the database is empty or that its schema has been deleted. Resolve the discrepancy only through a separately approved, read-only schema verification step.

### 11.6 Confirmed findings, risks, and recommended treatment

| Finding | Status | Treatment |
|---|---|---|
| Existing Pages project deploys production slot from `main` | Confirmed by live API | Leave untouched; create a separate Pages project for My Money Next only after implementation approval |
| Pages previews accept all branches and watch all paths | Confirmed | Do not rely on this project for isolated staging |
| Production Worker preview endpoint is enabled and architecture shows production D1 binding | Confirmed | Do not use for staging tests |
| Worker logs persist and query-string redaction is disabled | Confirmed | Avoid sensitive query parameters; consider separately approved redaction hardening |
| Account-level 2FA enforcement is false | Confirmed | Recommend account-security review and explicit approval before changing |
| Cloudflare Access policy protecting Pages preview URLs | Not established by these API calls | Continue treating preview URLs as public until policy coverage is independently verified |
| D1 table count differs from prior dashboard screenshot | Unresolved | No data/schema action; request approved read-only verification |
| Dedicated My Money Next staging Pages/Worker/D1 resources | Not present in returned inventory | Create only under a separately approved FM-02 implementation step |

### 11.7 Updated implementation sequence

The approved FM-02 design remains authoritative. The next safe sequence is:

1. Review this documentation update in GitHub; do not merge without the owner's review/approval.
2. If separately approved, perform FM-02A read-only preflight: confirm naming availability, account capabilities, Access options, and exact staging deployment controls.
3. Obtain separate explicit approval before creating any staging resources or changing any Cloudflare setting.
4. Create the dedicated staging D1, Worker, and Pages project only under that approval; bind the staging Worker exclusively to staging D1.
5. Configure staging-only credentials and Access protection; keep OAuth and Google Drive backup disabled initially.
6. Prove branch/deployment separation and run the approved isolation acceptance checks with synthetic data only.
7. Only after acceptance passes, seek approval for the frontend scaffold.

**No implementation authorisation is implied by this audit.** Production Pages, production Worker, production D1, production OAuth/Drive backup, the existing `mymoney-staging` project, and all current Cloudflare settings remain out of scope for this documentation-only change.

---

*Evidence boundary: API values above are the values returned during the read-only inspection on 23 December 2026. Secrets and secret values were not read. D1 SQL/data were not queried. Access policies were not verified by this inspection. The Cloudflare API response and the prior dashboard screenshots are retained as separate evidence sources where their observations differ.*


## 12. FM-02A read-only staging preflight — 23 December 2026

**Scope:** Read-only inventory and schema verification after PR #130 was merged. No Cloudflare configuration, resource, binding, secret, deployment, DNS, Access policy, or production data was changed. The one D1 statement below only reads SQLite schema metadata.

### 12.1 PR #130 merge and Pages side effect

PR #130 was squash-merged to `main` as commit `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`.

**Important operational observation:** Because the existing `mymoney-staging` Pages project is connected to `main` with production deployments enabled, this documentation-only merge automatically triggered a deployment in that project's **production** environment. Deployment `b5dcde7d-9a14-458d-bd00-871f97d92e00` at `https://b5dcde7d.mymoney-staging.pages.dev` completed successfully. This was the expected Pages Git-integration side effect of merging to `main`; it was not a deployment of new app functionality or a change to Worker/D1 resources. This confirms that the current project must not be used as the isolated staging lane.

### 12.2 Account resource inventory

Live read-only account inventory returned exactly:

| Resource type | Matching resources | Result |
|---|---|---|
| Pages projects | `mymoney-staging` | No separate My Money Next Pages project found |
| Workers matching `mymoney` | `mymoney-app` | No separate My Money Next Worker found |
| D1 databases | `mymoney-db` | No separate staging D1 found |

No similarly named isolated resources were found in the returned inventory. This is the key FM-02A readiness gap: staging cannot yet be considered isolated because the only discovered Worker and D1 are production resources.

### 12.3 Cloudflare Access availability

A read-only request to list account Access applications returned HTTP 403 with Cloudflare error `access.api.error.not_enabled` and the message that Access is not enabled for this account.

**Conclusion:** There is currently no account-level Cloudflare Access configuration available to verify or apply to the new preview hostnames. Do not publish sensitive staging data or enable public access under the assumption that Pages previews are protected. Enabling Access is a separate account-level action requiring explicit owner approval and configuration of a suitable identity/authentication policy.

### 12.4 Production D1 schema discrepancy resolved

The D1 database-list endpoint still reports `num_tables=0`, but a separate read-only query against `sqlite_master` returned five table entries:

- `_cf_KV` (Cloudflare internal table)
- `google_credentials`
- `oauth_handoffs`
- `oauth_states`
- `sessions`

This resolves the earlier uncertainty: the database does contain application tables. The discrepancy is between the D1 list metadata's reported table count and the actual SQLite schema query. The read-only query returned five schema entries; four are application tables and one is Cloudflare's internal table. No rows from application tables were selected or modified.

### 12.5 Updated FM-02A decision

**Read-only preflight complete. Infrastructure creation is not yet authorised by this section.** Before proceeding to the first resource-creation step, the owner must explicitly approve:

1. Creation of a dedicated staging D1 database, with a distinct ID from production `mymoney-db`.
2. Creation of a dedicated staging Worker, with its `DB` binding targeting only the new staging D1.
3. Creation of a separate Pages project for the staging frontend, with explicit staging-only branch/deployment rules; do not repurpose `mymoney-staging`.
4. A separate decision on enabling Cloudflare Access for preview/staging URLs. Until Access is enabled and tested, use synthetic/non-sensitive data only and do not treat the URLs as private.
5. Staging-only environment variables and credentials. Do not copy production secrets, OAuth credentials, Google Drive backup access, or real user data into staging.

### 12.6 Required acceptance checks after separately approved creation

- [ ] Staging Pages project is distinct from existing `mymoney-staging` and Git branch controls prevent accidental production promotion.
- [ ] Staging Worker is distinct from `mymoney-app`.
- [ ] Staging Worker's `DB` binding points to the staging D1 UUID only.
- [ ] No staging Worker version, preview, or environment can reach production `mymoney-db`.
- [ ] Production Worker and D1 configuration remains unchanged.
- [ ] Access protection is tested from an unauthenticated browser session before any sensitive data is used.
- [ ] Synthetic test data is used for all staging acceptance tests.
- [ ] Deployment, rollback, backup, and environment separation are documented and independently reviewed.

*Evidence boundary: this section records Cloudflare API inventory and a read-only SQLite schema metadata query observed on 23 December 2026. The Cloudflare Access list call failed because Access is not enabled. No Access application or policy was created. No production application rows were read or changed.*


## 13. FM-02B staging resource provisioning — 23 December 2026

**Approval:** The project owner explicitly approved FM-02B infrastructure creation on 23 December 2026. This approval covers the dedicated staging D1 database, Worker and Pages project only. It does not approve Cloudflare Access onboarding, account-wide security changes, frontend scaffold, production changes, or release/cutover.

### 13.1 Resources created

| Resource | Created identity | Live verification |
|---|---|---|
| D1 | `mymoney-staging-db` | UUID `44c9f8e1-6f03-4bf4-a022-3d43d001a5e3`; created in APAC; 0 tables at verification |
| Worker | `mymoney-next-staging-api` | Dedicated Worker script; compatibility date `2026-12-23`; deployment/version ID `3e5156d0896443a19170766441356b63` |
| Pages | `mymoney-next-staging` | Project ID `a93fd758-4f95-40fc-9c73-c434d3bcc259`; hostname `mymoney-next-staging.pages.dev`; production branch value `staging-next`; no source connection or deployment yet |

The existing `mymoney-staging` Pages project, production Worker `mymoney-app`, production D1 `mymoney-db`, GitHub Pages production publishing, production OAuth and Drive backup were not changed.

### 13.2 Worker bootstrap and database binding

The new Worker currently contains only a minimal fail-closed placeholder that returns HTTP 503 with `Cache-Control: no-store`. It is not the My Money application API and performs no D1 reads or writes. Its only resource binding is:

- Binding name: `DB`
- Binding type: `d1`
- Database name: `mymoney-staging-db`
- Database UUID: `44c9f8e1-6f03-4bf4-a022-3d43d001a5e3`

A live settings read confirmed that exact binding. The Worker `workers.dev` subdomain and preview URLs were explicitly disabled (`enabled=false`, `previews_enabled=false`). The Worker is therefore not exposed through those hostnames while Access and deployment controls remain unfinished.

### 13.3 Pages bootstrap state and access limitation

The new Pages project was created without a Git source connection, build command, output directory, or deployment. Cloudflare returned `latest_deployment=null`. The project is not yet a working website. Its configured production branch value is `staging-next`, but the Git source connection and actual branch/deployment controls have not been configured or verified.

Cloudflare Access remains unavailable/not enabled in this account. The Pages project hostname exists, but no app deployment or sensitive data is present. Treat the hostname as potentially public; do not publish sensitive content or treat it as private. Enabling Access remains a separate approval gate.

### 13.4 Credentials and integrations

No staging encryption secret or application credentials were created because the application source and its exact key contract are not yet present. This avoids guessing the required format or creating unused credentials. No production secret, Google OAuth credential, Google Drive backup access, or production data was copied. Google OAuth/Drive backup remain disabled by omission.

### 13.5 Current completion and remaining gates

- [x] Dedicated staging D1 created and confirmed distinct from production D1.
- [x] Dedicated staging Worker created.
- [x] Worker `DB` binding verified against the staging D1 UUID only.
- [x] Worker public `workers.dev` and preview hostnames disabled.
- [x] Separate Pages project created, distinct from existing `mymoney-staging`.
- [x] Pages project has no deployment or source connection yet.
- [ ] Connect the Pages project to the approved staging branch and configure a frontend-only root/output path and narrow build triggers (FM-02C approval required).
- [ ] Configure staging Worker source/build separation and branch/deployment controls (FM-02C approval required).
- [ ] Decide separately whether to enable Cloudflare Access; then test unauthenticated denial and authenticated owner access.
- [ ] Create staging-only application secrets only after the app's key/credential contract is inspected and approved.
- [ ] Run FM-02D isolation acceptance tests with synthetic data only, under separate test approval.
- [ ] Create the frontend scaffold only after isolation acceptance passes and FM-03 is separately approved.

**Result:** The three core resource identities now exist and the staging Worker's D1 binding is verified. This is partial FM-02B provisioning, not completed staging isolation. No application backend, frontend, test data, Access policy, Git deployment connection, or production change was created.

*Evidence boundary: direct Cloudflare API create responses and subsequent read-only GET verification on 23 December 2026. No production D1 rows or secrets were read. No production resource was modified.*


## 14. FM-02C deployment/access preflight — 23 December 2026

This is a read-only readiness check plus creation of the dedicated Git integration branch. No Cloudflare Pages source connection, deployment setting, Access policy, Worker exposure, or account security setting was changed.

### 14.1 Git branch status

- Created repository branch `staging-next` from `main` commit `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`.
- A follow-up GitHub branch read confirmed `staging-next` points to that commit.
- The GitHub branch response reports `protected=false` for both `main` and `staging-next`. The main branch is therefore confirmed unprotected at this observation.
- The connected GitHub integration returned HTTP 403 when asked for the branch-protection detail endpoint. Do not infer that protection can be enabled by this integration; owner/admin permission or a repository ruleset route may be required.

**Risk:** Do not rely on the branch name alone as a deployment or review security boundary. Before enabling automated staging deployments, establish and verify branch/ruleset controls using a GitHub account with the required repository administration permissions.

### 14.2 Pages source connection — intentionally deferred

The new Pages project `mymoney-next-staging` remains disconnected from Git and has no deployment. Its project-level `production_branch` value is `staging-next`, but this is not proof of a connected repository or working branch filter.

The repository currently does not have an approved `frontend-next/` application root. Connecting the new Pages project to the repository before that isolated root exists risks building or publishing the existing repository-root application instead of My Money Next. Therefore, do not connect the source or enable automatic deployments yet. First establish the isolated frontend directory in the separately approved FM-03 scaffold step, then configure the Pages root/output path and narrow path/branch filters against real project files.

### 14.3 Worker source/deployment — intentionally deferred

The new Worker remains the fail-closed HTTP 503 placeholder. Its only binding remains `DB → mymoney-staging-db`; `workers.dev` and preview subdomains remain disabled. No Worker source directory/configuration or application API exists yet. Do not connect a Git deployment or expose the Worker until a dedicated Worker source root and tested build/deploy configuration are available.

### 14.4 Cloudflare Access — not enabled

A fresh read-only request to list account Access applications again returned HTTP 403, `access.api.error.not_enabled`. Access onboarding has not been started. No Pages hostname or preview URL is to be treated as private. Enabling Access and creating/testing an authentication policy remain a separate explicit owner approval, followed by unauthenticated-denial and authenticated-owner acceptance tests.

### 14.5 FM-02C readiness outcome

- [x] Create the dedicated Git integration branch `staging-next` from the current reviewed `main` baseline.
- [x] Verify the new Pages project remains disconnected and has no deployments.
- [x] Verify the staging Worker remains unexposed and bound only to staging D1.
- [x] Reconfirm Access is not enabled.
- [x] Identify main/staging branch protection as absent at the observed branch metadata level.
- [ ] Establish branch/ruleset protection with repository administration access.
- [ ] Create the isolated `frontend-next/` and `worker-next/` source roots under the separately approved scaffold phase.
- [ ] Connect Pages/Worker Git deployments only after isolated roots and exact path filters exist.
- [ ] Obtain separate explicit approval to enable Cloudflare Access and configure its authentication policy.
- [ ] Verify Access coverage for the Pages hostname, branch previews, and Worker/API hostname before any sensitive staging use.

**Result:** FM-02C preflight is complete, but deployment/access configuration is deliberately not complete. The safe order is branch/ruleset protection → isolated source roots → Git connection and narrow deployment filters → separately approved Access onboarding and verification. No production resource was modified and no staging deployment was triggered.

*Evidence boundary: GitHub branch API/search and Cloudflare Pages/Worker/Access API read-back on 23 December 2026. Branch-protection detail endpoint was denied to the connected integration; branch metadata reports protection disabled. No secret values, application data, or production D1 rows were accessed.*
