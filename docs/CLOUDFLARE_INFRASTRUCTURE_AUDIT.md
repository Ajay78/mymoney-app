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
