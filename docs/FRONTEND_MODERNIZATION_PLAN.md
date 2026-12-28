# My Money Next — Frontend Modernisation Programme

**Status:** FM-01 remains In Progress. FM-01E/F/G and FM-01H H1/H2 staging slices are merged and user-accepted. The active workstream is FM-01K Integration & Release: PRs #278–#283 (passkey/Worker integration, workspace adapter/discovery, atomic settings and connected sync runtime) are merged to `staging-next`. PRs #280–#283 were merged in dependency order using merge commits: #280 `0d0f7165b537afb72d59f7d7af95b12db86d7c38`; #281 `a304cab27cbc1237f01a4b83a10fdb131a0a63fc`; #282 `ea68ff4a9faa97101a9d81da1ce9559cae40730f`; #283 `37c7e2f13363ad64d12ce24bf0be1df9f724dff5`. Exact-head frontend/Worker checks passed before merge. Migration 0007 remains unapplied; the post-merge duplicate TypeScript import was corrected in `891b3ef23b46da6f0a821c7d40286eb75ad71fdd`, and Pages Preview deployment `c1f392d5-cdb3-4a3a-9da6-bfe9d2885a6a` passed build/deploy for that exact source. Live browser/iPhone sync acceptance, PWA/offline shell, legacy migration/reconciliation and rollback remain open. Production `main`, production Worker/D1, OAuth, Drive and real financial data remain untouched.

**Priority:**
**Priority:** Highest active product priority (user reprioritisation, 23 December 2026).  
**Programme ID:** FM-01  
**Repository:** `Ajay78/mymoney-app`  
**Product ambition:** Premium personal finance application.  

> **Live status update — 23 December 2026:** The application PR history from #132 through #151 is reconciled in `docs/FM-01_PR_HISTORY_AUDIT.md`; PR #152 delivered the documentation reconciliation. PRs #134 and #136 are closed unmerged; #137 supersedes #136. PR #151 is the latest merged staging change (`f43688e871a260ecfc77b5c6e7da30dae0d20f4e`); user preview acceptance and matching merged deployment are recorded. FM-01E remains in progress because full legacy parity, cross-module integration and broader acceptance remain open. The staging app remains synthetic-only. Production `main`, Worker/D1, OAuth, Drive backup, Cloudflare settings and production deployment remain outside this work.

**Primary user experience:** iPhone Safari and iOS Home Screen shortcut, with responsive desktop support.

## 0. Start here — mandatory operating guide

This section is the entry point for a contributor who has no access to previous chats. Follow it before taking any action.

### 0.1 Read order

1. Read `AGENTS.md` first. It contains repository-wide rules and the mandatory approval boundaries.
2. Read this plan in full, especially Sections 3–6 (isolation and safety), 8–10 (quality and release gates), and 12–13 (current state and next steps).
3. Read `docs/PRODUCT_ROADMAP.md` for current priority and paused legacy work.
4. Read `docs/FEATURE_REGISTER.md` for authoritative feature status.
5. Read `docs/DECISION_LOG.md` for approved decisions and supersession history.
6. Read `docs/ENHANCEMENT_BACKLOG.md` for optional ideas only.
7. Read `docs/FM-01_PR_HISTORY_AUDIT.md` and `docs/LEGACY_DOCUMENTATION_CONSISTENCY_AUDIT.md`; when planning Personal Lending, also read `docs/FM-01_PERSONAL_LENDING_DESIGN.md`. Then inspect the live GitHub repository: current branch and SHA, all relevant merged/open/closed-unmerged PRs and their changed-file diffs, workflows, deployments and current source. Identify superseded branches and reconcile stale status claims before acting. Documentation is not a substitute for verifying live state.

If any required document, branch, PR, commit, deployment or setting cannot be inspected, stop and report exactly what is unavailable. Do not fill gaps with assumptions or chat summaries.

### 0.2 Authority and conflict handling

Use this order when sources disagree:
1. The user's latest explicit instruction for the current task.
2. The latest applicable, non-superseded Decision Log entry.
3. Product Roadmap for priority and sequence.
4. Feature Register for feature status and acceptance evidence.
5. This plan for My Money Next execution details.
6. Enhancement Backlog for optional ideas.

A lower-level document cannot silently override a higher-level decision. If two decisions appear to conflict, or an ID is duplicated, stop and resolve the conflict by adding a new append-only decision entry. Never rewrite history to hide the conflict.

### 0.3 Current programme state — live handoff baseline (23 December 2026)

- Programme: FM-01, premium frontend/PWA modernisation; **In progress**.
- Current production source: `main`; do not use it for new frontend development.
- Preserved source snapshot: `legacy-preserved-2026-12-23`, baseline SHA `ea9620092badf283cd3a29e5adaa54ef827ba202`. It is not a financial-data backup.
- New app directory: `frontend-next/`. FM-03 foundation, Dashboard PRs #135/#137, design-system PR #138 and navigation shell PR #139 are merged to `staging-next`.
- Latest navigation merge: PR #139, merge commit `5fcf12800c425e70ef0501ec34836738f202de33`. User confirmed its staging preview worked on iPhone before approving merge.
- Design-system iPhone input-focus zoom and dialog/popup checks passed. Desktop/320px and separate Home Screen shortcut acceptance remain unconfirmed.
- Navigation shell preserves Home / Activity / Accounts / More, More last, a contextual fifth tab while a More module is open, and ten legacy More destinations. This is cross-cutting foundation work; its original PR/file label FM-01F does not alter the canonical module sequence.
- Canonical next module: **FM-01E Transactions & Accounts**. See `docs/FM-01E_TRANSACTIONS_ACCOUNTS.md` for the legacy code map, scope, invariants, non-goals and acceptance criteria.
- **FM-01F remains Budgets, Goals & Recurring**, as defined in the approved module sequence below.
- New Pages project: `mymoney-next-staging`; Git repository `Ajay78/mymoney-app`; root `frontend-next`; build `npm run build`; output `dist`; Preview branches `all`; build-watch include `*`; production deployments disabled. See `docs/CURRENT_STAGING_OPERATIONS.md`.
- Staging backend isolation/Access acceptance is incomplete. The production Worker's Preview `DB` binding was previously found to point at production D1. Do not connect the frontend to any API/backend or production data.
- Latest live query after PR #139 merge returned no open PRs; recheck before acting.
- Branch protection is not confirmed/configured; do not describe `main` or the preservation branch as technically protected.

Always refresh this state from GitHub before acting; the list is a handoff baseline, not a substitute for live verification.

### 0.4 What a contributor may do now

- Start FM-01E scope implementation planning only after reading `docs/FM-01E_TRANSACTIONS_ACCOUNTS.md`, inspecting the current `main` implementation and reviewing the latest `staging-next` source.
- Keep all app content synthetic/mock-only. Do not add API, persistence, Worker, D1, OAuth or Google Drive integration.
- Preserve the existing Dashboard as the default route and the design-system showcase as opt-in.
- Keep FM-01F assigned to Budgets, Goals & Recurring. Treat the navigation shell as cross-cutting prerequisite work, not a replacement for a numbered module.
- Do not merge to `main`, enable production Pages deployments, change production resources, migrate data or cut over the production app without separate explicit approval.
- The staging-only Pages build-watch include path `*` supports the user's earlier request for automatic previews on every repository commit. Do not broaden this to other Cloudflare settings.

After FM-01A, prepare a written report containing:
- verified repository/branch/commit baseline;
- route/module and source-code map;
- data model, localStorage/IndexedDB and backup dependency map;
- Worker endpoint/authentication/request/response/side-effect inventory;
- current PWA manifest, service-worker scope, cache and storage behaviour;
- Pages/GitHub Pages project, build root/output, branch triggers, secrets and bindings;
- staging isolation evidence and unresolved gaps;
- dependency/library compatibility review;
- recommended architecture, migration order, risks and rollback approach;
- exact proposed scaffold files and CI checks.

The user has approved the FM-03 mock-only scaffold as the safe local-development path while isolation work remains incomplete. Do not use this exception to connect any API or deploy. If isolation cannot be proven, remain mock-only and stop before integration.

### 0.5 Required decision and status discipline

Use these distinct states in reports and PRs: **Proposed**, **Approved for planning**, **Implementation authorised**, **Implemented**, **Automated tests passed**, **Deployed to isolated staging**, **User-tested**, **Merged**, **Production-deployed**, and **Production-verified**. Never collapse them into a vague word such as "done".

A user approving a plan does not approve code. A user approving staging does not approve merge. A user approving merge does not approve production cutover. Obtain approval for each consequential action separately.

Before every action, state the target branch/environment and whether it can affect production data or infrastructure. If an action could affect protected systems or has uncertain side effects, do not proceed until the user explicitly approves that exact action.

## 1. Purpose and non-goals

My Money Next is a new, modern frontend developed alongside the existing application. The goal is a premium, maintainable, mobile-first PWA built with a modern component framework and typed application code.

This is a frontend modernisation programme, not a rewrite of the financial platform.

**Explicit non-goals and protected systems:**
- Do not rewrite, refactor, migrate, rename, or change the existing Cloudflare Worker, D1 database, bindings, secrets, routes, OAuth configuration, Google Drive backup implementation, backup data format, or production service-worker behaviour as part of the frontend programme.
- Do not change current production Cloudflare Pages/GitHub Pages settings, domains, build commands, environment variables, deployment triggers, or production URLs during development.
- Do not reset, clear, overwrite, bulk-migrate, or otherwise mutate production localStorage, IndexedDB, D1, Google Drive appData backups, or financial records.
- Do not connect development or staging to production financial data or production write APIs.
- Do not replace the current production application until the entire replacement passes the release gates and the user separately approves the specific cutover.
- Do not treat a successful build, preview deployment, PR merge, or individual module acceptance as approval to release to production.

## 2. Product and technical direction

### Agreed direction

- Build a new frontend alongside the existing application.
- Develop and validate modules progressively, one at a time.
- Keep the current production application available and usable throughout development.
- Use isolated sample/test data during early development and staging.
- Keep the new frontend in a separate application directory and separate build/deployment path.
- Keep the current production URL and Home Screen shortcut unchanged until a separately approved final cutover.
- Preserve the existing backend and backup implementation. Integration must use existing, documented API contracts where possible; any backend change requires a separate proposal and explicit approval.

### Preferred technology baseline (subject to implementation-stage compatibility review)

| Concern | Preferred direction | Notes |
|---|---|---|
| UI framework | React | Component-based frontend |
| Language | TypeScript | Strict typing for financial and application data |
| Build tool | Vite | Static, client-first build compatible with a separate Pages deployment |
| Routing | React Router | Confirm SPA fallback and base-path behaviour |
| Styling | Tailwind CSS + CSS variables/design tokens | Avoid scattered one-off styling |
| Accessible primitives | Radix UI | Use selectively; verify mobile and keyboard behaviour |
| Component approach | Custom My Money design system; shadcn/ui patterns where useful | Do not accept generated components without review |
| Server/API state | TanStack Query | Only for remote API state |
| Local UI state | Zustand or React state | Introduce only where needed |
| Forms and validation | React Hook Form + Zod | Validate at UI boundary; domain rules remain independent |
| Charts | Recharts or another evaluated library | Verify accessibility, bundle size and responsive behaviour |
| PWA | Vite PWA plugin / Workbox, subject to review | New app owns its own manifest and worker in its own origin/build |
| Tests | Vitest + React Testing Library + Playwright | Unit, component, integration and end-to-end coverage |

This is the preferred baseline, not permission to install every library immediately. Before scaffolding, compare current stable versions, licensing, maintenance health, bundle impact, Cloudflare compatibility, accessibility and iOS Safari behaviour. Record any material deviation in the Decision Log.

### Architecture principles

1. **Presentation:** routes, screens, reusable components and design system.
2. **Application:** user workflows, orchestration, form handling and validation.
3. **Domain:** pure financial rules/calculations independent of React, browser APIs and network.
4. **Data access:** typed repositories/adapters for local test data and approved APIs.
5. **Platform:** PWA lifecycle, offline storage, synchronisation and deployment concerns kept behind explicit interfaces.

Financial calculations must not live inside React components. Components display domain results; domain logic is independently testable. Data contracts must be explicit and versioned. Avoid duplicating financial business rules between old and new applications.

## 3. Repository and branch strategy

The repository remains `Ajay78/mymoney-app`. The preservation branch is created from the exact `main` commit that existed at the start of this programme.

| Ref | Role | Rules |
|---|---|---|
| `main` | Existing production source | Do not use for new frontend development. Existing production maintenance only under the normal approved workflow. |
| `legacy-preserved-2026-12-23` | Frozen preservation copy | Created from baseline commit `ea9620092badf283cd3a29e5adaa54ef827ba202`. Never develop on, merge into, or rebase this branch. |
| `docs/premium-frontend-modernization-roadmap` | This documentation proposal | Documentation-only branch; PR targets `main`. |
| Future `frontend-modernization` | New frontend workstream | Create only after this documentation plan is accepted. It must not be used to deploy to the existing production site. |
| Future module branches | Focused implementation slices | Branch from the modernisation workstream, not from legacy production unless a documented compatibility reason requires otherwise. |

The preservation branch is a source-code/history snapshot, not a second deployed application and not a backup of user financial data. Its current GitHub branch protection status must be checked in repository settings. Until enforceable protection is configured, treat immutability as a mandatory operating rule; do not claim GitHub has technically locked it.

Do not merge the modern frontend branch into `main` during module development. The final release/cutover is a separate, explicitly approved project decision after all acceptance gates pass. The legacy branch remains available for source rollback/reference. A Git revert or deployment rollback plan must also be prepared; the legacy branch alone does not reverse production deployment or data changes.

## 4. Application directory and build isolation

The proposed new application directory is `frontend-next/` at the repository root. The current root-level application, Worker source/configuration, backup code, legal pages and existing PWA files remain untouched during frontend development.

The new app must have its own:
- `package.json`, lockfile, TypeScript and Vite configuration;
- source tree, tests, assets and build output;
- app manifest, icons and service-worker configuration;
- environment-variable contract containing no production secrets;
- build and deployment instructions.

The new build must output to its own directory (for example `frontend-next/dist`) and must never write into or replace the existing production root output. CI must verify this boundary. No root Wrangler or Cloudflare configuration edits are permitted as part of ordinary frontend module PRs.

## 5. Environments, hosting and test data

### Production (unchanged)

The current production URL, current Cloudflare/GitHub Pages project, Worker, D1, OAuth, Google Drive backup and service-worker behaviour remain unchanged during the programme.

### Development

Run the new frontend locally with synthetic fixtures. No production credentials, real financial exports, private backup files or production write endpoints may be used.

### Staging

Use a separate Cloudflare Pages project and URL for My Money Next, or an already-existing staging project only after verifying that its build root, output directory, branch triggers, environment variables, bindings and data sources are isolated from production. The illustrative hostname is not yet reserved or created.

A staging deployment must:
- build only `frontend-next/`;
- use synthetic data by default;
- use separate test credentials and test resources if any remote integration is later approved;
- have no production D1 binding, production OAuth credentials or production Drive backup access;
- never deploy from the new branch to the existing production Pages project;
- be tested on iPhone Safari and Home Screen installation/standalone mode, plus desktop.

If a safe isolated backend/test environment cannot be established, keep staging on mock data. Do not point staging at production as a shortcut.

### Future API integration

Before any API integration, document the existing Worker endpoints, request/response shapes, authentication, error handling and side effects. Build a typed adapter against those existing contracts. Begin read-only where possible. Write operations require a separate test environment and explicit approval. If existing APIs cannot safely isolate test data, stop and propose a separate backend test strategy; do not modify production Worker/D1/backup code to make staging convenient.

## 6. PWA strategy and same-origin cutover risk

The new application must be installable and behave well as a PWA on supported browsers. Its development/staging manifest and service worker must be isolated to the staging origin and new build path.

PWA acceptance must cover:
- manifest metadata, app name, icons, display mode and theme;
- installability and standalone launch;
- offline shell behaviour and clear offline/online status;
- cache versioning, stale asset cleanup and safe update prompts;
- network/API requests that must never be served from an unsafe cache;
- iOS Safari and Home Screen shortcut navigation, safe areas, keyboard, modal scrolling and viewport behaviour;
- recovery from interrupted updates and rollback.

**Critical final-cutover warning:** moving the new app to the existing production origin can collide with the old app's service-worker scope, caches, manifest, local storage and routing. The new app must not register a production-scope service worker or reuse production storage during staging. Before cutover, create a dedicated migration plan for service-worker ownership, cache namespace/versioning, route fallback, storage compatibility and rollback. Never clear existing site data as a migration step. A same-origin cutover is not approved by this roadmap.

## 7. Module-by-module migration sequence

The programme is delivered in small, reviewable slices. The order below is a proposed sequence; module boundaries and dependencies must be confirmed by inspecting the live source and feature register before each slice.

| Sequence | Workstream | Main scope | Exit evidence |
|---|---|---|---|
| FM-01A | Discovery and baseline | Inventory routes/modules, existing data contracts, storage, Worker APIs, backup dependencies, current PWA/service worker, open PRs and deployment triggers | Architecture map, dependency map, baseline test inventory, risks and approved scaffold plan |
| FM-01B | Frontend foundation | React/TypeScript/Vite scaffold in `frontend-next/`, lint/typecheck/test/build, route shell, error/loading states | CI/build isolation proven; no legacy files/config changed |
| FM-01C | Premium design system | Tokens, typography, colour themes, spacing, responsive layout, buttons, inputs, cards, dialogs, navigation, empty/loading/error states | Component catalogue and accessibility/responsive checks |
| FM-01D | Dashboard | Dashboard shell, summaries and cards using synthetic data first | Visual/functional parity review; calculations cross-checked |
| FM-01E | Transactions and accounts | Income, expenses, transfers, account list/details, cash wallet, activity/search | Transaction and balance invariants pass |
| FM-01F | Budgets, goals and recurring | Budgets, goals, recurring templates/occurrences/calendar | Schedule, partial-payment and no-duplicate-effect scenarios pass |
| FM-01G | Personal Lending | Borrowers, loans, interest, repayments, Lending Pool, statements and exports | Full lending regression and financial-ledger invariants pass |
| FM-01H | Investments and wealth | Manual valuations, assets, liabilities and wealth summaries | No duplicate contribution/valuation or net-worth effects |
| FM-01I | Analytics and reports | Charts, calendar insights, exports and reports | Totals reconcile with source records |
| FM-01J | Settings and platform | Preferences, privacy, PWA/offline experience and approved service integration | PWA, security, accessibility and device regression pass |
| FM-01K | Integration and release readiness | Full end-to-end regression, performance, accessibility, data compatibility, deployment and rollback rehearsal | All release gates passed and explicit cutover approval obtained |

Do not infer that every module must be rebuilt in the exact table order if discovery reveals a dependency. Any sequence change must be documented before work moves.

## 8. Module acceptance and test protocol

Every module follows the same lifecycle:

1. **Inspect:** read current code, feature register, data contracts, existing tests, relevant open PRs and known limitations.
2. **Specify:** define scope, non-goals, old/new behaviour mapping, acceptance criteria and financial invariants before coding.
3. **Build:** implement only that module and shared components genuinely needed for it.
4. **Automate:** run formatting/lint, TypeScript strict checks, unit/domain tests, component tests, build checks and relevant integration tests.
5. **Stage:** deploy the new frontend to the isolated staging project using synthetic data.
6. **User test:** provide a concise checklist for iPhone Safari, Home Screen standalone mode and desktop where relevant.
7. **Fix and repeat:** all critical/high defects and failed scenarios must be resolved and retested.
8. **Document:** update feature status, roadmap, decision log and known limitations before requesting merge approval.
9. **Accept:** user confirms module acceptance. Acceptance applies to the staging module only; it does not authorise production release.
10. **Continue:** proceed to the next module while the old production application remains available.

A module is not production-complete merely because its new screen renders. Its calculations, data effects, linked records, exports, keyboard/modal behaviour, offline/error states and regression impact must be tested as applicable.

### Minimum quality gates

- Financial domain tests for balances, transfers, principal/interest, lending, recurring and investment classifications.
- TypeScript strict type checking; no unexplained `any` in financial/domain boundaries.
- Component and interaction tests for forms, validation, dialogs and navigation.
- Playwright end-to-end tests for critical user journeys.
- Responsive checks for narrow iPhone viewport, standalone mode, tablet and desktop.
- Accessibility checks: labels, focus, keyboard, contrast, touch target sizing and reduced motion.
- Performance checks: initial bundle, route-level splitting, rendering responsiveness and asset weight.
- PWA checks: install, offline shell, cache/update behaviour and recovery.
- Data-safety checks: no unintended writes, no duplicate effects, no production access.
- Full regression of already migrated modules whenever shared domain/data contracts change.

## 9. Financial logic and data compatibility

- Treat the current production application and its records as the authoritative baseline until cutover.
- Build a documented mapping from legacy data structures to typed frontend models. Do not silently rename or reinterpret fields.
- Keep financial rules in framework-independent domain modules and test them against known legacy scenarios.
- Preserve existing semantics: transfers are not income/expenses; investment contributions are not gains; lending principal is not income; principal repayment is not interest; future recurring occurrences are not actual transactions.
- Preserve IDs, timestamps, currency precision/rounding, historical treatment and linked-record relationships.
- Do not invent balances or fill missing historical values.
- Any required schema or data migration must be separately designed, reversible where feasible, backed up and explicitly approved. No such migration is currently authorised.
- Google Drive backup format and code are out of scope. The new frontend must not write to the existing backup location until compatibility and isolation are proven and separately approved.

## 10. Deployment and release governance

- New frontend PRs target the modernisation branch, not `main`.
- Each module PR has one coherent scope and identifies FM-01 plus its sub-phase.
- Use a separate staging deployment; verify exact commit and deployment status before user testing.
- Never merge a module PR or deploy to production without the user's explicit approval for that specific action.
- Never merge the entire modernisation workstream into `main` as a routine step.
- The production replacement requires a separate release proposal with: exact commit, deployment target, build/output configuration, API compatibility, service-worker/cache migration, data/storage compatibility, backup/restore plan, rollback steps, outage expectations and user acceptance.
- Keep the old production build/source and a known-good rollback deployment available through cutover.
- After cutover, verify the production deployment and real-device behaviour. Do not claim success based on merge alone.

## 11. AI-agent continuity and handoff contract

Any future ChatGPT session, AI coding agent or human contributor must:

1. Read `AGENTS.md`, this plan, `PRODUCT_ROADMAP.md`, `FEATURE_REGISTER.md`, `ENHANCEMENT_BACKLOG.md`, `DECISION_LOG.md`, the README and current open PRs before proposing or changing code.
2. Identify the current authoritative branch, exact commit SHA, active workstream, module status, staging URL/environment and latest user-approved scope. Never rely solely on chat memory.
3. Treat `main` as the existing production line and `legacy-preserved-2026-12-23` as immutable historical source. Do not assume either branch contains new frontend work.
4. Work only on an explicitly approved branch and module. Never silently switch branches, broaden scope, change hosting, connect production data or perform cutover.
5. Distinguish clearly between proposed, implemented, staged, user-tested, merged and production-verified. These are not interchangeable statuses.
6. Record exact PRs, commits, deployment IDs/URLs, tests run/not run, user test results, limitations and next step in GitHub documentation.
7. If documentation conflicts, resolve using this authority order: explicit latest user decision; Decision Log for the recorded decision; Product Roadmap for priority/sequence; Feature Register for feature status; this plan for modernisation execution; Enhancement Backlog for optional ideas. Report unresolved conflicts rather than guessing.
8. Never claim that a Cloudflare setting, branch protection, deployment, backup, test or migration has been completed unless verified from the relevant system.
9. Ask before any action that can affect production, personal financial data, Cloudflare configuration, Worker/D1, OAuth, Google Drive backup, service-worker scope or the existing production URL.

### Required handoff note after every work session

Update a concise section in the relevant PR or tracking document with:
- Date and agent/session summary;
- active branch and base branch;
- exact head commit SHA;
- FM-01 sub-phase/module and status;
- PR URL and status;
- staging URL and deployed commit, if any;
- tests run and results; tests not run;
- user acceptance status;
- data/infrastructure touched (or explicitly none);
- known defects/risks;
- next permitted action and any approval still required.

## 12. Current baseline and first next steps

**Baseline preservation commit:** `ea9620092badf283cd3a29e5adaa54ef827ba202` (the main head preserved at programme start). **Historical integration baseline at programme start:** `staging-next` at `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37` when the FM-03 branch was created. This is not the current branch head.

**Relevant branches:**
- `legacy-preserved-2026-12-23` — preserved source snapshot from the programme-start baseline.
- `staging-next` — separate integration branch, currently unprotected; do not assume branch protection.
- `fm03/frontend-foundation-mock-only-2026-12-23` — approved mock-only scaffold feature branch, based on `staging-next`.

**Historical pre-PR #132 planning snapshot (superseded):**
- At the time this section was first written, the FM-03 React/Vite scaffold was still being proposed. PR #132 subsequently merged the mock-only scaffold to `staging-next`; see `FM-03_FRONTEND_FOUNDATION.md` and the PR history ledger.
- The later live infrastructure audit and current staging operations guide supersede the early assumption that no Cloudflare Pages project or staging resources had been provisioned. Current configuration and unresolved isolation risks are documented in `CURRENT_STAGING_OPERATIONS.md`, `FM-03_STAGING_ISOLATION_AUDIT.md` and `CLOUDFLARE_INFRASTRUCTURE_AUDIT.md`.
- No production data migration or production cutover has been authorised.
- GitHub branch protection has not been confirmed or configured by this document.

**Historical next steps from the programme-start snapshot (superseded):**
1. Review the FM-03 scaffold PR targeting `staging-next`; run dependency installation, generate/commit a lockfile, and execute typecheck, lint, test and build checks.
2. Confirm the build output stays inside `frontend-next/dist/`; perform local responsive checks. Do not deploy this PR.
3. Continue the separate FM-02 isolation work. Do not connect APIs, create secrets, enable OAuth/backup, or use production data.
4. Obtain separate explicit approval before any staging deployment, backend integration, merge or production action.
5. Keep the existing product roadmap phases paused until the user explicitly reprioritises or resumes them. Their scope and evidence remain preserved; they are not cancelled.

---
This plan records the approved direction and safety boundaries. The specific mock-only FM-03 scaffold is authorised by DEC-026; this does not authorise infrastructure changes, data access, deployment, PR merging or production release.


## 13. Documentation maintenance and change-control checklist

Before changing any project document:
1. Fetch the latest version from the target branch; never edit from a stale chat copy.
2. Identify the reason for the change and affected stable IDs.
3. Audit all relevant earlier PRs, not only the latest PR: inspect merged PRs, open PRs and closed-unmerged PRs, their changed-file lists/diffs, merge commits, validation evidence and any superseding PRs. Never count closed-unmerged work as delivered.
4. Preserve historical facts, dates, merge SHAs and prior decisions. Append a new decision when direction changes; do not silently rewrite the old decision.
5. Check all cross-references, status labels, branch names, PR numbers and commit SHAs against live GitHub state.
6. Search the repository documentation for every occurrence of changed IDs/statuses so no stale reference remains.
7. Reconcile the PR history ledger, Roadmap priority, Feature Register status, Decision Log, Backlog and affected implementation/parity documents.
8. Include a concise change summary and validation evidence in the PR.
9. Re-read the rendered Markdown and all links from the PR branch before asking for approval.

Before starting a new work session, the agent must write down: current branch, exact HEAD SHA, base branch, current PR state, active FM-01 sub-phase, last verified staging deployment and commit (or state "none"), last user-accepted test result, unresolved blockers, and the single next permitted action. If any of these are unknown, inspect them or report them as unknown; do not guess.

A closed unmerged PR is not merged code. Do not cherry-pick or reuse its branch automatically. Reconsider its scope only after checking current requirements and obtaining fresh user approval.


## 14. Product preservation and module delivery standard (DEC-036)

My Money Next is the modernised presentation and technical evolution of the existing My Money product. It is not a reduced-scope rewrite. The existing `main` application is the functional reference; the Next application is intended to deliver a better interface, styling, navigation, responsiveness, accessibility and maintainable architecture while retaining the product's established capabilities.

### 14.1 Non-negotiable outcome

- Preserve all existing features, user workflows, calculations, settings, validation rules, edge cases, historical-record behaviour, exports, audit/history behaviour, integrations and linked-module effects unless the user explicitly approves a change.
- A framework, language, state-management or data-structure migration is not a product decision and does not grant permission to remove or simplify behaviour.
- Improve the interface and underlying implementation without changing the meaning or financial effect of an established action.
- Add new capabilities as additive scope. Do not substitute a new feature for an existing one.
- Protect legacy data and compatibility. No silent lossy conversion, field omission, default substitution, ID replacement, deduplication or destructive migration.

### 14.2 Required module workflow

Every module follows these gates in order:

1. **Discover the legacy product:** inspect current `main` at a recorded commit. Trace every relevant entry point, form, selector, validation, handler, calculation, settings dependency, related module, export, audit event, asset and exceptional state. Do not rely on screenshots, memory or a partial code excerpt alone.
2. **Create a feature inventory:** list every existing capability and its current behaviour. Include normal, empty, invalid, boundary, historical, permission/guard and linked-record scenarios where applicable. Use the reusable [Module Legacy-Parity Inventory Template](MODULE_PARITY_TEMPLATE.md) for each module and keep it with that module's scope document.
3. **Classify scope:** mark every item Preserve, Improve, New, Change (explicit user approval required), or Deferred (reason and revisit milestone required). Deferred is visible outstanding scope, not silently completed parity.
4. **Identify improvements:** propose UI/UX and workflow improvements separately from changes to financial or product behaviour. Record optional ideas in the Enhancement Backlog.
5. **Design the modern experience:** establish the new page structure, responsive layout, interaction states, accessibility and visual hierarchy. The design must support the full feature inventory, not dictate a reduced feature set.
6. **Implement in focused slices:** preserve the agreed behaviours, maintain financial domain rules independently from presentation code, and add tests alongside implementation.
7. **Run parity and regression validation:** compare old and new outcomes for each carried-forward scenario, including calculations, balances, reports, settings, exports, linked records and legacy data. Test affected neighbouring modules, not only the screen being built.
8. **Deploy to isolated staging and request user review:** verify the exact PR-head deployment and commit. The user tests the agreed checklist on iPhone Safari/Home Screen shortcut and other applicable viewports. Fix and retest issues.
9. **Complete documentation and request merge approval:** update the Feature Register, module parity inventory, Roadmap, Decision Log and Backlog where relevant. Request explicit approval for that specific PR only after evidence and docs are ready.
10. **Post-merge verification:** verify the actual merge commit and deployment independently, run relevant smoke/regression checks, and only then update completion status.

### 14.3 Data-structure and compatibility gate

Any data model or schema change must include:
- a mapping from every legacy field and record type to its new representation;
- handling for absent, optional, malformed and historical fields;
- ID/reference preservation and linked-record integrity;
- explicit treatment of rounding, date boundaries, currency precision and derived values;
- a non-destructive migration and rollback strategy, if migration is in scope;
- tests demonstrating no records or financial effects are lost, duplicated or reclassified;
- explicit user approval before any real-data migration or irreversible operation.

Until these conditions are satisfied, use mock data and compatibility adapters rather than assuming the new shape can replace the old one.

### 14.4 Module exit criteria

A module is not complete because its new screen looks finished or its first happy path works. Completion requires:
- all existing capabilities accounted for in the parity inventory;
- all Preserve/Improve behaviours implemented and tested;
- all Change items explicitly approved and documented;
- all Deferred items visible with reasons and a revisit point, with the user accepting the remaining scope;
- all agreed new capabilities implemented or separately tracked;
- automated tests, financial invariants and cross-module regression checks passing;
- exact staging preview reviewed by the user;
- documentation reconciled before merge;
- merge, deployment and post-merge verification evidence recorded before marking the feature Completed.

This standard applies to every current and future FM-01 module and cross-cutting change. It does not authorise backend integration, real-data access, infrastructure changes, production deployment, merge or cutover.


## 15. Legacy capability inventory checkpoint — 24 December 2026

The first source-level legacy capability inventory is recorded in [Legacy Feature Parity Audit — 24 December 2026](LEGACY_FEATURE_PARITY_AUDIT_2026-12-24.md). It compares legacy `main` with the current `staging-next/frontend-next` implementation across Accounts/Activity, Data Health/audit, Personal Lending/Lending Pool, Payments/Recurring, Investments, Wealth/Liabilities, Budgets, Savings Goals, Dashboard, Calendar, Reports/exports and Settings/backup/recovery.

**Result:** inventory completed; implementation parity not established. Dashboard remains synthetic and not ledger-integrated; Accounts/Activity are partial; Data Health is only an audit-history slice; the other listed modules remain navigation placeholders. This is a source-level review, not runtime parity evidence.

DEC-036 remains mandatory. No legacy feature has been approved for removal or simplification. Insufficient-balance handling is resolved by revised DEC-050 and implemented in the staging Activity command/UI for Expense, Investment and Transfer through PR #171 (`7f673e87bd97aead7a70c5338bc31e50776792e3`); exact-head CI passed and the user confirmed the warning behaviour works. Full legacy parity remains outstanding, including historical correction/import, linked Lending/Recurring effects and cross-module calculations. Legacy account deletion safeguards, historical Cash handling, all linked Lending/Recurring effects, full Data Health, backup/recovery and cross-module calculations remain required.

**Next permitted work:** reconcile this audit into the Feature Register, Product Roadmap, detailed implementation docs and test plan; then propose a dependency-aware implementation sequence without changing the canonical approved feature IDs. Do not start module implementation or real-data integration merely because the inventory is complete. Keep production `main`, Cloudflare infrastructure and production backup untouched.


## 16. Financial Domain & Ledger Foundation proposal — 24 December 2026

After PR #154 completed the source-level legacy inventory, the next planning artefact is [FM-01E Financial Domain & Ledger Foundation](FM-01E_FINANCIAL_DOMAIN_LEDGER_DESIGN.md). This is deliberately scoped inside the canonical FM-01E Transactions & Accounts module. It does not reorder feature IDs, authorise implementation or approve any financial behaviour change.

The proposal is based on the live `staging-next` baseline after PR #154 (`d998724768afeb5d88e8732cb5c123c89e48df1c`) and legacy `main` source commit `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`. It records the current partial ledger limitations and lists decisions that must be reviewed before implementation. Keep the app synthetic-only and all protected production/infrastructure boundaries unchanged.


## 17. Approved financial-domain architecture decision — 24 December 2026

DEC-048 now approves canonical source records as the only persisted source of truth, with deterministic derived ledger projections. A projection cache, if later justified, must be disposable and rebuildable and must never be independently edited or authoritative. This resolves the architecture choice in the FM-01E design; it does not approve a framework/data migration, financial behaviour change, implementation, real-data access or production cutover. The remaining open decisions and DEC-036 parity workflow continue to govern the work.
## Approved financial-domain representation — DEC-049

The financial-domain target uses integer minor units (paise for INR) internally, with decimal-safe adapters preserving existing rupee-number persistence and interfaces. This is an approved design constraint only. It does not authorise schema/data migration, implementation, production integration or changes to existing financial rules.
## Approved ordinary-transaction balance behaviour — DEC-050

Revised DEC-050 requires a date-effective insufficient-balance warning and explicit confirmation before an ordinary transaction makes an account balance negative. Future-dated transactions use projected balances including previously recorded future activity; historical corrections remain possible with confirmation. Keep unrelated validations and strict Lending Pool safeguards. This product decision does not authorise implementation in this documentation PR.


## 18. FM-01E D1 schema and compatibility audit — 24 December 2026

The additional source-level compatibility audit is documented in [FM-01E D1 Schema, References, Import/Export and Date Audit](FM-01E_D1_SCHEMA_IMPORT_DATE_AUDIT.md). It records Account/Transaction field mapping, missing linked metadata in current Next types, account deletion reference gaps, backup/import/export contracts, date-only/timezone handling and numeric/rounding observations. These findings reinforce DEC-036: the Next implementation must preserve the full existing record model and workflows rather than treating the current partial TypeScript interfaces as the complete product schema.

D1 is ready for closure review: source-level Lending/Pool numeric semantics are documented, the 17-case fixture matrix is classified and the nine-test reference oracle passes CI. Closure awaits PR #162 merge and user sign-off. No D2 implementation or migration is authorised by this documentation update.


## 19. FM-01E D1 closure and D2 utility implementation — 24 December 2026

PR #162 merged to staging-next as 49839e7f9a58627fc91c9125429f294e58818571, closing the D1 source-discovery phase. The 17-case compatibility matrix is classified and the nine-test reference oracle passed CI. D1 closure does not mean FM-01E feature parity is complete.

The user authorised the initial D2 slice under DEC-051. Its scope is pure TypeScript integer-paise money primitives, explicit decimal-safe adapters around existing rupee-number records, date-only calendar validation/arithmetic and explicit timezone conversion, with focused tests. No UI, transaction-ledger, balance projection, schema, persisted data, backend, Cloudflare or production changes are included. D3 remains separately gated.


## 20. DEC-058 — competitive UX research and Dashboard blueprint — 24 December 2026

The product-wide modernisation direction is recorded in DEC-058 and `MY_MONEY_EXPERIENCE_MODERNISATION.md`. The first competitive research and design deliverable is `DASHBOARD_UX_BLUEPRINT.md`. It studies Monarch Money, Copilot Money, YNAB, Revolut India and Groww as pattern references; defines the five key Dashboard questions, proposed information architecture, mobile/desktop composition, visual/interaction direction, shared components and acceptance gates; and includes recommendations for the Personal Lending experience. This is design planning only: no runtime code or visual implementation is included. Dashboard remains the first major visual milestone. PR #175 Personal Lending workspace remains open pending user staging/iPhone acceptance and known parity work. Current staging branch baseline after PR #176 is `616cfc17dc13117e8af9e94174a513d8a1a29cf0`; production `main` remains `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37` at this review. Do not connect real data or modify backend/Cloudflare infrastructure as part of UX work.


## DEC-058 design-system foundation — 24 December 2026

The starter system audit and product-wide component/token contract are recorded in [DESIGN_SYSTEM_FOUNDATION.md](DESIGN_SYSTEM_FOUNDATION.md). This is a documentation/design deliverable only; shared-system runtime implementation requires a separate scoped staging proposal and approval. The Dashboard remains the first major visual milestone. Current staging baseline after PR #175 is `c296bf345045bcfc4cd03354f6fe559dc382614c`; production `main` remains `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`. PR #175 is merged; user-reported issues and known parity gaps are held unresolved for later triage.


## DEC-058 shared design-system implementation checkpoint — 24 December 2026

The documentation foundation was merged in PR #178. The user then approved a separately scoped staging implementation. The current branch extends the existing design tokens and adds presentational financial patterns and a synthetic-data showcase, with focused component tests. It does not alter financial behaviour, existing module screens, navigation, persistence, schema, backend or production. Exact-head CI, preview and iPhone acceptance are required before calling the system milestone accepted. Dashboard wireframe/high-fidelity design follows; runtime integration remains separately gated. See `DESIGN_SYSTEM_IMPLEMENTATION.md`.

## 21. Product-wide modernisation scope confirmation — 24 December 2026

The user has explicitly confirmed that the modernisation target is **all modules**, not Dashboard alone. The authoritative programme scope, complete product-area inventory, canonical module sequence, staged workflow and quality/exit criteria are in [PRODUCT_WIDE_MODERNISATION_PROGRAM.md](PRODUCT_WIDE_MODERNISATION_PROGRAM.md). This applies DEC-058 across the product while retaining DEC-036 parity requirements and all existing approval boundaries.

Dashboard remains the first major visual milestone. It does not replace FM-01E Transactions & Accounts, FM-01F Budgets/Goals/Recurring, FM-01G Personal Lending, FM-01H Investments/Wealth, FM-01I Analytics/Reports, FM-01J Settings/Platform or FM-01K Integration/Release. Navigation and design-system work remain cross-cutting foundations.

The dated staging baseline for this update is `e9588a989e008080606f2a739179850e6162d1d8`. PR #181 (`fix/dashboard-prototype-route`) is open and unmerged at `ab4e17c96ed11c875ca1e2a6281f35c4ddf60ac9`; it must be checked independently and is not treated as merged. The source-level parity audit identifies Dashboard as synthetic-only, Accounts/Activity as partial, Data Health as a limited audit slice, and the remaining named modules as navigation placeholders. Refresh these facts against live source before each implementation slice.

**Next permitted work:** complete the Dashboard route PR's validation/review without merging absent approval; maintain staging-only isolation; then continue FM-01E parity and domain integration. For every other module, create a dedicated legacy capability inventory, competitive UX research/design brief, user review checklist, focused implementation plan and cross-module regression suite before declaring its implementation ready. Do not connect real data or production services.


## FM-01E Activity & Accounts source parity audit — 24 December 2026

The source-level comparison is recorded in [FM-01E Activity & Accounts Parity Audit](FM-01E_ACTIVITY_ACCOUNTS_PARITY_AUDIT.md). The audit uses the actual legacy frontend in root `index.html` on `main`; `src/index.js` is the backup Worker, not the legacy UI. Exact baselines: legacy `main` `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`; current `staging-next` before this audit branch `b3086f67f6d7f8ce6d28219a94032f445beffbfa`.

PR #190 is merged. It delivers the approved Activity summaries and Accounts hierarchy, but not full FM-01E parity. The audit confirms open gaps in Lending references for account deletion, historical unlinked Cash review/link-only vs link-and-include, complete D3 account-balance projection integration, lossless optional/null legacy fields in the workspace contract, linked Lending Activity, recurring-linked transaction lifecycle, and full Data Health/export contracts. Full backup/import remains FM-01J; reports remain FM-01I.

The audit is documentation-only. The dependency-aware implementation sequence is FM-01E-01 lossless contracts/reference registry; FM-01E-02 canonical account projection; FM-01E-03 complete deletion safeguards; FM-01E-04 historical Cash review; FM-01E-05 linked Activity; FM-01E-06 audit/Data Health/export closeout. Each slice requires its own staging approval, tests, docs and explicit merge approval. No production or real-data action is authorised.


## FM-01E-01 engineering checkpoint — 24 December 2026

The first Activity/Accounts parity foundation is being implemented on `feat/fm01e-01-lossless-contracts-reference-registry`: legacy-compatible optional/null workspace references, unknown field/type retention, conservative handling of unsupported transaction kinds, and a pure account-reference registry used by current account deletion checks. See the parity audit for boundaries. This does not authorize importing legacy data or changing financial behaviour; CI/PR validation is pending.

 
**Exact-head verification update:** PR #192 head `dce16283c5b764e71f98044323a92c9822e663eb` passed the GitHub Actions “Frontend Next verification” workflow (run `51576644618`) on 24 December 2026: TypeScript typecheck, ESLint, unit tests and production build all passed. This confirms automated checks only; it is not a mobile visual acceptance or a merge.

## Modern product experience direction — 27 December 2026

The user has directed a broader product-quality uplift inspired by modern fintech and productivity applications. This is a product-wide design principle, not permission to copy a competitor's branding or add features without a source-of-truth and safety review.

- **Premium and calm:** strong typography, restrained colour, purposeful depth, consistent spacing and accessible contrast in both light and dark themes.
- **Mobile-first clarity:** optimise iPhone Safari/Home Screen use first; avoid dense grids, oversized forms, hidden actions and unnecessary navigation destinations.
- **Progressive disclosure:** show decision-useful summaries first, then reveal detail, history and advanced controls on demand.
- **Useful visual intelligence:** use clear allocation, trends, comparisons and progress indicators only when supported by reliable canonical data.
- **Friction reduction:** consistent form patterns, sensible defaults, clear empty states, search/filter patterns and contextual actions.
- **Trust by design:** explain what is included/excluded, show valuation/source dates, surface incomplete projections and never imply estimates are confirmed facts.
- **Financial integrity:** no changed calculations, automatic sync, market-price dependency, duplicate posting or data mutation from read-only screens without separate approval.

Delivery remains incremental, staging-first, synthetic-data-only, with exact-head CI, isolated Pages previews, documentation reconciliation and iPhone acceptance before any staging merge. No production release is implied.


### Wealth experience correction — 27 December 2026
The first H3 screen was rejected by the user as complicated and documentation-like. Modernisation must produce an intuitive finance product experience, not merely expose every domain field.

Wealth now uses a prominent net-worth hero, assets/liabilities context, compact asset allocation, four readable asset categories and a clear liabilities entry point. Manual asset maintenance and calculation explanations are secondary. Broker Cash and broker-account classification are removed from the user-facing experience. Investment-type account balances are not separately counted; manually recorded investment holdings remain the investment valuation source, preserving legacy Wealth logic and avoiding double counting. No data migration is performed; old classification fields remain inert for compatibility. Use INDmoney for consolidated Wealth hierarchy and Groww for investment presentation inspiration, not brand imitation.

### Wealth parity refinement — 27 December 2026
The unified Assets list now brings individual investment holdings and manual Property/Other records together, with direct actions into the existing management workspaces. A distinct next-month Upcoming commitments section restores unpaid one-time payments and active recurring Expense schedules while explicitly keeping planned cash flow outside net worth and liabilities. More → Wealth now opens the actual consolidated Wealth workspace. Keep both additions visually compact, responsive and theme-aware; do not duplicate payment/EMI sources or change valuation logic.


## Current programme checkpoint — 27 December 2026 (supersedes older handoff snapshots)

- PR #259 is merged to `staging-next` as `982cc83f8401b01e129dd69461fe173478f12308`; all ten More shortcuts use the shared interactive icon system.
- PR #260 is the single consolidated FM-01J draft implementation PR against `staging-next`, branch `feat/fm01j-platform-data-safety-bulk`.
- PR #260 currently contains expanded read-only Data Health checks, audited review decisions and local JSON export/validated restore. Implementation and validation are still in progress.
- Do not use older PR #257/#258/#259 pending-state notes in this document as current state; live GitHub is authoritative.
- No merge approval, production deployment, Worker/D1/API integration, OAuth, Drive or real financial data is included.


## FM-01J validation update — 27 December 2026

- Frontend Next verification passed on application commit `a6ef3718420300044ed27bcb0e92ab83d63d38ca`, workflow run #1165: TypeScript, ESLint, **43 test files / 413 tests**, and production build all passed.
- Dedicated Cloudflare Pages project `mymoney-next-staging` preview deployment `2584a76c-4ec3-4f6e-91ab-9585f482fef6` succeeded for the same application commit: https://2584a76c.mymoney-next-staging.pages.dev
- iPhone Safari / Home Screen acceptance remains pending. PR #260 is open and unmerged; explicit merge approval is still required.
- A separate legacy Worker Builds check ran `npx wrangler preview` and failed because the existing Wrangler configuration has no `previews` block for its D1 binding. No Worker code/configuration was changed and no Worker deployment occurred. Do not add D1 preview configuration as part of this frontend-only PR; retain this as a separate infrastructure task.
- No production `main`, Pages, Worker, D1, API, OAuth, Google Drive or real financial data was changed.


## FM-01K authenticated workspace sync implementation checkpoint — 27 December 2026

This checkpoint supersedes earlier FM-01K notes that described the Next Worker as a 503 placeholder or backend integration as unauthorised. The user separately approved a staging-only backend integration path; this does not authorise production integration, real financial-data migration or cutover.

- PRs #278 and #279 are merged to `staging-next`: protected workspace/passkey Worker routes, staging dispatcher/configuration, Pages Service Binding and Secure Access UI.
- The dedicated staging Worker is deployed; D1 migrations 0001–0006 are applied. The one-time staging owner bootstrap was consumed and the iPhone passkey credential/session state was verified in D1.
- PR #280 adds the frontend remote snapshot adapter and revision-aware diff; PR #281 adds authenticated workspace discovery; PR #282 adds atomic workspace settings persistence and migration 0007; PR #283 connects the local store to authenticated hydration, atomic remote writes, encrypted offline queuing, retry, three-way reconciliation and explicit conflict resolution. These PRs were merged in dependency order using merge commits; see `docs/FM-01K_WORKSPACE_SYNC_IMPLEMENTATION.md` for the exact merge SHAs and verification evidence.
- PR #283 exact head `20357c60936b2ae96d74bde91664a21a28e36145` passed frontend workflow run `52118694457` and Worker workflow run `52118694604` (typecheck, ESLint, full unit suite, production build, Worker safety/D1 migration tests and both staging dry-run bundles).
- The dedicated staging Worker auto-deployed after the final source merge (active deployment `2c4572af-3da2-474a-b563-60b785f43ddf`, version `ba658f7e-abc7-4504-a070-900c39165480`). Migration 0007 has not yet been applied to staging D1. Live browser verification of the Pages → Worker → D1 path and iPhone acceptance of the new sync runtime remain outstanding.
- The frontend archives the current local snapshot before first remote hydration and fails closed if preservation/validation fails. An empty authenticated remote workspace is the source of truth; no local or legacy records are automatically imported.
- Offline mutations are encrypted in IndexedDB, bounded to one atomic batch of at most 100 combined record/settings effects and never split. Disjoint changes can be reconciled; same-record conflicts pause writes and require an explicit server/device choice.
- The current local workspace storage format is not thereby fully encrypted, the PWA service-worker/offline shell is not complete, and server audit history is not yet read into the local audit UI.
- No real financial records have been imported or synced. Production `main`, production Worker/D1, OAuth/Drive and the legacy app remain untouched.

Detailed implementation and release gates: [FM-01K Workspace Sync Implementation](FM-01K_WORKSPACE_SYNC_IMPLEMENTATION.md). Exact-head CI, live stable-origin browser verification, staging migration/deployment, iPhone acceptance, legacy mapping/import rehearsal, backup/reconciliation and rollback rehearsal remain separate gates. The source PR merges are complete. Migration 0007 and staging browser/iPhone acceptance remain separate gates. Separate approval remains required for production actions and real-data migration.



## FM-01K current staging checkpoint — 27 December 2026 (supersedes older status snapshots)

- PRs #280–#283 are merged. Migration 0007 is applied to staging D1; a pre-migration bookmark was captured and seven migrations / 10 triggers verified.
- User-verified iPhone acceptance passed for passkey login, sync, refresh persistence, offline queue/retry, edit/delete, sign-out, fresh login, restart and private Safari login. Multi-session competing-edit acceptance remains unverified; no more manual testing is requested.
- PR #286 merged as `09dd30badf9d8dd9d86b042b7008d584ce2ad979`; protected server audit history is integrated. Exact-head Worker and frontend CI passed.
- PR #285 remains open draft with automated recovery rotation and conflict tests; exact-head CI passed, not merged.
- PR #287 implements local-only migration safety primitives: exact-source SHA-256 manifest, source/target count and diagnostic summaries, verified local rollback checkpoint, checkpoint fingerprint verification, and guard checkpoint before restore. It does not implement or enable import.
- Preserve the public-preview synthetic-only boundary and private source backup. The migration import stays disabled until atomic import, reconciliation, private rehearsal and remote rollback are separately reviewed.
- Production/legacy resources and Google Drive remain untouched.

## FM-01K atomic import preflight reconciliation — 27 December 2026

The atomic import preflight is carried on reconciled draft PR #290, built from the current staging head after PR #287 merged. It remains a pure read-only eligibility check and does not enable import. Current all-or-nothing limits are 100 combined changes and 256 KiB; larger candidates require separate isolated generation staging and atomic activation.

## FM-01K read-back reconciliation — updated staging base — 27 December 2026

PR #287 migration safety and reconciled PR #290 atomic preflight are merged. Reconciled PR #291 adds pure read-back reconciliation only. It is not wired to an importer and cannot certify a real import until the remote financial projection adapter is independently implemented and verified. No mutation or compensation is performed.

## FM-01K financial projection and recovery implementation — 27 December 2026

The next migration batch independently recalculates account and Lending Pool projections from a workspace snapshot and adds a fail-closed state machine for ambiguous import outcomes. It does not connect to an importer, call an API, or persist recovery state. Remaining gates are authenticated idempotency lookup, exact request/checkpoint persistence, fresh remote read-back wiring, blocked recovery UX, and reviewed atomic import implementation. Keep import disabled and preserve staging/production isolation.

A protected read-only idempotency lookup helper/route has been added in the source-only Worker module, not the live entry point. A missing row is not definitive non-commit evidence due to an in-flight request race. Keep migration blocked on ambiguity; do not retry with a new key or compensate automatically.


## FM-01K reconciliation checkpoint — 27 December 2026

- PR #285 recovery-rotation and sync-conflict coverage is merged to `staging-next` (squash `4034f7cae500f1b06cdf5442e8b9a09e07cd06bc`).
- PR #292 financial projection and ambiguous-import recovery foundations are merged (squash `9bcc15f8485cd29fe60a5d410503277bcab3edb8`). The recovery classifier now keeps a missing idempotency lookup ambiguous; exact-head frontend and Worker CI passed.
- Original PR #284 diverged from current staging and was superseded by reconciled PR #293. PR #293 carries the atomic passkey enrolment/recovery implementation and synthetic rollback/rotation tests onto the latest staging head; it remains subject to exact-head Worker verification before merge.
- Legacy import remains disabled. No real financial data, production resources, or legacy resources have been changed. No importer, automatic retry, compensation, or live idempotency route has been activated.
