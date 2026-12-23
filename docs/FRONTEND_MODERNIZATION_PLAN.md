# My Money Next — Frontend Modernisation Programme

**Status:** Approved direction; planning/documentation only. No implementation is authorised by this document alone.  
**Priority:** Highest active product priority (user reprioritisation, 23 December 2026).  
**Programme ID:** FM-01  
**Repository:** `Ajay78/mymoney-app`  
**Product ambition:** Premium personal finance application.  
**Primary user experience:** iPhone Safari and iOS Home Screen shortcut, with responsive desktop support.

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

**Baseline preservation commit:** `ea9620092badf283cd3a29e5adaa54ef827ba202` (the `main` head inspected on 23 December 2026).

**Branches created for this planning change:**
- `legacy-preserved-2026-12-23` — created from the baseline commit above.
- `docs/premium-frontend-modernization-roadmap` — documentation proposal branch.

**Not yet done / not to be assumed:**
- No new React/Vite app scaffold exists as part of this planning change.
- No Cloudflare Pages project, domain, build configuration, environment variable, Worker, D1, OAuth or Google Drive backup setting has been changed.
- No production data has been accessed or migrated.
- No frontend module has been implemented or accepted.
- No production cutover has been authorised.
- GitHub branch protection has not been confirmed or configured by this document.

**Next steps after this documentation PR is reviewed and merged:**
1. Verify the preservation branch points to the exact baseline SHA and inspect repository rules/branch protection. If technically possible, apply protection to `main` and the preservation branch; do not claim protection until verified.
2. Complete FM-01A discovery: inspect current source, current open PRs, existing Cloudflare Pages staging project and deployment triggers, Worker API contracts, storage/backup boundaries and current PWA/service-worker behaviour. Discovery must be read-only.
3. Present an architecture and deployment isolation report, including whether the existing staging project can safely host the new frontend or whether a separate Pages project is required.
4. Obtain explicit approval for the new frontend scaffold and its branch. Only then begin FM-01B.
5. Keep the pre-existing product roadmap phases paused until the user explicitly reprioritises or resumes them. Their scope and evidence remain preserved; they are not cancelled.

---
This plan records the approved direction and safety boundaries. It does not itself authorise implementation, infrastructure changes, data access, PR merging or production release.
