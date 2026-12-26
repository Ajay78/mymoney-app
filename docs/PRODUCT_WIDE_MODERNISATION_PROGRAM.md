# My Money — Product-wide Modernisation Programme

**Programme:** FM-01 / DEC-058  
**Status:** Approved product direction; programme planning and module delivery in progress  
**Planning baseline:** `staging-next` commit `e9588a989e008080606f2a739179850e6162d1d8` (24 December 2026)  
**Production baseline:** `main` remains read-only for this programme  
**Data mode:** Synthetic/mock-only until a separately approved and proven isolated test environment exists

## 1. Purpose

Modernise the whole My Money product, not only its Dashboard. Every module must receive a coherent improvement in visual quality, information architecture, interaction design, accessibility, responsiveness and usability. The Dashboard prototype is the first visual reference and a design-direction input; it is not the definition or completion of the programme.

The objective is a premium, trustworthy personal-finance product in which all modules feel intentionally designed as one application. Preserve the established capabilities, financial meanings, workflows, data integrity and cross-module effects while improving how people understand and use them.

This programme clarifies the product-wide application of DEC-058. It does not create a new permission to change financial rules, migrate real data, connect production services, change infrastructure, merge to `main`, or cut over production.

## 2. Product-wide scope map

The following is the complete planning inventory. It consolidates user-facing areas into workstreams while retaining the canonical FM-01 module identifiers in the Product Roadmap. A workstream may span several legacy destinations; it must not create duplicate navigation or duplicate functionality.

| Product area | Modern experience to deliver | Essential parity and safety obligations |
|---|---|---|
| Dashboard / Financial Home | Financial position, monthly money flow, attention centre, goals, recent activity, useful quick actions and progressive disclosure | Correct sourced totals; assets distinct from liabilities; actual vs projected values; no double counting; real alerts only when rules/data support them |
| Transactions & Activity | Fast, clear income/expense/investment/transfer capture; searchable timeline; details, filters, editing and safe corrections | Existing categories, payment modes, account selection, Cash treatment, date rules, transfer pairing, linked records, DEC-050 safeguards, exports and audit |
| Accounts & Cash Wallet | Account overview, account detail, balance breakdown, institution identity, Cash Wallet, reconciliation and cash adjustments | Full date-effective balance semantics, opening dates, historical Cash include/exclude, lending/pool effects, reference-safe deletion and reconciliation history |
| Budgets & Savings Goals | Budget overview, category progress, goal progress, contribution history, useful warnings and planning views | Preserve period boundaries, category mapping, rollover/overspend semantics, goal targets/contributions and all existing calculations |
| Payments, Calendar & Recurring | Unified commitments view, calendar, upcoming/overdue status, recurring templates and occurrence history | Preserve recurrence frequencies, next-due calculations, pause/resume, occurrence-to-transaction links, paid status, reminders and no automatic financial mutation |
| Personal Lending & Lending Pool | Borrower workspace, loan detail, clear outstanding/interest position, repayment capture, pool overview, reconciliation and borrower statements | Preserve irregular repayment semantics, full calendar-month interest, partial principal logic, ±5-day prompt/manual half-month choice, interest-only, advance credit, pool boundaries, linked interest and historical cash rules |
| Wealth & Investments | Portfolio overview and asset allocation; manual MF, stock, EPF, PPF and gold records; valuation history | Preserve original cost/value, units, manual valuation, return calculations, asset/liability separation and no live-market dependency unless separately approved |
| Loans & Liabilities | Liability overview, EMI/commitment tracking, actual lender figures, rate/term history and clearly labelled projections | Never infer lender-confirmed principal or interest; preserve actual-vs-estimate distinction, EMI associations, prepayments and repayment schedules |
| Analytics & Reports | Understandable trends, period comparisons, cash flow, spending, investment and net-worth analysis; PDF/CSV reports | Reconcile every total to canonical records; preserve filters, date ranges, export fields and rounding; distinguish actuals from projections |
| Data Health, Audit & Corrections | Actionable data-quality centre, duplicate review, readable audit timeline, safe correction/recovery workflows | Preserve all legacy checks and review states; no automatic deletion, repair or silent mutation; linked-event integrity and export parity |
| Settings, Backup & Platform | Clear preferences, app behaviour, account/configuration controls, backup/restore status and data-health guidance | Preserve settings, backup formats, restore safeguards, retention, PWA behaviour and existing production backup implementation; no infrastructure changes in this programme |
| Cross-cutting navigation & design system | Consistent page shell, Home / Activity / Accounts / More navigation, contextual module navigation, theme, responsive components and accessible patterns | More remains last; no unnecessary tabs; common components must not weaken module-specific financial warnings or controls |

## 3. Canonical workstream sequence

Keep the existing canonical IDs and their meanings. The current approved sequence remains:

1. **FM-01E — Transactions & Accounts:** complete the core record and account workflows, financial-domain integration and parity.
2. **FM-01F — Budgets, Goals & Recurring:** budget and savings-goal experiences plus recurring templates, calendar/occurrences and payment commitments.
3. **FM-01G — Personal Lending:** borrower, loan, repayment, interest, Lending Pool, reconciliation, analytics and borrower outputs.
4. **FM-01H — Investments & Wealth:** investment records, valuation, asset allocation, wealth and liabilities.
5. **FM-01I — Analytics & Reports:** cross-module reporting and exports with verified source calculations.
6. **FM-01J — Settings & Platform:** settings, Data Health, audit, backup/recovery and PWA/platform workflows.
7. **FM-01K — Integration & Release:** cross-module acceptance, isolation evidence, compatibility, cutover and rollback planning; production release remains separately approval-gated.

Dashboard visual design is the first major visual milestone and a cross-cutting home experience. It does not replace or reorder FM-01E–FM-01K. Navigation and design-system work are shared foundations, not extra bottom tabs or replacements for canonical modules.

## 4. Delivery model — every module, same quality bar

Every module must pass the following stages:

### A. Legacy discovery and parity inventory
- Inspect the live `main` source at an exact recorded SHA and the current `staging-next` implementation.
- Trace routes, entry points, forms, fields, defaults, validation, calculations, date/time behaviour, settings, linked records, exports, audit events and error/empty states.
- Include normal, boundary, historical, malformed, correction, deletion, duplicate, permission/confirmation and cross-module scenarios as applicable.
- Use `MODULE_PARITY_TEMPLATE.md`; classify each capability as Preserve, Improve, New, Change (explicit user approval required), or Deferred (reason and revisit milestone required).

### B. Product research and experience design
- Research relevant leading fintech and personal-finance products for the specific module; adapt useful patterns critically rather than copying.
- Define user jobs, information hierarchy, primary actions, navigation, progressive disclosure, states and mobile/desktop layouts.
- Use the shared My Money design system. A module may have a distinctive composition, but not a disconnected visual language.
- Prototype the meaningful workflows, including empty, loading, error, warning, confirmation and long-content states.
- Present the design for user review before major implementation.

### C. Implementation
- Implement in focused, reviewable slices on branches targeting `staging-next`.
- Keep domain calculations independent of React presentation; use canonical source records and deterministic projections per DEC-048/DEC-049.
- Preserve current financial behaviour unless a Change item has explicit approval and a recorded decision.
- Use synthetic fixtures and mock adapters. Do not connect real financial data, production APIs, Worker, D1, OAuth or Google Drive.
- Do not introduce new tabs or duplicate existing destinations without a separately approved information-architecture reason.

### D. Validation and acceptance
- Exact-head typecheck, lint, unit/component tests and production build.
- Module parity scenarios and financial invariants; cross-module regression for all affected neighbours.
- iPhone Safari and Home Screen shortcut, narrow phone widths, desktop, zoom/text scaling, keyboard/focus, reduced motion and light/dark theme.
- Verify exact-head isolated Pages deployment and ensure no production data or infrastructure is touched.
- User reviews the staging experience. A successful preview is not merge approval.

### E. Documentation and merge
- Reconcile module scope/parity inventory, Feature Register, Product Roadmap, Decision Log, Enhancement Backlog, implementation guides and PR-history audit.
- Audit all relevant earlier merged, open and closed-unmerged PRs and superseding changes—not just the latest PR.
- Record exact branches, SHAs, checks, deployment IDs/URLs, user acceptance, known gaps and next permitted action.
- Request explicit approval for that specific merge. Verify the actual merge commit and staging deployment afterward.

## 5. Shared product quality standard

All modules must meet these cross-cutting requirements:

- **Coherent design:** shared typography, spacing, surfaces, semantic colour, controls, page shell and interaction patterns.
- **Theme support:** deliberate Light and Dark palettes; a product-wide preference contract (including whether System mode is supported) must be specified before global rollout. Prototype-local theme state is not the final setting.
- **Mobile-first:** iPhone Safari and Home Screen shortcut are primary; no clipped controls, inaccessible sheets, hidden actions or horizontal overflow.
- **Accessibility:** semantic labels, keyboard and screen-reader operation, visible focus, contrast, text scaling and reduced motion; target WCAG 2.2 AA and record exceptions.
- **Financial clarity:** distinguish actual, estimated, pending, stale, unavailable and projected values. Explain sources and calculations where users make decisions.
- **Safe actions:** explicit review/confirmation for consequential operations; no silent mutation; errors explain recovery.
- **Performance and resilience:** loading, empty, partial, offline/error and stale states; avoid unnecessary dependencies and excessive motion.
- **Navigation discipline:** preserve Home / Activity / Accounts / More, with More last and contextual module navigation where appropriate.

## 6. Current verified baseline and constraints

At planning time, `staging-next` is at `e9588a989e008080606f2a739179850e6162d1d8` (PR #180 merge). The first Dashboard prototype is present as an isolated synthetic concept route; PR #181, which fixes the hook-safe route integration into the App wrapper, is open at head `ab4e17c96ed11c875ca1e2a6281f35c4ddf60ac9` and has not been merged. Do not treat the prototype as the live default Dashboard or as a data-connected feature.

The source-level Legacy Feature Parity Audit dated 24 December 2026 reports:
- Dashboard: visual/synthetic only, not ledger-integrated.
- Accounts and Activity: partial implementations; complete legacy balance and linked-record parity is not established.
- Data Health: limited audit-history slice, not full legacy Data Health.
- Personal Lending, Payments/Recurring, Investments, Wealth/Liabilities, Budgets, Savings Goals, Calendar, Reports and Settings/Backups: navigation destinations/placeholders rather than complete module implementations.

This inventory is a source-level status, not runtime parity evidence. Refresh branch heads, PRs, deployment state and the parity audit before acting; the baseline above is a dated handoff, not a substitute for live verification.

Protected boundaries:
- `main` and the production app remain unchanged.
- No real financial data or production backup files in development/staging.
- No Worker, D1, OAuth, Google Drive, production service-worker, Cloudflare settings or production infrastructure changes.
- No schema/data migration, production integration, cutover or release without a separate proposal and explicit approval.
- Staging data remains synthetic/mock-only until isolation is independently proven and integration is separately authorised.

## 7. First implementation priorities

1. Close the Dashboard showcase route fix through its own checks/review; do not mistake this for Dashboard integration.
2. Finish the shared design-system contract and use it consistently across modules, including a product-wide theme-setting proposal.
3. Complete FM-01E Transactions & Accounts parity and core domain integration before relying on it as the source for other modules.
4. For each subsequent FM-01 module, create its own legacy-parity inventory, competitive UX research/design brief, acceptance checklist and implementation slices.
5. Build Dashboard live data integration only from validated canonical domain projections once the required source modules and liabilities are trustworthy. Until then retain clear synthetic labels and avoid false net-worth claims.
6. Keep a cross-module regression suite and release-readiness ledger throughout the programme.

## 8. Explicit non-goals and approval gates

This programme does not approve:
- changes to financial formulas, interest, rounding, date rules, balance semantics, recurring occurrence semantics or payment behaviour;
- deletion, merging, relabelling, backfilling or migration of real financial records;
- production data access, live API integration, Worker/D1/OAuth/Drive changes or Cloudflare configuration;
- new production URLs, service-worker scope changes, production deployment or cutover;
- merging any PR without the user's explicit approval.

Any such proposal must state its rationale, exact scope, data and infrastructure impact, rollback plan and required tests, then obtain approval before implementation.

## 9. Definition of product-wide modernisation

The programme is not complete when the Dashboard looks modern or all routes exist. It is complete only when every in-scope module has:
- a complete, classified legacy capability inventory;
- a modern, user-reviewed experience covering the full inventory;
- preserved financial semantics and approved changes only;
- tested implementation and cross-module regression evidence;
- exact staging deployment and user acceptance;
- reconciled documentation and verified post-merge staging state;
- an explicit, accepted list of any remaining deferred scope.

Production release remains a separate decision after the whole programme passes the release and rollback gates.

## 10. PR #181 route-fix validation update — 24 December 2026

The separate Dashboard showcase route fix remains open and unmerged at head `ab4e17c96ed11c875ca1e2a6281f35c4ddf60ac9`. Exact-head GitHub Actions run `51537123282` passed typecheck, ESLint, unit tests and production build. Cloudflare Pages project `mymoney-next-staging` successfully deployed that exact head at [the modern Dashboard preview](https://8c0d9e14.mymoney-next-staging.pages.dev/?showcase=dashboard). The separate legacy Pages project also deployed but is not the correct review target. Two Worker build checks reported failures on the same commit; these are distinct from the successful modern Pages deployment and require separate infrastructure/build triage. Do not conflate the Worker checks with the Pages result. PR #181 has not been merged and no production change has occurred.


## Dashboard route and runtime-integration checkpoint — 24 December 2026

PR #180 already connected the explicit synthetic Dashboard showcase route in main.tsx; browser verification on the PR #183 preview reconfirmed the route and its interactions. The extra App.tsx routing wrapper was redundant and has been removed; PR #183 is now documentation-only. The normal app route remains unchanged. This confirms route availability only; it does not establish live workspace data binding, complete Dashboard functionality, module parity or production readiness. DEC-059 authorises the next staging-only read-only integration with existing workspace source records and approved pure projections, with honest unavailable states for modules whose canonical data sources are not yet implemented. Keep Dashboard In Progress until that work, responsive/accessibility/cross-module regression, exact preview review and user acceptance are complete. The canonical next module remains FM-01E Transactions & Accounts.


## Dashboard runtime integration checkpoint — 24 December 2026

PR #184 is the staging-only implementation of DEC-059. The Dashboard consumes canonical browser-local workspace records through a read-only selector and approved D3 account/Lending/Pool projection; it does not introduce a parallel ledger or write path. Available balances/flows/activity are derived from source records, while unimplemented Budgets/Goals/Recurring/portfolio/liability data is clearly unavailable rather than simulated. Exact-head checks, Pages deployment, mobile/accessibility and cross-module regression, and user acceptance remain required. Dashboard stays In Progress until these gates pass; FM-01E remains the next module after Dashboard acceptance. PR #183 was closed unmerged as superseded; PR #180 already owns the showcase route.


PR status correction — 24 December 2026: PR #181 and PR #183 are closed unmerged; neither contributed merged code. PR #180 already provides the showcase route in main.tsx. PR #184 is the active DEC-059 Dashboard runtime integration PR.


### Dashboard acceptance gate — 24 December 2026

The DEC-059 read-only runtime integration has passed exact-code-head CI, exact-head modern Pages deployment and browser interaction checks. It derives available values from the staging WorkspaceSnapshot and approved D3 projections; unimplemented source domains remain explicitly unavailable. The remaining gate is user iPhone/Safari/Home Screen review and explicit staging acceptance. Do not merge or promote the prototype to the default Dashboard until approval. Once accepted, complete the final documentation/merge checks and proceed to FM-01E Transactions & Accounts.



## Dashboard default Home candidate — 24 December 2026

PR #184 merged to `staging-next` at `72f1043732d67707a38334427b1c30fe7a236471`, providing the read-only WorkspaceSnapshot-backed Dashboard behind `?showcase=dashboard`. The user authorised a separate staging-only candidate to make that integrated Dashboard the normal Home screen. Branch `feat/dashboard-default-staging-home` routes the normal App Home to the integrated Dashboard and adds iPhone safe-area-aware primary navigation. This is not a completion of the product-wide programme or a change to the FM-01E–FM-01K sequence. Require exact-head checks, normal-root Pages deployment, cross-module navigation and mobile/accessibility review, plus explicit acceptance. FM-01E remains next after Dashboard acceptance. Production `main`, real records, financial rules and infrastructure remain outside scope.



### Dashboard default Home candidate verification — 24 December 2026

PR #187 exact head `a7824e3e0f2c724e5f7e8dc31bda54b8026fbe86` passed Actions run `51547119904` and deployed successfully to https://32d93121.mymoney-next-staging.pages.dev/ (Pages deployment `32d93121-a3a5-46bf-ae85-53432196c20b`). Browser run `3e488c8e-aa96-4bdf-b598-5581d30f1b0a` verified the default root route, live staging-derived figures, honest unavailable states, core Dashboard controls and Home/Activity/Accounts/More handoffs without record mutation. iPhone-sized viewport and safe-area visual checks remain pending; user must review the actual staging page. PR #187 is open/unmerged. The product-wide programme and canonical FM-01E–FM-01K sequence remain active; FM-01E follows Dashboard acceptance.


### Cross-module preference boundary — 24 December 2026

Dashboard-specific layout and balance visibility remain contextual Dashboard controls. Theme is an app-wide preference and should ultimately be owned by the Settings & Platform milestone (FM-01J), not duplicated as a Dashboard-only setting. The current staging preview keeps a clearly labelled temporary local appearance control in Customize; persistent Light/Dark/System state and propagation across modules are deferred until the shared settings foundation is implemented.


### Cross-module design coherence — active quality requirement — 24 December 2026

User feedback on the actual iPhone Accounts screen identified a visible design-language gap from Home. Home's workspace-backed Dashboard (`DashboardPrototype`) is the current visual reference: warm off-white canvas, deep navy, restrained lime accent, compact white surfaces, understated borders, consistent typography and SVG line icons. PR #190 brings Activity/Accounts closer to that reference and aligns the shared mobile navigation/header. This is a first implementation slice, not permission to declare the design system complete. Every module must be checked against the same design-system contract during its design and implementation review; module-specific information architecture is allowed, disconnected visual language is not. Record and resolve inconsistencies in typography, spacing, surface/radius/elevation, control states, iconography, navigation, responsive behaviour and safe-area handling.


### Architecture rule: one app shell, one navigation system — 24 December 2026

User identified that Home and Activity/Accounts appeared to have different navigation and changing My Money headers. Root cause was duplicate shell ownership: DashboardPrototype had its own header/mobile tabs and bypassed App.tsx via an early route return, while all other modules used App.tsx. The latter also conditionally inserted a contextual fifth tab. PR #190 removes Dashboard-local shell elements and renders Home inside the common App shell; primary mobile navigation is now always Home / Activity / Accounts / More. No module may introduce its own global brand header, primary navigation or alternate app shell. Module-local tabs/filters are permitted only for local workflows and must not replace the global shell.


## FM-01E Activity & Accounts audit checkpoint — 24 December 2026

The post-PR #190 source-level parity report is [FM-01E Activity & Accounts Parity Audit](FM-01E_ACTIVITY_ACCOUNTS_PARITY_AUDIT.md). It compares the legacy root `index.html` with the integrated Next workspace and records a dependency-aware gap matrix. PR #190 is merged to `staging-next`; its layout integration is not full module acceptance. FM-01E remains the active workstream until the audited Preserve/Improve gaps are implemented or explicitly accepted as deferred. Do not begin FM-01F merely because the initial Activity/Accounts hierarchy is present.


## FM-01E-01 dependency foundation — 24 December 2026

The lossless workspace/reference-registry slice is in implementation review preparation on `feat/fm01e-01-lossless-contracts-reference-registry`. It is a prerequisite foundation, not completion of Activity/Accounts. Future module relationships must register their account references and add deletion-safeguard tests when their canonical collections are integrated. Do not infer that currently absent collections are reference-free.

 
**Exact-head verification update:** PR #192 head `dce16283c5b764e71f98044323a92c9822e663eb` passed the GitHub Actions “Frontend Next verification” workflow (run `51576644618`) on 24 December 2026: TypeScript typecheck, ESLint, unit tests and production build all passed. This confirms automated checks only; it is not a mobile visual acceptance or a merge.


## Product transformation mandate and dependency-aware execution update — 25 December 2026

This section is the current governing interpretation of the programme purpose and supersedes any reading of “modernisation” as a screen-by-screen or module-by-module port of the legacy application.

### Product principle: Preserve the intelligence. Reinvent the experience.

My Money Next is intended to become a substantially better personal-finance product—not merely the legacy app rebuilt with a new framework. Legacy is the reference for financial correctness, valuable capabilities, historical meaning, edge cases, safeguards and user jobs. It is not a binding UI, navigation or technical blueprint.

For every capability in every module, record one of these decisions:

- **Preserve** — retain the financial meaning, capability and necessary workflow.
- **Improve** — keep the purpose and outcome while making the workflow, clarity, accessibility or implementation materially better.
- **Enhance** — add a genuinely useful capability that makes the product more valuable.
- **Consolidate** — combine overlapping legacy workflows into one clearer experience without losing required outcomes or data.
- **Retire** — remove only after an explicit user decision, with impact and migration implications recorded.
- **Defer** — retain in scope with a reason, dependency and revisit milestone.

These labels replace the older generic “New” classification where the work is an enhancement, and distinguish an intentional consolidation or retirement from an accidental omission. A financial-rule change is a separate decision and always requires explicit user approval and a recorded decision.

### Required product-design sequence for each module

1. Audit legacy behaviour and the current Next implementation, including calculations, source records, historical meaning, safeguards, edge cases and cross-module effects.
2. Research relevant modern finance products and interaction patterns; extract useful ideas critically, without copying a competitor or reproducing legacy limitations.
3. Define the target user experience and information architecture: user jobs, key questions, hierarchy, primary actions, progressive disclosure, mobile-first flows and meaningful states.
4. Map every legacy capability to Preserve / Improve / Enhance / Consolidate / Retire / Defer, with rationale and acceptance evidence.
5. Review the proposed experience before major implementation.
6. Implement on isolated staging using synthetic data and canonical domain contracts.
7. Validate financial invariants and capability outcomes alongside usability, accessibility, responsiveness and cross-module behaviour.
8. Reconcile the roadmap, feature register, backlog, parity audit, decision records and all relevant PR history.

Do not use “legacy parity” as a reason to recreate a confusing screen or redundant step. Do not use “modern UX” as a reason to drop a useful capability, weaken a safeguard, change a calculation or alter historical meaning.

### Dependency-aware delivery plan

The canonical FM-01E–FM-01K identifiers and their approved meanings remain unchanged. The following is the practical execution order within and between those workstreams; it is not a renumbering or a claim that a blocked module is ready:

1. **Close FM-01E — Transactions & Accounts**: finish its remaining accepted/deferred gates and cross-surface regression before relying on it as the canonical foundation.
2. **FM-01F — Budgets, Goals & Recurring**: after FM-01E foundation acceptance, design and deliver Budgets, then Savings Goals, then Recurring/Payment Commitments and Calendar/occurrences. Budgets and Goals can be designed independently once the relevant FM-01E contracts are stable; Recurring needs tighter Activity integration.
3. **FM-01G — Personal Lending & Lending Pool**: audit and complete the existing partial Next implementation; do not discard and rebuild it. It depends primarily on FM-01E account/balance contracts and integrates with Activity, but does not need to wait for FM-01F.
4. **FM-01H — Investments & Wealth**: investment records and manual valuation/history, followed by Loans & Liabilities and consolidated Wealth/Net Worth when its source domains are trustworthy.
5. **FM-01I — Analytics & Reports**: establish reporting foundations earlier if useful, but complete cross-domain analytics and PDF/CSV parity only after their source modules are canonical.
6. **FM-01J — Settings & Platform**: general settings may proceed once the shared foundation is stable. Backup/Restore depends on canonical persistence contracts. Full Data Health/Audit/Corrections depends on all modules and record families it must inspect.
7. **FM-01K — Integration & Release**: complete cross-module regression, isolation, recovery, compatibility and release/rollback gates; production remains separately approval-gated.

This execution plan is dependency-aware guidance, not a change to the canonical roadmap identifiers or their definitions. Independent design/research may overlap; implementation must not bypass its required source contracts.

### Data Health sequencing decision

The full Data Health experience is intentionally deferred until all dependent canonical Next modules and record collections are deployed. Keep the current Next Data Health implementation provisional. Do not add isolated payment/recurring checks, partial reference guards or one-off UI patches ahead of their canonical data models. Once Transactions/Accounts, Payments/Recurring, Lending, Investments/Wealth, liabilities and other applicable record families are integrated, perform a complete legacy-to-Next audit and design one improved Data Health, Audit and Corrections experience. Preserve all relevant legacy checks and review states, but improve grouping, explanations, navigation and safe actions. No automatic deletion, repair or silent mutation.

### Immediate status

FM-01E remains **In Progress**; its remaining gates must be closed or explicitly accepted/deferred before FM-01F implementation begins. The next planned module after FM-01E is FM-01F. No production changes or financial-rule changes are authorised by this planning update.


## PR #207 merge reconciliation — 25 December 2026

PR #207 (product transformation roadmap refresh) is merged into `staging-next`. Final PR head: `35c664700e8c4ddaae37bcfca8f1d5242dba7fca`. Merge commit: `6000145f5a02eec3dd46ae17e9ca83efd28fefbb`. User reviewed the staging previews and explicitly accepted them (“Passed”), then authorised merge (“Merge”).

The merged documentation establishes **“Preserve the intelligence. Reinvent the experience.”**, the six capability dispositions (Preserve / Improve / Enhance / Consolidate / Retire with explicit approval / Defer with dependency and revisit milestone), the research/design-first module workflow, and dependency-aware sequencing without changing canonical FM-01E–FM-01K definitions. Full Data Health/Audit/Corrections remains deliberately deferred until all applicable canonical Next modules and record collections are deployed; the current Next slice is provisional.

PR #207 was documentation-only. No runtime code, financial rules, schema, persisted data, Worker, D1, OAuth, Drive, production configuration or production `main` changes were made. The two Pages preview deployments were still queued at the last direct deployment check; user acceptance was explicitly provided. The unrelated Cloudflare Worker build check for `docs-fm03-isolation-audit-2026-12-23` failed and is not a frontend test result. Do not describe it as a Pages or application failure. FM-01E remains In Progress and FM-01F implementation remains gated on FM-01E closeout.



## FM-01H Investments & Wealth — discovery/design kickoff — 26 December 2026

FM-01E staging-scope documentation closeout merged via PR #247. The user then directed the transition to FM-01H. Source-level discovery is recorded in `FM-01H_INVESTMENTS_WEALTH_AUDIT_DESIGN.md`, based on legacy main SHA `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37` and Next staging SHA `3a9d1296dcfc5a619d6e16f1b641ed65f032b107`.

The audit confirms that legacy Investments/Wealth/Liabilities are functional in main, while the Next Investments and Wealth destinations are placeholders. Investment transactions and recurring SIP occurrence linking already exist in Next, but canonical holdings, valuation, asset and liability collections are absent. The audit classifies legacy capabilities, maps source paths, records financial invariants and proposes H1 Investments, H2 Loans & Liabilities, then H3 Wealth. It highlights open decisions on contribution linkage, invested-basis corrections, valuation-history semantics, investment-account double counting and recurring EMI reciprocal references.

**FM-01H status: In progress (discovery/design only).** No runtime code, financial rule, schema, migration, backend or production resource changed. Implementation remains gated on review of the design decisions; staging must remain synthetic-only.


## FM-01H discovery checkpoint — 26 December 2026

FM-01H source discovery is underway after the FM-01E staging-scope reconciliation. The current Next implementation contains Investment transactions and recurring SIP occurrence linking but still lacks canonical investment holdings, valuation history, manual assets, liabilities/payoff history and consolidated Wealth. See [FM-01H Investments & Wealth — legacy parity audit and design brief](FM-01H_INVESTMENTS_WEALTH_DESIGN.md).

The delivery sequence is Investments and SIP lifecycle, then Loans & Liabilities, then consolidated Wealth/Net Worth after source projections reconcile. Preserve manual MF/stock/EPF/PPF/gold valuations and avoid live-market dependencies. Wealth is a read-only projection; prevent double counting between Investment accounts and holdings, manual assets and investment holdings, Lending Pool cash and borrower receivables, and contributions and current valuation. Reproduce legacy liability payoff semantics from source before implementation.

This is discovery/design only. No FM-01H runtime feature is implemented or accepted. All implementation remains staging-first and synthetic-only; production services and real financial data remain outside scope.
