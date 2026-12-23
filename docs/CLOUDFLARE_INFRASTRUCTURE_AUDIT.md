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
